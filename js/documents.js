/**
 * CourtLink Legal Documents CRUD Handler
 * Manages fetching, listing, creating, updating, and deleting Legal Documents.
 */

// Global state for documents
let allDocuments = [];

document.addEventListener('DOMContentLoaded', () => {
    // Initial fetch
    loadDocuments();
    
    // Bind form submit
    document.getElementById('document-form')?.addEventListener('submit', saveDocument);
    
    // Bind search input
    document.getElementById('documents-search')?.addEventListener('input', searchDocuments);
});

/**
 * Load all documents from backend and render the table list
 */
async function loadDocuments() {
    const tableBody = document.getElementById('documents-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = `<tr><td colspan="5" class="text-center">Loading documents...</td></tr>`;
    
    try {
        allDocuments = await apiCall('/req/api/tdo', 'GET');
        renderDocumentsTable(allDocuments);
    } catch (err) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="color:var(--danger-color)">Failed to load documents. ${escapeHTML(err.message)}</td></tr>`;
    }
}

/**
 * Render list of documents inside table
 * @param {Array} documentsList 
 */
function renderDocumentsTable(documentsList) {
    const tableBody = document.getElementById('documents-table-body');
    if (!tableBody) return;
    
    if (documentsList.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center">No documents uploaded. Click "Upload Document" to register metadata.</td></tr>`;
        return;
    }
    
    tableBody.innerHTML = documentsList.map(item => {
        const formattedDate = item.uploadDate ? item.uploadDate.replace('T', ' ').substring(0, 16) : '-';
        return `
            <tr>
                <td><strong>${escapeHTML(item.fileName)}</strong></td>
                <td><span class="badge badge-info">${escapeHTML(item.fileType)}</span></td>
                <td><a href="${escapeHTML(item.storageUrl)}" target="_blank" style="color:var(--primary-color)">View Storage Link</a></td>
                <td>${escapeHTML(formattedDate)}</td>
                <td>
                    <div class="actions-cell">
                        <button class="btn btn-primary btn-sm" onclick="openDocumentForm(${item.id})">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteDocument(${item.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Search documents locally
 */
function searchDocuments() {
    const query = document.getElementById('documents-search')?.value.toLowerCase() || '';
    const filtered = allDocuments.filter(item => 
        item.fileName.toLowerCase().includes(query) ||
        item.fileType.toLowerCase().includes(query) ||
        item.storageUrl.toLowerCase().includes(query)
    );
    renderDocumentsTable(filtered);
}

/**
 * Open Document Form Modal (for Add or Edit)
 * @param {number|null} id - Document ID (null for adding new document)
 */
function openDocumentForm(id = null) {
    const modalTitle = document.getElementById('document-modal-title');
    const form = document.getElementById('document-form');
    
    if (!form) return;
    form.reset();
    
    if (id) {
        modalTitle.textContent = 'Edit Document Metadata';
        const item = allDocuments.find(c => c.id === id);
        if (item) {
            document.getElementById('document-id').value = item.id;
            document.getElementById('document-filename').value = item.fileName;
            document.getElementById('document-filetype').value = item.fileType;
            document.getElementById('document-url').value = item.storageUrl;
            document.getElementById('document-date').value = item.uploadDate ? item.uploadDate.substring(0, 16) : '';
        }
    } else {
        modalTitle.textContent = 'Upload Document';
        document.getElementById('document-id').value = '';
        
        // Auto set current local date-time in "YYYY-MM-DDTHH:MM" format
        const now = new Date();
        const offsetMs = now.getTimezoneOffset() * 60000;
        const localISOTime = (new Date(now.getTime() - offsetMs)).toISOString().slice(0, 16);
        document.getElementById('document-date').value = localISOTime;
    }
    
    document.getElementById('document-modal').classList.add('active');
}

/**
 * Close Document Form Modal
 */
function closeDocumentModal() {
    document.getElementById('document-modal').classList.remove('active');
}

/**
 * Save Document (Create or Update)
 */
async function saveDocument(event) {
    event.preventDefault();
    
    const id = document.getElementById('document-id').value;
    const fileName = document.getElementById('document-filename').value.trim();
    const fileType = document.getElementById('document-filetype').value.trim();
    const storageUrl = document.getElementById('document-url').value.trim();
    const inputDate = document.getElementById('document-date').value;
    
    // Front-end Validations matching backend limits
    if (fileName.length < 3 || fileName.length > 100) {
        showToast('File Name must be between 3 and 100 characters', 'error');
        return;
    }
    if (fileType.length < 2 || fileType.length > 10) {
        showToast('File Type must be between 2 and 10 characters (e.g. pdf, docx)', 'error');
        return;
    }
    if (storageUrl.length < 10 || storageUrl.length > 500) {
        showToast('Storage URL must be between 10 and 500 characters', 'error');
        return;
    }
    if (!inputDate) {
        showToast('Please select upload date and time', 'error');
        return;
    }
    
    // Format to YYYY-MM-DDTHH:MM:SS for Jackson parsing
    const uploadDate = inputDate.length === 16 ? `${inputDate}:00` : inputDate;
    
    const payload = { fileName, fileType, storageUrl, uploadDate };
    if (id) {
        payload.id = parseInt(id);
    }
    
    const btn = document.getElementById('document-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    
    try {
        if (id) {
            await apiCall(`/req/api/putdoc/${id}`, 'PUT', payload);
            showToast('Document details updated');
        } else {
            await apiCall('/req/api/postdoc', 'POST', payload);
            showToast('Document uploaded successfully');
        }
        closeDocumentModal();
        loadDocuments();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save Document';
    }
}

/**
 * Delete Document
 * @param {number} id 
 */
async function deleteDocument(id) {
    if (!confirm('Are you sure you want to delete this document from the registry?')) return;
    
    try {
        await apiCall(`/req/api/deldoc/${id}`, 'DELETE');
        showToast('Document removed');
        loadDocuments();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
