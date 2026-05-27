import { Hono } from 'hono'

type Bindings = {
  DB: D1Database
  MAISHAPAY_PUBLIC_KEY?: string
  MAISHAPAY_SECRET_KEY?: string
  MAISHAPAY_GATEWAY_MODE?: string
}

export const paiementRoutes = new Hono<{ Bindings: Bindings }>()

// =============================================
// MaishaPay - Configuration
// Mode: Sandbox (Test)
// Documentation: https://www.maishapay.net/api_docs/en/Checkout.html
// =============================================

// URL du Checkout MaishaPay
const MAISHAPAY_CHECKOUT_URL = 'https://marchand.maishapay.online/payment/vers1.0/merchant/checkout'

// Clés par défaut (Sandbox) - seront écrasées par les env vars si disponibles
const DEFAULT_PUBLIC_KEY = 'MP-SBPK-yDR5CR6lsQYc.7iyh12UCRZS8OVipGs9/0YNp1QG3cybX$i2e6.lXZjtX6iVO8.26UcuY8MKf$XvigL87KmAsno.32HLaaLAZ.0$6$qJ2L0v7lvs$hz8xr$T'
const DEFAULT_SECRET_KEY = 'MP-SBSK-PUFqKPvbmq3PCI85cf25z3pP$IvMPfwSnqV3t..AmZ0yT5j4Yj2uV8IOkWebZ$0mwD$GUX49na6qzRQQXTy1Q51L$z$SD.IoeZWp06pejSO.Rl7kMVKu$XsA'
const DEFAULT_GATEWAY_MODE = '0' // 0 = Sandbox, 1 = Live

// Helper: Générer un ID de transaction unique
function generateTransactionId(): string {
  return 'EDAP-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10)
}

// =============================================
// ROUTES
// =============================================

// Types de frais disponibles
paiementRoutes.get('/types-frais', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      'SELECT * FROM types_frais WHERE annee_scolaire_id = 1 ORDER BY nom'
    ).all()
    return c.json({ success: true, types_frais: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Frais d'un eleve avec statut
paiementRoutes.get('/eleve/:eleveId', async (c) => {
  try {
    const eleveId = c.req.param('eleveId')
    const eleve = await c.env.DB.prepare(
      'SELECT e.*, c.nom as classe_nom FROM eleves e LEFT JOIN classes c ON e.classe_id = c.id WHERE e.id = ?'
    ).bind(eleveId).first()

    const { results: typesFrais } = await c.env.DB.prepare(
      'SELECT * FROM types_frais WHERE annee_scolaire_id = 1 ORDER BY nom'
    ).all()

    const { results: paiements } = await c.env.DB.prepare(
      `SELECT p.*, tf.nom as type_frais_nom FROM paiements p 
       JOIN types_frais tf ON p.type_frais_id = tf.id 
       WHERE p.eleve_id = ? ORDER BY p.date_paiement DESC`
    ).bind(eleveId).all()

    const fraisStatus = (typesFrais as any[]).map(tf => {
      const payes = (paiements as any[])
        .filter(p => p.type_frais_id === tf.id && p.statut === 'paye')
        .reduce((sum, p) => sum + p.montant, 0)
      return {
        ...tf,
        montant_paye: payes,
        solde_restant: tf.montant - payes,
        statut: payes >= tf.montant ? 'solde' : (payes > 0 ? 'partiel' : 'impaye')
      }
    })

    return c.json({ success: true, eleve, frais: fraisStatus, paiements })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Initier un paiement MaishaPay - retourne les données du formulaire pour redirection
paiementRoutes.post('/initier', async (c) => {
  try {
    const { eleve_id, type_frais_id, montant, devise } = await c.req.json()

    if (!montant || montant <= 0) {
      return c.json({ success: false, message: 'Le montant est obligatoire' }, 400)
    }

    const transactionId = generateTransactionId()

    // Enregistrer le paiement en attente dans la DB
    await c.env.DB.prepare(
      `INSERT INTO paiements (eleve_id, type_frais_id, montant, devise, mode_paiement, reference_transaction, statut)
       VALUES (?, ?, ?, ?, 'maishapay', ?, 'en_attente')`
    ).bind(eleve_id, type_frais_id, montant, devise || 'CDF', transactionId).run()

    // Récupérer les clés MaishaPay (env vars ou défaut sandbox)
    const publicKey = c.env.MAISHAPAY_PUBLIC_KEY || DEFAULT_PUBLIC_KEY
    const secretKey = c.env.MAISHAPAY_SECRET_KEY || DEFAULT_SECRET_KEY
    const gatewayMode = c.env.MAISHAPAY_GATEWAY_MODE || DEFAULT_GATEWAY_MODE

    // Construire l'URL de callback
    const origin = new URL(c.req.url).origin
    const callbackUrl = `${origin}/api/paiement/callback?ref=${transactionId}`

    // Retourner les paramètres pour le formulaire de paiement MaishaPay
    return c.json({
      success: true,
      transaction_id: transactionId,
      checkout_url: MAISHAPAY_CHECKOUT_URL,
      form_data: {
        gatewayMode: gatewayMode,
        publicApiKey: publicKey,
        secretApiKey: secretKey,
        montant: String(Math.round(montant)),
        devise: devise || 'CDF',
        callbackUrl: callbackUrl
      },
      message: 'Redirection vers MaishaPay...'
    })
  } catch (err: any) {
    return c.json({ success: false, message: 'Erreur serveur: ' + err.message }, 500)
  }
})

// Callback MaishaPay (retour après paiement)
paiementRoutes.get('/callback', async (c) => {
  try {
    const ref = c.req.query('ref') || ''
    const status = c.req.query('status') || ''
    const description = c.req.query('description') || ''
    const transactionRefId = c.req.query('transactionRefId') || ''
    const operatorRefId = c.req.query('operatorRefId') || ''

    if (!ref) {
      return c.redirect('/paiement?error=reference_manquante')
    }

    let statut = 'echoue'
    if (status === '202' || status === 'Accepted' || description.toLowerCase().includes('accepted')) {
      statut = 'paye'
    }

    await c.env.DB.prepare(
      'UPDATE paiements SET statut = ?, date_paiement = CURRENT_TIMESTAMP, commentaire = ? WHERE reference_transaction = ?'
    ).bind(
      statut,
      `MaishaPay: status=${status}, desc=${description}, txRef=${transactionRefId}, opRef=${operatorRefId}`,
      ref
    ).run()

    // Rediriger vers la page de paiement avec le résultat
    if (statut === 'paye') {
      return c.redirect(`/paiement?success=1&ref=${ref}`)
    } else {
      return c.redirect(`/paiement?error=paiement_echoue&ref=${ref}`)
    }
  } catch (err: any) {
    return c.redirect('/paiement?error=erreur_serveur')
  }
})

// Callback MaishaPay via POST (webhook)
paiementRoutes.post('/callback', async (c) => {
  try {
    // Récupérer les paramètres depuis query string ou body
    const ref = c.req.query('ref') || ''
    let status = ''
    let description = ''
    let transactionRefId = ''
    let operatorRefId = ''

    try {
      const body = await c.req.json()
      status = body.status || ''
      description = body.description || ''
      transactionRefId = body.transactionRefId || ''
      operatorRefId = body.operatorRefId || ''
    } catch {
      // Si pas de body JSON, essayer les query params
      status = c.req.query('status') || ''
      description = c.req.query('description') || ''
      transactionRefId = c.req.query('transactionRefId') || ''
      operatorRefId = c.req.query('operatorRefId') || ''
    }

    if (!ref) {
      return c.json({ success: false, message: 'Reference manquante' }, 400)
    }

    let statut = 'echoue'
    if (status === '202' || description.toLowerCase().includes('accepted')) {
      statut = 'paye'
    }

    await c.env.DB.prepare(
      'UPDATE paiements SET statut = ?, date_paiement = CURRENT_TIMESTAMP, commentaire = ? WHERE reference_transaction = ?'
    ).bind(
      statut,
      `MaishaPay Callback: status=${status}, desc=${description}, txRef=${transactionRefId}, opRef=${operatorRefId}`,
      ref
    ).run()

    return c.json({ success: true, statut })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Verifier le statut d'une transaction
paiementRoutes.get('/statut/:transactionId', async (c) => {
  try {
    const transactionId = c.req.param('transactionId')

    const paiement = await c.env.DB.prepare(
      'SELECT * FROM paiements WHERE reference_transaction = ?'
    ).bind(transactionId).first()

    if (!paiement) {
      return c.json({ success: false, message: 'Transaction non trouvee' }, 404)
    }

    return c.json({ success: true, statut: (paiement as any).statut, transaction: paiement })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Confirmer manuellement un paiement (admin uniquement)
paiementRoutes.post('/confirmer/:transactionId', async (c) => {
  try {
    const transactionId = c.req.param('transactionId')
    await c.env.DB.prepare(
      "UPDATE paiements SET statut = 'paye', date_paiement = CURRENT_TIMESTAMP, commentaire = 'Confirmation manuelle admin' WHERE reference_transaction = ?"
    ).bind(transactionId).run()
    return c.json({ success: true, message: 'Paiement confirme manuellement' })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})
