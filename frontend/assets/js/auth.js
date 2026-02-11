// Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Éléments DOM communs
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const logoutBtn = document.getElementById('logoutBtn');

// Vérifier l'authentification
function checkAuth() {
    const token = localStorage.getItem('token');
    const user = getUserFromToken();
    
    if (!token || !user) {
        // Rediriger vers la page de connexion si non authentifié
        if (!window.location.pathname.includes('login.html') && 
            !window.location.pathname.includes('register.html') &&
            !window.location.pathname.includes('index.html')) {
            window.location.href = '../public/login.html';
        }
        return null;
    }
    
    return user;
}

// Récupérer l'utilisateur depuis le token
function getUserFromToken() {
    const token = localStorage.getItem('token');
    if (!token) return null;
    
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload;
    } catch (error) {
        console.error('Erreur lors du décodage du token:', error);
        localStorage.removeItem('token');
        return null;
    }
}

// Connexion
if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const role = document.getElementById('role')?.value || 'etudiant';
        
        const submitBtn = loginForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Connexion...';
        submitBtn.disabled = true;
        
        try {
            let endpoint = '/auth/login';
            if (role === 'admin') {
                endpoint = '/auth/login-admin';
            }
            
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ email, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Stocker le token
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                // Redirection en fonction du rôle
                if (data.user.role === 'admin') {
                    window.location.href = '../admin/dashboard.html';
                } else {
                    window.location.href = '../etudiant/dashboard.html';
                }
            } else {
                showAlert(data.message, 'danger');
            }
        } catch (error) {
            console.error('Erreur lors de la connexion:', error);
            showAlert('Erreur de connexion au serveur', 'danger');
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

// Inscription
if (registerForm) {
    registerForm.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Récupérer les données du formulaire
        const formData = {
            email: document.getElementById('email').value,
            password: document.getElementById('password').value,
            confirmPassword: document.getElementById('confirmPassword').value,
            cne: document.getElementById('cne').value,
            cin: document.getElementById('cin').value,
            nom: document.getElementById('nom').value,
            prenom: document.getElementById('prenom').value,
            dateNaissance: document.getElementById('dateNaissance').value,
            telephone: document.getElementById('telephone').value,
            genre: document.getElementById('genre').value
        };
        
        // Validation côté client
        if (formData.password !== formData.confirmPassword) {
            showAlert('Les mots de passe ne correspondent pas', 'danger');
            return;
        }
        
        if (formData.password.length < 6) {
            showAlert('Le mot de passe doit contenir au moins 6 caractères', 'danger');
            return;
        }
        
        const submitBtn = registerForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Inscription...';
        submitBtn.disabled = true;
        
        try {
            // Retirer la confirmation du mot de passe avant l'envoi
            delete formData.confirmPassword;
            
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });
            
            const data = await response.json();
            
            if (data.success) {
                showAlert('Inscription réussie ! Redirection...', 'success');
                
                // Stocker le token
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify(data.user));
                
                // Rediriger après 2 secondes
                setTimeout(() => {
                    window.location.href = '../etudiant/dashboard.html';
                }, 2000);
            } else {
                showAlert(data.message || 'Erreur lors de l\'inscription', 'danger');
                
                // Afficher les erreurs de validation
                if (data.errors) {
                    data.errors.forEach(error => {
                        const field = document.getElementById(error.field);
                        if (field) {
                            field.classList.add('is-invalid');
                            const feedback = field.nextElementSibling;
                            if (feedback && feedback.classList.contains('invalid-feedback')) {
                                feedback.textContent = error.message;
                            }
                        }
                    });
                }
            }
        } catch (error) {
            console.error('Erreur lors de l\'inscription:', error);
            showAlert('Erreur de connexion au serveur', 'danger');
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}

// Déconnexion
if (logoutBtn) {
    logoutBtn.addEventListener('click', function(e) {
        e.preventDefault();
        
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        
        window.location.href = '../../index.html';
    });
}

// Fonction pour afficher des alertes
function showAlert(message, type = 'info', duration = 5000) {
    // Supprimer les alertes existantes
    const existingAlert = document.querySelector('.alert-dismissible');
    if (existingAlert) {
        existingAlert.remove();
    }
    
    // Créer l'alerte
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
    alertDiv.setAttribute('role', 'alert');
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Ajouter au DOM
    const container = document.querySelector('.container') || document.body;
    container.insertBefore(alertDiv, container.firstChild);
    
    // Auto-dismiss après la durée spécifiée
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, duration);
}

// Fonction pour faire des requêtes API authentifiées
async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        }
    };
    
    const finalOptions = { ...defaultOptions, ...options };
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, finalOptions);
        
        if (response.status === 401) {
            // Token expiré ou invalide
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '../public/login.html';
            return null;
        }
        
        return await response.json();
    } catch (error) {
        console.error('Erreur API:', error);
        throw error;
    }
}

// Fonction pour vérifier la disponibilité d'un email
async function checkEmailAvailability(email) {
    try {
        const response = await fetch(`${API_BASE_URL}/inscriptions/check-email/${email}`);
        const data = await response.json();
        return data.disponible;
    } catch (error) {
        console.error('Erreur lors de la vérification de l\'email:', error);
        return false;
    }
}

// Fonction pour vérifier la disponibilité d'un CNE
async function checkCneAvailability(cne) {
    try {
        const response = await fetch(`${API_BASE_URL}/inscriptions/check-cne/${cne}`);
        const data = await response.json();
        return data.disponible;
    } catch (error) {
        console.error('Erreur lors de la vérification du CNE:', error);
        return false;
    }
}

// Fonction pour vérifier la disponibilité d'un CIN
async function checkCinAvailability(cin) {
    try {
        const response = await fetch(`${API_BASE_URL}/inscriptions/check-cin/${cin}`);
        const data = await response.json();
        return data.disponible;
    } catch (error) {
        console.error('Erreur lors de la vérification du CIN:', error);
        return false;
    }
}

// Fonction pour récupérer les filières
async function getFilieres() {
    try {
        const response = await fetch(`${API_BASE_URL}/inscriptions/filieres`);
        const data = await response.json();
        
        if (data.success) {
            return data.filieres;
        }
        return [];
    } catch (error) {
        console.error('Erreur lors de la récupération des filières:', error);
        return [];
    }
}

// Fonction pour récupérer les années universitaires
async function getAnneesUniversitaires() {
    try {
        const response = await fetch(`${API_BASE_URL}/inscriptions/annees`);
        const data = await response.json();
        
        if (data.success) {
            return data.anneesUniversitaires;
        }
        return [];
    } catch (error) {
        console.error('Erreur lors de la récupération des années:', error);
        return [];
    }
}

// Fonction pour pré-remplir le formulaire de réinscription
async function prefillReinscriptionForm(cne) {
    try {
        const response = await fetch(`${API_BASE_URL}/inscriptions/etudiant-info/${cne}`);
        const data = await response.json();
        
        if (data.success && data.etudiant) {
            const etudiant = data.etudiant;
            
            // Pré-remplir les champs
            document.getElementById('cne').value = etudiant.cne;
            document.getElementById('cin').value = etudiant.cin;
            document.getElementById('nom').value = etudiant.nom;
            document.getElementById('prenom').value = etudiant.prenom;
            document.getElementById('dateNaissance').value = etudiant.dateNaissance;
            document.getElementById('telephone').value = etudiant.telephone;
            document.getElementById('email').value = etudiant.email;
            
            // Afficher la dernière inscription
            if (etudiant.derniereInscription) {
                const lastInscriptionDiv = document.getElementById('lastInscriptionInfo');
                if (lastInscriptionDiv) {
                    const ins = etudiant.derniereInscription;
                    lastInscriptionDiv.innerHTML = `
                        <div class="alert alert-info">
                            <h6>Dernière inscription</h6>
                            <p class="mb-1">Année: ${ins.anneeUniversitaire}</p>
                            <p class="mb-1">Filière: ${ins.Filiere?.nom || 'Non spécifiée'}</p>
                            <p class="mb-0">Statut: ${ins.statut}</p>
                        </div>
                    `;
                }
            }
            
            return true;
        } else {
            showAlert(data.message || 'Étudiant non trouvé', 'danger');
            return false;
        }
    } catch (error) {
        console.error('Erreur lors de la récupération des informations:', error);
        showAlert('Erreur lors de la récupération des informations', 'danger');
        return false;
    }
}

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    // Ajouter la validation en temps réel pour les formulaires
    const emailInputs = document.querySelectorAll('input[type="email"]');
    emailInputs.forEach(input => {
        input.addEventListener('blur', async function() {
            if (this.value) {
                const disponible = await checkEmailAvailability(this.value);
                if (!disponible) {
                    this.classList.add('is-invalid');
                    const feedback = this.nextElementSibling;
                    if (feedback && feedback.classList.contains('invalid-feedback')) {
                        feedback.textContent = 'Cet email est déjà utilisé';
                    }
                } else {
                    this.classList.remove('is-invalid');
                    this.classList.add('is-valid');
                }
            }
        });
    });
    
    // Vérifier l'authentification sur les pages protégées
    const user = checkAuth();
    if (user) {
        // Mettre à jour l'affichage avec les informations de l'utilisateur
        const userElements = document.querySelectorAll('[data-user-info]');
        userElements.forEach(element => {
            const field = element.getAttribute('data-user-info');
            if (user[field]) {
                element.textContent = user[field];
            }
        });
    }
});

// Exporter les fonctions pour une utilisation externe
window.auth = {
    checkAuth,
    getUserFromToken,
    apiRequest,
    showAlert,
    getFilieres,
    getAnneesUniversitaires,
    prefillReinscriptionForm
};