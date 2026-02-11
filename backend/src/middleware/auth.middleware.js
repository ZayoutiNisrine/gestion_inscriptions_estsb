const jwt = require('jsonwebtoken');
const User = require('../models/user.model');

// Middleware pour vérifier le token JWT
exports.verifyToken = async (req, res, next) => {
    try {
        // Récupérer le token du header Authorization
        const authHeader = req.headers.authorization;
        
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'Accès non autorisé. Token manquant.'
            });
        }

        const token = authHeader.split(' ')[1];

        // Vérifier le token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Vérifier si l'utilisateur existe toujours
        const user = await User.findByPk(decoded.id);
        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: 'Utilisateur non trouvé ou compte désactivé'
            });
        }

        // Ajouter les informations de l'utilisateur à la requête
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            etudiantId: decoded.etudiantId || null
        };

        next();
    } catch (error) {
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Token invalide'
            });
        }
        
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expiré'
            });
        }

        console.error('Erreur lors de la vérification du token:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// Middleware pour vérifier le rôle admin
exports.isAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Accès réservé aux administrateurs'
        });
    }
    next();
};

// Middleware pour vérifier le rôle étudiant
exports.isEtudiant = (req, res, next) => {
    if (req.user.role !== 'etudiant') {
        return res.status(403).json({
            success: false,
            message: 'Accès réservé aux étudiants'
        });
    }
    next();
};

// Middleware pour vérifier si l'utilisateur est propriétaire de la ressource
exports.isOwnerOrAdmin = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;
        const userRole = req.user.role;

        // Si admin, autoriser l'accès
        if (userRole === 'admin') {
            return next();
        }

        // Si étudiant, vérifier s'il est propriétaire de la ressource
        if (userRole === 'etudiant') {
            // Pour les routes concernant les étudiants
            if (req.baseUrl.includes('etudiant')) {
                if (parseInt(id) === req.user.etudiantId) {
                    return next();
                }
            }
        }

        return res.status(403).json({
            success: false,
            message: 'Accès non autorisé à cette ressource'
        });

    } catch (error) {
        console.error('Erreur dans le middleware isOwnerOrAdmin:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};