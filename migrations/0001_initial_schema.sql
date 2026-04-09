-- =============================================
-- EDAP ISP GOMBE - Schema de base de donnees
-- =============================================

-- Table des roles
CREATE TABLE IF NOT EXISTS roles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL UNIQUE,
  description TEXT
);

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS utilisateurs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  mot_de_passe TEXT NOT NULL,
  nom TEXT NOT NULL,
  prenom TEXT NOT NULL,
  telephone TEXT,
  role_id INTEGER NOT NULL,
  actif INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- Table des annees scolaires
CREATE TABLE IF NOT EXISTS annees_scolaires (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  libelle TEXT NOT NULL UNIQUE,
  date_debut DATE NOT NULL,
  date_fin DATE NOT NULL,
  active INTEGER DEFAULT 0
);

-- Table des sections/options
CREATE TABLE IF NOT EXISTS sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  description TEXT
);

-- Table des classes
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  niveau TEXT NOT NULL,
  section_id INTEGER,
  annee_scolaire_id INTEGER NOT NULL,
  titulaire_id INTEGER,
  capacite INTEGER DEFAULT 50,
  FOREIGN KEY (section_id) REFERENCES sections(id),
  FOREIGN KEY (annee_scolaire_id) REFERENCES annees_scolaires(id),
  FOREIGN KEY (titulaire_id) REFERENCES utilisateurs(id)
);

-- Table des eleves
CREATE TABLE IF NOT EXISTS eleves (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  matricule TEXT UNIQUE NOT NULL,
  nom TEXT NOT NULL,
  postnom TEXT,
  prenom TEXT NOT NULL,
  sexe TEXT NOT NULL CHECK(sexe IN ('M', 'F')),
  date_naissance DATE NOT NULL,
  lieu_naissance TEXT,
  adresse TEXT,
  classe_id INTEGER,
  parent_id INTEGER,
  numero_permanent TEXT,
  photo_url TEXT,
  actif INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (classe_id) REFERENCES classes(id),
  FOREIGN KEY (parent_id) REFERENCES utilisateurs(id)
);

-- Table des domaines (groupes de matieres)
CREATE TABLE IF NOT EXISTS domaines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  ordre INTEGER DEFAULT 0
);

-- Table des sous-domaines
CREATE TABLE IF NOT EXISTS sous_domaines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  domaine_id INTEGER NOT NULL,
  ordre INTEGER DEFAULT 0,
  FOREIGN KEY (domaine_id) REFERENCES domaines(id)
);

-- Table des cours/matieres
CREATE TABLE IF NOT EXISTS cours (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  code TEXT,
  sous_domaine_id INTEGER NOT NULL,
  max_points INTEGER NOT NULL DEFAULT 10,
  coefficient INTEGER DEFAULT 1,
  classe_id INTEGER NOT NULL,
  enseignant_id INTEGER,
  FOREIGN KEY (sous_domaine_id) REFERENCES sous_domaines(id),
  FOREIGN KEY (classe_id) REFERENCES classes(id),
  FOREIGN KEY (enseignant_id) REFERENCES utilisateurs(id)
);

-- Table des periodes (semestres)
CREATE TABLE IF NOT EXISTS periodes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('1ere_periode', '2eme_periode', 'examen_sem1', '3eme_periode', '4eme_periode', 'examen_sem2', 'repechage')),
  semestre INTEGER NOT NULL CHECK(semestre IN (1, 2)),
  annee_scolaire_id INTEGER NOT NULL,
  date_debut DATE,
  date_fin DATE,
  FOREIGN KEY (annee_scolaire_id) REFERENCES annees_scolaires(id)
);

-- Table des notes
CREATE TABLE IF NOT EXISTS notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  eleve_id INTEGER NOT NULL,
  cours_id INTEGER NOT NULL,
  periode_id INTEGER NOT NULL,
  note REAL,
  observation TEXT,
  saisie_par INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(eleve_id, cours_id, periode_id),
  FOREIGN KEY (eleve_id) REFERENCES eleves(id),
  FOREIGN KEY (cours_id) REFERENCES cours(id),
  FOREIGN KEY (periode_id) REFERENCES periodes(id),
  FOREIGN KEY (saisie_par) REFERENCES utilisateurs(id)
);

-- Table des types de frais
CREATE TABLE IF NOT EXISTS types_frais (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL,
  montant REAL NOT NULL,
  devise TEXT DEFAULT 'USD',
  description TEXT,
  annee_scolaire_id INTEGER NOT NULL,
  obligatoire INTEGER DEFAULT 1,
  FOREIGN KEY (annee_scolaire_id) REFERENCES annees_scolaires(id)
);

-- Table des paiements
CREATE TABLE IF NOT EXISTS paiements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  eleve_id INTEGER NOT NULL,
  type_frais_id INTEGER NOT NULL,
  montant REAL NOT NULL,
  devise TEXT DEFAULT 'USD',
  mode_paiement TEXT DEFAULT 'cinetpay',
  reference_transaction TEXT,
  statut TEXT DEFAULT 'en_attente' CHECK(statut IN ('en_attente', 'paye', 'echoue', 'rembourse')),
  date_paiement DATETIME DEFAULT CURRENT_TIMESTAMP,
  commentaire TEXT,
  FOREIGN KEY (eleve_id) REFERENCES eleves(id),
  FOREIGN KEY (type_frais_id) REFERENCES types_frais(id)
);

-- Table des bulletins generes
CREATE TABLE IF NOT EXISTS bulletins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  eleve_id INTEGER NOT NULL,
  annee_scolaire_id INTEGER NOT NULL,
  total_premier_semestre REAL,
  total_second_semestre REAL,
  total_general REAL,
  pourcentage REAL,
  place INTEGER,
  nombre_eleves INTEGER,
  decision TEXT,
  application TEXT,
  conduite TEXT,
  genere_le DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (eleve_id) REFERENCES eleves(id),
  FOREIGN KEY (annee_scolaire_id) REFERENCES annees_scolaires(id)
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_eleves_classe ON eleves(classe_id);
CREATE INDEX IF NOT EXISTS idx_eleves_parent ON eleves(parent_id);
CREATE INDEX IF NOT EXISTS idx_notes_eleve ON notes(eleve_id);
CREATE INDEX IF NOT EXISTS idx_notes_cours ON notes(cours_id);
CREATE INDEX IF NOT EXISTS idx_notes_periode ON notes(periode_id);
CREATE INDEX IF NOT EXISTS idx_paiements_eleve ON paiements(eleve_id);
CREATE INDEX IF NOT EXISTS idx_cours_classe ON cours(classe_id);
CREATE INDEX IF NOT EXISTS idx_utilisateurs_role ON utilisateurs(role_id);
CREATE INDEX IF NOT EXISTS idx_utilisateurs_email ON utilisateurs(email);
