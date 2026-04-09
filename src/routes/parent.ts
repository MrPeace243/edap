import { Hono } from 'hono'

type Bindings = { DB: D1Database }

export const parentRoutes = new Hono<{ Bindings: Bindings }>()

// Mes enfants
parentRoutes.get('/mes-enfants/:parentId', async (c) => {
  try {
    const parentId = c.req.param('parentId')
    const { results } = await c.env.DB.prepare(
      `SELECT e.*, c.nom as classe_nom, s.nom as section_nom
       FROM eleves e 
       LEFT JOIN classes c ON e.classe_id = c.id
       LEFT JOIN sections s ON c.section_id = s.id
       WHERE e.parent_id = ? AND e.actif = 1
       ORDER BY e.nom`
    ).bind(parentId).all()
    return c.json({ success: true, enfants: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Notes d'un enfant
parentRoutes.get('/notes-enfant/:eleveId', async (c) => {
  try {
    const eleveId = c.req.param('eleveId')
    const { results } = await c.env.DB.prepare(
      `SELECT n.note, n.observation, p.nom as periode_nom, p.type as periode_type, p.semestre,
       co.nom as cours_nom, co.max_points, sd.nom as sous_domaine_nom, d.nom as domaine_nom, d.ordre as domaine_ordre, sd.ordre as sd_ordre
       FROM notes n
       JOIN cours co ON n.cours_id = co.id
       JOIN periodes p ON n.periode_id = p.id
       LEFT JOIN sous_domaines sd ON co.sous_domaine_id = sd.id
       LEFT JOIN domaines d ON sd.domaine_id = d.id
       WHERE n.eleve_id = ?
       ORDER BY d.ordre, sd.ordre, co.nom, p.id`
    ).bind(eleveId).all()
    return c.json({ success: true, notes: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Paiements d'un enfant
parentRoutes.get('/paiements/:eleveId', async (c) => {
  try {
    const eleveId = c.req.param('eleveId')
    const { results } = await c.env.DB.prepare(
      `SELECT p.*, tf.nom as type_frais_nom 
       FROM paiements p JOIN types_frais tf ON p.type_frais_id = tf.id 
       WHERE p.eleve_id = ? ORDER BY p.date_paiement DESC`
    ).bind(eleveId).all()
    
    // Frais restants
    const { results: typesFrais } = await c.env.DB.prepare(
      `SELECT tf.*, COALESCE(
        (SELECT SUM(p.montant) FROM paiements p WHERE p.eleve_id = ? AND p.type_frais_id = tf.id AND p.statut = 'paye'), 0
       ) as montant_paye
       FROM types_frais tf WHERE tf.annee_scolaire_id = 1`
    ).bind(eleveId).all()
    
    return c.json({ success: true, paiements: results, types_frais: typesFrais })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})
