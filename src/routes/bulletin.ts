import { Hono } from 'hono'

type Bindings = { DB: D1Database }

export const bulletinRoutes = new Hono<{ Bindings: Bindings }>()

// Generer les donnees du bulletin pour un eleve
bulletinRoutes.get('/generer/:eleveId', async (c) => {
  try {
    const eleveId = c.req.param('eleveId')
    
    // Info eleve
    const eleve = await c.env.DB.prepare(
      `SELECT e.*, c.nom as classe_nom, c.niveau, s.nom as section_nom, a.libelle as annee_scolaire
       FROM eleves e 
       JOIN classes c ON e.classe_id = c.id 
       LEFT JOIN sections s ON c.section_id = s.id
       LEFT JOIN annees_scolaires a ON c.annee_scolaire_id = a.id
       WHERE e.id = ?`
    ).bind(eleveId).first()
    
    if (!eleve) return c.json({ success: false, message: 'Eleve non trouve' }, 404)
    
    // Cours de la classe avec domaines
    const { results: cours } = await c.env.DB.prepare(
      `SELECT co.id, co.nom, co.max_points, co.code,
       sd.id as sd_id, sd.nom as sous_domaine_nom, sd.ordre as sd_ordre,
       d.id as domaine_id, d.nom as domaine_nom, d.ordre as domaine_ordre
       FROM cours co
       JOIN sous_domaines sd ON co.sous_domaine_id = sd.id
       JOIN domaines d ON sd.domaine_id = d.id
       WHERE co.classe_id = ?
       ORDER BY d.ordre, sd.ordre, co.nom`
    ).bind((eleve as any).classe_id).all()
    
    // Toutes les notes de l'eleve
    const { results: notes } = await c.env.DB.prepare(
      `SELECT n.cours_id, n.periode_id, n.note, p.type as periode_type, p.semestre, p.nom as periode_nom
       FROM notes n JOIN periodes p ON n.periode_id = p.id
       WHERE n.eleve_id = ?`
    ).bind(eleveId).all()
    
    // Structure des notes par cours et periode
    const notesMap: any = {}
    for (const n of notes as any[]) {
      if (!notesMap[n.cours_id]) notesMap[n.cours_id] = {}
      notesMap[n.cours_id][n.periode_type] = n.note
    }
    
    // Construire les lignes du bulletin par domaine -> sous-domaine -> cours
    const domaines: any[] = []
    let currentDomaine: any = null
    let currentSousDomaine: any = null
    
    let maxGeneraux = 0
    
    for (const co of cours as any[]) {
      if (!currentDomaine || currentDomaine.id !== co.domaine_id) {
        currentDomaine = { id: co.domaine_id, nom: co.domaine_nom, sous_domaines: [] }
        domaines.push(currentDomaine)
        currentSousDomaine = null
      }
      if (!currentSousDomaine || currentSousDomaine.id !== co.sd_id) {
        currentSousDomaine = { id: co.sd_id, nom: co.sous_domaine_nom, cours: [] }
        currentDomaine.sous_domaines.push(currentSousDomaine)
      }
      
      const notesC = notesMap[co.id] || {}
      const p1 = notesC['1ere_periode'] ?? null
      const p2 = notesC['2eme_periode'] ?? null
      const examS1 = notesC['examen_sem1'] ?? null
      const p3 = notesC['3eme_periode'] ?? null
      const p4 = notesC['4eme_periode'] ?? null
      const examS2 = notesC['examen_sem2'] ?? null
      const repechage = notesC['repechage'] ?? null
      
      // Calcul travaux journaliers et totaux semestres
      const tjS1 = (p1 !== null && p2 !== null) ? p1 + p2 : (p1 !== null ? p1 : (p2 !== null ? p2 : null))
      const totS1 = (tjS1 !== null && examS1 !== null) ? tjS1 + examS1 : null
      
      const tjS2 = (p3 !== null && p4 !== null) ? p3 + p4 : (p3 !== null ? p3 : (p4 !== null ? p4 : null))
      const totS2 = (tjS2 !== null && examS2 !== null) ? tjS2 + examS2 : null
      
      const tg = (totS1 !== null && totS2 !== null) ? totS1 + totS2 : null
      
      maxGeneraux += co.max_points * 2 // sem1 max + sem2 max = total max for TG
      
      currentSousDomaine.cours.push({
        id: co.id,
        nom: co.nom,
        max: co.max_points,
        p1, p2, examS1, totS1,
        p3, p4, examS2, totS2,
        tg,
        maxTotS1: co.max_points * 2, // TJ(max) + Exam(max)
        maxTotS2: co.max_points * 2,
        maxTG: co.max_points * 4, // totS1 max + totS2 max
        repechage
      })
    }
    
    // Calculer les sous-totaux par sous-domaine
    for (const dom of domaines) {
      for (const sd of dom.sous_domaines) {
        sd.sousTotal = {
          max: sd.cours.reduce((s: number, c: any) => s + c.max, 0),
          p1: sd.cours.reduce((s: number, c: any) => s + (c.p1 || 0), 0),
          p2: sd.cours.reduce((s: number, c: any) => s + (c.p2 || 0), 0),
          examS1: sd.cours.reduce((s: number, c: any) => s + (c.examS1 || 0), 0),
          totS1: sd.cours.reduce((s: number, c: any) => s + (c.totS1 || 0), 0),
          p3: sd.cours.reduce((s: number, c: any) => s + (c.p3 || 0), 0),
          p4: sd.cours.reduce((s: number, c: any) => s + (c.p4 || 0), 0),
          examS2: sd.cours.reduce((s: number, c: any) => s + (c.examS2 || 0), 0),
          totS2: sd.cours.reduce((s: number, c: any) => s + (c.totS2 || 0), 0),
          tg: sd.cours.reduce((s: number, c: any) => s + (c.tg || 0), 0),
        }
      }
    }
    
    // Totaux generaux
    let totalP1=0, totalP2=0, totalExamS1=0, totalTotS1=0
    let totalP3=0, totalP4=0, totalExamS2=0, totalTotS2=0, totalTG=0
    let totalMax = 0
    
    for (const dom of domaines) {
      for (const sd of dom.sous_domaines) {
        totalP1 += sd.sousTotal.p1
        totalP2 += sd.sousTotal.p2
        totalExamS1 += sd.sousTotal.examS1
        totalTotS1 += sd.sousTotal.totS1
        totalP3 += sd.sousTotal.p3
        totalP4 += sd.sousTotal.p4
        totalExamS2 += sd.sousTotal.examS2
        totalTotS2 += sd.sousTotal.totS2
        totalTG += sd.sousTotal.tg
        totalMax += sd.sousTotal.max
      }
    }
    
    const maxTotSemestre = totalMax * 2
    const maxTG = totalMax * 4
    const pourcentage = maxTG > 0 ? ((totalTG / maxTG) * 100).toFixed(1) : '0'

    // Classement (nombre d'eleves dans la classe + rang)
    const { results: classeEleves } = await c.env.DB.prepare(
      'SELECT id FROM eleves WHERE classe_id = ? AND actif = 1'
    ).bind((eleve as any).classe_id).all()
    
    return c.json({
      success: true,
      bulletin: {
        eleve,
        domaines,
        totaux: {
          max: totalMax,
          p1: totalP1, p2: totalP2, examS1: totalExamS1, totS1: totalTotS1,
          p3: totalP3, p4: totalP4, examS2: totalExamS2, totS2: totalTotS2,
          tg: totalTG,
          maxTotSemestre,
          maxTG,
          pourcentage
        },
        nb_eleves: classeEleves.length
      }
    })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})

// Liste des eleves pour generer des bulletins
bulletinRoutes.get('/eleves', async (c) => {
  try {
    const classeId = c.req.query('classe_id')
    let query = `SELECT e.id, e.matricule, e.nom, e.postnom, e.prenom, e.sexe, c.nom as classe_nom 
                 FROM eleves e JOIN classes c ON e.classe_id = c.id WHERE e.actif = 1`
    if (classeId) query += ` AND e.classe_id = ${classeId}`
    query += ' ORDER BY e.nom, e.prenom'
    
    const { results } = await c.env.DB.prepare(query).all()
    return c.json({ success: true, eleves: results })
  } catch (err: any) {
    return c.json({ success: false, message: err.message }, 500)
  }
})
