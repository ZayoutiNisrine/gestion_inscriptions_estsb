const { Op } = require('sequelize');
const sequelize = require('../config/database');
const User = require('../models/user.model');
const Etudiant = require('../models/etudiant.model');
const Filiere = require('../models/filiere.model');
const Inscription = require('../models/inscription.model');
const Document = require('../models/document.model');
const bcrypt = require('bcryptjs');

// ===============================
// Initialisation de la base de données
// ===============================
exports.initializeDatabase = async () => {
    try {
        console.log('🔄 Initialisation de la base de données ESTSB...');

        // ===== Création de l’administrateur par défaut =====
        const adminExists = await User.findOne({
            where: { email: 'admin@estsb.ac.ma' }
        });

        if (!adminExists) {
            const hashedPassword = await bcrypt.hash('Admin123!', 10);

            await User.create({
                email: 'admin@estsb.ac.ma',
                password: hashedPassword,
                role: 'admin',
                isActive: true
            });

            console.log('✅ Administrateur par défaut créé');
        }

        // ===== Filières officielles EST Sidi Bennour =====
        const filieres = [
            // ---------- DUT ----------
            {
                code: 'GI',
                nom: 'Génie Informatique',
                description: 'Développement logiciel, systèmes et réseaux',
                niveau: 'DUT',
                duree: 2,
                capacite: 120,
                coutInscription: 1500
            },
            {
                code: 'GAE',
                nom: 'Génie Agro-Environnement',
                description: 'Agriculture durable et environnement',
                niveau: 'DUT',
                duree: 2,
                capacite: 80,
                coutInscription: 1400
            },
            {
                code: 'GE',
                nom: 'Génie Équin',
                description: 'Techniques et gestion du domaine équin',
                niveau: 'DUT',
                duree: 2,
                capacite: 60,
                coutInscription: 1300
            },
            {
                code: 'TM',
                nom: 'Techniques de Management',
                description: 'Management, organisation et gestion',
                niveau: 'DUT',
                duree: 2,
                capacite: 100,
                coutInscription: 1400
            },
            {
                code: 'ETDE',
                nom: 'Équipements et Techniques de Dessalement des Eaux',
                description: 'Dessalement et gestion des ressources hydriques',
                niveau: 'DUT',
                duree: 2,
                capacite: 50,
                coutInscription: 1500
            },

            // ---------- Bachelor ----------
            {
                code: 'CGCF',
                nom: 'Comptabilité et Gestion Comptable et Financière',
                description: 'Comptabilité, finance et gestion',
                niveau: 'Bachelor',
                duree: 1,
                capacite: 60,
                coutInscription: 2500
            },
            {
                code: 'BDAPA',
                nom: 'BDAPA',
                description: 'Bachelor BDAPA',
                niveau: 'Bachelor',
                duree: 1,
                capacite: 40,
                coutInscription: 2500
            },
            {
                code: 'CSTC',
                nom: 'CSTC',
                description: 'Bachelor CSTC',
                niveau: 'Bachelor',
                duree: 1,
                capacite: 40,
                coutInscription: 2500
            },
            {
                code: 'ISITW',
                nom: 'ISITW',
                description: 'Ingénierie des systèmes et technologies web',
                niveau: 'Bachelor',
                duree: 1,
                capacite: 50,
                coutInscription: 2600
            }
        ];

        for (const filiere of filieres) {
            const exists = await Filiere.findOne({
                where: { code: filiere.code }
            });

            if (!exists) {
                await Filiere.create(filiere);
            }
        }

        console.log('✅ Filières ESTSB initialisées');
        console.log('🎉 Initialisation terminée avec succès');

    } catch (error) {
        console.error('❌ Erreur lors de l’initialisation :', error);
        throw error;
    }
};

// ===============================
// Nettoyage des données de test
// ===============================
exports.cleanTestData = async () => {
    try {
        console.log('🧹 Nettoyage des données de test...');

        await User.destroy({
            where: {
                email: {
                    [Op.like]: '%@test.ma'
                }
            }
        });

        console.log('✅ Données de test supprimées');
    } catch (error) {
        console.error('❌ Erreur nettoyage données :', error);
        throw error;
    }
};

// ===============================
// Statistiques globales
// ===============================
exports.generateStats = async () => {
    try {
        return {
            users: await User.count(),
            etudiants: await Etudiant.count(),
            filieres: await Filiere.count(),
            inscriptions: await Inscription.count(),
            documents: await Document.count(),
            generatedAt: new Date()
        };
    } catch (error) {
        console.error('❌ Erreur génération stats :', error);
        throw error;
    }
};

// ===============================
// Vérification intégrité BDD
// ===============================
exports.checkDatabaseIntegrity = async () => {
    try {
        const issues = [];

        const etudiantsSansUser = await Etudiant.findAll({
            include: [{ model: User, required: false }]
        });

        if (etudiantsSansUser.some(e => !e.User)) {
            issues.push('Certains étudiants ne sont pas liés à un utilisateur');
        }

        const inscriptionsSansEtudiant = await Inscription.findAll({
            include: [{ model: Etudiant, required: false }]
        });

        if (inscriptionsSansEtudiant.some(i => !i.Etudiant)) {
            issues.push('Certaines inscriptions ne sont pas liées à un étudiant');
        }

        return {
            success: issues.length === 0,
            issues,
            checkedAt: new Date()
        };

    } catch (error) {
        console.error('❌ Erreur vérification intégrité :', error);
        throw error;
    }
};
