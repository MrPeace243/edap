import { Hono } from 'hono'

type Bindings = { DB: D1Database }

export const authRoutes = new Hono<{ Bindings: Bindings }>()

// Login
authRoutes.post('/login', async (c) => {
  const { email, mot_de_passe } = await c.req.json()
  try {
    const user = await c.env.DB.prepare(
      `SELECT u.id, u.email, u.nom, u.prenom, u.telephone, r.nom as role 
       FROM utilisateurs u JOIN roles r ON u.role_id = r.id 
       WHERE u.email = ? AND u.mot_de_passe = ? AND u.actif = 1`
    ).bind(email, mot_de_passe).first()
    if (!user) return c.json({ success: false, message: 'Email ou mot de passe incorrect' }, 401)
    const token = btoa(`${user.id}:${user.email}:${Date.now()}`)
    return c.json({ success: true, token, user: { id: user.id, email: user.email, nom: user.nom, prenom: user.prenom, telephone: user.telephone, role: user.role } })
  } catch (err: any) {
    return c.json({ success: false, message: 'Erreur serveur: ' + err.message }, 500)
  }
})

// Verify token
authRoutes.post('/verify', async (c) => {
  const { token } = await c.req.json()
  try {
    const decoded = atob(token)
    const [userId] = decoded.split(':')
    const user = await c.env.DB.prepare(
      `SELECT u.id, u.email, u.nom, u.prenom, r.nom as role FROM utilisateurs u JOIN roles r ON u.role_id = r.id WHERE u.id = ?`
    ).bind(userId).first()
    if (!user) return c.json({ success: false }, 401)
    return c.json({ success: true, user })
  } catch {
    return c.json({ success: false }, 401)
  }
})

// ===================== INSCRIPTION PUBLIQUE =====================
// Cree un eleve + un compte parent automatique avec mot de passe genere
authRoutes.post('/inscription', async (c) => {
  try {
    const body = await c.req.json()

    // Validation
    if (!body.eleve_nom || !body.eleve_prenom || !body.eleve_sexe || !body.eleve_date_naissance || !body.classe_id) {
      return c.json({ success: false, message: 'Tous les champs obligatoires de l\'eleve doivent etre remplis' }, 400)
    }
    if (!body.parent_nom || !body.parent_prenom || !body.parent_email) {
      return c.json({ success: false, message: 'Les informations du parent/tuteur sont obligatoires' }, 400)
    }

    // Generer un mot de passe par defaut : prenom en minuscule + annee
    const annee = new Date().getFullYear()
    const motDePasseParent = body.parent_prenom.toLowerCase().replace(/\s/g, '') + annee

    // Verifier si un parent avec cet email existe deja
    let parentId: number
    const existingParent = await c.env.DB.prepare(
      'SELECT id FROM utilisateurs WHERE email = ?'
    ).bind(body.parent_email).first()

    if (existingParent) {
      parentId = (existingParent as any).id
    } else {
      // Creer le compte parent
      const parentResult = await c.env.DB.prepare(
        `INSERT INTO utilisateurs (email, mot_de_passe, nom, prenom, telephone, role_id) VALUES (?, ?, ?, ?, ?, 3)`
      ).bind(body.parent_email, motDePasseParent, body.parent_nom, body.parent_prenom, body.parent_telephone || '').run()
      parentId = parentResult.meta.last_row_id as number
    }

    // Generer le matricule
    const matricule = `EDAP-${annee}-${String(Date.now()).slice(-4)}`

    // Creer l'eleve
    const eleveResult = await c.env.DB.prepare(
      `INSERT INTO eleves (matricule, nom, postnom, prenom, sexe, date_naissance, lieu_naissance, adresse, classe_id, parent_id) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      matricule,
      body.eleve_nom,
      body.eleve_postnom || '',
      body.eleve_prenom,
      body.eleve_sexe,
      body.eleve_date_naissance,
      body.eleve_lieu_naissance || '',
      body.eleve_adresse || '',
      body.classe_id,
      parentId
    ).run()

    return c.json({
      success: true,
      message: 'Inscription reussie !',
      matricule,
      eleve_id: eleveResult.meta.last_row_id,
      parent_compte: {
        email: body.parent_email,
        mot_de_passe: existingParent ? '(compte existant - mot de passe inchange)' : motDePasseParent,
        nouveau_compte: !existingParent
      }
    })
  } catch (err: any) {
    return c.json({ success: false, message: 'Erreur: ' + err.message }, 500)
  }
})

// Classes disponibles pour l'inscription publique
authRoutes.get('/classes-disponibles', async (c) => {
  try {
    const { results } = await c.env.DB.prepare(
      `SELECT c.id, c.nom, c.niveau, s.nom as section_nom 
       FROM classes c LEFT JOIN sections s ON c.section_id = s.id 
       JOIN annees_scolaires a ON c.annee_scolaire_id = a.id WHERE a.active = 1 ORDER BY c.nom`
    ).all()
    return c.json({ success: true, classes: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})
