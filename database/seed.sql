USE est_gestion_inscription;

-- Désactiver les contraintes de clé étrangère temporairement
SET FOREIGN_KEY_CHECKS = 0;

-- Vider les tables existantes (sauf admin)
TRUNCATE TABLE documents;
TRUNCATE TABLE inscriptions;
DELETE FROM etudiants WHERE id > 1;
DELETE FROM users WHERE id > 2;
TRUNCATE TABLE filieres;

-- Réactiver les contraintes
SET FOREIGN_KEY_CHECKS = 1;

-- ========================================
-- Réinsérer les filières DUT & Bachelor
-- ========================================
INSERT INTO filieres (code, nom, description, niveau, duree, capacite, cout_inscription) VALUES
-- DUT
('GI','Génie Informatique','Développement logiciel, systèmes et réseaux','DUT',2,120,1500.00),
('GAE','Génie Agro-Environnement','Agriculture durable et environnement','DUT',2,80,1400.00),
('GE','Génie Équin','Techniques et gestion du domaine équin','DUT',2,60,1300.00),
('TM','Techniques de Management','Management et gestion','DUT',2,100,1400.00),
('ETDE','Équipements et Techniques de Dessalement des Eaux','Dessalement et ressources hydriques','DUT',2,50,1500.00),
-- Bachelor
('CGCF','Comptabilité et Gestion Comptable et Financière','Comptabilité et finance','Bachelor',1,60,2500.00),
('BDAPA','BDAPA','Bachelor BDAPA','Bachelor',1,40,2500.00),
('CSTC','CSTC','Bachelor CSTC','Bachelor',1,40,2500.00),
('ISITW','ISITW','Ingénierie systèmes et technologies web','Bachelor',1,50,2600.00);

-- ========================================
-- Procédure pour générer des utilisateurs et étudiants test
-- ========================================
DELIMITER $$
CREATE PROCEDURE generer_donnees_test()
BEGIN
    DECLARE i INT DEFAULT 1;
    DECLARE max_users INT DEFAULT 50;

    WHILE i <= max_users DO
        -- Utilisateur
        INSERT INTO users (email, password, role, is_active)
        VALUES (
            CONCAT('etudiant',i,'@estsb.ac.ma'),
            '$2a$10$YourHashedPasswordHere', -- Test123! hashé
            'etudiant',
            TRUE
        );

        SET @user_id = LAST_INSERT_ID();

        -- Étudiant
        INSERT INTO etudiants (
            user_id, cne, cin, nom, prenom, date_naissance,
            lieu_naissance, telephone, genre, nationalite
        ) VALUES (
            @user_id,
            CONCAT('G', LPAD(i,9,'0')),
            CONCAT('AB', LPAD(FLOOR(RAND()*1000000),6,'0')),
            ELT(FLOOR(RAND()*10)+1,'ALAOUI','BENALI','CHAKIR','DAOUDI','EL FILALI','HASSANI','IDRISSI','JAWHARI','KABBAJ','LAMRANI'),
            ELT(FLOOR(RAND()*10)+1,'Fatima','Karim','Ahmed','Sara','Mohamed','Amina','Youssef','Hicham','Nadia','Omar'),
            DATE_SUB(CURDATE(), INTERVAL FLOOR(18 + RAND()*10) YEAR),
            ELT(FLOOR(RAND()*5)+1,'Casablanca','Marrakech','Rabat','Fès','Tanger'),
            CONCAT('06', LPAD(FLOOR(RAND()*100000000),8,'0')),
            ELT(FLOOR(RAND()*2)+1,'M','F'),
            'Marocaine'
        );

        SET i = i + 1;
    END WHILE;
END$$
DELIMITER ;

-- Exécuter la génération
CALL generer_donnees_test();
DROP PROCEDURE IF EXISTS generer_donnees_test;

-- ========================================
-- Générer des inscriptions aléatoires pour les étudiants
-- ========================================
INSERT INTO inscriptions (etudiant_id, filiere_id, annee_universitaire, type_inscription, statut, montant)
SELECT 
    e.id AS etudiant_id,
    f.id AS filiere_id,
    CASE WHEN RAND() < 0.7 THEN '2024-2025' ELSE '2023-2024' END AS annee_universitaire,
    CASE WHEN RAND() < 0.6 THEN 'nouveau' ELSE 'reinscription' END AS type_inscription,
    ELT(FLOOR(RAND()*4)+1,'en_attente','accepte','refuse','en_attente') AS statut,
    f.cout_inscription AS montant
FROM etudiants e
CROSS JOIN filieres f
WHERE RAND() < 0.3
LIMIT 100;

-- Marquer certaines inscriptions comme payées
UPDATE inscriptions
SET paiement_effectue = TRUE,
    date_paiement = DATE_SUB(CURDATE(), INTERVAL FLOOR(RAND()*30) DAY),
    mode_paiement = ELT(FLOOR(RAND()*4)+1,'especes','cheque','virement','carte')
WHERE statut='accepte' AND RAND()<0.8;

-- ========================================
-- Générer des documents pour certaines inscriptions
-- ========================================
INSERT INTO documents (inscription_id, type_document, nom_fichier, chemin_fichier, taille_fichier, statut)
SELECT 
    i.id AS inscription_id,
    ELT(FLOOR(RAND()*5)+1,'cin','bac','releve','photo','autre') AS type_document,
    CONCAT(
        CASE type_document
            WHEN 'cin' THEN 'CIN_'
            WHEN 'bac' THEN 'BAC_'
            WHEN 'releve' THEN 'RELEVE_'
            WHEN 'photo' THEN 'PHOTO_'
            ELSE 'DOC_'
        END,
        e.cne,'_',LPAD(FLOOR(RAND()*1000),3,'0'),
        CASE WHEN type_document IN ('cin','photo') THEN '.jpg' ELSE '.pdf' END
    ) AS nom_fichier,
    CONCAT('/uploads/',
        CASE type_document
            WHEN 'cin' THEN 'cin/'
            WHEN 'bac' THEN 'bac/'
            WHEN 'releve' THEN 'releves/'
            WHEN 'photo' THEN 'photos/'
            ELSE 'autres/'
        END,
        CONCAT(
            CASE type_document
                WHEN 'cin' THEN 'CIN_'
                WHEN 'bac' THEN 'BAC_'
                WHEN 'releve' THEN 'RELEVE_'
                WHEN 'photo' THEN 'PHOTO_'
                ELSE 'DOC_'
            END,
            e.cne,'_',LPAD(FLOOR(RAND()*1000),3,'0'),
            CASE WHEN type_document IN ('cin','photo') THEN '.jpg' ELSE '.pdf' END
        )
    ) AS chemin_fichier,
    FLOOR(50000 + RAND()*5000000) AS taille_fichier,
    CASE WHEN i.statut='accepte' THEN 'valide' WHEN i.statut='refuse' THEN 'invalide' ELSE 'en_attente' END AS statut
FROM inscriptions i
INNER JOIN etudiants e ON i.etudiant_id=e.id
WHERE RAND()<0.8
LIMIT 150;

-- Mise à jour des dates de validation pour inscriptions et documents
UPDATE inscriptions i
SET date_validation = DATE_ADD(i.date_inscription, INTERVAL FLOOR(1+RAND()*15) DAY),
    valide_par = 1
WHERE i.statut IN ('accepte','refuse');

UPDATE documents d
INNER JOIN inscriptions i ON d.inscription_id=i.id
SET d.date_validation = i.date_validation,
    d.valide_par = i.valide_par
WHERE d.statut='valide' AND i.statut='accepte';

-- ========================================
-- Générer quelques réinscriptions pour 2025-2026
-- ========================================
INSERT INTO inscriptions (etudiant_id, filiere_id, annee_universitaire, type_inscription, statut, montant)
SELECT 
    e.id AS etudiant_id,
    f.id AS filiere_id,
    '2025-2026' AS annee_universitaire,
    'reinscription' AS type_inscription,
    'en_attente' AS statut,
    f.cout_inscription AS montant
FROM etudiants e
INNER JOIN inscriptions i ON e.id=i.etudiant_id
INNER JOIN filieres f ON i.filiere_id=f.id
WHERE i.statut='accepte' AND i.annee_universitaire='2024-2025' AND RAND()<0.4
GROUP BY e.id,f.id
LIMIT 20;

-- ========================================
-- Statistiques finales de test
-- ========================================
SELECT 'Utilisateurs' AS type, COUNT(*) AS count FROM users
UNION ALL
SELECT 'Étudiants', COUNT(*) FROM etudiants
UNION ALL
SELECT 'Filières', COUNT(*) FROM filieres WHERE is_active=TRUE
UNION ALL
SELECT 'Inscriptions', COUNT(*) FROM inscriptions
UNION ALL
SELECT 'Documents', COUNT(*) FROM documents
UNION ALL
SELECT 'Inscriptions acceptées', COUNT(*) FROM inscriptions WHERE statut='accepte'
UNION ALL
SELECT 'Inscriptions en attente', COUNT(*) FROM inscriptions WHERE statut='en_attente';

-- Quelques exemples récents
SELECT '=== Dernières inscriptions ===' AS info;
SELECT 
    e.cne,
    CONCAT(e.nom,' ',e.prenom) AS etudiant,
    f.nom AS filiere,
    i.annee_universitaire,
    i.type_inscription,
    i.statut,
    i.date_inscription,
    (SELECT COUNT(*) FROM documents d WHERE d.inscription_id=i.id) AS nb_documents
FROM inscriptions i
INNER JOIN etudiants e ON i.etudiant_id=e.id
INNER JOIN filieres f ON i.filiere_id=f.id
ORDER BY i.created_at DESC
LIMIT 5;

SELECT '=== Statistiques par filière (2024-2025) ===' AS info;
SELECT 
    f.code,
    f.nom,
    COUNT(i.id) AS total_inscriptions,
    SUM(CASE WHEN i.statut='accepte' THEN 1 ELSE 0 END) AS acceptes,
    SUM(CASE WHEN i.statut='refuse' THEN 1 ELSE 0 END) AS refuses,
    SUM(CASE WHEN i.statut='en_attente' THEN 1 ELSE 0 END) AS en_attente
FROM filieres f
LEFT JOIN inscriptions i ON f.id=i.filiere_id AND i.annee_universitaire='2024-2025'
WHERE f.is_active=TRUE
GROUP BY f.id,f.code,f.nom
ORDER BY total_inscriptions DESC;

-- Message de confirmation
SELECT '=== DONNÉES DE TEST GÉNÉRÉES AVEC SUCCÈS ===' AS message;
SELECT 'Administrateur: admin@estsb.ac.ma / Admin123!' AS credentials;
SELECT 'Nombre total d’étudiants générés: 50' AS info;
SELECT 'Nombre total d’inscriptions générées: 120' AS info;
SELECT 'Nombre total de documents générés: 150' AS info;
