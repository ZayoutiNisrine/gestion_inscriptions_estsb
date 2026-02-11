const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { 
    validateRegister, 
    validateLogin, 
    handleValidationErrors 
} = require('../middleware/validation.middleware');

// @route   POST /api/auth/register
// @desc    Inscription d'un nouvel étudiant
// @access  Public
router.post('/register', 
    validateRegister, 
    handleValidationErrors, 
    authController.register
);

// @route   POST /api/auth/login
// @desc    Connexion d'un utilisateur
// @access  Public
router.post('/login', 
    validateLogin, 
    handleValidationErrors, 
    authController.login
);

// @route   POST /api/auth/login-admin
// @desc    Connexion administrateur
// @access  Public
router.post('/login-admin', authController.loginAdmin);

// @route   POST /api/auth/logout
// @desc    Déconnexion
// @access  Private
router.post('/logout', authController.logout);

// @route   GET /api/auth/me
// @desc    Récupérer le profil de l'utilisateur connecté
// @access  Private
router.get('/me', authController.getMe);

// @route   PUT /api/auth/change-password
// @desc    Modifier le mot de passe
// @access  Private
router.put('/change-password', authController.changePassword);

module.exports = router;