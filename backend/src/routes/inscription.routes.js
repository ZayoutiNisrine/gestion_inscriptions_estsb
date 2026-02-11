const express = require('express');
const router = express.Router();
const inscriptionController = require('../controllers/inscription.controller');

// Routes publiques pour les informations d'inscription

// @route   GET /api/inscriptions/filieres
// @desc    Récupérer les filières disponibles
// @access  Public
router.get('/filieres', inscriptionController.getFilieres);

// @route   GET /api/inscriptions/annees
// @desc    Récupérer les années universitaires disponibles
// @access  Public
router.get('/annees', inscriptionController.getAnneesUniversitaires);

// @route   GET /api/inscriptions/check-cne/:cne
// @desc    Vérifier la disponibilité d'un CNE
// @access  Public
router.get('/check-cne/:cne', inscriptionController.checkCne);

// @route   GET /api/inscriptions/check-cin/:cin
// @desc    Vérifier la disponibilité d'un CIN
// @access  Public
router.get('/check-cin/:cin', inscriptionController.checkCin);

// @route   GET /api/inscriptions/check-email/:email
// @desc    Vérifier la disponibilité d'un email
// @access  Public
router.get('/check-email/:email', inscriptionController.checkEmail);

// @route   GET /api/inscriptions/etudiant-info/:cne
// @desc    Récupérer les informations pour pré-remplir le formulaire de réinscription
// @access  Public
router.get('/etudiant-info/:cne', inscriptionController.getEtudiantInfoForReinscription);

module.exports = router;