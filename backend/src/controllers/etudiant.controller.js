const Etudiant = require('../models/etudiant.model');
const Inscription = require('../models/inscription.model');
const Document = require('../models/document.model');
const Filiere = require('../models/filiere.model');
const User = require('../models/user.model');
const path = require('path');
const fs = require('fs');
const { validationResult } = require('express-validator');

// @desc    Récupérer le profil de l'étudiant
// @route   GET /api/etudiant/profile
// @access  Private (Étudiant)
exports.getProfile = async (req, res) => {
    try {
        const etudiantId = req.user.etudiantId;

        const etudiant = await Etudiant.findByPk(etudiantId, {
            include: [{
                model: User,
                as: 'User',
                attributes: ['email', 'role', 'isActive', 'lastLogin']
            }]
        });

        if (!etudiant) {
            return res.status(404).json({
                success: false,
                message: 'Profil étudiant non trouvé'
            });
        }

        res.json({
            success: true,
            etudiant
        });

    } catch (error) {
        console.error('Erreur lors de la récupération du profil:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Modifier le profil de l'étudiant
// @route   PUT /api/etudiant/profile
// @access  Private (Étudiant)
exports.updateProfile = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const etudiantId = req.user.etudiantId;
        const updateData = req.body;

        // Retirer les champs non modifiables
        delete updateData.cne;
        delete updateData.cin;
        delete updateData.userId;

        const etudiant = await Etudiant.findByPk(etudiantId);
        if (!etudiant) {
            return res.status(404).json({
                success: false,
                message: 'Profil étudiant non trouvé'
            });
        }

        // Mettre à jour le profil
        await etudiant.update(updateData);

        res.json({
            success: true,
            message: 'Profil mis à jour avec succès',
            etudiant
        });

    } catch (error) {
        console.error('Erreur lors de la mise à jour du profil:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la mise à jour du profil'
        });
    }
};

// @desc    Créer une nouvelle inscription
// @route   POST /api/etudiant/inscriptions
// @access  Private (Étudiant)
exports.createInscription = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const etudiantId = req.user.etudiantId;
        const { filiereId, anneeUniversitaire, montant } = req.body;

        // Vérifier si l'étudiant existe
        const etudiant = await Etudiant.findByPk(etudiantId);
        if (!etudiant) {
            return res.status(404).json({
                success: false,
                message: 'Étudiant non trouvé'
            });
        }

        // Vérifier si la filière existe et est active
        const filiere = await Filiere.findOne({
            where: { id: filiereId, isActive: true }
        });
        if (!filiere) {
            return res.status(404).json({
                success: false,
                message: 'Filière non trouvée ou inactive'
            });
        }

        // Vérifier si l'étudiant a déjà une inscription pour cette année
        const existingInscription = await Inscription.findOne({
            where: { etudiantId, anneeUniversitaire }
        });
        if (existingInscription) {
            return res.status(400).json({
                success: false,
                message: 'Vous avez déjà une inscription pour cette année universitaire'
            });
        }

        // Créer l'inscription
        const inscription = await Inscription.create({
            etudiantId,
            filiereId,
            anneeUniversitaire,
            typeInscription: 'nouveau',
            montant: montant || filiere.coutInscription,
            dateInscription: new Date()
        });

        res.status(201).json({
            success: true,
            message: 'Inscription créée avec succès',
            inscription
        });

    } catch (error) {
        console.error('Erreur lors de la création de l\'inscription:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la création de l\'inscription'
        });
    }
};

// @desc    Créer une réinscription
// @route   POST /api/etudiant/reinscriptions
// @access  Private (Étudiant)
exports.createReinscription = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const etudiantId = req.user.etudiantId;
        const { filiereId, anneeUniversitaire, montant } = req.body;

        // Vérifier si l'étudiant existe
        const etudiant = await Etudiant.findByPk(etudiantId);
        if (!etudiant) {
            return res.status(404).json({
                success: false,
                message: 'Étudiant non trouvé'
            });
        }

        // Vérifier si la filière existe et est active
        const filiere = await Filiere.findOne({
            where: { id: filiereId, isActive: true }
        });
        if (!filiere) {
            return res.status(404).json({
                success: false,
                message: 'Filière non trouvée ou inactive'
            });
        }

        // Vérifier si l'étudiant a déjà une inscription pour cette année
        const existingInscription = await Inscription.findOne({
            where: { etudiantId, anneeUniversitaire }
        });
        if (existingInscription) {
            return res.status(400).json({
                success: false,
                message: 'Vous avez déjà une réinscription pour cette année universitaire'
            });
        }

        // Créer la réinscription
        const reinscription = await Inscription.create({
            etudiantId,
            filiereId,
            anneeUniversitaire,
            typeInscription: 'reinscription',
            montant: montant || filiere.coutInscription,
            dateInscription: new Date()
        });

        res.status(201).json({
            success: true,
            message: 'Réinscription créée avec succès',
            reinscription
        });

    } catch (error) {
        console.error('Erreur lors de la création de la réinscription:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la création de la réinscription'
        });
    }
};

// @desc    Uploader un document
// @route   POST /api/etudiant/documents
// @access  Private (Étudiant)
exports.uploadDocument = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'Aucun fichier uploadé'
            });
        }

        const etudiantId = req.user.etudiantId;
        const { inscriptionId, typeDocument } = req.body;

        // Vérifier si l'inscription appartient à l'étudiant
        const inscription = await Inscription.findOne({
            where: { id: inscriptionId, etudiantId }
        });
        if (!inscription) {
            // Supprimer le fichier uploadé
            fs.unlinkSync(req.file.path);
            return res.status(403).json({
                success: false,
                message: 'Accès non autorisé à cette inscription'
            });
        }

        // Créer le document
        const document = await Document.create({
            inscriptionId,
            typeDocument,
            nomFichier: req.file.originalname,
            cheminFichier: req.file.path,
            tailleFichier: req.file.size
        });

        res.status(201).json({
            success: true,
            message: 'Document uploadé avec succès',
            document: {
                id: document.id,
                typeDocument: document.typeDocument,
                nomFichier: document.nomFichier,
                tailleFichier: document.tailleFichier,
                statut: document.statut,
                createdAt: document.createdAt
            }
        });

    } catch (error) {
        console.error('Erreur lors de l\'upload du document:', error);
        
        // Supprimer le fichier en cas d'erreur
        if (req.file && req.file.path) {
            fs.unlinkSync(req.file.path);
        }

        res.status(500).json({
            success: false,
            message: 'Erreur lors de l\'upload du document'
        });
    }
};

// @desc    Récupérer les inscriptions de l'étudiant
// @route   GET /api/etudiant/inscriptions
// @access  Private (Étudiant)
exports.getInscriptions = async (req, res) => {
    try {
        const etudiantId = req.user.etudiantId;

        const inscriptions = await Inscription.findAll({
            where: { etudiantId },
            include: [
                {
                    model: Filiere,
                    attributes: ['id', 'code', 'nom']
                },
                {
                    model: Document,
                    attributes: ['id', 'typeDocument', 'nomFichier', 'statut']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count: inscriptions.length,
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

// @desc    Récupérer les documents de l'étudiant
// @route   GET /api/etudiant/documents
// @access  Private (Étudiant)
exports.getDocuments = async (req, res) => {
    try {
        const etudiantId = req.user.etudiantId;

        const documents = await Document.findAll({
            include: [{
                model: Inscription,
                where: { etudiantId },
                attributes: ['id', 'anneeUniversitaire']
            }],
            order: [['createdAt', 'DESC']]
        });

        res.json({
            success: true,
            count: documents.length,
            documents
        });

    } catch (error) {
        console.error('Erreur lors de la récupération des documents:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Télécharger un document
// @route   GET /api/etudiant/documents/:id/download
// @access  Private (Étudiant)
exports.downloadDocument = async (req, res) => {
    try {
        const documentId = req.params.id;
        const etudiantId = req.user.etudiantId;

        const document = await Document.findOne({
            include: [{
                model: Inscription,
                where: { etudiantId }
            }]
        });

        if (!document) {
            return res.status(404).json({
                success: false,
                message: 'Document non trouvé ou accès non autorisé'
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

// @desc    Vérifier le statut du dossier
// @route   GET /api/etudiant/dossier/statut
// @access  Private (Étudiant)
exports.getDossierStatut = async (req, res) => {
    try {
        const etudiantId = req.user.etudiantId;

        // Récupérer la dernière inscription
        const derniereInscription = await Inscription.findOne({
            where: { etudiantId },
            include: [
                {
                    model: Filiere,
                    attributes: ['code', 'nom']
                },
                {
                    model: Document,
                    attributes: ['typeDocument', 'statut']
                }
            ],
            order: [['createdAt', 'DESC']]
        });

        if (!derniereInscription) {
            return res.json({
                success: true,
                message: 'Aucune inscription trouvée',
                statut: 'aucune_inscription'
            });
        }

        // Calculer le pourcentage de documents
        const documents = derniereInscription.Documents || [];
        const documentsValides = documents.filter(d => d.statut === 'valide').length;
        const pourcentageDocuments = documents.length > 0 
            ? (documentsValides / documents.length) * 100 
            : 0;

        res.json({
            success: true,
            inscription: {
                id: derniereInscription.id,
                type: derniereInscription.typeInscription,
                annee: derniereInscription.anneeUniversitaire,
                statut: derniereInscription.statut,
                filiere: derniereInscription.Filiere
            },
            documents: {
                total: documents.length,
                valides: documentsValides,
                pourcentage: pourcentageDocuments.toFixed(2)
            },
            dateInscription: derniereInscription.dateInscription,
            dateValidation: derniereInscription.dateValidation
        });

    } catch (error) {
        console.error('Erreur lors de la vérification du statut:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};