const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Créer le dossier uploads s'il n'existe pas
const uploadDir = process.env.UPLOAD_PATH || './uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

// Sous-dossiers pour les types de documents
const subDirs = ['cin', 'bac', 'releves', 'photos', 'autres'];
subDirs.forEach(dir => {
    const dirPath = path.join(uploadDir, dir);
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
});

// Configuration du stockage
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        let folder = 'autres';
        
        // Déterminer le dossier en fonction du type de document
        if (file.fieldname === 'cin') folder = 'cin';
        else if (file.fieldname === 'bac') folder = 'bac';
        else if (file.fieldname === 'releve') folder = 'releves';
        else if (file.fieldname === 'photo') folder = 'photos';
        
        cb(null, path.join(uploadDir, folder));
    },
    filename: function (req, file, cb) {
        // Générer un nom de fichier unique
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, file.fieldname + '-' + uniqueSuffix + ext);
    }
});

// Filtrage des fichiers
const fileFilter = (req, file, cb) => {
    const allowedTypes = process.env.ALLOWED_FILE_TYPES?.split(',') || 
                        ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Type de fichier non autorisé. Seuls JPEG, JPG, PNG et PDF sont acceptés.'));
    }
};

// Configuration de Multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB
    }
});

module.exports = upload;