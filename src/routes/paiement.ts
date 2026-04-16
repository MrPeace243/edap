import { Hono } from 'hono'

type Bindings = { DB: D1Database }

export const paiementRoutes = new Hono<{ Bindings: Bindings }>()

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

// Initialiser un paiement CinetPay
paiementRoutes.post('/initier', async (c) => {
  try {
    const { eleve_id, type_frais_id, montant, devise } = await c.req.json()
    const transactionId = `EDAP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    
    await c.env.DB.prepare(
      `INSERT INTO paiements (eleve_id, type_frais_id, montant, devise, mode_paiement, reference_transaction, statut)
       VALUES (?, ?, ?, ?, 'cinetpay', ?, 'en_attente')`
    ).bind(eleve_id, type_frais_id, montant, devise || 'CDF', transactionId).run()
    
    return c.json({
      success: true,
      transaction_id: transactionId,
      montant,
      devise: devise || 'CDF',
      description: 'Paiement frais scolaires EDAP ISP Gombe'
    })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Webhook CinetPay
paiementRoutes.post('/callback', async (c) => {
  try {
    const body = await c.req.json()
    const { cpm_trans_id, cpm_trans_status } = body
    let statut = 'echoue'
    if (cpm_trans_status === '00') statut = 'paye'
    
    await c.env.DB.prepare(
      'UPDATE paiements SET statut = ?, date_paiement = CURRENT_TIMESTAMP WHERE reference_transaction = ?'
    ).bind(statut, cpm_trans_id).run()
    
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Confirmer manuellement (pour tests)
paiementRoutes.post('/confirmer/:transactionId', async (c) => {
  try {
    const transactionId = c.req.param('transactionId')
    await c.env.DB.prepare(
      "UPDATE paiements SET statut = 'paye', date_paiement = CURRENT_TIMESTAMP WHERE reference_transaction = ?"
    ).bind(transactionId).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})
