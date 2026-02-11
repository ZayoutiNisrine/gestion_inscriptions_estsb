const fs = require('fs');
const path = require('path');
const { promisify } = require('util');

const stat = promisify(fs.stat);
const unlink = promisify(fs.unlink);
const readdir = promisify(fs.readdir);

// Fonction pour valider le type de fichier
exports.validateFileType = (file, allowedTypes) => {
    if (!allowedTypes.includes(file.mimetype)) {
        throw new Error(`Type de fichier non autorisé. Types acceptés: ${allowedTypes.join(', ')}`);
    }
    return true;
};

// Fonction pour valider la taille du fichier
exports.validateFileSize = (file, maxSize) => {
    if (file.size > maxSize) {
        throw new Error(`Fichier trop volumineux. Taille maximale: ${maxSize} bytes`);
    }
    return true;
};

// Fonction pour générer un nom de fichier unique
exports.generateUniqueFilename = (originalName, prefix = '') => {
    const timestamp = Date.now();
    const random = Math.round(Math.random() * 1E9);
    const extension = path.extname(originalName);
    const basename = path.basename(originalName, extension);
    
    const safeBasename = basename
        .replace(/[^a-zA-Z0-9]/g, '_')
        .substring(0, 50);
    
    return `${prefix}${safeBasename}_${timestamp}_${random}${extension}`;
};

// Fonction pour créer un dossier s'il n'existe pas
exports.ensureDirectoryExists = (dirPath) => {
    if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
    }
    return dirPath;
};

// Fonction pour supprimer un fichier
exports.deleteFile = async (filePath) => {
    try {
        await unlink(filePath);
        return true;
    } catch (error) {
        if (error.code !== 'ENOENT') {
            console.error('Erreur lors de la suppression du fichier:', error);
        }
        return false;
    }
};

// Fonction pour obtenir les informations d'un fichier
exports.getFileInfo = async (filePath) => {
    try {
        const stats = await stat(filePath);
        const extension = path.extname(filePath).toLowerCase();
        
        return {
            exists: true,
            size: stats.size,
            created: stats.birthtime,
            modified: stats.mtime,
            extension,
            isImage: ['.jpg', '.jpeg', '.png', '.gif', '.bmp'].includes(extension),
            isPdf: extension === '.pdf'
        };
    } catch (error) {
        if (error.code === 'ENOENT') {
            return { exists: false };
        }
        throw error;
    }
};

// Fonction pour lister les fichiers d'un dossier
exports.listFiles = async (dirPath, options = {}) => {
    const {
        extensions = [],
        minSize = 0,
        maxSize = Infinity,
        includeSubdirectories = false
    } = options;

    try {
        const files = [];
        
        const listFilesRecursive = async (currentPath) => {
            const items = await readdir(currentPath, { withFileTypes: true });
            
            for (const item of items) {
                const fullPath = path.join(currentPath, item.name);
                
                if (item.isDirectory() && includeSubdirectories) {
                    await listFilesRecursive(fullPath);
                } else if (item.isFile()) {
                    const fileInfo = await this.getFileInfo(fullPath);
                    
                    // Filtrer par extension si spécifié
                    if (extensions.length > 0 && !extensions.includes(fileInfo.extension)) {
                        continue;
                    }
                    
                    // Filtrer par taille
                    if (fileInfo.size < minSize || fileInfo.size > maxSize) {
                        continue;
                    }
                    
                    files.push({
                        path: fullPath,
                        name: item.name,
                        ...fileInfo,
                        relativePath: path.relative(dirPath, fullPath)
                    });
                }
            }
        };
        
        await listFilesRecursive(dirPath);
        return files;
        
    } catch (error) {
        if (error.code === 'ENOENT') {
            return [];
        }
        throw error;
    }
};

// Fonction pour calculer la taille d'un dossier
exports.getDirectorySize = async (dirPath) => {
    try {
        const files = await this.listFiles(dirPath, { includeSubdirectories: true });
        
        return files.reduce((total, file) => total + file.size, 0);
        
    } catch (error) {
        console.error('Erreur lors du calcul de la taille du dossier:', error);
        return 0;
    }
};

// Fonction pour nettoyer les fichiers temporaires
exports.cleanTempFiles = async (tempDir, maxAgeHours = 24) => {
    try {
        const files = await this.listFiles(tempDir);
        const now = Date.now();
        const maxAgeMs = maxAgeHours * 60 * 60 * 1000;
        
        let deletedCount = 0;
        
        for (const file of files) {
            const fileAge = now - file.created.getTime();
            
            if (fileAge > maxAgeMs) {
                await this.deleteFile(file.path);
                deletedCount++;
            }
        }
        
        return {
            success: true,
            deletedCount,
            message: `Supprimé ${deletedCount} fichier(s) temporaire(s)`
        };
        
    } catch (error) {
        console.error('Erreur lors du nettoyage des fichiers temporaires:', error);
        return {
            success: false,
            deletedCount: 0,
            message: error.message
        };
    }
};