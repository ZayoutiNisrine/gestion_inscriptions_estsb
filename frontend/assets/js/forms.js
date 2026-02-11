// Fonctions utilitaires pour les formulaires

// Initialiser les tooltips Bootstrap
function initializeTooltips() {
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="tooltip"]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
}

// Initialiser les popovers Bootstrap
function initializePopovers() {
    const popoverTriggerList = [].slice.call(document.querySelectorAll('[data-bs-toggle="popover"]'));
    popoverTriggerList.map(function (popoverTriggerEl) {
        return new bootstrap.Popover(popoverTriggerEl);
    });
}

// Valider un formulaire
function validateForm(formId) {
    const form = document.getElementById(formId);
    if (!form) return false;
    
    const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
    let isValid = true;
    
    inputs.forEach(input => {
        if (!input.value.trim()) {
            input.classList.add('is-invalid');
            isValid = false;
        } else {
            input.classList.remove('is-invalid');
            input.classList.add('is-valid');
        }
    });
    
    return isValid;
}

// Réinitialiser la validation d'un formulaire
function resetFormValidation(formId) {
    const form = document.getElementById(formId);
    if (!form) return;
    
    const inputs = form.querySelectorAll('.is-valid, .is-invalid');
    inputs.forEach(input => {
        input.classList.remove('is-valid', 'is-invalid');
    });
}

// Générer un select avec options
function generateSelect(id, options, selectedValue = '', placeholder = 'Sélectionnez une option') {
    let html = `<select class="form-select" id="${id}" name="${id}">`;
    html += `<option value="">${placeholder}</option>`;
    
    options.forEach(option => {
        const isSelected = option.value === selectedValue ? 'selected' : '';
        html += `<option value="${option.value}" ${isSelected}>${option.label}</option>`;
    });
    
    html += '</select>';
    return html;
}

// Générer un champ de fichier
function generateFileInput(id, label, accept = '.jpg,.jpeg,.png,.pdf', required = false) {
    return `
        <div class="mb-3">
            <label for="${id}" class="form-label">${label} ${required ? '*' : ''}</label>
            <input type="file" class="form-control" id="${id}" accept="${accept}" ${required ? 'required' : ''}>
            <div class="form-text">Formats acceptés: JPG, PNG, PDF (Max: 5MB)</div>
            <div class="invalid-feedback">Veuillez sélectionner un fichier valide.</div>
        </div>
    `;
}

// Afficher un aperçu de fichier
function previewFile(inputId, previewId) {
    const input = document.getElementById(inputId);
    const preview = document.getElementById(previewId);
    
    if (!input || !preview) return;
    
    input.addEventListener('change', function() {
        const file = this.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        
        reader.onload = function(e) {
            if (file.type.startsWith('image/')) {
                preview.innerHTML = `<img src="${e.target.result}" class="img-thumbnail" style="max-height: 200px;">`;
            } else if (file.type === 'application/pdf') {
                preview.innerHTML = `
                    <div class="alert alert-info">
                        <i class="bi bi-file-earmark-pdf fs-1"></i>
                        <p class="mb-0 mt-2">${file.name}</p>
                        <small class="text-muted">PDF - ${(file.size / 1024).toFixed(2)} KB</small>
                    </div>
                `;
            } else {
                preview.innerHTML = `
                    <div class="alert alert-secondary">
                        <i class="bi bi-file-earmark fs-1"></i>
                        <p class="mb-0 mt-2">${file.name}</p>
                        <small class="text-muted">${file.type} - ${(file.size / 1024).toFixed(2)} KB</small>
                    </div>
                `;
            }
        };
        
        reader.readAsDataURL(file);
    });
}

// Upload de fichier avec progression
async function uploadFile(file, endpoint, onProgress) {
    return new Promise((resolve, reject) => {
        const formData = new FormData();
        formData.append('document', file);
        
        const xhr = new XMLHttpRequest();
        
        xhr.upload.addEventListener('progress', function(e) {
            if (e.lengthComputable) {
                const percentComplete = (e.loaded / e.total) * 100;
                if (onProgress) onProgress(percentComplete);
            }
        });
        
        xhr.addEventListener('load', function() {
            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    const response = JSON.parse(xhr.responseText);
                    resolve(response);
                } catch (error) {
                    reject(new Error('Réponse invalide du serveur'));
                }
            } else {
                reject(new Error(`Erreur ${xhr.status}: ${xhr.statusText}`));
            }
        });
        
        xhr.addEventListener('error', function() {
            reject(new Error('Erreur réseau'));
        });
        
        xhr.open('POST', endpoint);
        
        // Ajouter le token d'authentification
        const token = localStorage.getItem('token');
        if (token) {
            xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }
        
        xhr.send(formData);
    });
}

// Formater une date
function formatDate(dateString, format = 'fr-FR') {
    if (!dateString) return '';
    
    const date = new Date(dateString);
    
    if (format === 'fr-FR') {
        return date.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    } else if (format === 'full') {
        return date.toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    return date.toISOString().split('T')[0];
}

// Formater un numéro de téléphone
function formatPhoneNumber(phone) {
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
}

// Masquer/monther un champ de mot de passe
function togglePasswordVisibility(inputId, toggleId) {
    const passwordInput = document.getElementById(inputId);
    const toggleButton = document.getElementById(toggleId);
    
    if (!passwordInput || !toggleButton) return;
    
    toggleButton.addEventListener('click', function() {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        
        // Changer l'icône
        const icon = this.querySelector('i');
        if (type === 'password') {
            icon.className = 'bi bi-eye';
        } else {
            icon.className = 'bi bi-eye-slash';
        }
    });
}

// Générer une barre de progression
function generateProgressBar(id, value, max = 100) {
    const percentage = (value / max) * 100;
    return `
        <div class="progress" style="height: 10px;">
            <div id="${id}" class="progress-bar" role="progressbar" 
                 style="width: ${percentage}%" 
                 aria-valuenow="${value}" 
                 aria-valuemin="0" 
                 aria-valuemax="${max}">
            </div>
        </div>
        <small class="text-muted">${value} / ${max} (${percentage.toFixed(1)}%)</small>
    `;
}

// Afficher une confirmation avant suppression
function confirmDelete(message = 'Êtes-vous sûr de vouloir supprimer cet élément ?', callback) {
    const modalHTML = `
        <div class="modal fade" id="confirmDeleteModal" tabindex="-1">
            <div class="modal-dialog">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">Confirmation</h5>
                        <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                    </div>
                    <div class="modal-body">
                        <p>${message}</p>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Annuler</button>
                        <button type="button" class="btn btn-danger" id="confirmDeleteBtn">Supprimer</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Ajouter le modal au DOM
    const modalContainer = document.createElement('div');
    modalContainer.innerHTML = modalHTML;
    document.body.appendChild(modalContainer);
    
    // Afficher le modal
    const modal = new bootstrap.Modal(document.getElementById('confirmDeleteModal'));
    modal.show();
    
    // Gérer la confirmation
    document.getElementById('confirmDeleteBtn').addEventListener('click', function() {
        modal.hide();
        if (callback) callback();
        
        // Nettoyer le modal
        setTimeout(() => {
            modalContainer.remove();
        }, 500);
    });
    
    // Nettoyer le modal quand il est caché
    document.getElementById('confirmDeleteModal').addEventListener('hidden.bs.modal', function() {
        modalContainer.remove();
    });
}

// Pagination
function generatePagination(currentPage, totalPages, onPageChange) {
    if (totalPages <= 1) return '';
    
    let html = '<nav aria-label="Pagination"><ul class="pagination justify-content-center">';
    
    // Bouton précédent
    const prevDisabled = currentPage <= 1 ? 'disabled' : '';
    html += `
        <li class="page-item ${prevDisabled}">
            <a class="page-link" href="#" data-page="${currentPage - 1}">
                <i class="bi bi-chevron-left"></i>
            </a>
        </li>
    `;
    
    // Pages
    const startPage = Math.max(1, currentPage - 2);
    const endPage = Math.min(totalPages, currentPage + 2);
    
    for (let i = startPage; i <= endPage; i++) {
        const active = i === currentPage ? 'active' : '';
        html += `
            <li class="page-item ${active}">
                <a class="page-link" href="#" data-page="${i}">${i}</a>
            </li>
        `;
    }
    
    // Bouton suivant
    const nextDisabled = currentPage >= totalPages ? 'disabled' : '';
    html += `
        <li class="page-item ${nextDisabled}">
            <a class="page-link" href="#" data-page="${currentPage + 1}">
                <i class="bi bi-chevron-right"></i>
            </a>
        </li>
    `;
    
    html += '</ul></nav>';
    
    // Ajouter les événements
    setTimeout(() => {
        document.querySelectorAll('.pagination .page-link').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const page = parseInt(this.getAttribute('data-page'));
                if (page >= 1 && page <= totalPages && page !== currentPage) {
                    onPageChange(page);
                }
            });
        });
    }, 0);
    
    return html;
}

// Recherche avec debounce
function createDebouncedSearch(inputId, delay = 500, callback) {
    const input = document.getElementById(inputId);
    if (!input) return;
    
    let timeout;
    
    input.addEventListener('input', function() {
        clearTimeout(timeout);
        timeout = setTimeout(() => {
            callback(this.value);
        }, delay);
    });
    
    // Recherche immédiate avec la touche Entrée
    input.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            clearTimeout(timeout);
            callback(this.value);
        }
    });
}

// Exporter les fonctions
window.forms = {
    initializeTooltips,
    initializePopovers,
    validateForm,
    resetFormValidation,
    generateSelect,
    generateFileInput,
    previewFile,
    uploadFile,
    formatDate,
    formatPhoneNumber,
    togglePasswordVisibility,
    generateProgressBar,
    confirmDelete,
    generatePagination,
    createDebouncedSearch
};

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    forms.initializeTooltips();
    forms.initializePopovers();
});