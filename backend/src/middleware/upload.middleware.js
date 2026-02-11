const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { promisify } = require('util');

// Configuration de Multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        let folder = 'autres';
        
        // Déterminer le dossier en fonction du type de document
        if (file.fieldname === 'cin') {
            folder = 'cin';
        } else if (file.fieldname === 'bac') {
            folder = 'bac';
        } else if (file.fieldname === 'releve') {
            folder = 'releves';
        } else if (file.fieldname === 'photo') {
            folder = 'photos';
        }
        
        const uploadPath = path.join(process.env.UPLOAD_PATH || './uploads', folder);
        
        // Créer le dossier s'il n'existe pas
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        // Générer un nom de fichier unique
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        const filename = file.fieldname + '-' + uniqueSuffix + extension;
        
        cb(null, filename);
    }
});

// Filtrage des fichiers
const fileFilter = (req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'image/jpeg,image/jpg,image/png,application/pdf')
        .split(',');
    
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error(`Type de fichier non autorisé. Types acceptés: ${allowedTypes.join(', ')}`), false);
    }
};

// Configuration de Multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB par défaut
    }
});

// Middleware pour gérer les erreurs d'upload
const handleUploadError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                message: `Fichier trop volumineux. Taille maximale: ${process.env.MAX_FILE_SIZE || 5 * 1024 * 1024} bytes`
            });
        }
        return res.status(400).json({
            success: false,
            message: `Erreur lors de l'upload: ${err.message}`
        });
    } else if (err) {
        return res.status(400).json({
            success: false,
            message: err.message
        });
    }
    next();
};

// Fonction pour supprimer un fichier
const deleteFile = async (filePath) => {
    try {
        await promisify(fs.unlink)(filePath);
        return true;
    } catch (error) {
        console.error('Erreur lors de la suppression du fichier:', error);
        return false;
    }
};

module.exports = {
    upload,
    handleUploadError,
    deleteFile
};