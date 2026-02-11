
               const Inscription = require('../models/inscription.model');
const Filiere = require('../models/filiere.model');
const Etudiant = require('../models/etudiant.model');

// @desc    Récupérer les filières disponibles
// @route   GET /api/inscriptions/filieres
// @access  Public
exports.getFilieres = async (req, res) => {
    try {
        const filieres = await Filiere.findAll({
            where: { isActive: true },
            attributes: ['id', 'code', 'nom', 'description', 'duree', 'coutInscription'],
            order: [['nom', 'ASC']]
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

// @desc    Récupérer les années universitaires disponibles
// @route   GET /api/inscriptions/annees
// @access  Public
exports.getAnneesUniversitaires = async (req, res) => {
    try {
        const currentYear = new Date().getFullYear();
        const anneesUniversitaires = [];
        
        // Générer les 5 dernières années et les 2 prochaines
        for (let i = 5; i >= 0; i--) {
            const year = currentYear - i;
            anneesUniversitaires.push(`${year}-${year + 1}`);
        }
        
        // Ajouter l'année en cours et la prochaine
        anneesUniversitaires.push(`${currentYear}-${currentYear + 1}`);
        anneesUniversitaires.push(`${currentYear + 1}-${currentYear + 2}`);

        // Récupérer les années existantes dans la base
        const anneesExistantes = await Inscription.findAll({
            attributes: [
                [sequelize.fn('DISTINCT', sequelize.col('anneeUniversitaire')), 'anneeUniversitaire']
            ],
            order: [['anneeUniversitaire', 'DESC']]
        });

        const anneesFromDB = anneesExistantes.map(item => item.anneeUniversitaire);
        
        // Fusionner et trier
        const toutesAnnees = [...new Set([...anneesUniversitaires, ...anneesFromDB])]
            .sort()
            .reverse();

        res.json({
            success: true,
            anneesUniversitaires: toutesAnnees
        });

    } catch (error) {
        console.error('Erreur lors de la récupération des années:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Vérifier la disponibilité d'un CNE
// @route   GET /api/inscriptions/check-cne/:cne
// @access  Public
exports.checkCne = async (req, res) => {
    try {
        const { cne } = req.params;

        const etudiant = await Etudiant.findOne({
            where: { cne },
            attributes: ['id', 'cne', 'nom', 'prenom']
        });

        if (etudiant) {
            return res.json({
                success: true,
                disponible: false,
                message: 'CNE déjà utilisé',
                etudiant
            });
        }

        res.json({
            success: true,
            disponible: true,
            message: 'CNE disponible'
        });

    } catch (error) {
        console.error('Erreur lors de la vérification du CNE:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Vérifier la disponibilité d'un CIN
// @route   GET /api/inscriptions/check-cin/:cin
// @access  Public
exports.checkCin = async (req, res) => {
    try {
        const { cin } = req.params;

        const etudiant = await Etudiant.findOne({
            where: { cin },
            attributes: ['id', 'cin', 'nom', 'prenom']
        });

        if (etudiant) {
            return res.json({
                success: true,
                disponible: false,
                message: 'CIN déjà utilisé',
                etudiant
            });
        }

        res.json({
            success: true,
            disponible: true,
            message: 'CIN disponible'
        });

    } catch (error) {
        console.error('Erreur lors de la vérification du CIN:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Vérifier la disponibilité d'un email
// @route   GET /api/inscriptions/check-email/:email
// @access  Public
exports.checkEmail = async (req, res) => {
    try {
        const { email } = req.params;

        const user = await User.findOne({
            where: { email },
            attributes: ['id', 'email']
        });

        if (user) {
            return res.json({
                success: true,
                disponible: false,
                message: 'Email déjà utilisé'
            });
        }

        res.json({
            success: true,
            disponible: true,
            message: 'Email disponible'
        });

    } catch (error) {
        console.error('Erreur lors de la vérification de l\'email:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};

// @desc    Récupérer les informations pour pré-remplir le formulaire de réinscription
// @route   GET /api/inscriptions/etudiant-info/:cne
// @access  Public
exports.getEtudiantInfoForReinscription = async (req, res) => {
    try {
        const { cne } = req.params;

        const etudiant = await Etudiant.findOne({
            where: { cne },
            include: [
                {
                    model: User,
                    attributes: ['email']
                },
                {
                    model: Inscription,
                    include: [Filiere],
                    order: [['createdAt', 'DESC']],
                    limit: 1
                }
            ]
        });

        if (!etudiant) {
            return res.status(404).json({
                success: false,
                message: 'Étudiant non trouvé avec ce CNE'
            });
        }

        // Vérifier si l'étudiant a déjà une inscription pour l'année en cours
        const currentYear = new Date().getFullYear();
        const currentAnnee = `${currentYear}-${currentYear + 1}`;
        
        const inscriptionCourante = await Inscription.findOne({
            where: {
                etudiantId: etudiant.id,
                anneeUniversitaire: currentAnnee
            }
        });

        if (inscriptionCourante) {
            return res.status(400).json({
                success: false,
                message: 'Vous avez déjà une inscription pour l\'année en cours'
            });
        }

        res.json({
            success: true,
            etudiant: {
                id: etudiant.id,
                cne: etudiant.cne,
                cin: etudiant.cin,
                nom: etudiant.nom,
                prenom: etudiant.prenom,
                dateNaissance: etudiant.dateNaissance,
                telephone: etudiant.telephone,
                email: etudiant.User.email,
                derniereInscription: etudiant.Inscriptions?.[0] || null
            }
        });

    } catch (error) {
        console.error('Erreur lors de la récupération des informations:', error);
        res.status(500).json({
            success: false,
            message: 'Erreur serveur'
        });
    }
};