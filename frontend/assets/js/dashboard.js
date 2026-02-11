// Configuration
const API_BASE_URL = 'http://localhost:3000/api';

// Vérifier l'authentification
const user = auth.checkAuth();
if (!user) {
    window.location.href = '../public/login.html';
}

// Éléments DOM
const sidebarLinks = document.querySelectorAll('.sidebar .nav-link');
const contentContainer = document.getElementById('content');
const userEmailElement = document.getElementById('userEmail');
const userRoleElement = document.getElementById('userRole');
const logoutBtn = document.getElementById('logoutBtn');

// Mettre à jour les informations utilisateur
if (userEmailElement) {
    userEmailElement.textContent = user.email;
}

if (userRoleElement) {
    userRoleElement.textContent = user.role === 'admin' ? 'Administrateur' : 'Étudiant';
}

// Gestion de la navigation
sidebarLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        
        // Mettre à jour l'état actif
        sidebarLinks.forEach(l => l.classList.remove('active'));
        this.classList.add('active');
        
        // Charger le contenu
        const page = this.getAttribute('data-page');
        loadPage(page);
    });
});

// Fonction pour charger une page
async function loadPage(page) {
    try {
        // Afficher un indicateur de chargement
        contentContainer.innerHTML = `
            <div class="text-center py-5">
                <div class="spinner-border text-primary" role="status">
                    <span class="visually-hidden">Chargement...</span>
                </div>
                <p class="mt-3">Chargement...</p>
            </div>
        `;
        
        let content = '';
        
        switch (page) {
            case 'dashboard':
                content = await loadDashboard();
                break;
            case 'profile':
                content = await loadProfile();
                break;
            case 'inscription':
                content = await loadInscriptionForm();
                break;
            case 'documents':
                content = await loadDocuments();
                break;
            case 'statut':
                content = await loadStatut();
                break;
            case 'etudiants':
                content = await loadEtudiants();
                break;
            case 'inscriptions-admin':
                content = await loadInscriptionsAdmin();
                break;
            case 'filieres':
                content = await loadFilieres();
                break;
            case 'rapports':
                content = await loadRapports();
                break;
            default:
                content = await loadDashboard();
        }
        
        contentContainer.innerHTML = content;
        
        // Initialiser les événements pour la page chargée
        initializePageEvents(page);
        
    } catch (error) {
        console.error('Erreur lors du chargement de la page:', error);
        contentContainer.innerHTML = `
            <div class="alert alert-danger">
                <h5>Erreur de chargement</h5>
                <p>Une erreur est survenue lors du chargement de la page.</p>
                <button class="btn btn-primary btn-sm" onclick="loadPage('dashboard')">Retour au tableau de bord</button>
            </div>
        `;
    }
}

// Charger le tableau de bord
async function loadDashboard() {
    let endpoint = '/etudiant/inscriptions';
    let statsEndpoint = '';
    
    if (user.role === 'admin') {
        endpoint = '/admin/dashboard/stats';
        statsEndpoint = '/admin/dashboard/stats';
    }
    
    try {
        const response = await auth.apiRequest(endpoint);
        
        if (!response || !response.success) {
            throw new Error('Erreur lors de la récupération des données');
        }
        
        if (user.role === 'admin') {
            return renderAdminDashboard(response);
        } else {
            return renderEtudiantDashboard(response);
        }
        
    } catch (error) {
        console.error('Erreur:', error);
        return `
            <div class="alert alert-warning">
                <h5>Tableau de bord</h5>
                <p>Erreur lors du chargement des données. Veuillez réessayer.</p>
            </div>
        `;
    }
}

// Rendre le tableau de bord étudiant
function renderEtudiantDashboard(data) {
    const inscriptions = data.inscriptions || [];
    const derniereInscription = inscriptions[0];
    
    let inscriptionsHTML = '<p class="text-muted">Aucune inscription trouvée</p>';
    if (derniereInscription) {
        inscriptionsHTML = `
            <div class="card">
                <div class="card-body">
                    <h6 class="card-title">${derniereInscription.typeInscription === 'nouveau' ? 'Nouvelle inscription' : 'Réinscription'}</h6>
                    <p class="card-text">
                        <strong>Année:</strong> ${derniereInscription.anneeUniversitaire}<br>
                        <strong>Filière:</strong> ${derniereInscription.Filiere?.nom || 'Non spécifiée'}<br>
                        <strong>Statut:</strong> <span class="badge ${getStatutBadgeClass(derniereInscription.statut)}">${derniereInscription.statut}</span><br>
                        <strong>Date:</strong> ${new Date(derniereInscription.createdAt).toLocaleDateString()}
                    </p>
                </div>
            </div>
        `;
    }
    
    return `
        <div class="fade-in">
            <h2 class="mb-4">Tableau de bord étudiant</h2>
            
            <div class="row mb-4">
                <div class="col-md-3 col-6">
                    <div class="card stat-card bg-primary text-white">
                        <div class="card-body">
                            <h5 class="card-title">Inscriptions</h5>
                            <h2 class="mb-0">${inscriptions.length}</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-3 col-6">
                    <div class="card stat-card bg-success text-white">
                        <div class="card-body">
                            <h5 class="card-title">Documents</h5>
                            <h2 class="mb-0">${data.documentsCount || 0}</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-3 col-6">
                    <div class="card stat-card bg-warning text-white">
                        <div class="card-body">
                            <h5 class="card-title">En attente</h5>
                            <h2 class="mb-0">${data.pendingCount || 0}</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-3 col-6">
                    <div class="card stat-card bg-info text-white">
                        <div class="card-body">
                            <h5 class="card-title">Filière actuelle</h5>
                            <h5 class="mb-0">${derniereInscription?.Filiere?.nom || '-'}</h5>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="row">
                <div class="col-lg-8">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Dernière inscription</h5>
                        </div>
                        <div class="card-body">
                            ${inscriptionsHTML}
                        </div>
                    </div>
                </div>
                <div class="col-lg-4">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Actions rapides</h5>
                        </div>
                        <div class="card-body">
                            <div class="d-grid gap-2">
                                <button class="btn btn-primary" onclick="loadPage('inscription')">
                                    <i class="bi bi-file-earmark-plus"></i> Nouvelle inscription
                                </button>
                                <button class="btn btn-outline-primary" onclick="loadPage('documents')">
                                    <i class="bi bi-upload"></i> Uploader des documents
                                </button>
                                <button class="btn btn-outline-primary" onclick="loadPage('statut')">
                                    <i class="bi bi-info-circle"></i> Vérifier le statut
                                </button>
                                <button class="btn btn-outline-secondary" onclick="loadPage('profile')">
                                    <i class="bi bi-person"></i> Modifier mon profil
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Rendre le tableau de bord admin
function renderAdminDashboard(data) {
    const stats = data.stats;
    const dernieresInscriptions = data.dernieresInscriptions || [];
    
    // Statistiques des inscriptions
    let inscriptionsStatsHTML = '';
    if (stats.inscriptions) {
        stats.inscriptions.forEach(stat => {
            inscriptionsStatsHTML += `
                <div class="d-flex justify-content-between mb-2">
                    <span>${stat.statut}</span>
                    <span class="fw-bold">${stat.count}</span>
                </div>
            `;
        });
    }
    
    // Tableau des dernières inscriptions
    let inscriptionsTableHTML = '';
    if (dernieresInscriptions.length > 0) {
        dernieresInscriptions.forEach(inscription => {
            inscriptionsTableHTML += `
                <tr>
                    <td>${inscription.Etudiant?.cne || '-'}</td>
                    <td>${inscription.Etudiant?.nom} ${inscription.Etudiant?.prenom}</td>
                    <td>${inscription.Filiere?.nom || '-'}</td>
                    <td>${inscription.anneeUniversitaire}</td>
                    <td><span class="badge ${getStatutBadgeClass(inscription.statut)}">${inscription.statut}</span></td>
                    <td>${new Date(inscription.createdAt).toLocaleDateString()}</td>
                </tr>
            `;
        });
    } else {
        inscriptionsTableHTML = `
            <tr>
                <td colspan="6" class="text-center">Aucune inscription récente</td>
            </tr>
        `;
    }
    
    return `
        <div class="fade-in">
            <h2 class="mb-4">Tableau de bord administrateur</h2>
            
            <div class="row mb-4">
                <div class="col-md-3 col-6">
                    <div class="card stat-card bg-primary text-white">
                        <div class="card-body">
                            <h5 class="card-title">Étudiants</h5>
                            <h2 class="mb-0">${stats.totalEtudiants || 0}</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-3 col-6">
                    <div class="card stat-card bg-success text-white">
                        <div class="card-body">
                            <h5 class="card-title">Inscriptions</h5>
                            <h2 class="mb-0">${stats.totalInscriptions || 0}</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-3 col-6">
                    <div class="card stat-card bg-warning text-white">
                        <div class="card-body">
                            <h5 class="card-title">Filières actives</h5>
                            <h2 class="mb-0">${stats.totalFilieres || 0}</h2>
                        </div>
                    </div>
                </div>
                <div class="col-md-3 col-6">
                    <div class="card stat-card bg-info text-white">
                        <div class="card-body">
                            <h5 class="card-title">Documents</h5>
                            <h2 class="mb-0">${data.totalDocuments || 0}</h2>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="row">
                <div class="col-lg-8">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Dernières inscriptions</h5>
                        </div>
                        <div class="card-body">
                            <div class="table-responsive">
                                <table class="table table-hover">
                                    <thead>
                                        <tr>
                                            <th>CNE</th>
                                            <th>Étudiant</th>
                                            <th>Filière</th>
                                            <th>Année</th>
                                            <th>Statut</th>
                                            <th>Date</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        ${inscriptionsTableHTML}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-lg-4">
                    <div class="card">
                        <div class="card-header">
                            <h5 class="mb-0">Statistiques inscriptions</h5>
                        </div>
                        <div class="card-body">
                            ${inscriptionsStatsHTML}
                        </div>
                    </div>
                    
                    <div class="card mt-3">
                        <div class="card-header">
                            <h5 class="mb-0">Actions rapides</h5>
                        </div>
                        <div class="card-body">
                            <div class="d-grid gap-2">
                                <button class="btn btn-primary" onclick="loadPage('etudiants')">
                                    <i class="bi bi-people"></i> Gérer les étudiants
                                </button>
                                <button class="btn btn-outline-primary" onclick="loadPage('inscriptions-admin')">
                                    <i class="bi bi-files"></i> Voir les inscriptions
                                </button>
                                <button class="btn btn-outline-primary" onclick="loadPage('filieres')">
                                    <i class="bi bi-book"></i> Gérer les filières
                                </button>
                                <button class="btn btn-outline-secondary" onclick="loadPage('rapports')">
                                    <i class="bi bi-bar-chart"></i> Voir les rapports
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Charger le formulaire d'inscription
async function loadInscriptionForm() {
    try {
        const [filieres, annees] = await Promise.all([
            auth.getFilieres(),
            auth.getAnneesUniversitaires()
        ]);
        
        let filieresOptions = '<option value="">Sélectionnez une filière</option>';
        filieres.forEach(filiere => {
            filieresOptions += `<option value="${filiere.id}">${filiere.nom} (${filiere.code})</option>`;
        });
        
        let anneesOptions = '<option value="">Sélectionnez une année</option>';
        annees.forEach(annee => {
            anneesOptions += `<option value="${annee}">${annee}</option>`;
        });
        
        return `
            <div class="fade-in">
                <h2 class="mb-4">Nouvelle inscription</h2>
                
                <div class="card">
                    <div class="card-body">
                        <form id="inscriptionForm">
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label for="typeInscription" class="form-label">Type d'inscription *</label>
                                    <select class="form-select" id="typeInscription" required>
                                        <option value="">Sélectionnez un type</option>
                                        <option value="nouveau">Nouvelle inscription</option>
                                        <option value="reinscription">Réinscription</option>
                                    </select>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="filiereId" class="form-label">Filière *</label>
                                    <select class="form-select" id="filiereId" required>
                                        ${filieresOptions}
                                    </select>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="anneeUniversitaire" class="form-label">Année universitaire *</label>
                                    <select class="form-select" id="anneeUniversitaire" required>
                                        ${anneesOptions}
                                    </select>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="montant" class="form-label">Montant (DH)</label>
                                    <input type="number" class="form-control" id="montant" step="0.01" min="0">
                                    <div class="form-text">Laisser vide pour utiliser le montant par défaut de la filière</div>
                                </div>
                            </div>
                            
                            <div class="mt-4">
                                <button type="submit" class="btn btn-primary">
                                    <i class="bi bi-check-circle"></i> Soumettre l'inscription
                                </button>
                                <button type="button" class="btn btn-outline-secondary" onclick="loadPage('dashboard')">
                                    Annuler
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
                
                <div class="mt-4">
                    <div class="alert alert-info">
                        <h6><i class="bi bi-info-circle"></i> Informations importantes</h6>
                        <ul class="mb-0">
                            <li>Veuillez sélectionner le type d'inscription approprié</li>
                            <li>Assurez-vous que tous les documents requis sont prêts</li>
                            <li>Vous pourrez uploader les documents après la soumission</li>
                            <li>Le dossier sera examiné par l'administration</li>
                        </ul>
                    </div>
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('Erreur:', error);
        return `
            <div class="alert alert-danger">
                <h5>Erreur de chargement</h5>
                <p>Impossible de charger le formulaire d'inscription.</p>
                <button class="btn btn-primary btn-sm" onclick="loadPage('dashboard')">Retour</button>
            </div>
        `;
    }
}

// Charger la page de profil
async function loadProfile() {
    try {
        const response = await auth.apiRequest('/etudiant/profile');
        
        if (!response || !response.success) {
            throw new Error('Erreur lors de la récupération du profil');
        }
        
        const etudiant = response.etudiant;
        
        return `
            <div class="fade-in">
                <h2 class="mb-4">Mon profil</h2>
                
                <div class="card">
                    <div class="card-body">
                        <form id="profileForm">
                            <div class="row">
                                <div class="col-md-6 mb-3">
                                    <label for="nom" class="form-label">Nom *</label>
                                    <input type="text" class="form-control" id="nom" value="${etudiant.nom || ''}" required>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="prenom" class="form-label">Prénom *</label>
                                    <input type="text" class="form-control" id="prenom" value="${etudiant.prenom || ''}" required>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="cne" class="form-label">CNE</label>
                                    <input type="text" class="form-control" id="cne" value="${etudiant.cne || ''}" readonly>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="cin" class="form-label">CIN</label>
                                    <input type="text" class="form-control" id="cin" value="${etudiant.cin || ''}" readonly>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="dateNaissance" class="form-label">Date de naissance</label>
                                    <input type="date" class="form-control" id="dateNaissance" value="${etudiant.dateNaissance || ''}">
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="telephone" class="form-label">Téléphone</label>
                                    <input type="tel" class="form-control" id="telephone" value="${etudiant.telephone || ''}">
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="genre" class="form-label">Genre</label>
                                    <select class="form-select" id="genre">
                                        <option value="M" ${etudiant.genre === 'M' ? 'selected' : ''}>Masculin</option>
                                        <option value="F" ${etudiant.genre === 'F' ? 'selected' : ''}>Féminin</option>
                                    </select>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="situationFamiliale" class="form-label">Situation familiale</label>
                                    <select class="form-select" id="situationFamiliale">
                                        <option value="">Sélectionnez</option>
                                        <option value="célibataire" ${etudiant.situationFamiliale === 'célibataire' ? 'selected' : ''}>Célibataire</option>
                                        <option value="marié(e)" ${etudiant.situationFamiliale === 'marié(e)' ? 'selected' : ''}>Marié(e)</option>
                                        <option value="divorcé(e)" ${etudiant.situationFamiliale === 'divorcé(e)' ? 'selected' : ''}>Divorcé(e)</option>
                                        <option value="veuf(ve)" ${etudiant.situationFamiliale === 'veuf(ve)' ? 'selected' : ''}>Veuf(ve)</option>
                                    </select>
                                </div>
                                
                                <div class="col-12 mb-3">
                                    <label for="adresse" class="form-label">Adresse</label>
                                    <textarea class="form-control" id="adresse" rows="3">${etudiant.adresse || ''}</textarea>
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="lieuNaissance" class="form-label">Lieu de naissance</label>
                                    <input type="text" class="form-control" id="lieuNaissance" value="${etudiant.lieuNaissance || ''}">
                                </div>
                                
                                <div class="col-md-6 mb-3">
                                    <label for="nationalite" class="form-label">Nationalité</label>
                                    <input type="text" class="form-control" id="nationalite" value="${etudiant.nationalite || 'Marocaine'}">
                                </div>
                            </div>
                            
                            <div class="mt-4">
                                <button type="submit" class="btn btn-primary">
                                    <i class="bi bi-save"></i> Enregistrer les modifications
                                </button>
                                <button type="button" class="btn btn-outline-secondary" onclick="loadPage('dashboard')">
                                    Annuler
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('Erreur:', error);
        return `
            <div class="alert alert-danger">
                <h5>Erreur de chargement</h5>
                <p>Impossible de charger les informations du profil.</p>
                <button class="btn btn-primary btn-sm" onclick="loadPage('dashboard')">Retour</button>
            </div>
        `;
    }
}

// Helper function pour les classes de badge
function getStatutBadgeClass(statut) {
    switch (statut) {
        case 'accepte':
            return 'bg-success';
        case 'refuse':
            return 'bg-danger';
        case 'en_attente':
            return 'bg-warning';
        default:
            return 'bg-secondary';
    }
}

// Initialiser les événements de page
function initializePageEvents(page) {
    switch (page) {
        case 'inscription':
            initializeInscriptionForm();
            break;
        case 'profile':
            initializeProfileForm();
            break;
        case 'documents':
            initializeDocumentsPage();
            break;
        case 'etudiants':
            initializeEtudiantsPage();
            break;
        case 'inscriptions-admin':
            initializeInscriptionsAdminPage();
            break;
        case 'filieres':
            initializeFilieresPage();
            break;
    }
}

// Initialiser le formulaire d'inscription
function initializeInscriptionForm() {
    const form = document.getElementById('inscriptionForm');
    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const typeInscription = document.getElementById('typeInscription').value;
            const filiereId = document.getElementById('filiereId').value;
            const anneeUniversitaire = document.getElementById('anneeUniversitaire').value;
            const montant = document.getElementById('montant').value;
            
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Traitement...';
            submitBtn.disabled = true;
            
            try {
                const endpoint = typeInscription === 'nouveau' ? '/etudiant/inscriptions' : '/etudiant/reinscriptions';
                
                const response = await auth.apiRequest(endpoint, {
                    method: 'POST',
                    body: JSON.stringify({
                        filiereId,
                        anneeUniversitaire,
                        montant: montant || undefined
                    })
                });
                
                if (response && response.success) {
                    auth.showAlert('Inscription soumise avec succès !', 'success');
                    
                    // Rediriger vers la page des documents
                    setTimeout(() => {
                        loadPage('documents');
                    }, 2000);
                } else {
                    auth.showAlert(response?.message || 'Erreur lors de la soumission', 'danger');
                }
            } catch (error) {
                console.error('Erreur:', error);
                auth.showAlert('Erreur lors de la soumission', 'danger');
            } finally {
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }
}

// Initialiser le formulaire de profil
function initializeProfileForm() {
    const form = document.getElementById('profileForm');
    if (form) {
        form.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const formData = {
                nom: document.getElementById('nom').value,
                prenom: document.getElementById('prenom').value,
                dateNaissance: document.getElementById('dateNaissance').value,
                telephone: document.getElementById('telephone').value,
                genre: document.getElementById('genre').value,
                situationFamiliale: document.getElementById('situationFamiliale').value,
                adresse: document.getElementById('adresse').value,
                lieuNaissance: document.getElementById('lieuNaissance').value,
                nationalite: document.getElementById('nationalite').value
            };
            
            const submitBtn = form.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm"></span> Enregistrement...';
            submitBtn.disabled = true;
            
            try {
                const response = await auth.apiRequest('/etudiant/profile', {
                    method: 'PUT',
                    body: JSON.stringify(formData)
                });
                
                if (response && response.success) {
                    auth.showAlert('Profil mis à jour avec succès !', 'success');
                } else {
                    auth.showAlert(response?.message || 'Erreur lors de la mise à jour', 'danger');
                }
            } catch (error) {
                console.error('Erreur:', error);
                auth.showAlert('Erreur lors de la mise à jour', 'danger');
            } finally {
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }
}

// Initialiser la page des documents
function initializeDocumentsPage() {
    // À implémenter
}

// Initialiser la page des étudiants (admin)
function initializeEtudiantsPage() {
    // À implémenter
}

// Initialiser la page des inscriptions (admin)
function initializeInscriptionsAdminPage() {
    // À implémenter
}

// Initialiser la page des filières (admin)
function initializeFilieresPage() {
    // À implémenter
}

// Charger la page par défaut au démarrage
document.addEventListener('DOMContentLoaded', function() {
    loadPage('dashboard');
});