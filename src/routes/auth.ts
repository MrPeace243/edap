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
    
    if (!user) {
      return c.json({ success: false, message: 'Email ou mot de passe incorrect' }, 401)
    }

    // Token simple (en production: utiliser JWT)
    const token = btoa(`${user.id}:${user.email}:${Date.now()}`)
    
    return c.json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        nom: user.nom,
        prenom: user.prenom,
        telephone: user.telephone,
        role: user.role
      }
    })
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
      `SELECT u.id, u.email, u.nom, u.prenom, r.nom as role 
       FROM utilisateurs u JOIN roles r ON u.role_id = r.id WHERE u.id = ?`
    ).bind(userId).first()
    
    if (!user) return c.json({ success: false }, 401)
    return c.json({ success: true, user })
  } catch {
    return c.json({ success: false }, 401)
  }
})
