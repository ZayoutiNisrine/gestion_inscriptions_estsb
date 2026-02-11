-- ========================================
-- Création de la base de données ESTSB
-- ========================================
DROP DATABASE IF EXISTS est_gestion_inscription;
CREATE DATABASE est_gestion_inscription CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE est_gestion_inscription;

-- ========================================
-- Table des utilisateurs
-- ========================================
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin','etudiant') DEFAULT 'etudiant',
    is_active BOOLEAN DEFAULT TRUE,
    last_login DATETIME,
    reset_password_token VARCHAR(255),
    reset_password_expires DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email(email),
    INDEX idx_role(role),
    INDEX idx_active(is_active)
);

-- ========================================
-- Table des étudiants
-- ========================================
CREATE TABLE etudiants (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT UNIQUE NOT NULL,
    cne VARCHAR(20) UNIQUE NOT NULL,
    cin VARCHAR(20) UNIQUE NOT NULL,
    nom VARCHAR(50) NOT NULL,
    prenom VARCHAR(50) NOT NULL,
    date_naissance DATE NOT NULL,
    lieu_naissance VARCHAR(100),
    adresse TEXT,
    telephone VARCHAR(20),
    genre ENUM('M','F') DEFAULT 'M',
    nationalite VARCHAR(50) DEFAULT 'Marocaine',
    situation_familiale ENUM('célibataire','marié(e)','divorcé(e)','veuf(ve)') DEFAULT 'célibataire',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_cne(cne),
    INDEX idx_cin(cin),
    INDEX idx_nom(nom),
    INDEX idx_prenom(prenom)
);

-- ========================================
-- Table des filières
-- ========================================
CREATE TABLE filieres (
    id INT PRIMARY KEY AUTO_INCREMENT,
    code VARCHAR(10) UNIQUE NOT NULL,
    nom VARCHAR(100) NOT NULL,
    description TEXT,
    niveau ENUM('DUT','Bachelor') NOT NULL,
    duree INT DEFAULT 2,
    capacite INT DEFAULT 100,
    cout_inscription DECIMAL(10,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_code(code),
    INDEX idx_nom(nom),
    INDEX idx_active(is_active)
);

-- ========================================
-- Table des inscriptions
-- ========================================
CREATE TABLE inscriptions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    etudiant_id INT NOT NULL,
    filiere_id INT NOT NULL,
    annee_universitaire VARCHAR(9) NOT NULL,
    type_inscription ENUM('nouveau','reinscription') NOT NULL,
    statut ENUM('en_attente','accepte','refuse','annule') DEFAULT 'en_attente',
    date_inscription DATE DEFAULT (CURRENT_DATE),
    montant DECIMAL(10,2) DEFAULT 0.00,
    paiement_effectue BOOLEAN DEFAULT FALSE,
    date_paiement DATE,
    mode_paiement ENUM('especes','cheque','virement','carte') DEFAULT 'especes',
    remarques TEXT,
    date_validation DATETIME,
    valide_par INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (etudiant_id) REFERENCES etudiants(id) ON DELETE CASCADE,
    FOREIGN KEY (filiere_id) REFERENCES filieres(id),
    FOREIGN KEY (valide_par) REFERENCES users(id),
    UNIQUE KEY unique_etudiant_annee(etudiant_id, annee_universitaire),
    INDEX idx_etudiant(etudiant_id),
    INDEX idx_filiere(filiere_id),
    INDEX idx_annee(annee_universitaire),
    INDEX idx_statut(statut),
    INDEX idx_type(type_inscription),
    INDEX idx_date_inscription(date_inscription)
);

-- ========================================
-- Table des documents
-- ========================================
CREATE TABLE documents (
    id INT PRIMARY KEY AUTO_INCREMENT,
    inscription_id INT NOT NULL,
    type_document ENUM('cin','bac','releve','photo','autre') NOT NULL,
    nom_fichier VARCHAR(255) NOT NULL,
    chemin_fichier VARCHAR(500) NOT NULL,
    taille_fichier INT,
    statut ENUM('en_attente','valide','invalide') DEFAULT 'en_attente',
    remarques TEXT,
    date_validation DATETIME,
    valide_par INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (inscription_id) REFERENCES inscriptions(id) ON DELETE CASCADE,
    FOREIGN KEY (valide_par) REFERENCES users(id),
    INDEX idx_inscription(inscription_id),
    INDEX idx_type(type_document),
    INDEX idx_statut(statut)
);

-- ========================================
-- Triggers
-- ========================================
DELIMITER $$

-- Trigger : date de paiement automatique
CREATE TRIGGER before_inscription_paiement_update
BEFORE UPDATE ON inscriptions
FOR EACH ROW
BEGIN
    IF NEW.paiement_effectue = TRUE AND OLD.paiement_effectue = FALSE THEN
        SET NEW.date_paiement = CURDATE();
    END IF;
END$$

-- Trigger : valider automatiquement documents quand inscription acceptée
CREATE TRIGGER after_inscription_accepte
AFTER UPDATE ON inscriptions
FOR EACH ROW
BEGIN
    IF NEW.statut = 'accepte' AND OLD.statut != 'accepte' THEN
        UPDATE documents 
        SET statut = 'valide',
            date_validation = NOW(),
            valide_par = NEW.valide_par
        WHERE inscription_id = NEW.id;
    END IF;
END$$

DELIMITER ;

-- ========================================
-- Fonction pour calculer l'âge
-- ========================================
DELIMITER $$
CREATE FUNCTION calculer_age(date_naissance DATE)
RETURNS INT
DETERMINISTIC
BEGIN
    RETURN TIMESTAMPDIFF(YEAR, date_naissance, CURDATE());
END$$
DELIMITER ;

-- ========================================
-- Procédure pour générer un rapport annuel
-- ========================================
DELIMITER $$
CREATE PROCEDURE generer_rapport_annuel(IN annee VARCHAR(9))
BEGIN
    SELECT 
        f.code,
        f.nom,
        COUNT(i.id) AS total_inscriptions,
        SUM(CASE WHEN i.statut='accepte' THEN 1 ELSE 0 END) AS acceptes,
        SUM(CASE WHEN i.statut='refuse' THEN 1 ELSE 0 END) AS refuses,
        SUM(CASE WHEN i.statut='en_attente' THEN 1 ELSE 0 END) AS en_attente,
        ROUND(SUM(CASE WHEN i.statut='accepte' THEN i.montant ELSE 0 END),2) AS montant_total
    FROM filieres f
    LEFT JOIN inscriptions i ON f.id = i.filiere_id AND i.annee_universitaire = annee
    WHERE f.is_active = TRUE
    GROUP BY f.id, f.code, f.nom
    ORDER BY f.nom;
END$$
DELIMITER ;

-- ========================================
-- Vues utiles
-- ========================================
CREATE VIEW vue_etudiants_inscriptions AS
SELECT 
    e.id,
    e.cne,
    e.cin,
    e.nom,
    e.prenom,
    e.telephone,
    u.email,
    i.annee_universitaire AS derniere_annee,
    i.statut AS statut_inscription,
    f.nom AS filiere_nom,
    f.code AS filiere_code,
    i.date_inscription,
    (SELECT COUNT(*) FROM inscriptions i2 WHERE i2.etudiant_id = e.id) AS total_inscriptions
FROM etudiants e
INNER JOIN users u ON e.user_id = u.id
LEFT JOIN inscriptions i ON e.id = i.etudiant_id
LEFT JOIN filieres f ON i.filiere_id = f.id
WHERE i.id = (SELECT MAX(id) FROM inscriptions WHERE etudiant_id = e.id) OR i.id IS NULL;

CREATE VIEW vue_statistiques_mensuelles AS
SELECT 
    DATE_FORMAT(created_at,'%Y-%m') AS mois,
    COUNT(*) AS total_inscriptions,
    SUM(CASE WHEN statut='accepte' THEN 1 ELSE 0 END) AS acceptes,
    SUM(CASE WHEN statut='refuse' THEN 1 ELSE 0 END) AS refuses,
    SUM(CASE WHEN statut='en_attente' THEN 1 ELSE 0 END) AS en_attente
FROM inscriptions
GROUP BY DATE_FORMAT(created_at,'%Y-%m')
ORDER BY mois DESC;

-- ========================================
-- Insertion des données initiales
-- ========================================
-- Admin par défaut (mot de passe: Admin123!)
INSERT INTO users (email, password, role, is_active) VALUES
('admin@estsb.ac.ma', '$2a$10$YourHashedPasswordHere', 'admin', TRUE);

-- Filières DUT
INSERT INTO filieres (code, nom, description, niveau, duree, capacite, cout_inscription) VALUES
('GI','Génie Informatique','Développement logiciel, systèmes et réseaux','DUT',2,120,1500.00),
('GAE','Génie Agro-Environnement','Agriculture durable et environnement','DUT',2,80,1400.00),
('GE','Génie Équin','Techniques et gestion du domaine équin','DUT',2,60,1300.00),
('TM','Techniques de Management','Management et gestion','DUT',2,100,1400.00),
('ETDE','Équipements et Techniques de Dessalement des Eaux','Dessalement et ressources hydriques','DUT',2,50,1500.00);

-- Filières Bachelor
INSERT INTO filieres (code, nom, description, niveau, duree, capacite, cout_inscription) VALUES
('CGCF','Comptabilité et Gestion Comptable et Financière','Comptabilité et finance','Bachelor',1,60,2500.00),
('BDAPA','BDAPA','Bachelor BDAPA','Bachelor',1,40,2500.00),
('CSTC','CSTC','Bachelor CSTC','Bachelor',1,40,2500.00),
('ISITW','ISITW','Ingénierie systèmes et technologies web','Bachelor',1,50,2600.00);
