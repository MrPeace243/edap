-- =============================================
-- EDAP ISP GOMBE - Donnees initiales
-- =============================================

-- Roles
INSERT OR IGNORE INTO roles (id, nom, description) VALUES 
  (1, 'administrateur', 'Administrateur du systeme'),
  (2, 'enseignant', 'Enseignant'),
  (3, 'parent', 'Parent d''eleve');

-- Annee scolaire active
INSERT OR IGNORE INTO annees_scolaires (id, libelle, date_debut, date_fin, active) VALUES 
  (1, '2025-2026', '2025-09-01', '2026-06-30', 1);

-- Periodes
INSERT OR IGNORE INTO periodes (id, nom, type, semestre, annee_scolaire_id) VALUES
  (1, '1ere Periode', '1ere_periode', 1, 1),
  (2, '2eme Periode', '2eme_periode', 1, 1),
  (3, 'Examen 1er Semestre', 'examen_sem1', 1, 1),
  (4, '3eme Periode', '3eme_periode', 2, 1),
  (5, '4eme Periode', '4eme_periode', 2, 1),
  (6, 'Examen 2nd Semestre', 'examen_sem2', 2, 1),
  (7, 'Repechage', 'repechage', 2, 1);

-- Sections
INSERT OR IGNORE INTO sections (id, nom, description) VALUES
  (1, 'Humanites Scientifiques', 'Section des humanites scientifiques'),
  (2, 'Humanites Secretariat & Administration', 'Section secretariat et administration'),
  (3, 'Mecanique Generale', 'Section mecanique generale'),
  (4, 'Cycle Terminal Education de Base', 'CTBE - 7eme annee');

-- Admin par defaut (mot de passe: admin123 - hash simple pour demo)
INSERT OR IGNORE INTO utilisateurs (id, email, mot_de_passe, nom, prenom, telephone, role_id) VALUES 
  (1, 'admin@edap-isp.cd', 'admin123', 'ADMIN', 'Systeme', '+243000000000', 1);

-- Enseignants demo
INSERT OR IGNORE INTO utilisateurs (id, email, mot_de_passe, nom, prenom, telephone, role_id) VALUES 
  (2, 'prof.mukendi@edap-isp.cd', 'prof123', 'MUKENDI', 'Jean', '+243811111111', 2),
  (3, 'prof.kabongo@edap-isp.cd', 'prof123', 'KABONGO', 'Marie', '+243822222222', 2);

-- Parents demo
INSERT OR IGNORE INTO utilisateurs (id, email, mot_de_passe, nom, prenom, telephone, role_id) VALUES 
  (4, 'parent.mbuyi@gmail.com', 'parent123', 'MBUYI', 'Pierre', '+243833333333', 3),
  (5, 'parent.ngoy@gmail.com', 'parent123', 'NGOY', 'Alice', '+243844444444', 3);

-- Classes
INSERT OR IGNORE INTO classes (id, nom, niveau, section_id, annee_scolaire_id, titulaire_id) VALUES
  (1, '1ere Humanites Scientifiques', '1ere', 1, 1, 2),
  (2, '1ere Secretariat & Administration', '1ere', 2, 1, 3),
  (3, '7eme CTBE', '7eme', 4, 1, 2);

-- Domaines et sous-domaines pour Humanites Scientifiques
INSERT OR IGNORE INTO domaines (id, nom, ordre) VALUES
  (1, 'DOMAINE DES SCIENCES', 1),
  (2, 'DOMAINE DE LA LANGUE', 2),
  (3, 'DOMAINE DE L''UNIVERS SOCIAL ET ENVIRONNEMENTAL', 3),
  (4, 'DOMAINE DE DEVELOPPEMENT PERSONNEL', 4);

INSERT OR IGNORE INTO sous_domaines (id, nom, domaine_id, ordre) VALUES
  (1, 'Sous-domaine des mathematiques', 1, 1),
  (2, 'Sous-domaine des sciences de la vie de la terre', 1, 2),
  (3, 'Sous-domaine des sciences Physique, Technologie et TIC', 1, 3),
  (4, 'Domaine de la langue', 2, 1),
  (5, 'Univers social et environnemental', 3, 1),
  (6, 'Developpement personnel', 4, 1);

-- Cours pour 1ere Humanites Scientifiques
INSERT OR IGNORE INTO cours (id, nom, code, sous_domaine_id, max_points, classe_id, enseignant_id) VALUES
  -- Mathematiques
  (1, 'Algebre, Stat. Et Analy.', 'ALG', 1, 40, 1, 2),
  (2, 'Geom. Et Trig.', 'GEO', 1, 20, 1, 2),
  (3, 'Dessin scientifique', 'DES', 1, 10, 1, 2),
  -- SVT
  (4, 'Biologie generale', 'BIO', 2, 20, 1, 3),
  (5, 'Microbiologie', 'MIC', 2, 10, 1, 3),
  (6, 'Geologie', 'GEL', 2, 10, 1, 3),
  -- Physique, Tech, TIC
  (7, 'Chimie', 'CHI', 3, 30, 1, 2),
  (8, 'Physique', 'PHY', 3, 30, 1, 2),
  (9, 'Techn. d''info & com TIC', 'TIC', 3, 10, 1, 3),
  -- Langues
  (10, 'Anglais', 'ANG', 4, 30, 1, 3),
  (11, 'Francais', 'FRA', 4, 50, 1, 3),
  -- Univers social
  (12, 'Ed. Civique et Morale', 'ECM', 5, 20, 1, 2),
  (13, 'Geographie', 'GEG', 5, 20, 1, 2),
  (14, 'Histoire', 'HIS', 5, 20, 1, 3),
  (15, 'Education a la vie', 'EDV', 5, 10, 1, 3),
  (16, 'Sociologie Africaine', 'SOC', 5, 20, 1, 2),
  (17, 'Religion', 'REL', 5, 20, 1, 3),
  -- Dev personnel
  (18, 'Education physique', 'EPS', 6, 10, 1, 2);

-- Eleves demo
INSERT OR IGNORE INTO eleves (id, matricule, nom, postnom, prenom, sexe, date_naissance, lieu_naissance, classe_id, parent_id, numero_permanent) VALUES
  (1, 'EDAP-2025-001', 'TSHIMANGA', 'MUKENDI', 'David', 'M', '2008-03-15', 'Kinshasa', 1, 4, ''),
  (2, 'EDAP-2025-002', 'KALALA', 'NGOY', 'Grace', 'F', '2008-07-22', 'Kinshasa', 1, 5, ''),
  (3, 'EDAP-2025-003', 'KABAMBA', '', 'Patrick', 'M', '2007-12-10', 'Lubumbashi', 1, 4, ''),
  (4, 'EDAP-2025-004', 'MWAMBA', 'ILUNGA', 'Sarah', 'F', '2008-05-03', 'Kinshasa', 1, 5, '');

-- Types de frais
INSERT OR IGNORE INTO types_frais (id, nom, montant, devise, description, annee_scolaire_id, obligatoire) VALUES
  (1, 'Frais d''inscription', 140000, 'CDF', 'Frais d''inscription annuels', 1, 1),
  (2, 'Minerval 1er trimestre', 280000, 'CDF', 'Minerval premier trimestre', 1, 1),
  (3, 'Minerval 2eme trimestre', 280000, 'CDF', 'Minerval deuxieme trimestre', 1, 1),
  (4, 'Minerval 3eme trimestre', 280000, 'CDF', 'Minerval troisieme trimestre', 1, 1),
  (5, 'Frais d''examen', 84000, 'CDF', 'Frais d''examen de fin d''annee', 1, 1),
  (6, 'Frais de bulletin', 28000, 'CDF', 'Frais d''impression du bulletin', 1, 0);

-- Notes demo pour David TSHIMANGA (eleve 1) - 1ere periode
INSERT OR IGNORE INTO notes (eleve_id, cours_id, periode_id, note, saisie_par) VALUES
  (1, 1, 1, 32, 2), (1, 2, 1, 16, 2), (1, 3, 1, 8, 2),
  (1, 4, 1, 15, 3), (1, 5, 1, 7, 3), (1, 6, 1, 8, 3),
  (1, 7, 1, 22, 2), (1, 8, 1, 24, 2), (1, 9, 1, 8, 3),
  (1, 10, 1, 20, 3), (1, 11, 1, 38, 3),
  (1, 12, 1, 15, 2), (1, 13, 1, 16, 2), (1, 14, 1, 14, 3),
  (1, 15, 1, 7, 3), (1, 16, 1, 15, 2), (1, 17, 1, 16, 3),
  (1, 18, 1, 8, 2);

-- Notes 2eme periode
INSERT OR IGNORE INTO notes (eleve_id, cours_id, periode_id, note, saisie_par) VALUES
  (1, 1, 2, 35, 2), (1, 2, 2, 18, 2), (1, 3, 2, 9, 2),
  (1, 4, 2, 17, 3), (1, 5, 2, 8, 3), (1, 6, 2, 7, 3),
  (1, 7, 2, 25, 2), (1, 8, 2, 22, 2), (1, 9, 2, 7, 3),
  (1, 10, 2, 22, 3), (1, 11, 2, 40, 3),
  (1, 12, 2, 17, 2), (1, 13, 2, 15, 2), (1, 14, 2, 16, 3),
  (1, 15, 2, 8, 3), (1, 16, 2, 16, 2), (1, 17, 2, 17, 3),
  (1, 18, 2, 9, 2);

-- Examen 1er semestre
INSERT OR IGNORE INTO notes (eleve_id, cours_id, periode_id, note, saisie_par) VALUES
  (1, 1, 3, 34, 2), (1, 2, 3, 17, 2), (1, 3, 3, 8, 2),
  (1, 4, 3, 16, 3), (1, 5, 3, 8, 3), (1, 6, 3, 7, 3),
  (1, 7, 3, 23, 2), (1, 8, 3, 26, 2), (1, 9, 3, 8, 3),
  (1, 10, 3, 24, 3), (1, 11, 3, 42, 3),
  (1, 12, 3, 16, 2), (1, 13, 3, 17, 2), (1, 14, 3, 15, 3),
  (1, 15, 3, 8, 3), (1, 16, 3, 17, 2), (1, 17, 3, 18, 3),
  (1, 18, 3, 9, 2);

-- Paiement demo
INSERT OR IGNORE INTO paiements (eleve_id, type_frais_id, montant, devise, mode_paiement, reference_transaction, statut) VALUES
  (1, 1, 140000, 'CDF', 'cinetpay', 'CP-2025-0001', 'paye'),
  (1, 2, 280000, 'CDF', 'cinetpay', 'CP-2025-0002', 'paye'),
  (2, 1, 140000, 'CDF', 'cinetpay', 'CP-2025-0003', 'paye');
