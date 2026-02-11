// Scripts pour l'administration

// Charger une page spécifique
async function loadPage(page) {
    try {
        showLoading();
        
        let content = '';
        
        switch (page) {
            case 'dashboard':
                content = await loadDashboard();
                break;
            case 'etudiants':
                content = await loadEtudiants();
                break;
            case 'inscriptions':
                content = await loadInscriptions();
                break;
            case 'documents':
                content = await loadDocuments();
                break;
            case 'filieres':
                content = await loadFilieres();
                break;
            case 'statistiques':
                content = await loadStatistiques();
                break;
            case 'export':
                content = await loadExport();
                break;
            default:
                content = await loadDashboard();
        }
        
        document.getElementById('content').innerHTML = content;
        initializePageEvents(page);
        
    } catch (error) {
        console.error('Erreur lors du chargement de la page:', error);
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">
                <h5>Erreur de chargement</h5>
                <p>${error.message || 'Une erreur est survenue'}</p>
                <button class="btn btn-primary btn-sm" onclick="loadPage('dashboard')">
                    Retour au tableau de bord
                </button>
            </div>
        `;
    } finally {
        hideLoading();
    }
}

// Tableau de bord admin
async function loadDashboard() {
    try {
        const [stats, dernieresInscriptions, filieresStats] = await Promise.all([
            api.getDashboardStats(),
            api.getAllInscriptions({ limit: 10 }),
            api.filieres.getAll()
        ]);
        
        if (!stats.success || !dernieresInscriptions.success) {
            throw new Error('Erreur lors du chargement des données');
        }
        
        // Statistiques
        const statCards = [
            {
                title: 'Étudiants',
                value: stats.stats?.totalEtudiants || 0,
                icon: 'bi-people',
                color: 'primary',
                change: '+12%',
                changeType: 'positive'
            },
            {
                title: 'Inscriptions',
                value: stats.stats?.totalInscriptions || 0,
                icon: 'bi-files',
                color: 'success',
                change: '+8%',
                changeType: 'positive'
            },
            {
                title: 'En attente',
                value: stats.inscriptionsEnAttente || 0,
                icon: 'bi-clock',
                color: 'warning',
                change: '-3%',
                changeType: 'negative'
            },
            {
                title: 'Filières',
                value: filieresStats.count || 0,
                icon: 'bi-book',
                color: 'info',
                change: '+2',
                changeType: 'positive'
            }
        ];
        
        let statsHTML = '';
        statCards.forEach(stat => {
            statsHTML += `
                <div class="col-md-3 col-6 mb-4">
                    <div class="stat-card">
                        <div class="card-body">
                            <div class="d-flex align-items-center justify-content-between mb-3">
                                <div class="stat-icon ${stat.color}">
                                    <i class="bi ${stat.icon}"></i>
                                </div>
                                <div class="stat-change ${stat.changeType}">
                                    <i class="bi ${stat.changeType === 'positive' ? 'bi-arrow-up' : 'bi-arrow-down'}"></i>
                                    ${stat.change}
                                </div>
                            </div>
                            <div class="stat-number">${stat.value}</div>
                            <div class="stat-title">${stat.title}</div>
                        </div>
                    </div>
                </div>
            `;
        });
        
        // Dernières inscriptions
        let inscriptionsHTML = '';
        if (dernieresInscriptions.inscriptions?.length > 0) {
            dernieresInscriptions.inscriptions.forEach(inscription => {
                inscriptionsHTML += `
                    <tr>
                        <td>#${inscription.id}</td>
                        <td>${inscription.Etudiant?.cne || '-'}</td>
                        <td>${inscription.Etudiant?.nom} ${inscription.Etudiant?.prenom}</td>
                        <td>${inscription.Filiere?.nom || '-'}</td>
                        <td>${inscription.anneeUniversitaire}</td>
                        <td><span class="badge ${getStatutBadgeClass(inscription.statut)}">${getStatutLabel(inscription.statut)}</span></td>
                        <td>${new Date(inscription.createdAt).toLocaleDateString('fr-FR')}</td>
                        <td>
                            <div class="action-buttons">
                                <button class="btn-action view" onclick="viewInscriptionAdmin(${inscription.id})">
                                    <i class="bi bi-eye"></i>
                                </button>
                                <button class="btn-action edit" onclick="validateInscription(${inscription.id})">
                                    <i class="bi bi-check-circle"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            });
        } else {
            inscriptionsHTML = `
                <tr>
                    <td colspan="8" class="text-center py-4">
                        <i class="bi bi-files fs-1 text-muted mb-3 d-block"></i>
                        <p class="text-muted">Aucune inscription récente</p>
                    </td>
                </tr>
            `;
        }
        
        // Filières avec inscriptions en attente
        let filieresHTML = '';
        if (stats.stats?.filieres) {
            stats.stats.filieres.forEach(filiere => {
                if (filiere.en_attente > 0) {
                    filieresHTML += `
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span>${filiere.Filiere?.nom || 'Filière inconnue'}</span>
                            <span class="badge bg-warning">${filiere.en_attente} en attente</span>
                        </div>
                    `;
                }
            });
        }
        
        const html = `
            <div class="fade-in">
                <h2 class="mb-4">Tableau de bord administrateur</h2>
                
                <div class="row">
                    ${statsHTML}
                </div>
                
                <div class="row mt-4">
                    <div class="col-lg-8">
                        <div class="table-card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Dernières inscriptions</h5>
                            </div>
                            <div class="card-body">
                                <div class="table-responsive">
                                    <table class="table table-hover mb-0">
                                        <thead>
                                            <tr>
                                                <th>ID</th>
                                                <th>CNE</th>
                                                <th>Étudiant</th>
                                                <th>Filière</th>
                                                <th>Année</th>
                                                <th>Statut</th>
                                                <th>Date</th>
                                                <th>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${inscriptionsHTML}
                                        </tbody>
                                    </table>
                                </div>
                                <div class="text-end mt-3">
                                    <a href="#" onclick="loadPage('inscriptions')" class="text-decoration-none">
                                        Voir toutes les inscriptions <i class="bi bi-arrow-right"></i>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-lg-4">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Inscriptions en attente</h5>
                            </div>
                            <div class="card-body">
                                ${filieresHTML || '<p class="text-muted mb-0">Aucune inscription en attente</p>'}
                            </div>
                        </div>
                        
                        <div class="card mt-4">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Actions rapides</h5>
                            </div>
                            <div class="card-body">
                                <div class="d-grid gap-2">
                                    <button class="btn btn-primary" onclick="loadPage('inscriptions')">
                                        <i class="bi bi-files me-2"></i>Valider les inscriptions
                                    </button>
                                    <button class="btn btn-outline-primary" onclick="loadPage('etudiants')">
                                        <i class="bi bi-people me-2"></i>Gérer les étudiants
                                    </button>
                                    <button class="btn btn-outline-primary" onclick="loadPage('filieres')">
                                        <i class="bi bi-book me-2"></i>Gérer les filières
                                    </button>
                                    <button class="btn btn-outline-secondary" onclick="loadPage('export')">
                                        <i class="bi bi-download me-2"></i>Exporter les données
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        return html;
        
    } catch (error) {
        console.error('Erreur:', error);
        throw error;
    }
}

// Gestion des étudiants
async function loadEtudiants(page = 1, search = '') {
    try {
        const data = await api.getAllStudents({
            page: page,
            limit: 15,
            search: search
        });
        
        if (!data.success) {
            throw new Error('Erreur lors du chargement des étudiants');
        }
        
        const { etudiants, count, totalPages, currentPage } = data;
        
        // Tableau des étudiants
        let etudiantsHTML = '';
        if (etudiants?.length > 0) {
            etudiants.forEach(etudiant => {
                etudiantsHTML += `
                    <tr>
                        <td>${etudiant.cne}</td>
                        <td>${etudiant.cin}</td>
                        <td>${etudiant.nom}</td>
                        <td>${etudiant.prenom}</td>
                        <td>${etudiant.User?.email || '-'}</td>
                        <td>${etudiant.telephone || '-'}</td>
                        <td>${etudiant.Inscriptions?.[0]?.Filiere?.nom || '-'}</td>
                        <td>${etudiant.User?.isActive ? 
                            '<span class="badge bg-success">Actif</span>' : 
                            '<span class="badge bg-danger">Inactif</span>'}</td>
                        <td>
                            <div class="action-buttons">
                                <button class="btn-action view" onclick="viewEtudiant(${etudiant.id})">
                                    <i class="bi bi-eye"></i>
                                </button>
                                <button class="btn-action edit" onclick="editEtudiant(${etudiant.id})">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn-action ${etudiant.User?.isActive ? 'delete' : 'success'}" 
                                        onclick="toggleEtudiantStatus(${etudiant.id}, ${etudiant.User?.isActive})">
                                    <i class="bi ${etudiant.User?.isActive ? 'bi-person-x' : 'bi-person-check'}"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            });
        } else {
            etudiantsHTML = `
                <tr>
                    <td colspan="9" class="text-center py-5">
                        <i class="bi bi-people fs-1 text-muted mb-3 d-block"></i>
                        <p class="text-muted">Aucun étudiant trouvé</p>
                    </td>
                </tr>
            `;
        }
        
        // Pagination
        const paginationHTML = forms.generatePagination(currentPage, totalPages, (newPage) => {
            loadEtudiants(newPage, search);
        });
        
        const html = `
            <div class="fade-in">
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <h2 class="mb-0">Gestion des étudiants</h2>
                    <button class="btn btn-primary" onclick="exportEtudiants()">
                        <i class="bi bi-download me-2"></i>Exporter
                    </button>
                </div>
                
                <div class="filter-section">
                    <h5 class="mb-3">Filtres de recherche</h5>
                    <div class="filter-row">
                        <div class="filter-group">
                            <label class="filter-label">Recherche</label>
                            <input type="text" class="form-control" id="searchEtudiants" 
                                   placeholder="CNE, CIN, Nom, Prénom, Email..." 
                                   value="${search}"
                                   onkeyup="forms.createDebouncedSearch('searchEtudiants', 500, searchEtudiants)">
                        </div>
                        <div class="filter-group">
                            <label class="filter-label">Statut</label>
                            <select class="form-select" id="filterStatut" onchange="filterEtudiants()">
                                <option value="">Tous les statuts</option>
                                <option value="active">Actifs</option>
                                <option value="inactive">Inactifs</option>
                            </select>
                        </div>
                        <div class="filter-buttons">
                            <button class="btn btn-outline-secondary" onclick="resetFilters()">
                                <i class="bi bi-arrow-clockwise"></i>
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="table-card mt-4">
                    <div class="card-header">
                        <h5 class="card-title mb-0">Liste des étudiants (${count})</h5>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-hover mb-0">
                                <thead>
                                    <tr>
                                        <th>CNE</th>
                                        <th>CIN</th>
                                        <th>Nom</th>
                                        <th>Prénom</th>
                                        <th>Email</th>
                                        <th>Téléphone</th>
                                        <th>Filière</th>
                                        <th>Statut</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${etudiantsHTML}
                                </tbody>
                            </table>
                        </div>
                        
                        ${paginationHTML ? `
                            <div class="pagination-container mt-4">
                                <div class="pagination-info">
                                    Page ${currentPage} sur ${totalPages} - ${count} étudiants
                                </div>
                                ${paginationHTML}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
        
        return html;
        
    } catch (error) {
        console.error('Erreur:', error);
        throw error;
    }
}

// Gestion des inscriptions
async function loadInscriptions(page = 1, filters = {}) {
    try {
        const data = await api.getAllInscriptions({
            page: page,
            limit: 15,
            ...filters
        });
        
        if (!data.success) {
            throw new Error('Erreur lors du chargement des inscriptions');
        }
        
        const { inscriptions, count, totalPages, currentPage } = data;
        
        // Tableau des inscriptions
        let inscriptionsHTML = '';
        if (inscriptions?.length > 0) {
            inscriptions.forEach(inscription => {
                inscriptionsHTML += `
                    <tr>
                        <td>#${inscription.id}</td>
                        <td>${inscription.Etudiant?.cne || '-'}</td>
                        <td>${inscription.Etudiant?.nom} ${inscription.Etudiant?.prenom}</td>
                        <td>${inscription.Filiere?.nom || '-'}</td>
                        <td>${inscription.anneeUniversitaire}</td>
                        <td>
                            <span class="badge ${inscription.typeInscription === 'nouveau' ? 'badge-info' : 'badge-primary'}">
                                ${inscription.typeInscription === 'nouveau' ? 'Nouveau' : 'Réinscription'}
                            </span>
                        </td>
                        <td><span class="badge ${getStatutBadgeClass(inscription.statut)}">${getStatutLabel(inscription.statut)}</span></td>
                        <td>${new Date(inscription.createdAt).toLocaleDateString('fr-FR')}</td>
                        <td>
                            <div class="action-buttons">
                                <button class="btn-action view" onclick="viewInscriptionAdmin(${inscription.id})">
                                    <i class="bi bi-eye"></i>
                                </button>
                                ${inscription.statut === 'en_attente' ? `
                                    <button class="btn-action edit" onclick="showValidationModal(${inscription.id})">
                                        <i class="bi bi-check-circle"></i>
                                    </button>
                                ` : ''}
                            </div>
                        </td>
                    </tr>
                `;
            });
        } else {
            inscriptionsHTML = `
                <tr>
                    <td colspan="9" class="text-center py-5">
                        <i class="bi bi-files fs-1 text-muted mb-3 d-block"></i>
                        <p class="text-muted">Aucune inscription trouvée</p>
                    </td>
                </tr>
            `;
        }
        
        // Pagination
        const paginationHTML = forms.generatePagination(currentPage, totalPages, (newPage) => {
            loadInscriptions(newPage, filters);
        });
        
        const html = `
            <div class="fade-in">
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <h2 class="mb-0">Gestion des inscriptions</h2>
                    <div class="btn-group">
                        <button class="btn btn-primary" onclick="exportInscriptions()">
                            <i class="bi bi-download me-2"></i>Exporter
                        </button>
                        <button class="btn btn-outline-primary" onclick="loadPage('dashboard')">
                            <i class="bi bi-speedometer2 me-2"></i>Dashboard
                        </button>
                    </div>
                </div>
                
                <div class="filter-section">
                    <h5 class="mb-3">Filtres de recherche</h5>
                    <div class="filter-row">
                        <div class="filter-group">
                            <label class="filter-label">Recherche</label>
                            <input type="text" class="form-control" id="searchInscriptions" 
                                   placeholder="CNE, Nom, Prénom..." 
                                   value="${filters.search || ''}"
                                   onkeyup="forms.createDebouncedSearch('searchInscriptions', 500, searchInscriptions)">
                        </div>
                        <div class="filter-group">
                            <label class="filter-label">Statut</label>
                            <select class="form-select" id="filterStatut" onchange="filterInscriptions()">
                                <option value="">Tous les statuts</option>
                                <option value="en_attente" ${filters.statut === 'en_attente' ? 'selected' : ''}>En attente</option>
                                <option value="accepte" ${filters.statut === 'accepte' ? 'selected' : ''}>Acceptées</option>
                                <option value="refuse" ${filters.statut === 'refuse' ? 'selected' : ''}>Refusées</option>
                            </select>
                        </div>
                        <div class="filter-group">
                            <label class="filter-label">Type</label>
                            <select class="form-select" id="filterType" onchange="filterInscriptions()">
                                <option value="">Tous les types</option>
                                <option value="nouveau" ${filters.type === 'nouveau' ? 'selected' : ''}>Nouvelles</option>
                                <option value="reinscription" ${filters.type === 'reinscription' ? 'selected' : ''}>Réinscriptions</option>
                            </select>
                        </div>
                        <div class="filter-buttons">
                            <button class="btn btn-outline-secondary" onclick="resetInscriptionFilters()">
                                <i class="bi bi-arrow-clockwise"></i>
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="table-card mt-4">
                    <div class="card-header">
                        <h5 class="card-title mb-0">Liste des inscriptions (${count})</h5>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-hover mb-0">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>CNE</th>
                                        <th>Étudiant</th>
                                        <th>Filière</th>
                                        <th>Année</th>
                                        <th>Type</th>
                                        <th>Statut</th>
                                        <th>Date</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${inscriptionsHTML}
                                </tbody>
                            </table>
                        </div>
                        
                        ${paginationHTML ? `
                            <div class="pagination-container mt-4">
                                <div class="pagination-info">
                                    Page ${currentPage} sur ${totalPages} - ${count} inscriptions
                                </div>
                                ${paginationHTML}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
        
        return html;
        
    } catch (error) {
        console.error('Erreur:', error);
        throw error;
    }
}

// Gestion des documents
async function loadDocuments(page = 1, filters = {}) {
    try {
        const data = await api.request(`/admin/documents?page=${page}&limit=15&${new URLSearchParams(filters)}`);
        
        if (!data.success) {
            throw new Error('Erreur lors du chargement des documents');
        }
        
        const { documents, count, totalPages, currentPage } = data;
        
        // Tableau des documents
        let documentsHTML = '';
        if (documents?.length > 0) {
            documents.forEach(document => {
                documentsHTML += `
                    <tr>
                        <td>#${document.id}</td>
                        <td>#${document.inscriptionId}</td>
                        <td>${getDocumentTypeLabel(document.typeDocument)}</td>
                        <td>
                            <span class="badge ${getDocumentStatutBadgeClass(document.statut)}">
                                ${getDocumentStatutLabel(document.statut)}
                            </span>
                        </td>
                        <td>${document.nomFichier}</td>
                        <td>${document.tailleFichier ? (document.tailleFichier / 1024).toFixed(2) + ' KB' : 'N/A'}</td>
                        <td>${new Date(document.createdAt).toLocaleDateString('fr-FR')}</td>
                        <td>
                            <div class="action-buttons">
                                <button class="btn-action view" onclick="viewDocument(${document.id})">
                                    <i class="bi bi-eye"></i>
                                </button>
                                <button class="btn-action download" onclick="downloadDocumentAdmin(${document.id})">
                                    <i class="bi bi-download"></i>
                                </button>
                                ${document.statut === 'en_attente' ? `
                                    <button class="btn-action edit" onclick="validateDocument(${document.id})">
                                        <i class="bi bi-check-circle"></i>
                                    </button>
                                ` : ''}
                            </div>
                        </td>
                    </tr>
                `;
            });
        } else {
            documentsHTML = `
                <tr>
                    <td colspan="8" class="text-center py-5">
                        <i class="bi bi-file-earmark fs-1 text-muted mb-3 d-block"></i>
                        <p class="text-muted">Aucun document trouvé</p>
                    </td>
                </tr>
            `;
        }
        
        // Pagination
        const paginationHTML = forms.generatePagination(currentPage, totalPages, (newPage) => {
            loadDocuments(newPage, filters);
        });
        
        const html = `
            <div class="fade-in">
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <h2 class="mb-0">Gestion des documents</h2>
                    <div class="btn-group">
                        <button class="btn btn-outline-primary" onclick="loadPage('dashboard')">
                            <i class="bi bi-speedometer2 me-2"></i>Dashboard
                        </button>
                    </div>
                </div>
                
                <div class="filter-section">
                    <h5 class="mb-3">Filtres</h5>
                    <div class="filter-row">
                        <div class="filter-group">
                            <label class="filter-label">Type</label>
                            <select class="form-select" id="filterType" onchange="filterDocuments()">
                                <option value="">Tous les types</option>
                                <option value="cin" ${filters.typeDocument === 'cin' ? 'selected' : ''}>CIN</option>
                                <option value="bac" ${filters.typeDocument === 'bac' ? 'selected' : ''}>Bac</option>
                                <option value="releve" ${filters.typeDocument === 'releve' ? 'selected' : ''}>Relevés</option>
                                <option value="photo" ${filters.typeDocument === 'photo' ? 'selected' : ''}>Photo</option>
                            </select>
                        </div>
                        <div class="filter-group">
                            <label class="filter-label">Statut</label>
                            <select class="form-select" id="filterStatut" onchange="filterDocuments()">
                                <option value="">Tous les statuts</option>
                                <option value="en_attente" ${filters.statut === 'en_attente' ? 'selected' : ''}>En attente</option>
                                <option value="valide" ${filters.statut === 'valide' ? 'selected' : ''}>Validés</option>
                                <option value="invalide" ${filters.statut === 'invalide' ? 'selected' : ''}>Invalidés</option>
                            </select>
                        </div>
                        <div class="filter-buttons">
                            <button class="btn btn-outline-secondary" onclick="resetDocumentFilters()">
                                <i class="bi bi-arrow-clockwise"></i>
                            </button>
                        </div>
                    </div>
                </div>
                
                <div class="table-card mt-4">
                    <div class="card-header">
                        <h5 class="card-title mb-0">Liste des documents (${count})</h5>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-hover mb-0">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Inscription</th>
                                        <th>Type</th>
                                        <th>Statut</th>
                                        <th>Fichier</th>
                                        <th>Taille</th>
                                        <th>Date</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${documentsHTML}
                                </tbody>
                            </table>
                        </div>
                        
                        ${paginationHTML ? `
                            <div class="pagination-container mt-4">
                                <div class="pagination-info">
                                    Page ${currentPage} sur ${totalPages} - ${count} documents
                                </div>
                                ${paginationHTML}
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
        `;
        
        return html;
        
    } catch (error) {
        console.error('Erreur:', error);
        throw error;
    }
}

// Gestion des filières
async function loadFilieres() {
    try {
        const data = await api.filieres.getAll();
        
        if (!data.success) {
            throw new Error('Erreur lors du chargement des filières');
        }
        
        const filieres = data.filieres || [];
        
        // Tableau des filières
        let filieresHTML = '';
        if (filieres.length > 0) {
            filieres.forEach(filiere => {
                filieresHTML += `
                    <tr>
                        <td>${filiere.code}</td>
                        <td>${filiere.nom}</td>
                        <td>${filiere.niveau}</td>
                        <td>${filiere.duree} ans</td>
                        <td>${filiere.capacite}</td>
                        <td>${filiere.coutInscription} DH</td>
                        <td>${filiere.isActive ? 
                            '<span class="badge bg-success">Active</span>' : 
                            '<span class="badge bg-danger">Inactive</span>'}</td>
                        <td>
                            <div class="action-buttons">
                                <button class="btn-action edit" onclick="editFiliere(${filiere.id})">
                                    <i class="bi bi-pencil"></i>
                                </button>
                                <button class="btn-action ${filiere.isActive ? 'delete' : 'success'}" 
                                        onclick="toggleFiliereStatus(${filiere.id}, ${filiere.isActive})">
                                    <i class="bi ${filiere.isActive ? 'bi-x-circle' : 'bi-check-circle'}"></i>
                                </button>
                            </div>
                        </td>
                    </tr>
                `;
            });
        } else {
            filieresHTML = `
                <tr>
                    <td colspan="8" class="text-center py-5">
                        <i class="bi bi-book fs-1 text-muted mb-3 d-block"></i>
                        <p class="text-muted">Aucune filière trouvée</p>
                    </td>
                </tr>
            `;
        }
        
        const html = `
            <div class="fade-in">
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <h2 class="mb-0">Gestion des filières</h2>
                    <button class="btn btn-primary" onclick="showAddFiliereModal()">
                        <i class="bi bi-plus-circle me-2"></i>Ajouter une filière
                    </button>
                </div>
                
                <div class="table-card">
                    <div class="card-header">
                        <h5 class="card-title mb-0">Liste des filières (${filieres.length})</h5>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-hover mb-0">
                                <thead>
                                    <tr>
                                        <th>Code</th>
                                        <th>Nom</th>
                                        <th>Niveau</th>
                                        <th>Durée</th>
                                        <th>Capacité</th>
                                        <th>Coût</th>
                                        <th>Statut</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${filieresHTML}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
                
                <!-- Modal d'ajout/modification de filière -->
                <div class="modal fade" id="filiereModal" tabindex="-1">
                    <div class="modal-dialog">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title" id="filiereModalTitle">Ajouter une filière</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <form id="filiereForm">
                                    <input type="hidden" id="filiereId">
                                    <div class="mb-3">
                                        <label for="filiereCode" class="form-label">Code *</label>
                                        <input type="text" class="form-control" id="filiereCode" 
                                               required maxlength="10">
                                    </div>
                                    <div class="mb-3">
                                        <label for="filiereNom" class="form-label">Nom complet *</label>
                                        <input type="text" class="form-control" id="filiereNom" required>
                                    </div>
                                    <div class="row">
                                        <div class="col-md-6 mb-3">
                                            <label for="filiereNiveau" class="form-label">Niveau</label>
                                            <select class="form-select" id="filiereNiveau">
                                                <option value="DUT">DUT</option>
                                                <option value="Bachelor">Bachelor</option>
                                                <option value="Autre">Autre</option>
                                            </select>
                                        </div>
                                        <div class="col-md-6 mb-3">
                                            <label for="filiereDuree" class="form-label">Durée (années)</label>
                                            <input type="number" class="form-control" id="filiereDuree" 
                                                   min="1" max="5" value="2">
                                        </div>
                                    </div>
                                    <div class="row">
                                        <div class="col-md-6 mb-3">
                                            <label for="filiereCapacite" class="form-label">Capacité</label>
                                            <input type="number" class="form-control" id="filiereCapacite" 
                                                   min="10" value="100">
                                        </div>
                                        <div class="col-md-6 mb-3">
                                            <label for="filiereCout" class="form-label">Coût d'inscription (DH)</label>
                                            <input type="number" class="form-control" id="filiereCout" 
                                                   min="0" step="0.01" value="0.00">
                                        </div>
                                    </div>
                                    <div class="mb-3">
                                        <label for="filiereDescription" class="form-label">Description</label>
                                        <textarea class="form-control" id="filiereDescription" rows="3"></textarea>
                                    </div>
                                </form>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Annuler</button>
                                <button type="button" class="btn btn-primary" onclick="saveFiliere()">Enregistrer</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        return html;
        
    } catch (error) {
        console.error('Erreur:', error);
        throw error;
    }
}

// Statistiques
async function loadStatistiques() {
    try {
        const [stats, filieresStats] = await Promise.all([
            api.getDashboardStats(),
            api.request('/admin/stats/filieres')
        ]);
        
        if (!stats.success || !filieresStats.success) {
            throw new Error('Erreur lors du chargement des statistiques');
        }
        
        // Graphique des inscriptions par mois
        const inscriptionsParMois = stats.inscriptionsParMois || [];
        
        // Graphique des filières
        const filieresData = filieresStats.filieres || [];
        
        const html = `
            <div class="fade-in">
                <h2 class="mb-4">Statistiques</h2>
                
                <div class="row mb-4">
                    <div class="col-md-8">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Inscriptions par mois (${new Date().getFullYear()})</h5>
                            </div>
                            <div class="card-body">
                                <canvas id="inscriptionsChart" height="300"></canvas>
                            </div>
                        </div>
                    </div>
                    <div class="col-md-4">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Répartition par statut</h5>
                            </div>
                            <div class="card-body">
                                <canvas id="statutChart" height="300"></canvas>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="row mt-4">
                    <div class="col-12">
                        <div class="card">
                            <div class="card-header">
                                <h5 class="card-title mb-0">Statistiques par filière (${filieresStats.anneeUniversitaire})</h5>
                            </div>
                            <div class="card-body">
                                <div class="table-responsive">
                                    <table class="table">
                                        <thead>
                                            <tr>
                                                <th>Filière</th>
                                                <th>Code</th>
                                                <th>Niveau</th>
                                                <th>Capacité</th>
                                                <th>Inscriptions</th>
                                                <th>Acceptées</th>
                                                <th>En attente</th>
                                                <th>Taux remplissage</th>
                                                <th>Taux acceptation</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${filieresData.map(filiere => `
                                                <tr>
                                                    <td>${filiere.nom}</td>
                                                    <td>${filiere.code}</td>
                                                    <td>${filiere.niveau}</td>
                                                    <td>${filiere.capacite}</td>
                                                    <td>${filiere.inscriptionsCount}</td>
                                                    <td>${filiere.acceptesCount}</td>
                                                    <td>${filiere.enAttenteCount}</td>
                                                    <td>
                                                        <div class="progress" style="height: 6px;">
                                                            <div class="progress-bar ${parseFloat(filiere.tauxRemplissage) > 80 ? 'bg-danger' : parseFloat(filiere.tauxRemplissage) > 50 ? 'bg-warning' : 'bg-success'}" 
                                                                 style="width: ${Math.min(filiere.tauxRemplissage, 100)}%">
                                                            </div>
                                                        </div>
                                                        <small>${filiere.tauxRemplissage}%</small>
                                                    </td>
                                                    <td>
                                                        ${filiere.inscriptionsCount > 0 ? 
                                                            ((filiere.acceptesCount / filiere.inscriptionsCount) * 100).toFixed(1) + '%' : 
                                                            '0%'}
                                                    </td>
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        setTimeout(() => {
            initCharts(inscriptionsParMois, stats);
        }, 100);
        
        return html;
        
    } catch (error) {
        console.error('Erreur:', error);
        throw error;
    }
}

// Export des données
async function loadExport() {
    const html = `
        <div class="fade-in">
            <h2 class="mb-4">Export des données</h2>
            
            <div class="row">
                <div class="col-md-6 mb-4">
                    <div class="card h-100">
                        <div class="card-body text-center">
                            <div class="mb-4">
                                <i class="bi bi-people fs-1 text-primary"></i>
                            </div>
                            <h5 class="card-title">Export des étudiants</h5>
                            <p class="card-text text-muted">
                                Exportez la liste complète des étudiants avec leurs informations.
                            </p>
                            <div class="mt-4">
                                <button class="btn btn-primary w-100" onclick="exportEtudiants()">
                                    <i class="bi bi-download me-2"></i>Exporter en Excel
                                </button>
                                <small class="text-muted d-block mt-2">
                                    Inclut: CNE, CIN, Nom, Prénom, Email, Téléphone, Filière
                                </small>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-6 mb-4">
                    <div class="card h-100">
                        <div class="card-body text-center">
                            <div class="mb-4">
                                <i class="bi bi-files fs-1 text-success"></i>
                            </div>
                            <h5 class="card-title">Export des inscriptions</h5>
                            <p class="card-text text-muted">
                                Exportez toutes les inscriptions avec leurs statuts.
                            </p>
                            <div class="mt-4">
                                <div class="mb-3">
                                    <label class="form-label">Année universitaire</label>
                                    <select class="form-select" id="exportAnnee">
                                        <option value="">Toutes les années</option>
                                        <option value="2024-2025">2024-2025</option>
                                        <option value="2023-2024">2023-2024</option>
                                        <option value="2022-2023">2022-2023</option>
                                    </select>
                                </div>
                                <button class="btn btn-success w-100" onclick="exportInscriptions()">
                                    <i class="bi bi-download me-2"></i>Exporter en Excel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-6 mb-4">
                    <div class="card h-100">
                        <div class="card-body text-center">
                            <div class="mb-4">
                                <i class="bi bi-file-earmark-text fs-1 text-warning"></i>
                            </div>
                            <h5 class="card-title">Export des documents</h5>
                            <p class="card-text text-muted">
                                Exportez la liste des documents avec leurs statuts de validation.
                            </p>
                            <div class="mt-4">
                                <button class="btn btn-warning w-100" onclick="exportDocuments()">
                                    <i class="bi bi-download me-2"></i>Exporter en Excel
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                
                <div class="col-md-6 mb-4">
                    <div class="card h-100">
                        <div class="card-body text-center">
                            <div class="mb-4">
                                <i class="bi bi-bar-chart fs-1 text-info"></i>
                            </div>
                            <h5 class="card-title">Rapports statistiques</h5>
                            <p class="card-text text-muted">
                                Générez des rapports statistiques détaillés.
                            </p>
                            <div class="mt-4">
                                <div class="mb-3">
                                    <label class="form-label">Type de rapport</label>
                                    <select class="form-select" id="reportType">
                                        <option value="annuel">Rapport annuel</option>
                                        <option value="filiere">Par filière</option>
                                        <option value="niveau">Par niveau</option>
                                    </select>
                                </div>
                                <button class="btn btn-info w-100" onclick="generateReport()">
                                    <i class="bi bi-graph-up me-2"></i>Générer le rapport
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="card mt-4">
                <div class="card-header">
                    <h5 class="card-title mb-0">Informations d'export</h5>
                </div>
                <div class="card-body">
                    <div class="alert alert-info">
                        <i class="bi bi-info-circle me-2"></i>
                        <strong>Note:</strong> Les exports sont générés au format Excel (.xlsx) 
                        et peuvent être ouverts avec Microsoft Excel, Google Sheets ou LibreOffice Calc.
                    </div>
                    <div class="row">
                        <div class="col-md-6">
                            <h6>Données incluses dans les exports:</h6>
                            <ul>
                                <li>Informations complètes des étudiants</li>
                                <li>Historique des inscriptions</li>
                                <li>Statut des documents</li>
                                <li>Dates de création et modification</li>
                            </ul>
                        </div>
                        <div class="col-md-6">
                            <h6>Utilisation recommandée:</h6>
                            <ul>
                                <li>Archivage des données</li>
                                <li>Analyse statistique</li>
                                <li>Rapports administratifs</li>
                                <li>Backup de sécurité</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    return html;
}

// Fonctions auxiliaires
function getStatutBadgeClass(statut) {
    switch (statut) {
        case 'accepte': return 'badge-success';
        case 'refuse': return 'badge-danger';
        case 'en_attente': return 'badge-warning';
        default: return 'badge-secondary';
    }
}

function getStatutLabel(statut) {
    switch (statut) {
        case 'accepte': return 'Accepté';
        case 'refuse': return 'Refusé';
        case 'en_attente': return 'En attente';
        default: return statut;
    }
}

function getDocumentStatutBadgeClass(statut) {
    switch (statut) {
        case 'valide': return 'badge-success';
        case 'invalide': return 'badge-danger';
        case 'en_attente': return 'badge-warning';
        default: return 'badge-secondary';
    }
}

function getDocumentStatutLabel(statut) {
    switch (statut) {
        case 'valide': return 'Validé';
        case 'invalide': return 'Invalidé';
        case 'en_attente': return 'En attente';
        default: return statut;
    }
}

function getDocumentTypeLabel(type) {
    switch (type) {
        case 'cin': return 'CIN';
        case 'bac': return 'Baccalauréat';
        case 'releve': return 'Relevés de notes';
        case 'photo': return 'Photo d\'identité';
        default: return type.toUpperCase();
    }
}

// Initialiser les événements de page
function initializePageEvents(page) {
    switch (page) {
        case 'etudiants':
            initializeEtudiantsEvents();
            break;
        case 'inscriptions':
            initializeInscriptionsEvents();
            break;
        case 'documents':
            initializeDocumentsEvents();
            break;
        case 'filieres':
            initializeFilieresEvents();
            break;
    }
}

// Fonctions pour les événements
function initializeEtudiantsEvents() {
    // Recherche des étudiants
    window.searchEtudiants = function(search) {
        loadEtudiants(1, search);
    };
    
    window.filterEtudiants = function() {
        const statut = document.getElementById('filterStatut').value;
        loadEtudiants(1, { statut });
    };
    
    window.resetFilters = function() {
        document.getElementById('searchEtudiants').value = '';
        document.getElementById('filterStatut').value = '';
        loadEtudiants(1);
    };
}

function initializeInscriptionsEvents() {
    window.searchInscriptions = function(search) {
        loadInscriptions(1, { search });
    };
    
    window.filterInscriptions = function() {
        const statut = document.getElementById('filterStatut').value;
        const type = document.getElementById('filterType').value;
        loadInscriptions(1, { statut, type });
    };
    
    window.resetInscriptionFilters = function() {
        document.getElementById('searchInscriptions').value = '';
        document.getElementById('filterStatut').value = '';
        document.getElementById('filterType').value = '';
        loadInscriptions(1);
    };
}

function initializeDocumentsEvents() {
    window.filterDocuments = function() {
        const type = document.getElementById('filterType').value;
        const statut = document.getElementById('filterStatut').value;
        loadDocuments(1, { typeDocument: type, statut });
    };
    
    window.resetDocumentFilters = function() {
        document.getElementById('filterType').value = '';
        document.getElementById('filterStatut').value = '';
        loadDocuments(1);
    };
}

function initializeFilieresEvents() {
    window.showAddFiliereModal = function() {
        document.getElementById('filiereModalTitle').textContent = 'Ajouter une filière';
        document.getElementById('filiereId').value = '';
        document.getElementById('filiereCode').value = '';
        document.getElementById('filiereNom').value = '';
        document.getElementById('filiereNiveau').value = 'DUT';
        document.getElementById('filiereDuree').value = '2';
        document.getElementById('filiereCapacite').value = '100';
        document.getElementById('filiereCout').value = '0.00';
        document.getElementById('filiereDescription').value = '';
        
        const modal = new bootstrap.Modal(document.getElementById('filiereModal'));
        modal.show();
    };
    
    window.editFiliere = async function(id) {
        try {
            const response = await api.filieres.getById(id);
            if (response.success) {
                const filiere = response.filiere;
                
                document.getElementById('filiereModalTitle').textContent = 'Modifier la filière';
                document.getElementById('filiereId').value = filiere.id;
                document.getElementById('filiereCode').value = filiere.code;
                document.getElementById('filiereNom').value = filiere.nom;
                document.getElementById('filiereNiveau').value = filiere.niveau;
                document.getElementById('filiereDuree').value = filiere.duree;
                document.getElementById('filiereCapacite').value = filiere.capacite;
                document.getElementById('filiereCout').value = filiere.coutInscription;
                document.getElementById('filiereDescription').value = filiere.description || '';
                
                const modal = new bootstrap.Modal(document.getElementById('filiereModal'));
                modal.show();
            }
        } catch (error) {
            console.error('Erreur:', error);
            auth.showAlert('Erreur lors du chargement de la filière', 'danger');
        }
    };
    
    window.saveFiliere = async function() {
        try {
            const id = document.getElementById('filiereId').value;
            const data = {
                code: document.getElementById('filiereCode').value,
                nom: document.getElementById('filiereNom').value,
                niveau: document.getElementById('filiereNiveau').value,
                duree: parseInt(document.getElementById('filiereDuree').value),
                capacite: parseInt(document.getElementById('filiereCapacite').value),
                coutInscription: parseFloat(document.getElementById('filiereCout').value),
                description: document.getElementById('filiereDescription').value
            };
            
            if (!data.code || !data.nom) {
                auth.showAlert('Le code et le nom sont requis', 'warning');
                return;
            }
            
            let response;
            if (id) {
                response = await api.filieres.update(id, data);
            } else {
                response = await api.filieres.create(data);
            }
            
            if (response.success) {
                auth.showAlert(`Filière ${id ? 'modifiée' : 'ajoutée'} avec succès`, 'success');
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('filiereModal'));
                modal.hide();
                
                setTimeout(() => {
                    loadPage('filieres');
                }, 1000);
            } else {
                throw new Error(response.message);
            }
        } catch (error) {
            console.error('Erreur:', error);
            auth.showAlert(error.message || 'Erreur lors de la sauvegarde', 'danger');
        }
    };
    
    window.toggleFiliereStatus = async function(id, isActive) {
        forms.confirmDelete(
            `Êtes-vous sûr de vouloir ${isActive ? 'désactiver' : 'activer'} cette filière ?`,
            async () => {
                try {
                    if (isActive) {
                        // Désactiver
                        const response = await api.filieres.update(id, { isActive: false });
                        if (response.success) {
                            auth.showAlert('Filière désactivée avec succès', 'success');
                        }
                    } else {
                        // Activer
                        const response = await api.filieres.update(id, { isActive: true });
                        if (response.success) {
                            auth.showAlert('Filière activée avec succès', 'success');
                        }
                    }
                    
                    setTimeout(() => {
                        loadPage('filieres');
                    }, 1000);
                } catch (error) {
                    console.error('Erreur:', error);
                    auth.showAlert('Erreur lors de la modification', 'danger');
                }
            }
        );
    };
}

// Fonctions d'export
window.exportEtudiants = async function() {
    try {
        const token = localStorage.getItem('token');
        window.open(`${api.API_BASE_URL}/admin/export/etudiants?format=excel&token=${token}`, '_blank');
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors de l\'export', 'danger');
    }
};

window.exportInscriptions = async function() {
    try {
        const annee = document.getElementById('exportAnnee').value;
        const token = localStorage.getItem('token');
        let url = `${api.API_BASE_URL}/admin/export/inscriptions?format=excel&token=${token}`;
        
        if (annee) {
            url += `&anneeUniversitaire=${annee}`;
        }
        
        window.open(url, '_blank');
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors de l\'export', 'danger');
    }
};

window.exportDocuments = async function() {
    try {
        const token = localStorage.getItem('token');
        window.open(`${api.API_BASE_URL}/admin/export/documents?format=excel&token=${token}`, '_blank');
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors de l\'export', 'danger');
    }
};

window.generateReport = async function() {
    try {
        const type = document.getElementById('reportType').value;
        const response = await api.generateReport(type);
        
        if (response.success) {
            // Afficher le rapport dans un modal
            const modalHTML = `
                <div class="modal fade" id="reportModal" tabindex="-1">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">Rapport ${type}</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <div class="table-responsive">
                                    <table class="table">
                                        <thead>
                                            <tr>
                                                ${Object.keys(response.rapport[0] || {}).map(key => 
                                                    `<th>${key}</th>`
                                                ).join('')}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            ${response.rapport.map(row => `
                                                <tr>
                                                    ${Object.values(row).map(value => 
                                                        `<td>${value}</td>`
                                                    ).join('')}
                                                </tr>
                                            `).join('')}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fermer</button>
                                <button type="button" class="btn btn-primary" onclick="exportReport('${type}')">
                                    <i class="bi bi-download me-2"></i>Exporter
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            const modalContainer = document.createElement('div');
            modalContainer.innerHTML = modalHTML;
            document.body.appendChild(modalContainer);
            
            const modal = new bootstrap.Modal(document.getElementById('reportModal'));
            modal.show();
            
            // Nettoyer le modal quand il est caché
            modalContainer.querySelector('.modal').addEventListener('hidden.bs.modal', function() {
                modalContainer.remove();
            });
        }
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors de la génération du rapport', 'danger');
    }
};

// Fonctions de gestion
window.viewEtudiant = async function(id) {
    try {
        const response = await api.getStudentById(id);
        
        if (response.success) {
            const etudiant = response.etudiant;
            
            // Afficher les détails dans un modal
            const modalHTML = `
                <div class="modal fade" id="etudiantModal" tabindex="-1">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">Détails de l'étudiant</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <div class="row">
                                    <div class="col-md-6">
                                        <h6>Informations personnelles</h6>
                                        <p><strong>CNE:</strong> ${etudiant.cne}</p>
                                        <p><strong>CIN:</strong> ${etudiant.cin}</p>
                                        <p><strong>Nom complet:</strong> ${etudiant.nom} ${etudiant.prenom}</p>
                                        <p><strong>Date de naissance:</strong> ${etudiant.dateNaissance}</p>
                                        <p><strong>Téléphone:</strong> ${etudiant.telephone || '-'}</p>
                                    </div>
                                    <div class="col-md-6">
                                        <h6>Informations de compte</h6>
                                        <p><strong>Email:</strong> ${etudiant.User?.email || '-'}</p>
                                        <p><strong>Statut:</strong> ${etudiant.User?.isActive ? 'Actif' : 'Inactif'}</p>
                                        <p><strong>Dernière connexion:</strong> ${etudiant.User?.lastLogin ? 
                                            new Date(etudiant.User.lastLogin).toLocaleString('fr-FR') : 'Jamais'}</p>
                                    </div>
                                </div>
                                
                                <h6 class="mt-4">Historique des inscriptions</h6>
                                ${etudiant.Inscriptions?.length > 0 ? `
                                    <div class="table-responsive">
                                        <table class="table table-sm">
                                            <thead>
                                                <tr>
                                                    <th>ID</th>
                                                    <th>Année</th>
                                                    <th>Filière</th>
                                                    <th>Type</th>
                                                    <th>Statut</th>
                                                    <th>Date</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                ${etudiant.Inscriptions.map(inscription => `
                                                    <tr>
                                                        <td>#${inscription.id}</td>
                                                        <td>${inscription.anneeUniversitaire}</td>
                                                        <td>${inscription.Filiere?.nom || '-'}</td>
                                                        <td>${inscription.typeInscription === 'nouveau' ? 'Nouveau' : 'Réinscription'}</td>
                                                        <td><span class="badge ${getStatutBadgeClass(inscription.statut)}">
                                                            ${getStatutLabel(inscription.statut)}
                                                        </span></td>
                                                        <td>${new Date(inscription.createdAt).toLocaleDateString('fr-FR')}</td>
                                                    </tr>
                                                `).join('')}
                                            </tbody>
                                        </table>
                                    </div>
                                ` : '<p class="text-muted">Aucune inscription</p>'}
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fermer</button>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            const modalContainer = document.createElement('div');
            modalContainer.innerHTML = modalHTML;
            document.body.appendChild(modalContainer);
            
            const modal = new bootstrap.Modal(document.getElementById('etudiantModal'));
            modal.show();
            
            // Nettoyer le modal quand il est caché
            modalContainer.querySelector('.modal').addEventListener('hidden.bs.modal', function() {
                modalContainer.remove();
            });
        }
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors du chargement', 'danger');
    }
};

window.toggleEtudiantStatus = async function(id, isActive) {
    forms.confirmDelete(
        `Êtes-vous sûr de vouloir ${isActive ? 'désactiver' : 'activer'} ce compte étudiant ?`,
        async () => {
            try {
                const response = await api.request(`/admin/etudiants/${id}/status`, {
                    method: 'PUT',
                    body: JSON.stringify({ isActive: !isActive })
                });
                
                if (response.success) {
                    auth.showAlert(`Compte ${isActive ? 'désactivé' : 'activé'} avec succès`, 'success');
                    setTimeout(() => {
                        loadPage('etudiants');
                    }, 1000);
                } else {
                    throw new Error(response.message);
                }
            } catch (error) {
                console.error('Erreur:', error);
                auth.showAlert('Erreur lors de la modification', 'danger');
            }
        }
    );
};

window.viewInscriptionAdmin = async function(id) {
    try {
        const response = await api.request(`/admin/inscriptions/${id}`);
        
        if (response.success) {
            const inscription = response.inscription;
            
            // Afficher les détails dans un modal
            const modalHTML = `
                <div class="modal fade" id="inscriptionModal" tabindex="-1">
                    <div class="modal-dialog modal-lg">
                        <div class="modal-content">
                            <div class="modal-header">
                                <h5 class="modal-title">Détails de l'inscription #${inscription.id}</h5>
                                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                            </div>
                            <div class="modal-body">
                                <div class="row">
                                    <div class="col-md-6">
                                        <h6>Informations de l'inscription</h6>
                                        <p><strong>ID:</strong> #${inscription.id}</p>
                                        <p><strong>Type:</strong> ${inscription.typeInscription === 'nouveau' ? 'Nouvelle inscription' : 'Réinscription'}</p>
                                        <p><strong>Année:</strong> ${inscription.anneeUniversitaire}</p>
                                        <p><strong>Statut:</strong> <span class="badge ${getStatutBadgeClass(inscription.statut)}">
                                            ${getStatutLabel(inscription.statut)}
                                        </span></p>
                                        <p><strong>Date:</strong> ${new Date(inscription.createdAt).toLocaleDateString('fr-FR')}</p>
                                    </div>
                                    <div class="col-md-6">
                                        <h6>Informations de l'étudiant</h6>
                                        <p><strong>CNE:</strong> ${inscription.Etudiant?.cne || '-'}</p>
                                        <p><strong>Nom:</strong> ${inscription.Etudiant?.nom} ${inscription.Etudiant?.prenom}</p>
                                        <p><strong>CIN:</strong> ${inscription.Etudiant?.cin || '-'}</p>
                                        <p><strong>Téléphone:</strong> ${inscription.Etudiant?.telephone || '-'}</p>
                                        <p><strong>Email:</strong> ${inscription.Etudiant?.User?.email || '-'}</p>
                                    </div>
                                </div>
                                
                                <div class="row mt-4">
                                    <div class="col-md-6">
                                        <h6>Informations de la filière</h6>
                                        <p><strong>Filière:</strong> ${inscription.Filiere?.nom || '-'}</p>
                                        <p><strong>Code:</strong> ${inscription.Filiere?.code || '-'}</p>
                                        <p><strong>Coût:</strong> ${inscription.montant} DH</p>
                                        <p><strong>Paiement:</strong> ${inscription.paiementEffectue ? 'Effectué' : 'En attente'}</p>
                                    </div>
                                    <div class="col-md-6">
                                        <h6>Documents associés</h6>
                                        ${inscription.Documents?.length > 0 ? `
                                            <ul class="list-group">
                                                ${inscription.Documents.map(doc => `
                                                    <li class="list-group-item d-flex justify-content-between align-items-center">
                                                        ${getDocumentTypeLabel(doc.typeDocument)}
                                                        <span class="badge ${getDocumentStatutBadgeClass(doc.statut)}">
                                                            ${getDocumentStatutLabel(doc.statut)}
                                                        </span>
                                                    </li>
                                                `).join('')}
                                            </ul>
                                        ` : '<p class="text-muted">Aucun document</p>'}
                                    </div>
                                </div>
                            </div>
                            <div class="modal-footer">
                                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fermer</button>
                                ${inscription.statut === 'en_attente' ? `
                                    <button type="button" class="btn btn-primary" onclick="showValidationModal(${inscription.id})">
                                        Valider l'inscription
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            const modalContainer = document.createElement('div');
            modalContainer.innerHTML = modalHTML;
            document.body.appendChild(modalContainer);
            
            const modal = new bootstrap.Modal(document.getElementById('inscriptionModal'));
            modal.show();
            
            // Nettoyer le modal quand il est caché
            modalContainer.querySelector('.modal').addEventListener('hidden.bs.modal', function() {
                modalContainer.remove();
            });
        }
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors du chargement', 'danger');
    }
};

window.showValidationModal = async function(id) {
    try {
        const modalHTML = `
            <div class="modal fade" id="validationModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Validation de l'inscription #${id}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="validationForm">
                                <input type="hidden" id="inscriptionId" value="${id}">
                                <div class="mb-3">
                                    <label class="form-label">Décision *</label>
                                    <select class="form-select" id="decision" required>
                                        <option value="">Sélectionnez une décision</option>
                                        <option value="accepte">Accepter</option>
                                        <option value="refuse">Refuser</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Remarques</label>
                                    <textarea class="form-control" id="remarques" rows="3" 
                                              placeholder="Commentaires optionnels..."></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Annuler</button>
                            <button type="button" class="btn btn-primary" onclick="validateInscriptionSubmit()">Valider</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        document.body.appendChild(modalContainer);
        
        const modal = new bootstrap.Modal(document.getElementById('validationModal'));
        modal.show();
        
        // Nettoyer le modal quand il est caché
        modalContainer.querySelector('.modal').addEventListener('hidden.bs.modal', function() {
            modalContainer.remove();
        });
        
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors de l\'ouverture du modal', 'danger');
    }
};

window.validateInscriptionSubmit = async function() {
    try {
        const id = document.getElementById('inscriptionId').value;
        const decision = document.getElementById('decision').value;
        const remarques = document.getElementById('remarques').value;
        
        if (!decision) {
            auth.showAlert('Veuillez sélectionner une décision', 'warning');
            return;
        }
        
        const response = await api.validateInscription(id, {
            statut: decision,
            remarques: remarques || undefined
        });
        
        if (response.success) {
            auth.showAlert(`Inscription ${decision === 'accepte' ? 'acceptée' : 'refusée'} avec succès`, 'success');
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('validationModal'));
            modal.hide();
            
            setTimeout(() => {
                modal.hide();
                loadPage('inscriptions');
            }, 1000);
        } else {
            throw new Error(response.message);
        }
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors de la validation', 'danger');
    }
};

window.validateDocument = async function(id) {
    try {
        const modalHTML = `
            <div class="modal fade" id="validateDocModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">Validation du document #${id}</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <form id="validateDocForm">
                                <input type="hidden" id="documentId" value="${id}">
                                <div class="mb-3">
                                    <label class="form-label">Validation *</label>
                                    <select class="form-select" id="validation" required>
                                        <option value="">Sélectionnez</option>
                                        <option value="valide">Valider</option>
                                        <option value="invalide">Invalider</option>
                                    </select>
                                </div>
                                <div class="mb-3">
                                    <label class="form-label">Remarques</label>
                                    <textarea class="form-control" id="docRemarques" rows="3" 
                                              placeholder="Commentaires optionnels..."></textarea>
                                </div>
                            </form>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Annuler</button>
                            <button type="button" class="btn btn-primary" onclick="validateDocumentSubmit()">Valider</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        const modalContainer = document.createElement('div');
        modalContainer.innerHTML = modalHTML;
        document.body.appendChild(modalContainer);
        
        const modal = new bootstrap.Modal(document.getElementById('validateDocModal'));
        modal.show();
        
        // Nettoyer le modal quand il est caché
        modalContainer.querySelector('.modal').addEventListener('hidden.bs.modal', function() {
            modalContainer.remove();
        });
        
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors de l\'ouverture du modal', 'danger');
    }
};

window.validateDocumentSubmit = async function() {
    try {
        const id = document.getElementById('documentId').value;
        const validation = document.getElementById('validation').value;
        const remarques = document.getElementById('docRemarques').value;
        
        if (!validation) {
            auth.showAlert('Veuillez sélectionner une validation', 'warning');
            return;
        }
        
        const response = await api.validateDocument(id, {
            statut: validation,
            remarques: remarques || undefined
        });
        
        if (response.success) {
            auth.showAlert(`Document ${validation === 'valide' ? 'validé' : 'invalidé'} avec succès`, 'success');
            
            const modal = bootstrap.Modal.getInstance(document.getElementById('validateDocModal'));
            modal.hide();
            
            setTimeout(() => {
                loadPage('documents');
            }, 1000);
        } else {
            throw new Error(response.message);
        }
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors de la validation', 'danger');
    }
};

window.downloadDocumentAdmin = async function(id) {
    try {
        const token = localStorage.getItem('token');
        window.open(`${api.API_BASE_URL}/admin/documents/${id}/download?token=${token}`, '_blank');
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors du téléchargement', 'danger');
    }
};

// Graphiques
function initCharts(inscriptionsParMois, stats) {
    // Graphique des inscriptions par mois
    const ctx1 = document.getElementById('inscriptionsChart');
    if (ctx1) {
        const months = ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aoû', 'Sep', 'Oct', 'Nov', 'Déc'];
        const data = months.map(month => {
            const found = inscriptionsParMois.find(item => item.mois.includes(month.toLowerCase()));
            return found ? found.count : 0;
        });
        
        new Chart(ctx1, {
            type: 'line',
            data: {
                labels: months,
                datasets: [{
                    label: 'Inscriptions',
                    data: data,
                    borderColor: '#3498db',
                    backgroundColor: 'rgba(52, 152, 219, 0.1)',
                    tension: 0.3,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: {
                            stepSize: 1
                        }
                    }
                }
            }
        });
    }
    
    // Graphique des statuts
    const ctx2 = document.getElementById('statutChart');
    if (ctx2 && stats.stats?.inscriptions) {
        const statutData = stats.stats.inscriptions.reduce((acc, item) => {
            acc[item.statut] = item.count;
            return acc;
        }, {});
        
        new Chart(ctx2, {
            type: 'doughnut',
            data: {
                labels: ['Acceptées', 'Refusées', 'En attente'],
                datasets: [{
                    data: [
                        statutData.accepte || 0,
                        statutData.refuse || 0,
                        statutData.en_attente || 0
                    ],
                    backgroundColor: [
                        '#2ecc71',
                        '#e74c3c',
                        '#f39c12'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    }
}

// Utilitaires
function showLoading() {
    const modal = new bootstrap.Modal(document.getElementById('loadingModal'));
    modal.show();
}

function hideLoading() {
    const modal = bootstrap.Modal.getInstance(document.getElementById('loadingModal'));
    if (modal) modal.hide();
}

// Exposer les fonctions globalement
window.admin = {
    loadPage,
    loadDashboard,
    loadEtudiants,
    loadInscriptions,
    loadDocuments,
    loadFilieres,
    loadStatistiques,
    loadExport,
    showLoading,
    hideLoading
};