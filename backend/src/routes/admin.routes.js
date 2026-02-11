const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { 
    verifyToken, 
    isAdmin 
} = require('../middleware/auth.middleware');
const { 
    validateFiliere,
    handleValidationErrors,
    validateIdParam 
} = require('../middleware/validation.middleware');

// Appliquer la vérification du token et du rôle admin à toutes les routes
router.use(verifyToken, isAdmin);

// Dashboard
router.get('/dashboard/stats', adminController.getDashboardStats);

// Gestion des étudiants
router.get('/etudiants', adminController.getAllEtudiants);
router.get('/etudiants/:id', validateIdParam, adminController.getEtudiantById);

// Gestion des inscriptions
router.get('/inscriptions', adminController.getAllInscriptions);
router.put('/inscriptions/:id/valider', validateIdParam, adminController.validerInscription);

// Gestion des documents
router.put('/documents/:id/valider', validateIdParam, adminController.validerDocument);
router.get('/documents/:id/download', validateIdParam, adminController.downloadDocument);

// Gestion des filières
router.get('/filieres', adminController.getAllFilieres);
router.post('/filieres', 
    validateFiliere, 
    handleValidationErrors, 
    adminController.createFiliere
);
router.put('/filieres/:id', validateIdParam, adminController.updateFiliere);
router.delete('/filieres/:id', validateIdParam, adminController.deleteFiliere);

// Rapports
router.get('/reports/statistiques', adminController.generateStatReport);

module.exports = router;