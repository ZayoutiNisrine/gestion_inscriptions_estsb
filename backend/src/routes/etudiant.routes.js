const express = require('express');
const router = express.Router();
const etudiantController = require('../controllers/etudiant.controller');
const { 
    verifyToken, 
    isEtudiant, 
    isOwnerOrAdmin 
} = require('../middleware/auth.middleware');
const { 
    validateUpdateProfile, 
    validateInscription,
    handleValidationErrors,
    validateIdParam 
} = require('../middleware/validation.middleware');
const { upload, handleUploadError } = require('../middleware/upload.middleware');

// Appliquer la vérification du token et du rôle étudiant à toutes les routes
router.use(verifyToken, isEtudiant);

// @route   GET /api/etudiant/profile
// @desc    Récupérer le profil de l'étudiant
// @access  Private (Étudiant)
router.get('/profile', etudiantController.getProfile);

// @route   PUT /api/etudiant/profile
// @desc    Modifier le profil de l'étudiant
// @access  Private (Étudiant)
router.put('/profile', 
    validateUpdateProfile, 
    handleValidationErrors, 
    etudiantController.updateProfile
);

// @route   POST /api/etudiant/inscriptions
// @desc    Créer une nouvelle inscription
// @access  Private (Étudiant)
router.post('/inscriptions', 
    validateInscription, 
    handleValidationErrors, 
    etudiantController.createInscription
);

// @route   POST /api/etudiant/reinscriptions
// @desc    Créer une réinscription
// @access  Private (Étudiant)
router.post('/reinscriptions', 
    validateInscription, 
    handleValidationErrors, 
    etudiantController.createReinscription
);

// @route   POST /api/etudiant/documents
// @desc    Uploader un document
// @access  Private (Étudiant)
router.post('/documents', 
    upload.single('document'),
    handleUploadError,
    etudiantController.uploadDocument
);

// @route   GET /api/etudiant/inscriptions
// @desc    Récupérer les inscriptions de l'étudiant
// @access  Private (Étudiant)
router.get('/inscriptions', etudiantController.getInscriptions);

// @route   GET /api/etudiant/documents
// @desc    Récupérer les documents de l'étudiant
// @access  Private (Étudiant)
router.get('/documents', etudiantController.getDocuments);

// @route   GET /api/etudiant/documents/:id/download
// @desc    Télécharger un document
// @access  Private (Étudiant)
router.get('/documents/:id/download', 
    validateIdParam,
    etudiantController.downloadDocument
);

// @route   GET /api/etudiant/dossier/statut
// @desc    Vérifier le statut du dossier
// @access  Private (Étudiant)
router.get('/dossier/statut', etudiantController.getDossierStatut);

module.exports = router;