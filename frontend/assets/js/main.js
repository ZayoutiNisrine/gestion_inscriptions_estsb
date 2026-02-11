/**
 * ESTSB - Gestion des Inscriptions
 * Fichier JavaScript principal
 */

// Configuration globale
const CONFIG = {
    API_BASE_URL: 'http://localhost:3000/api',
    APP_NAME: 'ESTSB - Gestion des Inscriptions',
    VERSION: '1.0.0',
    DEBUG: true,
    
    // Routes API
    API_ENDPOINTS: {
        AUTH: {
            LOGIN: '/auth/login',
            LOGOUT: '/auth/logout',
            REGISTER: '/auth/register',
            FORGOT_PASSWORD: '/auth/forgot-password',
            RESET_PASSWORD: '/auth/reset-password'
        },
        ETUDIANTS: {
            BASE: '/etudiants',
            INSCRIPTION: '/etudiants/inscription',
            DOCUMENTS: '/etudiants/documents',
            STATUT: '/etudiants/statut',
            PROFILE: '/etudiants/profile'
        },
        ADMIN: {
            ETUDIANTS: '/admin/etudiants',
            INSCRIPTIONS: '/admin/inscriptions',
            FILIERES: '/admin/filieres',
            STATISTIQUES: '/admin/statistiques',
            RAPPORTS: '/admin/rapports'
        },
        FILIERES: {
            BASE: '/filieres',
            DUT: '/filieres/dut',
            BACHELOR: '/filieres/bachelor'
        }
    }
};

// Classe utilitaire principale
class ESTSBApp {
    constructor() {
        this.init();
    }

    init() {
        console.log(`${CONFIG.APP_NAME} v${CONFIG.VERSION}`);
        this.setupEventListeners();
        this.checkAuth();
        this.setupGlobalHandlers();
    }

    // Vérification de l'authentification
    checkAuth() {
        const token = localStorage.getItem('est_token');
        const userType = localStorage.getItem('user_type');
        const currentPage = window.location.pathname;

        // Pages qui nécessitent une authentification
        const protectedPages = [
            '/pages/etudiant/',
            '/pages/admin/'
        ];

        // Pages publiques
        const publicPages = [
            '/index.html',
            '/pages/public/login.html',
            '/pages/public/forgot-password.html'
        ];

        const isProtectedPage = protectedPages.some(page => currentPage.includes(page));
        const isPublicPage = publicPages.some(page => currentPage.endsWith(page));

        if (isProtectedPage && !token) {
            window.location.href = '/pages/public/login.html';
            return false;
        }

        if (token && isPublicPage && !currentPage.includes('login')) {
            this.redirectBasedOnRole(userType);
        }

        return !!token;
    }

    // Redirection basée sur le rôle
    redirectBasedOnRole(userType) {
        switch(userType) {
            case 'etudiant':
                window.location.href = '/pages/etudiant/dashboard.html';
                break;
            case 'admin':
                window.location.href = '/pages/admin/dashboard.html';
                break;
            default:
                window.location.href = '/index.html';
        }
    }

    // Configuration des écouteurs d'événements globaux
    setupEventListeners() {
        // Gestion de la déconnexion
        document.addEventListener('click', (e) => {
            if (e.target.closest('#logout-btn') || e.target.closest('#admin-logout')) {
                e.preventDefault();
                this.logout();
            }
        });

        // Gestion des formulaires
        document.addEventListener('submit', (e) => {
            const form = e.target;
            if (form.id === 'login-form') {
                e.preventDefault();
                this.handleLogin(form);
            }
            if (form.id === 'inscriptionForm') {
                e.preventDefault();
                this.handleInscription(form);
            }
        });

        // Navigation mobile
        document.addEventListener('click', (e) => {
            if (e.target.closest('.hamburger')) {
                this.toggleMobileMenu();
            }
        });

        // Fermeture des modales
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal') || 
                e.target.classList.contains('close-modal')) {
                this.closeModal(e.target.closest('.modal'));
            }
        });

        // Échap pour fermer les modales
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeAllModals();
            }
        });
    }

    // Configuration des gestionnaires globaux
    setupGlobalHandlers() {
        // Gestion des messages toast
        this.setupToastHandler();
        
        // Gestion du chargement
        this.setupLoadingHandler();
        
        // Gestion des erreurs réseau
        this.setupErrorHandler();
    }

    // Gestionnaire de connexion
    async handleLogin(form) {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        try {
            this.showLoading('Connexion en cours...');
            
            const response = await fetch(`${CONFIG.API_BASE_URL}${CONFIG.API_ENDPOINTS.AUTH.LOGIN}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.saveAuthData(result);
                this.showToast('Connexion réussie!', 'success');
                this.redirectBasedOnRole(data.user_type);
            } else {
                throw new Error(result.message || 'Échec de la connexion');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showToast(error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Gestion de l'inscription
    async handleInscription(form) {
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        // Validation des données
        if (!this.validateInscriptionData(data)) {
            return;
        }

        try {
            this.showLoading('Envoi de votre inscription...');
            
            const response = await fetch(`${CONFIG.API_BASE_URL}${CONFIG.API_ENDPOINTS.ETUDIANTS.INSCRIPTION}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                this.showToast('Inscription soumise avec succès!', 'success');
                
                // Redirection après succès
                setTimeout(() => {
                    window.location.href = '/pages/etudiant/dashboard.html';
                }, 2000);
            } else {
                throw new Error(result.message || "Erreur lors de l'inscription");
            }
        } catch (error) {
            console.error('Inscription error:', error);
            this.showToast(error.message, 'error');
        } finally {
            this.hideLoading();
        }
    }

    // Validation des données d'inscription
    validateInscriptionData(data) {
        const errors = [];

        // Validation du CIN
        if (!data.cin || data.cin.length < 6) {
            errors.push('CIN invalide');
        }

        // Validation de l'email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(data.email)) {
            errors.push('Email invalide');
        }

        // Validation du téléphone
        const phoneRegex = /^0[5-7][0-9]{8}$/;
        if (!phoneRegex.test(data.telephone)) {
            errors.push('Numéro de téléphone invalide');
        }

        // Validation de la date de naissance
        const birthDate = new Date(data.date_naissance);
        const today = new Date();
        const age = today.getFullYear() - birthDate.getFullYear();
        
        if (age < 16) {
            errors.push('Vous devez avoir au moins 16 ans');
        }

        if (errors.length > 0) {
            this.showToast(errors.join(', '), 'error');
            return false;
        }

        return true;
    }

    // Sauvegarde des données d'authentification
    saveAuthData(authData) {
        localStorage.setItem('est_token', authData.token);
        localStorage.setItem('user_type', authData.userType);
        localStorage.setItem('user_data', JSON.stringify(authData.user));
        
        if (authData.expiresIn) {
            const expiryDate = new Date();
            expiryDate.setSeconds(expiryDate.getSeconds() + authData.expiresIn);
            localStorage.setItem('token_expiry', expiryDate.toISOString());
        }
    }

    // Déconnexion
    logout() {
        // Appel API de déconnexion
        fetch(`${CONFIG.API_BASE_URL}${CONFIG.API_ENDPOINTS.AUTH.LOGOUT}`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${localStorage.getItem('est_token')}`
            }
        }).catch(error => {
            console.error('Logout API error:', error);
        });

        // Nettoyage du localStorage
        localStorage.removeItem('est_token');
        localStorage.removeItem('user_type');
        localStorage.removeItem('user_data');
        localStorage.removeItem('token_expiry');

        // Redirection
        this.showToast('Déconnexion réussie', 'success');
        setTimeout(() => {
            window.location.href = '/pages/public/login.html';
        }, 1000);
    }

    // Gestionnaire de toast
    setupToastHandler() {
        // Création du conteneur de toast s'il n'existe pas
        if (!document.getElementById('toast-container')) {
            const toastContainer = document.createElement('div');
            toastContainer.id = 'toast-container';
            toastContainer.className = 'toast-container';
            document.body.appendChild(toastContainer);
        }
    }

    // Affichage d'un message toast
    showToast(message, type = 'info') {
        const toastContainer = document.getElementById('toast-container') || document.body;
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        // Icône selon le type
        let icon = 'info-circle';
        switch(type) {
            case 'success': icon = 'check-circle'; break;
            case 'error': icon = 'exclamation-circle'; break;
            case 'warning': icon = 'exclamation-triangle'; break;
        }

        toast.innerHTML = `
            <div class="toast-content">
                <i class="fas fa-${icon}"></i>
                <span>${message}</span>
            </div>
            <button class="toast-close">
                <i class="fas fa-times"></i>
            </button>
        `;

        toastContainer.appendChild(toast);

        // Animation d'entrée
        setTimeout(() => toast.classList.add('show'), 10);

        // Fermeture automatique
        const autoClose = setTimeout(() => {
            this.closeToast(toast);
        }, 5000);

        // Fermeture manuelle
        toast.querySelector('.toast-close').addEventListener('click', () => {
            clearTimeout(autoClose);
            this.closeToast(toast);
        });
    }

    // Fermeture d'un toast
    closeToast(toast) {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    }

    // Gestionnaire de chargement
    setupLoadingHandler() {
        // Styles pour le loader
        if (!document.querySelector('#loading-styles')) {
            const style = document.createElement('style');
            style.id = 'loading-styles';
            style.textContent = `
                .loading-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(255, 255, 255, 0.9);
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    z-index: 9999;
                }
                .loading-spinner {
                    width: 50px;
                    height: 50px;
                    border: 5px solid #f3f3f3;
                    border-top: 5px solid #3498db;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `;
            document.head.appendChild(style);
        }
    }

    // Affichage du loader
    showLoading(message = 'Chargement...') {
        if (document.querySelector('.loading-overlay')) return;

        const overlay = document.createElement('div');
        overlay.className = 'loading-overlay';
        overlay.innerHTML = `
            <div class="loading-spinner"></div>
            <p style="margin-top: 20px; color: #333;">${message}</p>
        `;
        document.body.appendChild(overlay);
    }

    // Masquage du loader
    hideLoading() {
        const overlay = document.querySelector('.loading-overlay');
        if (overlay) {
            overlay.remove();
        }
    }

    // Gestionnaire d'erreurs
    setupErrorHandler() {
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            this.showToast('Une erreur est survenue', 'error');
        });

        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
        });
    }

    // Gestion des modales
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.style.display = 'block';
            document.body.style.overflow = 'hidden';
        }
    }

    closeModal(modal) {
        if (modal) {
            modal.style.display = 'none';
            document.body.style.overflow = 'auto';
        }
    }

    closeAllModals() {
        document.querySelectorAll('.modal').forEach(modal => {
            this.closeModal(modal);
        });
    }

    // Navigation mobile
    toggleMobileMenu() {
        const navMenu = document.querySelector('.nav-menu');
        const hamburger = document.querySelector('.hamburger');
        
        if (navMenu) {
            navMenu.classList.toggle('active');
            hamburger?.classList.toggle('active');
        }
    }

    // Service API
    async apiRequest(endpoint, options = {}) {
        const token = localStorage.getItem('est_token');
        
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
                'Authorization': token ? `Bearer ${token}` : ''
            }
        };

        const config = { ...defaultOptions, ...options };

        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, config);
            
            // Vérification du token expiré
            if (response.status === 401) {
                this.logout();
                throw new Error('Session expirée. Veuillez vous reconnecter.');
            }

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Erreur serveur');
            }

            return data;
        } catch (error) {
            console.error('API Request error:', error);
            throw error;
        }
    }

    // Upload de fichiers
    async uploadFile(endpoint, file, additionalData = {}) {
        const token = localStorage.getItem('est_token');
        const formData = new FormData();
        
        formData.append('file', file);
        
        // Ajout des données supplémentaires
        Object.keys(additionalData).forEach(key => {
            formData.append(key, additionalData[key]);
        });

        try {
            const response = await fetch(`${CONFIG.API_BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: {
                    'Authorization': token ? `Bearer ${token}` : ''
                },
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Erreur lors de l\'upload');
            }

            return data;
        } catch (error) {
            console.error('Upload error:', error);
            throw error;
        }
    }

    // Gestion des dates
    formatDate(date, format = 'fr-FR') {
        const dateObj = new Date(date);
        return dateObj.toLocaleDateString(format, {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    }

    formatDateTime(date, format = 'fr-FR') {
        const dateObj = new Date(date);
        return dateObj.toLocaleDateString(format, {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Validation
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    validatePhone(phone) {
        const re = /^0[5-7][0-9]{8}$/;
        return re.test(phone);
    }

    validateCIN(cin) {
        return cin && cin.length >= 6;
    }

    // Gestion du stockage local
    setLocalData(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch (error) {
            console.error('Error saving to localStorage:', error);
        }
    }

    getLocalData(key) {
        try {
            const data = localStorage.getItem(key);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return null;
        }
    }

    removeLocalData(key) {
        localStorage.removeItem(key);
    }

    // Gestion des formulaires multi-étapes
    setupMultiStepForm(formId) {
        const form = document.getElementById(formId);
        if (!form) return;

        const steps = form.querySelectorAll('.form-step');
        const prevBtn = form.querySelector('#prevBtn');
        const nextBtn = form.querySelector('#nextBtn');
        const submitBtn = form.querySelector('#submitBtn');
        const progressSteps = document.querySelectorAll('.progress-step');

        let currentStep = 0;

        // Initialisation
        this.updateFormSteps();

        // Événements
        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                if (this.validateStep(currentStep)) {
                    currentStep++;
                    this.updateFormSteps();
                }
            });
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                currentStep--;
                this.updateFormSteps();
            });
        }

        // Mise à jour des étapes
        this.updateFormSteps = () => {
            steps.forEach((step, index) => {
                step.classList.toggle('active', index === currentStep);
            });

            progressSteps.forEach((step, index) => {
                step.classList.toggle('active', index <= currentStep);
            });

            // Gestion des boutons
            if (prevBtn) {
                prevBtn.disabled = currentStep === 0;
            }

            if (nextBtn && submitBtn) {
                if (currentStep === steps.length - 1) {
                    nextBtn.style.display = 'none';
                    submitBtn.style.display = 'block';
                } else {
                    nextBtn.style.display = 'block';
                    submitBtn.style.display = 'none';
                }
            }
        };

        // Validation d'étape
        this.validateStep = (stepIndex) => {
            const currentStepEl = steps[stepIndex];
            const inputs = currentStepEl.querySelectorAll('input[required], select[required], textarea[required]');
            
            let isValid = true;
            
            inputs.forEach(input => {
                if (!input.value.trim()) {
                    isValid = false;
                    input.classList.add('error');
                    this.showToast(`Le champ "${input.previousElementSibling?.textContent}" est requis`, 'error');
                } else {
                    input.classList.remove('error');
                }
            });

            return isValid;
        };
    }

    // Initialisation des tooltips
    setupTooltips() {
        const tooltips = document.querySelectorAll('[data-tooltip]');
        
        tooltips.forEach(element => {
            element.addEventListener('mouseenter', (e) => {
                const tooltipText = element.getAttribute('data-tooltip');
                const tooltip = document.createElement('div');
                tooltip.className = 'tooltip';
                tooltip.textContent = tooltipText;
                
                document.body.appendChild(tooltip);
                
                const rect = element.getBoundingClientRect();
                tooltip.style.top = `${rect.top - tooltip.offsetHeight - 10}px`;
                tooltip.style.left = `${rect.left + (rect.width / 2) - (tooltip.offsetWidth / 2)}px`;
                
                element.tooltip = tooltip;
            });
            
            element.addEventListener('mouseleave', () => {
                if (element.tooltip) {
                    element.tooltip.remove();
                    element.tooltip = null;
                }
            });
        });
    }

    // Copie dans le presse-papier
    copyToClipboard(text, successMessage = 'Copié dans le presse-papier') {
        navigator.clipboard.writeText(text)
            .then(() => this.showToast(successMessage, 'success'))
            .catch(err => {
                console.error('Copy failed:', err);
                this.showToast('Échec de la copie', 'error');
            });
    }

    // Génération de PDF
    generatePDF(elementId, filename = 'document.pdf') {
        const element = document.getElementById(elementId);
        if (!element) return;

        // Utilisation de html2pdf si disponible
        if (typeof html2pdf !== 'undefined') {
            const opt = {
                margin: 1,
                filename: filename,
                image: { type: 'jpeg', quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' }
            };

            html2pdf().from(element).set(opt).save();
        } else {
            this.showToast('Fonctionnalité PDF non disponible', 'warning');
        }
    }

    // Exportation de données
    exportToCSV(data, filename = 'export.csv') {
        if (!data || !data.length) {
            this.showToast('Aucune donnée à exporter', 'warning');
            return;
        }

        const headers = Object.keys(data[0]);
        const csvRows = [
            headers.join(','),
            ...data.map(row => headers.map(header => {
                const cell = row[header];
                return typeof cell === 'string' ? `"${cell.replace(/"/g, '""')}"` : cell;
            }).join(','))
        ];

        const csvString = csvRows.join('\n');
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.style.display = 'none';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // Gestion des notifications
    setupNotifications() {
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
    }

    sendNotification(title, options = {}) {
        if ('Notification' in window && Notification.permission === 'granted') {
            new Notification(title, options);
        }
    }

    // Gestion du thème
    setupTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        // Bouton de changement de thème
        const themeToggle = document.getElementById('theme-toggle');
        if (themeToggle) {
            themeToggle.addEventListener('click', () => {
                const currentTheme = document.documentElement.getAttribute('data-theme');
                const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
                
                document.documentElement.setAttribute('data-theme', newTheme);
                localStorage.setItem('theme', newTheme);
                
                this.showToast(`Thème ${newTheme === 'dark' ? 'sombre' : 'clair'} activé`);
            });
        }
    }

    // Initialisation au chargement de la page
    onPageLoad() {
        this.setupTheme();
        this.setupTooltips();
        this.setupNotifications();
        
        // Affichage du nom d'utilisateur
        const userData = this.getLocalData('user_data');
        if (userData) {
            const userNameElements = document.querySelectorAll('#user-name, #admin-name');
            userNameElements.forEach(el => {
                if (el) el.textContent = userData.nom || userData.email;
            });
        }
        
        // Mise à jour de l'année dans le footer
        const yearElement = document.querySelector('#current-year');
        if (yearElement) {
            yearElement.textContent = new Date().getFullYear();
        }
    }
}

// Initialisation de l'application
document.addEventListener('DOMContentLoaded', () => {
    window.estsbApp = new ESTSBApp();
    estsbApp.onPageLoad();
});

// Fonctions utilitaires globales
window.ESTSB = {
    // Formatage
    formatDate: (date) => {
        return new ESTSBApp().formatDate(date);
    },
    
    formatCurrency: (amount) => {
        return new Intl.NumberFormat('fr-MA', {
            style: 'currency',
            currency: 'MAD'
        }).format(amount);
    },
    
    // Validation
    validateEmail: (email) => {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },
    
    // Autres utilitaires
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    throttle: (func, limit) => {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
};

// Support pour les anciens navigateurs
if (!String.prototype.includes) {
    String.prototype.includes = function(search, start) {
        'use strict';
        if (typeof start !== 'number') {
            start = 0;
        }
        if (start + search.length > this.length) {
            return false;
        } else {
            return this.indexOf(search, start) !== -1;
        }
    };
}