const { body, param, query, validationResult } = require('express-validator');
const Etudiant = require('../models/etudiant.model');
const User = require('../models/user.model');
const Filiere = require('../models/filiere.model');

// Validation pour l'inscription
exports.validateRegister = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Veuillez fournir un email valide')
        .custom(async (email) => {
            const existingUser = await User.findOne({ where: { email } });
            if (existingUser) {
                throw new Error('Cet email est déjà utilisé');
            }
            return true;
        }),
    
    body('password')
        .isLength({ min: 6 })
        .withMessage('Le mot de passe doit contenir au moins 6 caractères')
        .matches(/^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])/)
        .withMessage('Le mot de passe doit contenir au moins une majuscule, une minuscule et un chiffre'),
    
    body('cne')
        .notEmpty()
        .withMessage('Le CNE est requis')
        .custom(async (cne) => {
            const existingEtudiant = await Etudiant.findOne({ where: { cne } });
            if (existingEtudiant) {
                throw new Error('Ce CNE est déjà utilisé');
            }
            return true;
        }),
    
    body('cin')
        .notEmpty()
        .withMessage('Le CIN est requis')
        .custom(async (cin) => {
            const existingEtudiant = await Etudiant.findOne({ where: { cin } });
            if (existingEtudiant) {
                throw new Error('Ce CIN est déjà utilisé');
            }
            return true;
        }),
    
    body('nom')
        .notEmpty()
        .withMessage('Le nom est requis')
        .isLength({ max: 50 })
        .withMessage('Le nom ne peut pas dépasser 50 caractères'),
    
    body('prenom')
        .notEmpty()
        .withMessage('Le prénom est requis')
        .isLength({ max: 50 })
        .withMessage('Le prénom ne peut pas dépasser 50 caractères'),
    
    body('dateNaissance')
        .isDate()
        .withMessage('Veuillez fournir une date de naissance valide'),
    
    body('telephone')
        .optional()
        .matches(/^[0-9]{10}$/)
        .withMessage('Le numéro de téléphone doit contenir 10 chiffres')
];

// Validation pour la connexion
exports.validateLogin = [
    body('email')
        .isEmail()
        .normalizeEmail()
        .withMessage('Veuillez fournir un email valide'),
    
    body('password')
        .notEmpty()
        .withMessage('Le mot de passe est requis')
];

// Validation pour l'inscription/réinscription
exports.validateInscription = [
    body('filiereId')
        .isInt()
        .withMessage('L\'ID de la filière doit être un nombre')
        .custom(async (filiereId) => {
            const filiere = await Filiere.findOne({ 
                where: { id: filiereId, isActive: true } 
            });
            if (!filiere) {
                throw new Error('Filière non trouvée ou inactive');
            }
            return true;
        }),
    
    body('anneeUniversitaire')
        .matches(/^\d{4}-\d{4}$/)
        .withMessage('Le format de l\'année universitaire doit être AAAA-AAAA (ex: 2024-2025)'),
    
    body('montant')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Le montant doit être un nombre positif')
];

// Validation pour la mise à jour du profil
exports.validateUpdateProfile = [
    body('nom')
        .optional()
        .isLength({ max: 50 })
        .withMessage('Le nom ne peut pas dépasser 50 caractères'),
    
    body('prenom')
        .optional()
        .isLength({ max: 50 })
        .withMessage('Le prénom ne peut pas dépasser 50 caractères'),
    
    body('telephone')
        .optional()
        .matches(/^[0-9]{10}$/)
        .withMessage('Le numéro de téléphone doit contenir 10 chiffres'),
    
    body('adresse')
        .optional()
        .isLength({ max: 500 })
        .withMessage('L\'adresse ne peut pas dépasser 500 caractères'),
    
    body('genre')
        .optional()
        .isIn(['M', 'F'])
        .withMessage('Le genre doit être M ou F'),
    
    body('situationFamiliale')
        .optional()
        .isIn(['célibataire', 'marié(e)', 'divorcé(e)', 'veuf(ve)'])
        .withMessage('Situation familiale non valide')
];

// Validation pour la création d'une filière
exports.validateFiliere = [
    body('code')
        .notEmpty()
        .withMessage('Le code de la filière est requis')
        .isLength({ max: 10 })
        .withMessage('Le code ne peut pas dépasser 10 caractères')
        .custom(async (code) => {
            const existingFiliere = await Filiere.findOne({ where: { code } });
            if (existingFiliere) {
                throw new Error('Ce code de filière est déjà utilisé');
            }
            return true;
        }),
    
    body('nom')
        .notEmpty()
        .withMessage('Le nom de la filière est requis')
        .isLength({ max: 100 })
        .withMessage('Le nom ne peut pas dépasser 100 caractères'),
    
    body('duree')
        .optional()
        .isInt({ min: 1, max: 5 })
        .withMessage('La durée doit être entre 1 et 5 ans'),
    
    body('capacite')
        .optional()
        .isInt({ min: 1 })
        .withMessage('La capacité doit être un nombre positif'),
    
    body('coutInscription')
        .optional()
        .isFloat({ min: 0 })
        .withMessage('Le coût d\'inscription doit être un nombre positif')
];

// Middleware pour gérer les résultats de validation
exports.handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(err => ({
                field: err.param,
                message: err.msg
            }))
        });
    }
    next();
};

// Validation des paramètres d'ID
exports.validateIdParam = [
    param('id')
        .isInt()
        .withMessage('L\'ID doit être un nombre'),
    
    (req, res, next) => {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }
        next();
    }
];