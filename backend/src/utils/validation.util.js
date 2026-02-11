// Fonctions de validation personnalisées

// Valider un email
exports.isValidEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
};

// Valider un numéro de téléphone marocain
exports.isValidMoroccanPhone = (phone) => {
    const phoneRegex = /^(?:(?:\+|00)212|0)[5-7]\d{8}$/;
    return phoneRegex.test(phone);
};

// Valider un CNE (exemple: format marocain)
exports.isValidCNE = (cne) => {
    // Format: L123456789 ou P123456789 (10 caractères)
    const cneRegex = /^[A-Z][0-9]{9}$/;
    return cneRegex.test(cne.toUpperCase());
};

// Valider un CIN marocain
exports.isValidCIN = (cin) => {
    // Format: AA123456 ou AB123456 (8 caractères)
    const cinRegex = /^[A-Z]{2}[0-9]{6}$/;
    return cinRegex.test(cin.toUpperCase());
};

// Valider une date de naissance (doit être d'au moins 16 ans)
exports.isValidBirthDate = (dateString) => {
    const birthDate = new Date(dateString);
    const today = new Date();
    const minAgeDate = new Date(today.getFullYear() - 16, today.getMonth(), today.getDate());
    
    return birthDate <= minAgeDate && birthDate > new Date('1900-01-01');
};

// Valider une année universitaire (format: 2024-2025)
exports.isValidAcademicYear = (year) => {
    const yearRegex = /^\d{4}-\d{4}$/;
    if (!yearRegex.test(year)) return false;
    
    const [start, end] = year.split('-').map(Number);
    return end === start + 1 && start >= 2000 && start <= 2100;
};

// Valider un mot de passe fort
exports.isStrongPassword = (password) => {
    // Au moins 8 caractères, une majuscule, une minuscule, un chiffre
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
};

// Valider un montant (positif, avec 2 décimales max)
exports.isValidAmount = (amount) => {
    const amountRegex = /^\d+(\.\d{1,2})?$/;
    return amountRegex.test(amount) && parseFloat(amount) >= 0;
};

// Valider une adresse (format basique)
exports.isValidAddress = (address) => {
    return address && address.trim().length >= 5 && address.length <= 500;
};

// Fonction pour nettoyer les entrées
exports.sanitizeInput = (input) => {
    if (typeof input !== 'string') return input;
    
    return input
        .trim()
        .replace(/[<>]/g, '') // Supprimer les balises HTML
        .replace(/\\/g, '\\\\') // Échapper les backslashes
        .substring(0, 1000); // Limiter la longueur
};

// Fonction pour formater un numéro de téléphone
exports.formatPhoneNumber = (phone) => {
    if (!phone) return '';
    
    // Supprimer tous les caractères non numériques
    const cleaned = phone.replace(/\D/g, '');
    
    // Formater selon la longueur
    if (cleaned.length === 10) {
        return cleaned.replace(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4 $5');
    } else if (cleaned.length === 12 && cleaned.startsWith('212')) {
        return cleaned.replace(/(\d{3})(\d{2})(\d{2})(\d{2})(\d{2})(\d{1})/, '+$1 $2 $3 $4 $5 $6');
    }
    
    return phone;
};

// Fonction pour valider un ensemble de données
exports.validateData = (data, rules) => {
    const errors = [];
    
    for (const [field, rule] of Object.entries(rules)) {
        const value = data[field];
        
        // Vérifier les champs requis
        if (rule.required && (value === undefined || value === null || value === '')) {
            errors.push(`${field} est requis`);
            continue;
        }
        
        if (value !== undefined && value !== null && value !== '') {
            // Type de validation
            if (rule.type) {
                switch (rule.type) {
                    case 'email':
                        if (!this.isValidEmail(value)) {
                            errors.push(`${field} doit être un email valide`);
                        }
                        break;
                        
                    case 'phone':
                        if (!this.isValidMoroccanPhone(value)) {
                            errors.push(`${field} doit être un numéro de téléphone marocain valide`);
                        }
                        break;
                        
                    case 'cne':
                        if (!this.isValidCNE(value)) {
                            errors.push(`${field} doit être un CNE valide (format: L123456789)`);
                        }
                        break;
                        
                    case 'cin':
                        if (!this.isValidCIN(value)) {
                            errors.push(`${field} doit être un CIN valide (format: AA123456)`);
                        }
                        break;
                        
                    case 'date':
                        if (rule.minAge && !this.isValidBirthDate(value)) {
                            errors.push(`${field} doit correspondre à un âge d'au moins ${rule.minAge} ans`);
                        }
                        break;
                        
                    case 'password':
                        if (!this.isStrongPassword(value)) {
                            errors.push(`${field} doit contenir au moins 8 caractères, une majuscule, une minuscule et un chiffre`);
                        }
                        break;
                        
                    case 'amount':
                        if (!this.isValidAmount(value)) {
                            errors.push(`${field} doit être un montant valide`);
                        }
                        break;
                }
            }
            
            // Longueur minimale
            if (rule.minLength && value.length < rule.minLength) {
                errors.push(`${field} doit contenir au moins ${rule.minLength} caractères`);
            }
            
            // Longueur maximale
            if (rule.maxLength && value.length > rule.maxLength) {
                errors.push(`${field} ne peut pas dépasser ${rule.maxLength} caractères`);
            }
            
            // Pattern regex
            if (rule.pattern && !rule.pattern.test(value)) {
                errors.push(`${field} ne respecte pas le format requis`);
            }
        }
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
};

// Fonction pour valider un fichier uploadé
exports.validateFile = (file, options = {}) => {
    const {
        allowedTypes = ['image/jpeg', 'image/png', 'application/pdf'],
        maxSize = 5 * 1024 * 1024, // 5MB par défaut
        minSize = 1 // 1 byte minimum
    } = options;
    
    const errors = [];
    
    if (!file) {
        errors.push('Aucun fichier fourni');
        return { isValid: false, errors };
    }
    
    // Vérifier le type
    if (!allowedTypes.includes(file.mimetype)) {
        errors.push(`Type de fichier non autorisé. Types acceptés: ${allowedTypes.join(', ')}`);
    }
    
    // Vérifier la taille
    if (file.size < minSize) {
        errors.push(`Le fichier est trop petit (minimum: ${minSize} bytes)`);
    }
    
    if (file.size > maxSize) {
        errors.push(`Le fichier est trop volumineux (maximum: ${maxSize} bytes)`);
    }
    
    return {
        isValid: errors.length === 0,
        errors
    };
};