// Configuration de l'API
const API_CONFIG = {
    baseURL: 'http://localhost:3000/api',
    timeout: 30000, // 30 secondes
    retries: 3
};

// Cache pour les données fréquemment utilisées
const cache = new Map();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

// Classe pour gérer les erreurs API
class ApiError extends Error {
    constructor(message, status, data = null) {
        super(message);
        this.name = 'ApiError';
        this.status = status;
        this.data = data;
        this.timestamp = new Date().toISOString();
    }
}

// Fonction pour faire des requêtes API
async function apiRequest(endpoint, options = {}) {
    const cacheKey = `${endpoint}_${JSON.stringify(options)}`;
    
    // Vérifier le cache pour les requêtes GET
    if (options.method === 'GET' || !options.method) {
        const cached = cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
            return cached.data;
        }
    }
    
    const token = localStorage.getItem('token');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.timeout);
    
    const defaultOptions = {
        method: 'GET',
        headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        },
        signal: controller.signal
    };
    
    if (token) {
        defaultOptions.headers['Authorization'] = `Bearer ${token}`;
    }
    
    const finalOptions = {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    };
    
    // Gérer FormData (pour les uploads)
    if (options.body instanceof FormData) {
        delete finalOptions.headers['Content-Type'];
    }
    
    let retries = API_CONFIG.retries;
    
    while (retries > 0) {
        try {
            const response = await fetch(`${API_CONFIG.baseURL}${endpoint}`, finalOptions);
            clearTimeout(timeoutId);
            
            // Gérer les erreurs HTTP
            if (!response.ok) {
                let errorData;
                try {
                    errorData = await response.json();
                } catch {
                    errorData = { message: 'Erreur inconnue' };
                }
                
                // Gérer les erreurs d'authentification
                if (response.status === 401 || response.status === 403) {
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    
                    // Rediriger vers la page de connexion si on n'y est pas déjà
                    if (!window.location.pathname.includes('login.html')) {
                        window.location.href = '../public/login.html';
                    }
                }
                
                throw new ApiError(
                    errorData.message || `Erreur ${response.status}: ${response.statusText}`,
                    response.status,
                    errorData
                );
            }
            
            // Parser la réponse
            let data;
            const contentType = response.headers.get('content-type');
            
            if (contentType && contentType.includes('application/json')) {
                data = await response.json();
            } else {
                data = await response.text();
            }
            
            // Mettre en cache les réponses GET
            if (options.method === 'GET' || !options.method) {
                cache.set(cacheKey, {
                    data,
                    timestamp: Date.now()
                });
            }
            
            return data;
            
        } catch (error) {
            retries--;
            
            if (error.name === 'AbortError') {
                throw new ApiError('La requête a expiré. Veuillez vérifier votre connexion.', 408);
            }
            
            if (retries === 0) {
                if (error.name === 'ApiError') {
                    throw error;
                }
                
                throw new ApiError(
                    'Erreur de connexion au serveur. Veuillez vérifier votre connexion internet.',
                    0,
                    { originalError: error.message }
                );
            }
            
            // Attendre avant de réessayer (backoff exponentiel)
            await new Promise(resolve => setTimeout(resolve, 1000 * (API_CONFIG.retries - retries)));
        }
    }
}

// Fonctions spécifiques pour les étudiants

// Récupérer le profil étudiant
async function getStudentProfile() {
    try {
        const data = await apiRequest('/etudiant/profile');
        return data.etudiant;
    } catch (error) {
        console.error('Erreur lors de la récupération du profil:', error);
        throw error;
    }
}

// Mettre à jour le profil étudiant
async function updateStudentProfile(profileData) {
    try {
        const data = await apiRequest('/etudiant/profile', {
            method: 'PUT',
            body: JSON.stringify(profileData)
        });
        return data;
    } catch (error) {
        console.error('Erreur lors de la mise à jour du profil:', error);
        throw error;
    }
}

// Créer une inscription
async function createInscription(inscriptionData) {
    try {
        const endpoint = inscriptionData.type === 'reinscription' 
            ? '/etudiant/reinscriptions' 
            : '/etudiant/inscriptions';
        
        const data = await apiRequest(endpoint, {
            method: 'POST',
            body: JSON.stringify(inscriptionData)
        });
        return data;
    } catch (error) {
        console.error('Erreur lors de la création de l\'inscription:', error);
        throw error;
    }
}

// Récupérer les inscriptions d'un étudiant
async function getStudentInscriptions(filters = {}) {
    try {
        const queryString = new URLSearchParams(filters).toString();
        const endpoint = queryString ? `/etudiant/inscriptions?${queryString}` : '/etudiant/inscriptions';
        
        const data = await apiRequest(endpoint);
        return data;
    } catch (error) {
        console.error('Erreur lors de la récupération des inscriptions:', error);
        throw error;
    }
}

// Uploader un document
async function uploadDocument(documentData, file, onProgress) {
    try {
        const formData = new FormData();
        formData.append('document', file);
        formData.append('inscriptionId', documentData.inscriptionId);
        formData.append('typeDocument', documentData.typeDocument);
        
        // Utiliser XMLHttpRequest pour suivre la progression
        return new Promise((resolve, reject) => {
            const xhr = new XMLHttpRequest();
            
            xhr.upload.addEventListener('progress', function(e) {
                if (e.lengthComputable && onProgress) {
                    const percentComplete = (e.loaded / e.total) * 100;
                    onProgress(percentComplete);
                }
            });
            
            xhr.addEventListener('load', function() {
                if (xhr.status >= 200 && xhr.status < 300) {
                    try {
                        const response = JSON.parse(xhr.responseText);
                        resolve(response);
                    } catch (error) {
                        reject(new ApiError('Réponse invalide du serveur', xhr.status));
                    }
                } else {
                    let errorData;
                    try {
                        errorData = JSON.parse(xhr.responseText);
                    } catch {
                        errorData = { message: `Erreur ${xhr.status}: ${xhr.statusText}` };
                    }
                    reject(new ApiError(errorData.message, xhr.status, errorData));
                }
            });
            
            xhr.addEventListener('error', function() {
                reject(new ApiError('Erreur réseau', 0));
            });
            
            xhr.open('POST', `${API_CONFIG.baseURL}/etudiant/documents`);
            
            // Ajouter le token d'authentification
            const token = localStorage.getItem('token');
            if (token) {
                xhr.setRequestHeader('Authorization', `Bearer ${token}`);
            }
            
            xhr.send(formData);
        });
    } catch (error) {
        console.error('Erreur lors de l\'upload du document:', error);
        throw error;
    }
}

// Récupérer les documents d'un étudiant
async function getStudentDocuments() {
    try {
        const data = await apiRequest('/etudiant/documents');
        return data;
    } catch (error) {
        console.error('Erreur lors de la récupération des documents:', error);
        throw error;
    }
}

// Récupérer le statut du dossier
async function getDossierStatut() {
    try {
        const data = await apiRequest('/etudiant/dossier/statut');
        return data;
    } catch (error) {
        console.error('Erreur lors de la récupération du statut:', error);
        throw error;
    }
}

// Fonctions spécifiques pour les administrateurs

// Récupérer les statistiques du dashboard
async function getDashboardStats() {
    try {
        const data = await apiRequest('/admin/dashboard/stats');
        return data;
    } catch (error) {
        console.error('Erreur lors de la récupération des statistiques:', error);
        throw error;
    }
}

// Récupérer tous les étudiants
async function getAllStudents(filters = {}) {
    try {
        const queryString = new URLSearchParams(filters).toString();
        const endpoint = queryString ? `/admin/etudiants?${queryString}` : '/admin/etudiants';
        
        const data = await apiRequest(endpoint);
        return data;
    } catch (error) {
        console.error('Erreur lors de la récupération des étudiants:', error);
        throw error;
    }
}

// Récupérer un étudiant par ID
async function getStudentById(id) {
    try {
        const data = await apiRequest(`/admin/etudiants/${id}`);
        return data;
    } catch (error) {
        console.error('Erreur lors de la récupération de l\'étudiant:', error);
        throw error;
    }
}

// Valider une inscription
async function validateInscription(inscriptionId, validationData) {
    try {
        const data = await apiRequest(`/admin/inscriptions/${inscriptionId}/valider`, {
            method: 'PUT',
            body: JSON.stringify(validationData)
        });
        return data;
    } catch (error) {
        console.error('Erreur lors de la validation de l\'inscription:', error);
        throw error;
    }
}

// Valider un document
async function validateDocument(documentId, validationData) {
    try {
        const data = await apiRequest(`/admin/documents/${documentId}/valider`, {
            method: 'PUT',
            body: JSON.stringify(validationData)
        });
        return data;
    } catch (error) {
        console.error('Erreur lors de la validation du document:', error);
        throw error;
    }
}

// Récupérer toutes les inscriptions
async function getAllInscriptions(filters = {}) {
    try {
        const queryString = new URLSearchParams(filters).toString();
        const endpoint = queryString ? `/admin/inscriptions?${queryString}` : '/admin/inscriptions';
        
        const data = await apiRequest(endpoint);
        return data;
    } catch (error) {
        console.error('Erreur lors de la récupération des inscriptions:', error);
        throw error;
    }
}

// Gérer les filières
const filieresApi = {
    // Récupérer toutes les filières
    getAll: async function() {
        try {
            const data = await apiRequest('/admin/filieres');
            return data;
        } catch (error) {
            console.error('Erreur lors de la récupération des filières:', error);
            throw error;
        }
    },
    
    // Créer une filière
    create: async function(filiereData) {
        try {
            const data = await apiRequest('/admin/filieres', {
                method: 'POST',
                body: JSON.stringify(filiereData)
            });
            return data;
        } catch (error) {
            console.error('Erreur lors de la création de la filière:', error);
            throw error;
        }
    },
    
    // Mettre à jour une filière
    update: async function(id, filiereData) {
        try {
            const data = await apiRequest(`/admin/filieres/${id}`, {
                method: 'PUT',
                body: JSON.stringify(filiereData)
            });
            return data;
        } catch (error) {
            console.error('Erreur lors de la mise à jour de la filière:', error);
            throw error;
        }
    },
    
    // Supprimer une filière
    delete: async function(id) {
        try {
            const data = await apiRequest(`/admin/filieres/${id}`, {
                method: 'DELETE'
            });
            return data;
        } catch (error) {
            console.error('Erreur lors de la suppression de la filière:', error);
            throw error;
        }
    }
};

// Générer des rapports
async function generateReport(reportType, params = {}) {
    try {
        const queryString = new URLSearchParams(params).toString();
        const endpoint = queryString 
            ? `/admin/reports/${reportType}?${queryString}` 
            : `/admin/reports/${reportType}`;
        
        const data = await apiRequest(endpoint);
        return data;
    } catch (error) {
        console.error('Erreur lors de la génération du rapport:', error);
        throw error;
    }
}

// Fonctions publiques (non authentifiées)

// Récupérer les filières disponibles
async function getAvailableFilieres() {
    try {
        const data = await apiRequest('/inscriptions/filieres');
        return data.filieres;
    } catch (error) {
        console.error('Erreur lors de la récupération des filières:', error);
        throw error;
    }
}

// Récupérer les années universitaires
async function getAcademicYears() {
    try {
        const data = await apiRequest('/inscriptions/annees');
        return data.anneesUniversitaires;
    } catch (error) {
        console.error('Erreur lors de la récupération des années:', error);
        throw error;
    }
}

// Vérifier la disponibilité
const availabilityApi = {
    // Vérifier un email
    checkEmail: async function(email) {
        try {
            const data = await apiRequest(`/inscriptions/check-email/${email}`);
            return data;
        } catch (error) {
            console.error('Erreur lors de la vérification de l\'email:', error);
            throw error;
        }
    },
    
    // Vérifier un CNE
    checkCne: async function(cne) {
        try {
            const data = await apiRequest(`/inscriptions/check-cne/${cne}`);
            return data;
        } catch (error) {
            console.error('Erreur lors de la vérification du CNE:', error);
            throw error;
        }
    },
    
    // Vérifier un CIN
    checkCin: async function(cin) {
        try {
            const data = await apiRequest(`/inscriptions/check-cin/${cin}`);
            return data;
        } catch (error) {
            console.error('Erreur lors de la vérification du CIN:', error);
            throw error;
        }
    },
    
    // Récupérer les infos étudiant pour réinscription
    getStudentInfoForReinscription: async function(cne) {
        try {
            const data = await apiRequest(`/inscriptions/etudiant-info/${cne}`);
            return data;
        } catch (error) {
            console.error('Erreur lors de la récupération des infos étudiant:', error);
            throw error;
        }
    }
};

// Gestion du cache
function clearCache(pattern = null) {
    if (pattern) {
        // Supprimer les entrées correspondant au pattern
        for (const key of cache.keys()) {
            if (key.includes(pattern)) {
                cache.delete(key);
            }
        }
    } else {
        // Vider tout le cache
        cache.clear();
    }
}

function getCacheStats() {
    return {
        size: cache.size,
        entries: Array.from(cache.entries()).map(([key, value]) => ({
            key,
            timestamp: value.timestamp,
            age: Date.now() - value.timestamp
        }))
    };
}

// Exporter les fonctions
window.api = {
    // Fonctions de base
    request: apiRequest,
    clearCache,
    getCacheStats,
    
    // Fonctions étudiant
    getStudentProfile,
    updateStudentProfile,
    createInscription,
    getStudentInscriptions,
    uploadDocument,
    getStudentDocuments,
    getDossierStatut,
    
    // Fonctions admin
    getDashboardStats,
    getAllStudents,
    getStudentById,
    validateInscription,
    validateDocument,
    getAllInscriptions,
    filieres: filieresApi,
    generateReport,
    
    // Fonctions publiques
    getAvailableFilieres,
    getAcademicYears,
    availability: availabilityApi,
    
    // Classes
    ApiError
};

// Intercepteur pour gérer les erreurs globales
window.addEventListener('unhandledrejection', function(event) {
    if (event.reason instanceof ApiError) {
        console.error('Erreur API non gérée:', event.reason);
        
        // Afficher une alerte pour les erreurs graves
        if (event.reason.status >= 500) {
            auth.showAlert('Erreur serveur. Veuillez réessayer plus tard.', 'danger');
        }
    }
});