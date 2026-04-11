# EDAP ISP Gombe - Systeme de Gestion Scolaire

## Apercu du Projet
- **Nom**: EDAP ISP Gombe
- **Objectif**: Plateforme numerique pour la gestion des inscriptions, paiements, notes et bulletins de l'Ecole d'Application EDAP - ISP Gombe (RDC)
- **Stack**: Hono + TypeScript + Cloudflare Pages + D1 Database + TailwindCSS

## Fonctionnalites Implementees

### Page d'accueil
- Presentation de l'ecole avec hero section, fonctionnalites, statistiques
- **Inscription publique** : formulaire d'inscription d'un eleve avec creation automatique d'un compte parent (email + mot de passe genere par defaut)
- **Connexion** : modal de login avec redirection vers le dashboard selon le role

### Administrateur
- **Tableau de bord** : statistiques globales (eleves, enseignants, parents, classes, paiements)
- **CRUD Eleves** : ajouter, modifier, supprimer (soft delete) un eleve, filtre par classe, recherche
- **CRUD Enseignants** : ajouter, modifier, desactiver/reactiver un enseignant
- **CRUD Parents** : ajouter, modifier, desactiver/reactiver un parent
- **CRUD Classes** : ajouter, modifier, supprimer une classe (protection si eleves inscrits)
- **CRUD Cours** : ajouter, modifier, supprimer un cours (protection si notes associees)
- **Paiements** : vue d'ensemble des transactions (total encaisse, en attente)
- **Bulletins** : acces au generateur de bulletins
- **Saisie des notes** : acces a l'interface de saisie des notes (comme enseignant)

### Enseignant
- **Mes Classes** : liste des classes assignees
- **Saisie des Notes** : selection classe/cours/periode, saisie batch des notes, sauvegarde
- **Bulletins** : consultation des bulletins

### Parent
- **Mes Enfants** : liste des enfants inscrits
- **Notes** : consultation des notes par domaine/cours/periode
- **Paiements** : lien vers le paiement CinetPay pour chaque enfant
- **Bulletins** : telechargement PDF des bulletins

### Bulletin Scolaire
- Format officiel RDC (MINEPST)
- En-tete officiel (Republique Democratique du Congo)
- Tableau des notes par domaine/sous-domaine/cours
- Semestre 1 (1ere P, 2eme P, Exam) et Semestre 2 (3eme P, 4eme P, Exam)
- Totaux, pourcentages, decision (passe/double)
- Telechargement PDF (html2pdf)
- Impression directe

### Paiements
- Integration CinetPay (mode seamless)
- Suivi des frais par type (inscription, minerval, examen, bulletin)
- Barres de progression par type de frais
- Historique des transactions
- Mode demo avec simulation de paiement

## URLs et Endpoints

### Pages
| URL | Description |
|-----|-------------|
| `/` | Page d'accueil avec inscription et connexion |
| `/dashboard` | Tableau de bord (admin/enseignant/parent) |
| `/bulletin` | Generateur de bulletins PDF |
| `/paiement` | Paiement des frais scolaires |

### API - Authentification
| Methode | URL | Description |
|---------|-----|-------------|
| POST | `/api/auth/login` | Connexion (email + mot_de_passe) |
| POST | `/api/auth/verify` | Verification du token |
| POST | `/api/auth/inscription` | Inscription publique (eleve + parent auto) |
| GET | `/api/auth/classes-disponibles` | Classes pour l'inscription |

### API - Admin
| Methode | URL | Description |
|---------|-----|-------------|
| GET | `/api/admin/stats` | Statistiques globales |
| GET/POST | `/api/admin/eleves` | Liste / Ajouter eleve |
| GET/PUT/DELETE | `/api/admin/eleves/:id` | Detail / Modifier / Supprimer eleve |
| GET/POST | `/api/admin/utilisateurs` | Liste / Ajouter utilisateur (?role_id=) |
| GET/PUT/DELETE | `/api/admin/utilisateurs/:id` | Detail / Modifier / Supprimer utilisateur |
| PUT | `/api/admin/utilisateurs/:id/reactiver` | Reactiver un utilisateur |
| GET/POST | `/api/admin/classes` | Liste / Ajouter classe |
| PUT/DELETE | `/api/admin/classes/:id` | Modifier / Supprimer classe |
| GET/POST | `/api/admin/cours` | Liste / Ajouter cours (?classe_id=) |
| PUT/DELETE | `/api/admin/cours/:id` | Modifier / Supprimer cours |
| GET | `/api/admin/domaines` | Domaines et sous-domaines |
| GET | `/api/admin/sections` | Sections |
| GET | `/api/admin/paiements` | Paiements admin |
| GET | `/api/admin/types-frais` | Types de frais |
| GET | `/api/admin/annees-scolaires` | Annees scolaires |
| GET | `/api/admin/periodes` | Periodes |

### API - Enseignant
| Methode | URL | Description |
|---------|-----|-------------|
| GET | `/api/enseignant/mes-classes/:enseignantId` | Mes classes |
| GET | `/api/enseignant/mes-cours/:enseignantId` | Mes cours (?classe_id=) |
| GET | `/api/enseignant/eleves-classe/:classeId` | Eleves d'une classe |
| GET | `/api/enseignant/notes/:coursId/:periodeId` | Notes existantes |
| POST | `/api/enseignant/notes` | Saisie batch de notes |
| GET | `/api/enseignant/periodes` | Periodes |

### API - Parent
| Methode | URL | Description |
|---------|-----|-------------|
| GET | `/api/parent/mes-enfants/:parentId` | Mes enfants |
| GET | `/api/parent/notes-enfant/:eleveId` | Notes d'un enfant |
| GET | `/api/parent/paiements/:eleveId` | Paiements d'un enfant |

### API - Bulletin
| Methode | URL | Description |
|---------|-----|-------------|
| GET | `/api/bulletin/generer/:eleveId` | Generer le bulletin |
| GET | `/api/bulletin/eleves` | Liste des eleves (?classe_id=) |

### API - Paiement
| Methode | URL | Description |
|---------|-----|-------------|
| GET | `/api/paiement/types-frais` | Types de frais |
| GET | `/api/paiement/eleve/:eleveId` | Frais d'un eleve |
| POST | `/api/paiement/initier` | Initier un paiement |
| POST | `/api/paiement/callback` | Webhook CinetPay |
| POST | `/api/paiement/confirmer/:transactionId` | Confirmer manuellement |

## Architecture des Donnees

### Modele de donnees
- **roles** : administrateur, enseignant, parent
- **utilisateurs** : email, mot_de_passe, nom, prenom, telephone, role_id, actif
- **annees_scolaires** : libelle, date_debut, date_fin, active
- **sections** : Humanites Scientifiques, Secretariat, Mecanique, CTBE
- **classes** : nom, niveau, section_id, annee_scolaire_id, titulaire_id, capacite
- **eleves** : matricule, nom, postnom, prenom, sexe, date_naissance, classe_id, parent_id
- **domaines** : Sciences, Langue, Univers Social, Dev Personnel
- **sous_domaines** : Maths, SVT, Physique-TIC, Langues, etc.
- **cours** : nom, code, sous_domaine_id, max_points, classe_id, enseignant_id
- **periodes** : 1ere P, 2eme P, Exam S1, 3eme P, 4eme P, Exam S2, Repechage
- **notes** : eleve_id, cours_id, periode_id, note, observation
- **types_frais** : inscription, minerval, examen, bulletin
- **paiements** : eleve_id, type_frais_id, montant, reference_transaction, statut
- **bulletins** : eleve_id, totaux, pourcentage, decision

### Stockage
- **Cloudflare D1** : base SQLite distribuee

## Comptes Demo
| Role | Email | Mot de passe |
|------|-------|-------------|
| Admin | admin@edap-isp.cd | admin123 |
| Enseignant | prof.mukendi@edap-isp.cd | prof123 |
| Parent | parent.mbuyi@gmail.com | parent123 |

## Guide d'Utilisation

1. **Inscription d'un eleve** : Cliquer sur "Inscription" sur la page d'accueil, remplir le formulaire (infos eleve + infos parent/tuteur). Un compte parent est cree automatiquement.
2. **Connexion** : Utiliser l'email et le mot de passe pour se connecter.
3. **Admin** : Gerer les eleves, enseignants, parents, classes et cours via le dashboard.
4. **Enseignant** : Saisir les notes par classe/cours/periode.
5. **Parent** : Consulter les notes, telecharger les bulletins, payer les frais scolaires.

## Deploiement
- **Plateforme** : Cloudflare Pages
- **GitHub** : https://github.com/cpongo/Edap
- **Tech Stack** : Hono + TypeScript + Cloudflare D1 + TailwindCSS (CDN)
- **Statut** : En developpement actif

## Extensions Futures
- Application Android
- Tableau de bord BI
- Analyse de performance par IA
- Integration avec d'autres systemes educatifs
- Notifications email automatiques
