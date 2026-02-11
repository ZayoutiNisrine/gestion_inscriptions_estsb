const jwt = require('jsonwebtoken');
const User = require('../models/user.model');
const Etudiant = require('../models/etudiant.model');
const { validationResult } = require('express-validator');

// @desc    Inscription d'un nouvel étudiant
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res) => {
    try {
        // Validation des données
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { 
            email, 
            password, 
            cne, 
            cin, 
            nom, 
            prenom, 
            dateNaissance, 
            telephone 
        } = req.body;

        // Vérifier si l'email existe déjà
        const existingUser = await User.findOne({ where: { email } });
        if (existingUser) {
            return res.status(400).json({
                success: false,
                message: 'Cet email est déjà utilisé'
            });
        }

        // Vérifier si le CNE existe déjà
        const existingEtudiantByCne = await Etudiant.findOne({ where: { cne } });
        if (existingEtudiantByCne) {
            return res.status(400).json({
                success: false,
                message: 'Ce CNE est déjà utilisé'
            });
        }

        // Vérifier si le CIN existe déjà
        const existingEtudiantByCin = await Etudiant.findOne({ where: { cin } });
        if (existingEtudiantByCin) {
            return res.status(400).json({
                success: false,
                message: 'Ce CIN est déjà utilisé'
            });
        }

        // Créer l'utilisateur
        const user = await User.create({
            email,
            password,
            role: 'etudiant'
        });

        // Créer le profil étudiant
        const etudiant = await Etudiant.create({
            userId: user.id,
            cne,
            cin,
            nom,
            prenom,
            dateNaissance,
            telephone: telephone || null
        });

        // Générer le token JWT
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role,
                etudiantId: etudiant.id
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '24h' }
        );

        // Mettre à jour la dernière connexion
        user.lastLogin = new Date();
        await user.save();

        res.status(201).json({
            success: true,
            message: 'Compte créé avec succès',
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                etudiant: {
                    id: etudiant.id,
                    cne: etudiant.cne,
                    nom: etudiant.nom,
                    prenom: etudiant.prenom
                }
            }
        });

    } catch (error) {
        console.error('Erreur lors de l\'inscription:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la création du compte',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// @desc    Connexion d'un utilisateur
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
    try {
        const errors = validationResult(req);
        if (!errors.isEmpty()) {
            return res.status(400).json({
                success: false,
                errors: errors.array()
            });
        }

        const { email, password } = req.body;

        // Trouver l'utilisateur avec l'email
        const user = await User.findOne({ 
            where: { email },
            include: [{
                model: Etudiant,
                as: 'Etudiant',
                required: false
            }]
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Email ou mot de passe incorrect'
            });
        }

        // Vérifier si le compte est actif
        if (!user.isActive) {
            return res.status(403).json({
                success: false,
                message: 'Votre compte est désactivé. Contactez l\'administration.'
            });
        }

        // Vérifier le mot de passe
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Email ou mot de passe incorrect'
            });
        }

        // Générer le token JWT
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role,
                etudiantId: user.Etudiant?.id || null
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '24h' }
        );

        // Mettre à jour la dernière connexion
        user.lastLogin = new Date();
        await user.save();

        res.json({
            success: true,
            message: 'Connexion réussie',
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role,
                etudiant: user.Etudiant ? {
                    id: user.Etudiant.id,
                    cne: user.Etudiant.cne,
                    nom: user.Etudiant.nom,
                    prenom: user.Etudiant.prenom
                } : null
            }
        });

    } catch (error) {
        console.error('Erreur lors de la connexion:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la connexion',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// @desc    Connexion administrateur
// @route   POST /api/auth/login-admin
// @access  Public
exports.loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;

        // Trouver l'utilisateur admin
        const user = await User.findOne({ 
            where: { email, role: 'admin' }
        });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Accès non autorisé'
            });
        }

        // Vérifier le mot de passe
        const isPasswordValid = await user.comparePassword(password);
        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: 'Email ou mot de passe incorrect'
            });
        }

        // Générer le token JWT
        const token = jwt.sign(
            { 
                id: user.id, 
                email: user.email, 
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || '24h' }
        );

        // Mettre à jour la dernière connexion
        user.lastLogin = new Date();
        await user.save();

        res.json({
            success: true,
            message: 'Connexion administrateur réussie',
            token,
            user: {
                id: user.id,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error('Erreur lors de la connexion admin:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors de la connexion',
            error: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }
};

// @desc    Récupérer le profil de l'utilisateur connecté
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
    try {
        const user = await User.findByPk(req.user.id, {
            attributes: { exclude: ['password'] },
            include: [{
                model: Etudiant,
                as: 'Etudiant',
                required: false
            }]
        });

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur non trouvé'
            });
        }

        res.json({
            success: true,
            user
        });

    } catch (error) {
        console.error('Erreur lors de la récupération du profil:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Déconnexion
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res) => {
    try {
        // Dans une application JWT, la déconnexion est gérée côté client
        // en supprimant le token. Ici, on peut simplement retourner un succès.
        res.json({
            success: true,
            message: 'Déconnexion réussie'
        });

    } catch (error) {
        console.error('Erreur lors de la déconnexion:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Modifier le mot de passe
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const userId = req.user.id;

        // Trouver l'utilisateur
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'Utilisateur non trouvé'
            });
        }

        // Vérifier l'ancien mot de passe
        const isPasswordValid = await user.comparePassword(currentPassword);
        if (!isPasswordValid) {
            return res.status(400).json({
                success: false,
                message: 'Mot de passe actuel incorrect'
            });
        }

        // Mettre à jour le mot de passe
        user.password = newPassword;
        await user.save();

        res.json({
            success: true,
            message: 'Mot de passe modifié avec succès'
        });

    } catch (error) {
        console.error('Erreur lors du changement de mot de passe:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur lors du changement de mot de passe'
        });
    }
};