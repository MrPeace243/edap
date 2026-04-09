import { Hono } from 'hono'

type Bindings = { DB: D1Database }

export const enseignantRoutes = new Hono<{ Bindings: Bindings }>()

// Mes classes (classes ou l'enseignant est titulaire ou a des cours)
enseignantRoutes.get('/mes-classes/:enseignantId', async (c) => {
  try {
    const enseignantId = c.req.param('enseignantId')
    const { results } = await c.env.DB.prepare(
      `SELECT DISTINCT c.id, c.nom, c.niveau, s.nom as section_nom,
       (SELECT COUNT(*) FROM eleves WHERE classe_id = c.id AND actif = 1) as nb_eleves
       FROM classes c 
       LEFT JOIN sections s ON c.section_id = s.id
       LEFT JOIN cours co ON co.classe_id = c.id
       WHERE c.titulaire_id = ? OR co.enseignant_id = ?
       ORDER BY c.nom`
    ).bind(enseignantId, enseignantId).all()
    return c.json({ success: true, classes: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Mes cours
enseignantRoutes.get('/mes-cours/:enseignantId', async (c) => {
  try {
    const enseignantId = c.req.param('enseignantId')
    const classeId = c.req.query('classe_id')
    let query = `SELECT co.*, cl.nom as classe_nom, sd.nom as sous_domaine_nom, d.nom as domaine_nom
                 FROM cours co 
                 LEFT JOIN classes cl ON co.classe_id = cl.id
                 LEFT JOIN sous_domaines sd ON co.sous_domaine_id = sd.id
                 LEFT JOIN domaines d ON sd.domaine_id = d.id
                 WHERE co.enseignant_id = ?`
    const bindings: any[] = [enseignantId]
    
    if (classeId) {
      query += ' AND co.classe_id = ?'
      bindings.push(classeId)
    }
    query += ' ORDER BY d.ordre, sd.ordre, co.nom'
    
    const { results } = await c.env.DB.prepare(query).bind(...bindings).all()
    return c.json({ success: true, cours: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Eleves d'une classe
enseignantRoutes.get('/eleves-classe/:classeId', async (c) => {
  try {
    const classeId = c.req.param('classeId')
    const { results } = await c.env.DB.prepare(
      `SELECT id, matricule, nom, postnom, prenom, sexe FROM eleves WHERE classe_id = ? AND actif = 1 ORDER BY nom, prenom`
    ).bind(classeId).all()
    return c.json({ success: true, eleves: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Notes d'un cours pour une periode
enseignantRoutes.get('/notes/:coursId/:periodeId', async (c) => {
  try {
    const coursId = c.req.param('coursId')
    const periodeId = c.req.param('periodeId')
    
    const { results } = await c.env.DB.prepare(
      `SELECT n.id, n.eleve_id, n.note, n.observation, 
       e.nom as eleve_nom, e.postnom as eleve_postnom, e.prenom as eleve_prenom, e.matricule
       FROM notes n 
       JOIN eleves e ON n.eleve_id = e.id
       WHERE n.cours_id = ? AND n.periode_id = ?
       ORDER BY e.nom, e.prenom`
    ).bind(coursId, periodeId).all()
    
    return c.json({ success: true, notes: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Saisie / mise a jour des notes (batch)
enseignantRoutes.post('/notes', async (c) => {
  try {
    const { notes, cours_id, periode_id, saisie_par } = await c.req.json()
    
    const stmts = notes.map((n: any) => 
      c.env.DB.prepare(
        `INSERT INTO notes (eleve_id, cours_id, periode_id, note, observation, saisie_par) 
         VALUES (?, ?, ?, ?, ?, ?) 
         ON CONFLICT(eleve_id, cours_id, periode_id) 
         DO UPDATE SET note = excluded.note, observation = excluded.observation, updated_at = CURRENT_TIMESTAMP`
      ).bind(n.eleve_id, cours_id, periode_id, n.note, n.observation || '', saisie_par)
    )
    
    await c.env.DB.batch(stmts)
    return c.json({ success: true, message: `${notes.length} notes enregistrees` })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Periodes disponibles
enseignantRoutes.get('/periodes', async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM periodes ORDER BY id').all()
    return c.json({ success: true, periodes: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})
