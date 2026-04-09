# EDAP ISP Gombe - Systeme de Gestion Scolaire

## Apercu du Projet
- **Nom**: EDAP ISP Gombe - Systeme de Gestion Scolaire Automatise
- **Objectif**: Automatiser la gestion scolaire (inscriptions, notes, bulletins, paiements) de l'Ecole d'Application EDAP - Institut Superieur Pedagogique de la Gombe
- **Stack**: Hono + TypeScript + Cloudflare D1 + TailwindCSS + CinetPay

## URLs
- **Application Live**: https://3000-itellja72ya61erzghews-a402f90a.sandbox.novita.ai
- **GitHub**: https://github.com/cpongo/Edap

## Fonctionnalites Implementees

### Module Administrateur
- Dashboard avec statistiques globales (eleves, enseignants, parents, paiements)
- Gestion des eleves (CRUD complet, filtrage par classe, recherche)
- Gestion des classes avec nombre d'eleves
- Gestion des enseignants et parents (ajout, liste)
- Vue des cours par domaine et sous-domaine
- Historique des paiements avec totaux
- Acces a la generation des bulletins

### Module Enseignant
- Dashboard personnalise
- Visualisation de ses classes
- Saisie des notes par cours, classe et periode (batch)
- Calcul automatique des moyennes

### Module Parent
- Dashboard avec liste de ses enfants
- Consultation des notes detaillees par periode
- Acces aux paiements en ligne (CinetPay)
- Telechargement/impression des bulletins

### Bulletin Scolaire
- Generation fidele au modele officiel RDC
- Structure: Domaines > Sous-domaines > Cours
- Colonnes: 1ere/2eme Periode, Examen, Total Semestre 1 & 2, Total General
- Calcul automatique des sous-totaux et totaux
- Export PDF via html2pdf.js
- Impression directe

### Paiement CinetPay
- Integration du SDK CinetPay Seamless
- Types de frais: Inscription, Minerval (3 trimestres), Examen, Bulletin
- Barre de progression pour chaque type de frais
- Historique des transactions
- Mode demo (simulation) si CinetPay non configure

## Architecture des Donnees

### Tables
- `roles` - Administrateur, Enseignant, Parent
- `utilisateurs` - Tous les comptes avec authentification
- `annees_scolaires` - Annees academiques
- `sections` - Options (Humanites Scientifiques, Secretariat, etc.)
- `classes` - Classes avec titulaire et section
- `eleves` - Profils eleves avec matricule
- `domaines` / `sous_domaines` - Structure du programme
- `cours` - Matieres avec max points et enseignant
- `periodes` - 7 periodes (4 TJ + 2 Examens + Repechage)
- `notes` - Notes individuelles par eleve/cours/periode
- `types_frais` / `paiements` - Frais et transactions CinetPay
- `bulletins` - Bulletins generes

### Stockage
- Cloudflare D1 (SQLite distribue)
- Mode local avec `--local` pour developpement

## Comptes Demo
| Role | Email | Mot de passe |
|------|-------|-------------|
| Admin | admin@edap-isp.cd | admin123 |
| Enseignant | prof.mukendi@edap-isp.cd | prof123 |
| Enseignant | prof.kabongo@edap-isp.cd | prof123 |
| Parent | parent.mbuyi@gmail.com | parent123 |
| Parent | parent.ngoy@gmail.com | parent123 |

## URIs Fonctionnels

### Pages
| Chemin | Description |
|--------|------------|
| `/` | Page d'accueil avec login |
| `/dashboard` | Tableau de bord (selon role) |
| `/bulletin` | Generateur de bulletins |
| `/bulletin?eleve=1` | Bulletin d'un eleve specifique |
| `/paiement` | Page de paiement |
| `/paiement?eleve=1` | Paiement pour un eleve specifique |

### API
| Methode | Chemin | Description |
|---------|--------|------------|
| POST | `/api/auth/login` | Connexion |
| GET | `/api/admin/stats` | Statistiques dashboard |
| GET/POST | `/api/admin/eleves` | CRUD Eleves |
| GET | `/api/admin/classes` | Liste classes |
| GET/POST | `/api/admin/utilisateurs` | CRUD Utilisateurs |
| GET | `/api/admin/cours` | Liste cours |
| GET | `/api/admin/paiements` | Historique paiements |
| GET | `/api/enseignant/mes-classes/:id` | Classes enseignant |
| GET | `/api/enseignant/mes-cours/:id` | Cours enseignant |
| POST | `/api/enseignant/notes` | Saisie notes (batch) |
| GET | `/api/parent/mes-enfants/:id` | Enfants du parent |
| GET | `/api/parent/notes-enfant/:id` | Notes d'un enfant |
| GET | `/api/bulletin/generer/:id` | Generer bulletin |
| POST | `/api/paiement/initier` | Initier paiement CinetPay |
| POST | `/api/paiement/callback` | Webhook CinetPay |

## Configuration CinetPay
Pour utiliser les vrais paiements, modifiez dans `public/static/paiement.js`:
```javascript
const CINETPAY_API_KEY = 'VOTRE_CLE_API';
const CINETPAY_SITE_ID = 'VOTRE_SITE_ID';
```

## Developpement Local
```bash
npm install
npm run build
npm run db:migrate:local
npm run db:seed
npm run dev:sandbox
```

## Deploiement
- **Plateforme**: Cloudflare Pages
- **Status**: En developpement sandbox
- **Derniere mise a jour**: 2026-04-09
