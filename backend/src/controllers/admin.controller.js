const User = require('../models/user.model');
const Etudiant = require('../models/etudiant.model');
const Inscription = require('../models/inscription.model');
const Document = require('../models/document.model');
const Filiere = require('../models/filiere.model');
const { validationResult } = require('express-validator');
const { Op } = require('sequelize');
const path = require('path');
const fs = require('fs');

// @desc    Récupérer les statistiques du dashboard
// @route   GET /api/admin/dashboard/stats
// @access  Private (Admin)
exports.getDashboardStats = async (req, res) => {
    try {
        // Compter les inscriptions par statut
        const inscriptionsStats = await Inscription.findAll({
            attributes: [
                'statut',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['statut']
        });

        // Compter les étudiants par filière
        const filieresStats = await Inscription.findAll({
            attributes: [
                'filiereId',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            include: [{
                model: Filiere,
                attributes: ['code', 'nom']
            }],
            group: ['filiereId'],
            where: {
                anneeUniversitaire: new Date().getFullYear() + '-' + (new Date().getFullYear() + 1)
            }
        });

        // Compter les documents par statut
        const documentsStats = await Document.findAll({
            attributes: [
                'statut',
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            group: ['statut']
        });

        // Dernières inscriptions
        const dernieresInscriptions = await Inscription.findAll({
            include: [
                {
                    model: Etudiant,
                    attributes: ['id', 'cne', 'nom', 'prenom']
                },
                {
                    model: Filiere,
                    attributes: ['code', 'nom']
                }
            ],
            order: [['createdAt', 'DESC']],
            limit: 10
        });

        // Totaux
        const totalEtudiants = await Etudiant.count();
        const totalInscriptions = await Inscription.count();
        const totalFilieres = await Filiere.count({ where: { isActive: true } });

        res.json({
            success: true,
            stats: {
                totalEtudiants,
                totalInscriptions,
                totalFilieres,
                inscriptions: inscriptionsStats,
                filieres: filieresStats,
                documents: documentsStats
            },
            dernieresInscriptions
        });

    } catch (error) {
        console.error('Erreur lors de la récupération des statistiques:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Récupérer tous les étudiants
// @route   GET /api/admin/etudiants
// @access  Private (Admin)
exports.getAllEtudiants = async (req, res) => {
    try {
        const { page = 1, limit = 10, search, filiere, statut } = req.query;
        const offset = (page - 1) * limit;

        // Construire les conditions de recherche
        const whereConditions = {};

        if (search) {
            whereConditions[Op.or] = [
                { cne: { [Op.like]: `%${search}%` } },
                { cin: { [Op.like]: `%${search}%` } },
                { nom: { [Op.like]: `%${search}%` } },
                { prenom: { [Op.like]: `%${search}%` } }
            ];
        }

        // Récupérer les étudiants avec pagination
        const { count, rows: etudiants } = await Etudiant.findAndCountAll({
            where: whereConditions,
            include: [
                {
                    model: User,
                    attributes: ['email', 'isActive', 'lastLogin']
                },
                {
                    model: Inscription,
                    include: [Filiere],
                    required: false
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count,
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page),
            etudiants
        });

    } catch (error) {
        console.error('Erreur lors de la récupération des étudiants:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Récupérer un étudiant par ID
// @route   GET /api/admin/etudiants/:id
// @access  Private (Admin)
exports.getEtudiantById = async (req, res) => {
    try {
        const etudiantId = req.params.id;

        const etudiant = await Etudiant.findByPk(etudiantId, {
            include: [
                {
                    model: User,
                    attributes: { exclude: ['password'] }
                },
                {
                    model: Inscription,
                    include: [
                        Filiere,
                        {
                            model: Document,
                            attributes: ['id', 'typeDocument', 'nomFichier', 'statut']
                        }
                    ],
                    order: [['createdAt', 'DESC']]
                }
            ]
        });

        if (!etudiant) {
            return res.status(404).json({
                success: false,
                message: 'Étudiant non trouvé'
            });
        }

        res.json({
            success: true,
            etudiant
        });

    } catch (error) {
        console.error('Erreur lors de la récupération de l\'étudiant:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Valider ou refuser une inscription
// @route   PUT /api/admin/inscriptions/:id/valider
// @access  Private (Admin)
exports.validerInscription = async (req, res) => {
    try {
        const inscriptionId = req.params.id;
        const { statut, remarques } = req.body;
        const adminId = req.user.id;

        // Vérifier les valeurs autorisées
        if (!['accepte', 'refuse'].includes(statut)) {
            return res.status(400).json({
                success: false,
                message: 'Statut non valide. Utilisez "accepte" ou "refuse"'
            });
        }

        const inscription = await Inscription.findByPk(inscriptionId);
        if (!inscription) {
            return res.status(404).json({
                success: false,
                message: 'Inscription non trouvée'
            });
        }

        // Mettre à jour l'inscription
        await inscription.update({
            statut,
            remarques: remarques || inscription.remarques,
            dateValidation: new Date(),
            validePar: adminId
        });

        // Si l'inscription est acceptée, valider automatiquement tous les documents
        if (statut === 'accepte') {
            await Document.update(
                { 
                    statut: 'valide',
                    dateValidation: new Date(),
                    validePar: adminId
                },
                { where: { inscriptionId } }
            );
        }

        res.json({
            success: true,
            message: `Inscription ${statut === 'accepte' ? 'acceptée' : 'refusée'} avec succès`,
            inscription
        });

    } catch (error) {
        console.error('Erreur lors de la validation de l\'inscription:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Valider ou refuser un document
// @route   PUT /api/admin/documents/:id/valider
// @access  Private (Admin)
exports.validerDocument = async (req, res) => {
    try {
        const documentId = req.params.id;
        const { statut, remarques } = req.body;
        const adminId = req.user.id;

        // Vérifier les valeurs autorisées
        if (!['valide', 'invalide'].includes(statut)) {
            return res.status(400).json({
                success: false,
                message: 'Statut non valide. Utilisez "valide" ou "invalide"'
            });
        }

        const document = await Document.findByPk(documentId);
        if (!document) {
            return res.status(404).json({
                success: false,
                message: 'Document non trouvé'
            });
        }

        // Mettre à jour le document
        await document.update({
            statut,
            remarques: remarques || document.remarques,
            dateValidation: new Date(),
            validePar: adminId
        });

        res.json({
            success: true,
            message: `Document ${statut === 'valide' ? 'validé' : 'refusé'} avec succès`,
            document
        });

    } catch (error) {
        console.error('Erreur lors de la validation du document:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Récupérer toutes les inscriptions
// @route   GET /api/admin/inscriptions
// @access  Private (Admin)
exports.getAllInscriptions = async (req, res) => {
    try {
        const { 
            page = 1, 
            limit = 10, 
            statut, 
            type, 
            filiereId,
            anneeUniversitaire,
            search 
        } = req.query;

        const offset = (page - 1) * limit;

        // Construire les conditions
        const whereConditions = {};

        if (statut) whereConditions.statut = statut;
        if (type) whereConditions.typeInscription = type;
        if (filiereId) whereConditions.filiereId = filiereId;
        if (anneeUniversitaire) whereConditions.anneeUniversitaire = anneeUniversitaire;

        // Récupérer les inscriptions avec pagination
        const { count, rows: inscriptions } = await Inscription.findAndCountAll({
            where: whereConditions,
            include: [
                {
                    model: Etudiant,
                    attributes: ['id', 'cne', 'nom', 'prenom', 'cin'],
                    where: search ? {
                        [Op.or]: [
                            { cne: { [Op.like]: `%${search}%` } },
                            { nom: { [Op.like]: `%${search}%` } },
                            { prenom: { [Op.like]: `%${search}%` } },
                            { cin: { [Op.like]: `%${search}%` } }
                        ]
                    } : undefined
                },
                {
                    model: Filiere,
                    attributes: ['id', 'code', 'nom']
                },
                {
                    model: Document,
                    attributes: ['id', 'typeDocument', 'statut']
                }
            ],
            limit: parseInt(limit),
            offset: parseInt(offset),
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count,
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page),
            inscriptions
        });

    } catch (error) {
        console.error('Erreur lors de la récupération des inscriptions:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Télécharger un document (admin)
// @route   GET /api/admin/documents/:id/download
// @access  Private (Admin)
exports.downloadDocument = async (req, res) => {
    try {
        const documentId = req.params.id;

        const document = await Document.findByPk(documentId);
        if (!document) {
            return res.status(404).json({
                success: false,
                message: 'Document non trouvé'
            });
        }

        const filePath = path.resolve(document.cheminFichier);
        
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: 'Fichier non trouvé sur le serveur'
            });
        }

        res.download(filePath, document.nomFichier);

    } catch (error) {
        console.error('Erreur lors du téléchargement du document:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Gérer les filières - Créer
// @route   POST /api/admin/filieres
// @access  Private (Admin)
exports.createFiliere = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { code, nom, description, duree, capacite, coutInscription } = req.body;

        // Vérifier si le code existe déjà
        const existingFiliere = await Filiere.findOne({ where: { code } });
        if (existingFiliere) {
            return res.status(400).json({
                success: false,
                message: 'Une filière avec ce code existe déjà'
            });
        }

        const filiere = await Filiere.create({
            code,
            nom,
            description,
            duree: duree || 2,
            capacite: capacite || 100,
            coutInscription: coutInscription || 0.00
        });

        res.status(201).json({
            success: true,
            message: 'Filière créée avec succès',
            filiere
        });

    } catch (error) {
        console.error('Erreur lors de la création de la filière:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Gérer les filières - Mettre à jour
// @route   PUT /api/admin/filieres/:id
// @access  Private (Admin)
exports.updateFiliere = async (req, res) => {
    try {
        const filiereId = req.params.id;
        const updateData = req.body;

        // Retirer le code des données de mise à jour (ne peut pas être modifié)
        delete updateData.code;

        const filiere = await Filiere.findByPk(filiereId);
        if (!filiere) {
            return res.status(404).json({
                success: false,
                message: 'Filière non trouvée'
            });
        }

        await filiere.update(updateData);

        res.json({
            success: true,
            message: 'Filière mise à jour avec succès',
            filiere
        });

    } catch (error) {
        console.error('Erreur lors de la mise à jour de la filière:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Gérer les filières - Supprimer (désactiver)
// @route   DELETE /api/admin/filieres/:id
// @access  Private (Admin)
exports.deleteFiliere = async (req, res) => {
    try {
        const filiereId = req.params.id;

        const filiere = await Filiere.findByPk(filiereId);
        if (!filiere) {
            return res.status(404).json({
                success: false,
                message: 'Filière non trouvée'
            });
        }

        // Vérifier si la filière a des inscriptions
        const inscriptionsCount = await Inscription.count({ where: { filiereId } });
        if (inscriptionsCount > 0) {
            // Désactiver au lieu de supprimer
            await filiere.update({ isActive: false });
            
            return res.json({
                success: true,
                message: 'Filière désactivée (a des inscriptions)',
                filiere
            });
        }

        // Supprimer la filière si elle n'a pas d'inscriptions
        await filiere.destroy();

        res.json({
            success: true,
            message: 'Filière supprimée avec succès'
        });

    } catch (error) {
        console.error('Erreur lors de la suppression de la filière:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Récupérer toutes les filières
// @route   GET /api/admin/filieres
// @access  Private (Admin)
exports.getAllFilieres = async (req, res) => {
    try {
        const filieres = await Filiere.findAll({
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count: filieres.length,
            filieres
        });

    } catch (error) {
        console.error('Erreur lors de la récupération des filières:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Générer un rapport statistique
// @route   GET /api/admin/reports/statistiques
// @access  Private (Admin)
exports.generateStatReport = async (req, res) => {
    try {
        const { annee } = req.query;
        const anneeUniversitaire = annee || `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`;

        // Statistiques par filière
        const statsParFiliere = await Inscription.findAll({
            attributes: [
                'filiereId',
                [sequelize.fn('COUNT', sequelize.col('id')), 'total'],
                [sequelize.fn('SUM', sequelize.literal('CASE WHEN statut = "accepte" THEN 1 ELSE 0 END')), 'acceptes'],
                [sequelize.fn('SUM', sequelize.literal('CASE WHEN statut = "refuse" THEN 1 ELSE 0 END')), 'refuses'],
                [sequelize.fn('SUM', sequelize.literal('CASE WHEN statut = "en_attente" THEN 1 ELSE 0 END')), 'en_attente']
            ],
            where: { anneeUniversitaire },
            include: [{
                model: Filiere,
                attributes: ['code', 'nom']
            }],
            group: ['filiereId']
        });

        // Évolution mensuelle des inscriptions
        const evolutionMensuelle = await Inscription.findAll({
            attributes: [
                [sequelize.fn('DATE_FORMAT', sequelize.col('createdAt'), '%Y-%m'), 'mois'],
                [sequelize.fn('COUNT', sequelize.col('id')), 'count']
            ],
            where: {
                createdAt: {
                    [Op.gte]: new Date(new Date().getFullYear(), 0, 1) // Depuis début d'année
                }
            },
            group: [sequelize.fn('DATE_FORMAT', sequelize.col('createdAt'), '%Y-%m')],
            order: [[sequelize.fn('DATE_FORMAT', sequelize.col('createdAt'), '%Y-%m'), 'ASC']]
        });

        // Taux de validation
        const totalInscriptions = await Inscription.count({ where: { anneeUniversitaire } });
        const inscriptionsAcceptees = await Inscription.count({ 
            where: { 
                anneeUniversitaire,
                statut: 'accepte'
            }
        });
        const tauxValidation = totalInscriptions > 0 
            ? (inscriptionsAcceptees / totalInscriptions) * 100 
            : 0;

        res.json({
            success: true,
            rapport: {
                anneeUniversitaire,
                totalInscriptions,
                inscriptionsAcceptees,
                tauxValidation: tauxValidation.toFixed(2),
                statsParFiliere,
                evolutionMensuelle
            }
        });

    } catch (error) {
        console.error('Erreur lors de la génération du rapport:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};