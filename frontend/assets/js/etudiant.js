// Fonctions spécifiques pour l'espace étudiant

// Charger les inscriptions
async function loadInscriptions() {
    try {
        showLoading();
        
        const data = await api.getStudentInscriptions();
        
        if (data.success) {
            const inscriptions = data.inscriptions || [];
            
            let html = `
                <div class="fade-in">
                    <div class="d-flex justify-content-between align-items-center mb-4">
                        <h2 class="mb-0">Mes inscriptions</h2>
                        <button class="btn btn-primary" onclick="loadPage('inscription')">
                            <i class="bi bi-plus-circle me-2"></i>Nouvelle inscription
                        </button>
                    </div>
            `;
            
            if (inscriptions.length === 0) {
                html += `
                    <div class="card">
                        <div class="card-body text-center py-5">
                            <i class="bi bi-files fs-1 text-muted mb-3"></i>
                            <h5>Aucune inscription trouvée</h5>
                            <p class="text-muted mb-4">Vous n'avez pas encore soumis d'inscription.</p>
                            <button class="btn btn-primary" onclick="loadPage('inscription')">
                                <i class="bi bi-plus-circle me-2"></i>Commencer une inscription
                            </button>
                        </div>
                    </div>
                `;
            } else {
                html += `
                    <div class="table-card">
                        <div class="card-header">
                            <h5 class="card-title mb-0">Historique des inscriptions</h5>
                        </div>
                        <div class="table-responsive">
                            <table class="table table-hover mb-0">
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Année</th>
                                        <th>Filière</th>
                                        <th>Type</th>
                                        <th>Statut</th>
                                        <th>Date</th>
                                        <th>Montant</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                `;
                
                inscriptions.forEach(inscription => {
                    html += `
                        <tr>
                            <td>#${inscription.id}</td>
                            <td>${inscription.anneeUniversitaire}</td>
                            <td>${inscription.Filiere?.nom || '-'}</td>
                            <td>
                                <span class="badge ${inscription.typeInscription === 'nouveau' ? 'badge-info' : 'badge-primary'}">
                                    ${inscription.typeInscription === 'nouveau' ? 'Nouveau' : 'Réinscription'}
                                </span>
                            </td>
                            <td>
                                <span class="badge ${getStatutBadgeClass(inscription.statut)}">
                                    ${getStatutLabel(inscription.statut)}
                                </span>
                            </td>
                            <td>${new Date(inscription.dateInscription).toLocaleDateString('fr-FR')}</td>
                            <td>${inscription.montant} DH</td>
                            <td>
                                <div class="action-buttons">
                                    <button class="btn-action view" onclick="viewInscription(${inscription.id})" 
                                            title="Voir les détails">
                                        <i class="bi bi-eye"></i>
                                    </button>
                                    ${inscription.statut === 'en_attente' ? `
                                        <button class="btn-action delete" onclick="cancelInscription(${inscription.id})" 
                                                title="Annuler">
                                            <i class="bi bi-trash"></i>
                                        </button>
                                    ` : ''}
                                </div>
                            </td>
                        </tr>
                    `;
                });
                
                html += `
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            }
            
            html += `</div>`;
            document.getElementById('content').innerHTML = html;
            
        } else {
            throw new Error(data.message || 'Erreur lors du chargement');
        }
        
    } catch (error) {
        console.error('Erreur:', error);
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">
                <h5>Erreur de chargement</h5>
                <p>${error.message || 'Impossible de charger les inscriptions'}</p>
                <button class="btn btn-primary btn-sm" onclick="loadPage('dashboard')">
                    Retour au tableau de bord
                </button>
            </div>
        `;
    } finally {
        hideLoading();
    }
}

// Voir les détails d'une inscription
async function viewInscription(id) {
    try {
        showLoading();
        
        const response = await api.request(`/etudiant/inscriptions/${id}`);
        
        if (response.success) {
            const inscription = response.inscription;
            
            let html = `
                <div class="fade-in">
                    <div class="d-flex align-items-center mb-4">
                        <button class="btn btn-outline-secondary me-3" onclick="loadPage('inscriptions')">
                            <i class="bi bi-arrow-left"></i>
                        </button>
                        <h2 class="mb-0">Détails de l'inscription #${inscription.id}</h2>
                    </div>
                    
                    <div class="row">
                        <div class="col-lg-8">
                            <div class="card mb-4">
                                <div class="card-header">
                                    <h5 class="card-title mb-0">Informations</h5>
                                </div>
                                <div class="card-body">
                                    <div class="row">
                                        <div class="col-md-6">
                                            <p><strong>ID:</strong> #${inscription.id}</p>
                                            <p><strong>Type:</strong> ${inscription.typeInscription === 'nouveau' ? 'Nouvelle inscription' : 'Réinscription'}</p>
                                            <p><strong>Année universitaire:</strong> ${inscription.anneeUniversitaire}</p>
                                            <p><strong>Date d'inscription:</strong> ${new Date(inscription.dateInscription).toLocaleDateString('fr-FR')}</p>
                                        </div>
                                        <div class="col-md-6">
                                            <p><strong>Statut:</strong> <span class="badge ${getStatutBadgeClass(inscription.statut)}">${getStatutLabel(inscription.statut)}</span></p>
                                            <p><strong>Filière:</strong> ${inscription.Filiere?.nom || '-'}</p>
                                            <p><strong>Montant:</strong> ${inscription.montant} DH</p>
                                            <p><strong>Paiement:</strong> ${inscription.paiementEffectue ? 'Effectué' : 'En attente'}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <div class="card">
                                <div class="card-header">
                                    <h5 class="card-title mb-0">Documents associés</h5>
                                </div>
                                <div class="card-body">
            `;
            
            if (inscription.Documents && inscription.Documents.length > 0) {
                html += '<div class="file-list">';
                
                inscription.Documents.forEach(document => {
                    html += `
                        <div class="file-item mb-3">
                            <div class="file-icon ${document.typeDocument === 'pdf' ? 'pdf' : 'image'}">
                                <i class="bi ${document.typeDocument === 'pdf' ? 'bi-file-earmark-pdf' : 'bi-file-earmark-image'}"></i>
                            </div>
                            <div class="file-info">
                                <p class="file-name">${document.nomFichier}</p>
                                <div class="file-meta">
                                    <span>${document.typeDocument.toUpperCase()}</span>
                                    <span>${(document.tailleFichier / 1024).toFixed(2)} KB</span>
                                    <span class="badge ${getDocumentStatutBadgeClass(document.statut)}">
                                        ${getDocumentStatutLabel(document.statut)}
                                    </span>
                                </div>
                            </div>
                            <div class="file-actions">
                                <button class="btn-action download" onclick="downloadDocument(${document.id})" title="Télécharger">
                                    <i class="bi bi-download"></i>
                                </button>
                            </div>
                        </div>
                    `;
                });
                
                html += '</div>';
            } else {
                html += `
                    <div class="text-center py-4">
                        <i class="bi bi-files fs-1 text-muted mb-3"></i>
                        <p class="text-muted">Aucun document associé</p>
                        <button class="btn btn-primary" onclick="loadPage('documents')">
                            <i class="bi bi-upload me-2"></i>Uploader des documents
                        </button>
                    </div>
                `;
            }
            
            html += `
                                </div>
                            </div>
                        </div>
                        
                        <div class="col-lg-4">
                            <div class="card">
                                <div class="card-header">
                                    <h5 class="card-title mb-0">Statut du dossier</h5>
                                </div>
                                <div class="card-body">
                                    <div class="timeline">
            `;
            
            // Étape 1: Soumission
            html += `
                <div class="timeline-item completed">
                    <div class="timeline-content">
                        <h6>Soumission</h6>
                        <p>Inscription soumise</p>
                        <div class="timeline-date">${new Date(inscription.createdAt).toLocaleDateString('fr-FR')}</div>
                    </div>
                </div>
            `;
            
            // Étape 2: Documents
            const hasDocuments = inscription.Documents && inscription.Documents.length > 0;
            const allDocumentsValid = hasDocuments && inscription.Documents.every(d => d.statut === 'valide');
            
            html += `
                <div class="timeline-item ${hasDocuments ? 'completed' : 'pending'}">
                    <div class="timeline-content">
                        <h6>Documents</h6>
                        <p>${hasDocuments ? 'Documents uploadés' : 'Documents en attente'}</p>
                        ${hasDocuments ? `
                            <div class="timeline-date">${inscription.Documents[0]?.createdAt ? new Date(inscription.Documents[0].createdAt).toLocaleDateString('fr-FR') : ''}</div>
                        ` : ''}
                    </div>
                </div>
            `;
            
            // Étape 3: Validation
            if (inscription.statut === 'accepte') {
                html += `
                    <div class="timeline-item completed">
                        <div class="timeline-content">
                            <h6>Validation</h6>
                            <p>Inscription acceptée</p>
                            <div class="timeline-date">${inscription.dateValidation ? new Date(inscription.dateValidation).toLocaleDateString('fr-FR') : ''}</div>
                        </div>
                    </div>
                `;
            } else if (inscription.statut === 'refuse') {
                html += `
                    <div class="timeline-item">
                        <div class="timeline-content">
                            <h6>Validation</h6>
                            <p>Inscription refusée</p>
                            <div class="timeline-date">${inscription.dateValidation ? new Date(inscription.dateValidation).toLocaleDateString('fr-FR') : ''}</div>
                        </div>
                    </div>
                `;
            } else {
                html += `
                    <div class="timeline-item current">
                        <div class="timeline-content">
                            <h6>Validation</h6>
                            <p>En cours d'examen</p>
                        </div>
                    </div>
                `;
            }
            
            // Étape 4: Paiement (si accepté)
            if (inscription.statut === 'accepte') {
                html += `
                    <div class="timeline-item ${inscription.paiementEffectue ? 'completed' : 'pending'}">
                        <div class="timeline-content">
                            <h6>Paiement</h6>
                            <p>${inscription.paiementEffectue ? 'Paiement effectué' : 'Paiement en attente'}</p>
                            ${inscription.paiementEffectue ? `
                                <div class="timeline-date">${inscription.datePaiement ? new Date(inscription.datePaiement).toLocaleDateString('fr-FR') : ''}</div>
                            ` : ''}
                        </div>
                    </div>
                `;
            }
            
            html += `
                                    </div>
                                </div>
                            </div>
                            
                            <div class="card mt-4">
                                <div class="card-body">
                                    <h6 class="card-title">Actions</h6>
                                    <div class="d-grid gap-2">
            `;
            
            if (inscription.statut === 'en_attente') {
                html += `
                    <button class="btn btn-primary" onclick="loadPage('documents')">
                        <i class="bi bi-upload me-2"></i>Ajouter des documents
                    </button>
                    <button class="btn btn-outline-danger" onclick="cancelInscription(${inscription.id})">
                        <i class="bi bi-trash me-2"></i>Annuler l'inscription
                    </button>
                `;
            } else if (inscription.statut === 'accepte' && !inscription.paiementEffectue) {
                html += `
                    <button class="btn btn-success" onclick="showPaymentModal(${inscription.id})">
                        <i class="bi bi-credit-card me-2"></i>Procéder au paiement
                    </button>
                `;
            }
            
            html += `
                                        <button class="btn btn-outline-secondary" onclick="loadPage('inscriptions')">
                                            <i class="bi bi-arrow-left me-2"></i>Retour à la liste
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            document.getElementById('content').innerHTML = html;
            
        } else {
            throw new Error(response.message || 'Inscription non trouvée');
        }
        
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert(error.message || 'Erreur lors du chargement', 'danger');
        loadPage('inscriptions');
    } finally {
        hideLoading();
    }
}

// Annuler une inscription
async function cancelInscription(id) {
    forms.confirmDelete(
        'Êtes-vous sûr de vouloir annuler cette inscription ? Cette action est irréversible.',
        async () => {
            try {
                showLoading();
                
                const response = await api.request(`/etudiant/inscriptions/${id}`, {
                    method: 'DELETE'
                });
                
                if (response.success) {
                    auth.showAlert('Inscription annulée avec succès', 'success');
                    setTimeout(() => {
                        loadPage('inscriptions');
                    }, 1500);
                } else {
                    throw new Error(response.message || 'Erreur lors de l\'annulation');
                }
                
            } catch (error) {
                console.error('Erreur:', error);
                auth.showAlert(error.message, 'danger');
            } finally {
                hideLoading();
            }
        }
    );
}

// Télécharger un document
async function downloadDocument(id) {
    try {
        const token = localStorage.getItem('token');
        const response = await fetch(`${api.API_BASE_URL}/etudiant/documents/${id}/download`, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });
        
        if (response.ok) {
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `document_${id}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } else {
            throw new Error('Erreur lors du téléchargement');
        }
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors du téléchargement', 'danger');
    }
}

// Uploader des documents
async function uploadDocuments() {
    try {
        showLoading();
        
        const data = await api.getStudentInscriptions();
        
        if (data.success && data.inscriptions.length > 0) {
            const inscriptions = data.inscriptions;
            
            let html = `
                <div class="fade-in">
                    <div class="d-flex justify-content-between align-items-center mb-4">
                        <h2 class="mb-0">Uploader des documents</h2>
                        <button class="btn btn-outline-secondary" onclick="loadPage('mes-documents')">
                            <i class="bi bi-folder me-2"></i>Voir mes documents
                        </button>
                    </div>
                    
                    <div class="row">
                        <div class="col-lg-8">
                            <div class="card mb-4">
                                <div class="card-header">
                                    <h5 class="card-title mb-0">Sélectionnez une inscription</h5>
                                </div>
                                <div class="card-body">
                                    <div class="mb-4">
                                        <label for="inscriptionSelect" class="form-label">Inscription</label>
                                        <select class="form-select" id="inscriptionSelect">
                                            <option value="">Sélectionnez une inscription</option>
            `;
            
            inscriptions.forEach(inscription => {
                if (inscription.statut === 'en_attente') {
                    html += `
                        <option value="${inscription.id}">
                            #${inscription.id} - ${inscription.Filiere?.nom || ''} (${inscription.anneeUniversitaire})
                        </option>
                    `;
                }
            });
            
            html += `
                                        </select>
                                        <div class="form-text">
                                            Seules les inscriptions en attente de validation sont affichées.
                                        </div>
                                    </div>
                                    
                                    <div id="documentTypes" class="d-none">
                                        <h6 class="mb-3">Types de documents requis</h6>
                                        <div class="row g-3" id="documentUploads"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="col-lg-4">
                            <div class="card">
                                <div class="card-header">
                                    <h5 class="card-title mb-0">Informations importantes</h5>
                                </div>
                                <div class="card-body">
                                    <div class="alert alert-info">
                                        <h6><i class="bi bi-info-circle me-2"></i>Instructions</h6>
                                        <ul class="mb-0">
                                            <li>Taille maximale par fichier: 5MB</li>
                                            <li>Formats acceptés: PDF, JPG, PNG</li>
                                            <li>Nommez vos fichiers clairement</li>
                                            <li>Vérifiez la qualité des scans/photos</li>
                                        </ul>
                                    </div>
                                    
                                    <div class="alert alert-warning">
                                        <h6><i class="bi bi-exclamation-triangle me-2"></i>Documents requis</h6>
                                        <ul class="mb-0">
                                            <li>CIN recto-verso</li>
                                            <li>Baccalauréat ou équivalent</li>
                                            <li>Relevés de notes</li>
                                            <li>Photo d'identité récente</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            document.getElementById('content').innerHTML = html;
            
            // Gérer la sélection d'inscription
            document.getElementById('inscriptionSelect').addEventListener('change', function() {
                const inscriptionId = this.value;
                if (inscriptionId) {
                    loadDocumentTypes(inscriptionId);
                } else {
                    document.getElementById('documentTypes').classList.add('d-none');
                }
            });
            
        } else {
            html = `
                <div class="fade-in">
                    <h2 class="mb-4">Uploader des documents</h2>
                    <div class="card">
                        <div class="card-body text-center py-5">
                            <i class="bi bi-files fs-1 text-muted mb-3"></i>
                            <h5>Aucune inscription en attente</h5>
                            <p class="text-muted mb-4">
                                Vous devez d'abord créer une inscription avant de pouvoir uploader des documents.
                            </p>
                            <button class="btn btn-primary" onclick="loadPage('inscription')">
                                <i class="bi bi-plus-circle me-2"></i>Créer une inscription
                            </button>
                        </div>
                    </div>
                </div>
            `;
            
            document.getElementById('content').innerHTML = html;
        }
        
    } catch (error) {
        console.error('Erreur:', error);
        document.getElementById('content').innerHTML = `
            <div class="alert alert-danger">
                <h5>Erreur de chargement</h5>
                <p>${error.message || 'Impossible de charger les inscriptions'}</p>
                <button class="btn btn-primary btn-sm" onclick="loadPage('dashboard')">
                    Retour au tableau de bord
                </button>
            </div>
        `;
    } finally {
        hideLoading();
    }
}

// Charger les types de documents pour une inscription
async function loadDocumentTypes(inscriptionId) {
    try {
        const response = await api.request(`/etudiant/documents/types/${inscriptionId}`);
        
        if (response.success) {
            const types = response.types || ['cin', 'bac', 'releve', 'photo'];
            const container = document.getElementById('documentUploads');
            
            container.innerHTML = '';
            
            types.forEach(type => {
                const label = getDocumentTypeLabel(type);
                const required = ['cin', 'bac'].includes(type);
                
                container.innerHTML += `
                    <div class="col-md-6">
                        <div class="document-upload">
                            <label class="form-label">
                                ${label} ${required ? '<span class="text-danger">*</span>' : ''}
                            </label>
                            <div class="custom-file-input">
                                <input type="file" 
                                       class="form-control document-file" 
                                       data-type="${type}"
                                       accept=".pdf,.jpg,.jpeg,.png"
                                       ${required ? 'required' : ''}>
                                <div class="custom-file-label">
                                    <i class="bi bi-cloud-upload"></i>
                                    <span>Choisir un fichier</span>
                                </div>
                            </div>
                            <div class="progress-container mt-2 d-none">
                                <div class="progress-bar" style="width: 0%"></div>
                            </div>
                            <div class="form-text">
                                ${getDocumentTypeDescription(type)}
                            </div>
                        </div>
                    </div>
                `;
            });
            
            // Ajouter un bouton de soumission
            container.innerHTML += `
                <div class="col-12 mt-4">
                    <button class="btn btn-primary w-100" onclick="submitDocuments(${inscriptionId})">
                        <i class="bi bi-cloud-upload me-2"></i>Uploader les documents
                    </button>
                </div>
            `;
            
            document.getElementById('documentTypes').classList.remove('d-none');
            
            // Configurer les événements de fichier
            document.querySelectorAll('.document-file').forEach(input => {
                input.addEventListener('change', function() {
                    const label = this.nextElementSibling;
                    if (this.files.length > 0) {
                        label.innerHTML = `
                            <i class="bi bi-check-circle text-success"></i>
                            <span>${this.files[0].name}</span>
                        `;
                    } else {
                        label.innerHTML = `
                            <i class="bi bi-cloud-upload"></i>
                            <span>Choisir un fichier</span>
                        `;
                    }
                });
            });
        }
        
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert('Erreur lors du chargement des types de documents', 'danger');
    }
}

// Soumettre les documents
async function submitDocuments(inscriptionId) {
    const files = document.querySelectorAll('.document-file');
    let hasError = false;
    
    // Validation
    files.forEach(input => {
        if (input.hasAttribute('required') && !input.files.length) {
            input.classList.add('is-invalid');
            hasError = true;
        } else {
            input.classList.remove('is-invalid');
        }
    });
    
    if (hasError) {
        auth.showAlert('Veuillez sélectionner tous les documents requis', 'warning');
        return;
    }
    
    try {
        showLoading();
        
        // Uploader chaque fichier
        for (const input of files) {
            if (input.files.length > 0) {
                const file = input.files[0];
                const type = input.getAttribute('data-type');
                
                // Afficher la progression
                const progressContainer = input.parentElement.nextElementSibling;
                const progressBar = progressContainer.querySelector('.progress-bar');
                progressContainer.classList.remove('d-none');
                
                // Uploader le fichier
                await api.uploadDocument(
                    { inscriptionId, typeDocument: type },
                    file,
                    (progress) => {
                        progressBar.style.width = `${progress}%`;
                    }
                );
                
                progressContainer.classList.add('d-none');
            }
        }
        
        auth.showAlert('Documents uploadés avec succès', 'success');
        setTimeout(() => {
            loadPage('mes-documents');
        }, 2000);
        
    } catch (error) {
        console.error('Erreur:', error);
        auth.showAlert(error.message || 'Erreur lors de l\'upload', 'danger');
    } finally {
        hideLoading();
    }
}

// Helper functions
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

function getDocumentTypeDescription(type) {
    switch (type) {
        case 'cin': return 'Recto et verso en un seul fichier';
        case 'bac': return 'Diplôme ou attestation de réussite';
        case 'releve': return 'Notes des deux dernières années';
        case 'photo': return 'Photo récente, fond blanc';
        default: return 'Document complémentaire';
    }
}

function showLoading() {
    const modal = new bootstrap.Modal(document.getElementById('loadingModal'));
    modal.show();
}

function hideLoading() {
    const modal = bootstrap.Modal.getInstance(document.getElementById('loadingModal'));
    if (modal) modal.hide();
}

// Exposer les fonctions globalement
window.etudiant = {
    loadInscriptions,
    viewInscription,
    cancelInscription,
    downloadDocument,
    uploadDocuments,
    loadDocumentTypes,
    submitDocuments,
    showLoading,
    hideLoading
};