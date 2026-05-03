import { Hono } from 'hono'

type Bindings = {
  DB: D1Database
  MPESA_API_KEY?: string
  MPESA_PUBLIC_KEY?: string
  MPESA_SERVICE_PROVIDER_CODE?: string
}

export const paiementRoutes = new Hono<{ Bindings: Bindings }>()

// =============================================
// M-Pesa OpenAPI - Configuration
// Market: Vodacom DRC (Congo)
// API: C2B (Customer to Business) Single Stage
// Portal: https://openapiportal.m-pesa.com
// =============================================

// Constantes M-Pesa OpenAPI
const MPESA_BASE_URL = 'https://openapi.m-pesa.com'
const MPESA_SANDBOX_URL = 'https://openapi.m-pesa.com'
const MPESA_MARKET = 'vodacomDRC'
const MPESA_COUNTRY = 'COD'
const MPESA_CURRENCY = 'CDF'

// Helper: Chiffrer l'API Key avec la clé publique RSA (Web Crypto API compatible Cloudflare Workers)
async function encryptApiKey(apiKey: string, publicKeyPem: string): Promise<string> {
  // Nettoyer la clé publique PEM
  const pemContent = publicKeyPem
    .replace(/-----BEGIN PUBLIC KEY-----/g, '')
    .replace(/-----END PUBLIC KEY-----/g, '')
    .replace(/\s/g, '')

  // Decoder la clé publique base64
  const binaryKey = Uint8Array.from(atob(pemContent), c => c.charCodeAt(0))

  // Importer la clé publique RSA
  const cryptoKey = await crypto.subtle.importKey(
    'spki',
    binaryKey.buffer,
    { name: 'RSA-OAEP', hash: 'SHA-1' },
    false,
    ['encrypt']
  )

  // Chiffrer l'API Key
  const encoded = new TextEncoder().encode(apiKey)
  const encrypted = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    cryptoKey,
    encoded
  )

  // Retourner en base64
  return btoa(String.fromCharCode(...new Uint8Array(encrypted)))
}

// Helper: Obtenir une Session ID M-Pesa
async function getSessionId(apiKey: string, publicKey: string, useSandbox: boolean = false): Promise<string | null> {
  try {
    const encryptedKey = await encryptApiKey(apiKey, publicKey)
    const baseUrl = useSandbox ? MPESA_SANDBOX_URL : MPESA_BASE_URL
    const env = useSandbox ? 'sandbox' : 'openapi'

    const response = await fetch(`${baseUrl}/${env}/ipg/v2/${MPESA_MARKET}/getSession/`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${encryptedKey}`,
        'Origin': '*'
      }
    })

    const data: any = await response.json()
    if (data.output_ResponseCode === 'INS-0') {
      return data.output_SessionID
    }
    console.error('M-Pesa Session Error:', data)
    return null
  } catch (err) {
    console.error('M-Pesa Session Exception:', err)
    return null
  }
}

// Helper: Générer un ID de conversation unique
function generateConversationId(): string {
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

// Initier un paiement M-Pesa C2B
paiementRoutes.post('/initier', async (c) => {
  try {
    const { eleve_id, type_frais_id, montant, devise, telephone } = await c.req.json()

    if (!telephone) {
      return c.json({ success: false, message: 'Le numero de telephone M-Pesa est obligatoire' }, 400)
    }

    const transactionId = generateConversationId()

    // Enregistrer le paiement en attente dans la DB
    await c.env.DB.prepare(
      `INSERT INTO paiements (eleve_id, type_frais_id, montant, devise, mode_paiement, reference_transaction, statut)
       VALUES (?, ?, ?, ?, 'mpesa', ?, 'en_attente')`
    ).bind(eleve_id, type_frais_id, montant, devise || 'CDF', transactionId).run()

    // Tenter le paiement M-Pesa si les credentials sont configurees
    const apiKey = c.env.MPESA_API_KEY
    const publicKey = c.env.MPESA_PUBLIC_KEY
    const serviceProviderCode = c.env.MPESA_SERVICE_PROVIDER_CODE

    if (apiKey && publicKey && serviceProviderCode) {
      // Obtenir la session M-Pesa
      const sessionId = await getSessionId(apiKey, publicKey, false)

      if (!sessionId) {
        return c.json({
          success: true,
          transaction_id: transactionId,
          mpesa_status: 'pending',
          message: 'Paiement enregistre. Erreur de session M-Pesa - veuillez reessayer ou payer manuellement.'
        })
      }

      // Chiffrer la session pour l'appel C2B
      const encryptedSession = await encryptApiKey(sessionId, publicKey)

      // Formater le numero de telephone (format international sans +)
      let msisdn = telephone.replace(/\s/g, '').replace(/^\+/, '')
      if (msisdn.startsWith('0')) {
        msisdn = '243' + msisdn.slice(1) // RDC country code
      }

      // Appel C2B Single Stage
      const c2bResponse = await fetch(
        `${MPESA_BASE_URL}/openapi/ipg/v2/${MPESA_MARKET}/c2bPayment/singleStage/`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${encryptedSession}`,
            'Origin': '*'
          },
          body: JSON.stringify({
            input_Amount: String(Math.round(montant)),
            input_Country: MPESA_COUNTRY,
            input_Currency: MPESA_CURRENCY,
            input_CustomerMSISDN: msisdn,
            input_ServiceProviderCode: serviceProviderCode,
            input_ThirdPartyConversationID: transactionId,
            input_TransactionReference: transactionId,
            input_PurchasedItemsDesc: 'Frais scolaires EDAP ISP Gombe'
          })
        }
      )

      const c2bData: any = await c2bResponse.json()

      if (c2bData.output_ResponseCode === 'INS-0') {
        // Paiement initie avec succes - marquer comme paye
        await c.env.DB.prepare(
          "UPDATE paiements SET statut = 'paye', date_paiement = CURRENT_TIMESTAMP, commentaire = ? WHERE reference_transaction = ?"
        ).bind('M-Pesa ConvID: ' + (c2bData.output_ConversationID || ''), transactionId).run()

        return c.json({
          success: true,
          transaction_id: transactionId,
          mpesa_status: 'completed',
          conversation_id: c2bData.output_ConversationID,
          message: 'Paiement M-Pesa effectue avec succes !'
        })
      } else {
        // Echec M-Pesa
        await c.env.DB.prepare(
          "UPDATE paiements SET statut = 'echoue', commentaire = ? WHERE reference_transaction = ?"
        ).bind('Erreur M-Pesa: ' + (c2bData.output_ResponseDesc || c2bData.output_ResponseCode || 'Inconnu'), transactionId).run()

        return c.json({
          success: false,
          transaction_id: transactionId,
          mpesa_status: 'failed',
          message: 'Echec du paiement M-Pesa: ' + (c2bData.output_ResponseDesc || 'Erreur inconnue'),
          error_code: c2bData.output_ResponseCode
        })
      }
    } else {
      // Mode demo: pas de credentials M-Pesa configurees
      return c.json({
        success: true,
        transaction_id: transactionId,
        mpesa_status: 'demo',
        montant,
        devise: devise || 'CDF',
        telephone,
        message: 'Mode demo - credentials M-Pesa non configurees. Paiement enregistre en attente.'
      })
    }
  } catch (err: any) {
    return c.json({ success: false, message: 'Erreur serveur: ' + err.message }, 500)
  }
})

// Verifier le statut d'une transaction M-Pesa
paiementRoutes.get('/statut/:transactionId', async (c) => {
  try {
    const transactionId = c.req.param('transactionId')

    // Verifier en DB d'abord
    const paiement = await c.env.DB.prepare(
      'SELECT * FROM paiements WHERE reference_transaction = ?'
    ).bind(transactionId).first()

    if (!paiement) {
      return c.json({ success: false, message: 'Transaction non trouvee' }, 404)
    }

    // Si credentials M-Pesa disponibles, verifier aussi via API
    const apiKey = c.env.MPESA_API_KEY
    const publicKey = c.env.MPESA_PUBLIC_KEY
    const serviceProviderCode = c.env.MPESA_SERVICE_PROVIDER_CODE

    if (apiKey && publicKey && serviceProviderCode && (paiement as any).statut === 'en_attente') {
      const sessionId = await getSessionId(apiKey, publicKey, false)
      if (sessionId) {
        const encryptedSession = await encryptApiKey(sessionId, publicKey)
        const statusResponse = await fetch(
          `${MPESA_BASE_URL}/openapi/ipg/v2/${MPESA_MARKET}/queryTransactionStatus/`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${encryptedSession}`,
              'Origin': '*'
            },
            body: JSON.stringify({
              input_QueryReference: transactionId,
              input_ServiceProviderCode: serviceProviderCode,
              input_ThirdPartyConversationID: generateConversationId(),
              input_Country: MPESA_COUNTRY
            })
          }
        )
        const statusData: any = await statusResponse.json()
        if (statusData.output_ResponseCode === 'INS-0') {
          await c.env.DB.prepare(
            "UPDATE paiements SET statut = 'paye', date_paiement = CURRENT_TIMESTAMP WHERE reference_transaction = ?"
          ).bind(transactionId).run()
          return c.json({ success: true, statut: 'paye', transaction: paiement })
        }
      }
    }

    return c.json({ success: true, statut: (paiement as any).statut, transaction: paiement })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Callback M-Pesa (webhook pour notifications asynchrones)
paiementRoutes.post('/callback', async (c) => {
  try {
    const body = await c.req.json()

    // M-Pesa OpenAPI callback format
    const transactionId = body.input_ThirdPartyConversationID || body.ThirdPartyConversationID
    const responseCode = body.output_ResponseCode || body.ResultCode

    if (!transactionId) {
      return c.json({ success: false, message: 'Transaction ID manquant' }, 400)
    }

    let statut = 'echoue'
    if (responseCode === 'INS-0' || responseCode === '0') {
      statut = 'paye'
    }

    await c.env.DB.prepare(
      'UPDATE paiements SET statut = ?, date_paiement = CURRENT_TIMESTAMP, commentaire = ? WHERE reference_transaction = ?'
    ).bind(statut, 'Callback M-Pesa: ' + JSON.stringify(body).slice(0, 200), transactionId).run()

    return c.json({ success: true })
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
