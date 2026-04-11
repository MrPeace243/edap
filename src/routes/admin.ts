import { Hono } from 'hono'

type Bindings = { DB: D1Database }

export const adminRoutes = new Hono<{ Bindings: Bindings }>()

// === STATISTIQUES DASHBOARD ===
adminRoutes.get('/stats', async (c) => {
  try {
    const [eleves, enseignants, parents, classes, paiements] = await Promise.all([
      c.env.DB.prepare('SELECT COUNT(*) as count FROM eleves WHERE actif = 1').first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM utilisateurs WHERE role_id = 2").first(),
      c.env.DB.prepare("SELECT COUNT(*) as count FROM utilisateurs WHERE role_id = 3").first(),
      c.env.DB.prepare('SELECT COUNT(*) as count FROM classes').first(),
      c.env.DB.prepare("SELECT SUM(montant) as total FROM paiements WHERE statut = 'paye'").first(),
    ])
    return c.json({
      success: true,
      stats: {
        eleves: (eleves as any)?.count || 0,
        enseignants: (enseignants as any)?.count || 0,
        parents: (parents as any)?.count || 0,
        classes: (classes as any)?.count || 0,
        total_paiements: (paiements as any)?.total || 0,
      }
    })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== ELEVES =====================
adminRoutes.get('/eleves', async (c) => {
  try {
    const classeId = c.req.query('classe_id')
    let query = `SELECT e.*, c.nom as classe_nom, u.nom as parent_nom, u.prenom as parent_prenom, u.email as parent_email
                 FROM eleves e 
                 LEFT JOIN classes c ON e.classe_id = c.id 
                 LEFT JOIN utilisateurs u ON e.parent_id = u.id
                 WHERE e.actif = 1`
    if (classeId) query += ` AND e.classe_id = ${classeId}`
    query += ' ORDER BY e.nom, e.prenom'
    const { results } = await c.env.DB.prepare(query).all()
    return c.json({ success: true, eleves: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.get('/eleves/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const eleve = await c.env.DB.prepare(
      `SELECT e.*, c.nom as classe_nom, u.nom as parent_nom, u.prenom as parent_prenom
       FROM eleves e LEFT JOIN classes c ON e.classe_id = c.id LEFT JOIN utilisateurs u ON e.parent_id = u.id WHERE e.id = ?`
    ).bind(id).first()
    if (!eleve) return c.json({ success: false, message: 'Eleve non trouve' }, 404)
    return c.json({ success: true, eleve })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.post('/eleves', async (c) => {
  try {
    const body = await c.req.json()
    const matricule = `EDAP-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`
    const result = await c.env.DB.prepare(
      `INSERT INTO eleves (matricule, nom, postnom, prenom, sexe, date_naissance, lieu_naissance, adresse, classe_id, parent_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(matricule, body.nom, body.postnom || '', body.prenom, body.sexe, body.date_naissance, body.lieu_naissance || '', body.adresse || '', body.classe_id, body.parent_id || null).run()
    return c.json({ success: true, id: result.meta.last_row_id, matricule })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.put('/eleves/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body = await c.req.json()
    await c.env.DB.prepare(
      `UPDATE eleves SET nom=?, postnom=?, prenom=?, sexe=?, date_naissance=?, lieu_naissance=?, adresse=?, classe_id=?, parent_id=? WHERE id=?`
    ).bind(body.nom, body.postnom || '', body.prenom, body.sexe, body.date_naissance, body.lieu_naissance || '', body.adresse || '', body.classe_id, body.parent_id || null, id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.delete('/eleves/:id', async (c) => {
  try {
    const id = c.req.param('id')
    await c.env.DB.prepare('UPDATE eleves SET actif = 0 WHERE id = ?').bind(id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== UTILISATEURS (CRUD complet) =====================
adminRoutes.get('/utilisateurs', async (c) => {
  try {
    const roleId = c.req.query('role_id')
    let query = `SELECT u.id, u.email, u.nom, u.prenom, u.telephone, u.actif, u.role_id, r.nom as role 
                 FROM utilisateurs u JOIN roles r ON u.role_id = r.id`
    if (roleId) query += ` WHERE u.role_id = ${roleId}`
    query += ' ORDER BY u.nom'
    const { results } = await c.env.DB.prepare(query).all()
    return c.json({ success: true, utilisateurs: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.get('/utilisateurs/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const user = await c.env.DB.prepare(
      `SELECT u.id, u.email, u.nom, u.prenom, u.telephone, u.actif, u.role_id, r.nom as role 
       FROM utilisateurs u JOIN roles r ON u.role_id = r.id WHERE u.id = ?`
    ).bind(id).first()
    if (!user) return c.json({ success: false, message: 'Utilisateur non trouve' }, 404)
    return c.json({ success: true, utilisateur: user })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.post('/utilisateurs', async (c) => {
  try {
    const body = await c.req.json()
    const result = await c.env.DB.prepare(
      `INSERT INTO utilisateurs (email, mot_de_passe, nom, prenom, telephone, role_id) VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(body.email, body.mot_de_passe || 'edap2025', body.nom, body.prenom, body.telephone || '', body.role_id).run()
    return c.json({ success: true, id: result.meta.last_row_id })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.put('/utilisateurs/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body = await c.req.json()
    let query = `UPDATE utilisateurs SET nom=?, prenom=?, email=?, telephone=?`
    const bindings: any[] = [body.nom, body.prenom, body.email, body.telephone || '']
    if (body.mot_de_passe) {
      query += `, mot_de_passe=?`
      bindings.push(body.mot_de_passe)
    }
    if (body.role_id) {
      query += `, role_id=?`
      bindings.push(body.role_id)
    }
    query += ` WHERE id=?`
    bindings.push(id)
    await c.env.DB.prepare(query).bind(...bindings).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.delete('/utilisateurs/:id', async (c) => {
  try {
    const id = c.req.param('id')
    // Ne pas supprimer l'admin principal
    if (id === '1') return c.json({ success: false, message: 'Impossible de supprimer l\'admin principal' }, 403)
    await c.env.DB.prepare('UPDATE utilisateurs SET actif = 0 WHERE id = ?').bind(id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Reactiver un utilisateur
adminRoutes.put('/utilisateurs/:id/reactiver', async (c) => {
  try {
    const id = c.req.param('id')
    await c.env.DB.prepare('UPDATE utilisateurs SET actif = 1 WHERE id = ?').bind(id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== CLASSES (CRUD complet) =====================
adminRoutes.get('/classes', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      `SELECT c.*, s.nom as section_nom, a.libelle as annee, 
       u.nom as titulaire_nom, u.prenom as titulaire_prenom,
       (SELECT COUNT(*) FROM eleves WHERE classe_id = c.id AND actif = 1) as nb_eleves
       FROM classes c 
       LEFT JOIN sections s ON c.section_id = s.id 
       LEFT JOIN annees_scolaires a ON c.annee_scolaire_id = a.id
       LEFT JOIN utilisateurs u ON c.titulaire_id = u.id
       ORDER BY c.nom`
    ).all()
    return c.json({ success: true, classes: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.post('/classes', async (c) => {
  try {
    const body = await c.req.json()
    const result = await c.env.DB.prepare(
      `INSERT INTO classes (nom, niveau, section_id, annee_scolaire_id, titulaire_id, capacite) VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(body.nom, body.niveau, body.section_id || null, body.annee_scolaire_id || 1, body.titulaire_id || null, body.capacite || 50).run()
    return c.json({ success: true, id: result.meta.last_row_id })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.put('/classes/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body = await c.req.json()
    await c.env.DB.prepare(
      `UPDATE classes SET nom=?, niveau=?, section_id=?, titulaire_id=?, capacite=? WHERE id=?`
    ).bind(body.nom, body.niveau, body.section_id || null, body.titulaire_id || null, body.capacite || 50, id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.delete('/classes/:id', async (c) => {
  try {
    const id = c.req.param('id')
    // Verifier s'il y a des eleves dans la classe
    const count = await c.env.DB.prepare('SELECT COUNT(*) as c FROM eleves WHERE classe_id = ? AND actif = 1').bind(id).first()
    if ((count as any)?.c > 0) return c.json({ success: false, message: 'Impossible: la classe contient encore des eleves' }, 400)
    await c.env.DB.prepare('DELETE FROM classes WHERE id = ?').bind(id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== COURS (CRUD complet) =====================
adminRoutes.get('/cours', async (c) => {
  try {
    const classeId = c.req.query('classe_id')
    let query = `SELECT co.*, sd.nom as sous_domaine_nom, d.nom as domaine_nom, d.ordre as domaine_ordre,
                 u.nom as enseignant_nom, u.prenom as enseignant_prenom, cl.nom as classe_nom
                 FROM cours co 
                 LEFT JOIN sous_domaines sd ON co.sous_domaine_id = sd.id
                 LEFT JOIN domaines d ON sd.domaine_id = d.id
                 LEFT JOIN utilisateurs u ON co.enseignant_id = u.id
                 LEFT JOIN classes cl ON co.classe_id = cl.id`
    if (classeId) query += ` WHERE co.classe_id = ${classeId}`
    query += ' ORDER BY d.ordre, sd.ordre, co.nom'
    const { results } = await c.env.DB.prepare(query).all()
    return c.json({ success: true, cours: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.post('/cours', async (c) => {
  try {
    const body = await c.req.json()
    const result = await c.env.DB.prepare(
      `INSERT INTO cours (nom, code, sous_domaine_id, max_points, classe_id, enseignant_id) VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(body.nom, body.code || '', body.sous_domaine_id, body.max_points || 10, body.classe_id, body.enseignant_id || null).run()
    return c.json({ success: true, id: result.meta.last_row_id })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.put('/cours/:id', async (c) => {
  try {
    const id = c.req.param('id')
    const body = await c.req.json()
    await c.env.DB.prepare(
      `UPDATE cours SET nom=?, code=?, sous_domaine_id=?, max_points=?, classe_id=?, enseignant_id=? WHERE id=?`
    ).bind(body.nom, body.code || '', body.sous_domaine_id, body.max_points || 10, body.classe_id, body.enseignant_id || null, id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

adminRoutes.delete('/cours/:id', async (c) => {
  try {
    const id = c.req.param('id')
    // Verifier s'il y a des notes liees
    const count = await c.env.DB.prepare('SELECT COUNT(*) as c FROM notes WHERE cours_id = ?').bind(id).first()
    if ((count as any)?.c > 0) return c.json({ success: false, message: 'Impossible: des notes sont liees a ce cours' }, 400)
    await c.env.DB.prepare('DELETE FROM cours WHERE id = ?').bind(id).run()
    return c.json({ success: true })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== DOMAINES & SOUS-DOMAINES =====================
adminRoutes.get('/domaines', async (c) => {
  try {
    const { results: domaines } = await c.env.DB.prepare('SELECT * FROM domaines ORDER BY ordre').all()
    const { results: sousDomaines } = await c.env.DB.prepare('SELECT * FROM sous_domaines ORDER BY domaine_id, ordre').all()
    return c.json({ success: true, domaines, sous_domaines: sousDomaines })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== SECTIONS =====================
adminRoutes.get('/sections', async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM sections ORDER BY nom').all()
    return c.json({ success: true, sections: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== PAIEMENTS (vue admin) =====================
adminRoutes.get('/paiements', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      `SELECT p.*, e.nom as eleve_nom, e.prenom as eleve_prenom, e.matricule,
       tf.nom as type_frais_nom, c.nom as classe_nom
       FROM paiements p JOIN eleves e ON p.eleve_id = e.id JOIN types_frais tf ON p.type_frais_id = tf.id
       LEFT JOIN classes c ON e.classe_id = c.id ORDER BY p.date_paiement DESC`
    ).all()
    return c.json({ success: true, paiements: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== TYPES DE FRAIS =====================
adminRoutes.get('/types-frais', async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM types_frais ORDER BY nom').all()
    return c.json({ success: true, types_frais: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== ANNEES SCOLAIRES =====================
adminRoutes.get('/annees-scolaires', async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM annees_scolaires ORDER BY libelle DESC').all()
    return c.json({ success: true, annees: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// ===================== PERIODES =====================
adminRoutes.get('/periodes', async (c) => {
  try {
    const { results } = await c.env.DB.prepare('SELECT * FROM periodes ORDER BY id').all()
    return c.json({ success: true, periodes: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})
