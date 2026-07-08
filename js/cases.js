/**
 * CourtLink Cases CRUD Handler
 * Manages fetching, listing, creating, updating, and deleting Cases.
 */

// Global state for cases
let allCases = [];

document.addEventListener('DOMContentLoaded', () => {
    // Initial fetch
    loadCases();
    
    // Bind form submit
    document.getElementById('case-form')?.addEventListener('submit', saveCase);
    
    // Bind search input
    document.getElementById('cases-search')?.addEventListener('input', searchCases);
});

/**
 * Load all cases from backend and render the table list
 */
async function loadCases() {
    const tableBody = document.getElementById('cases-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center">Loading cases...</td></tr>`;
    
    try {
        allCases = await apiCall('/legal/api/dom', 'GET');
        renderCasesTable(allCases);
    } catch (err) {
        if (err.message && err.message.includes('403')) {
            tableBody.innerHTML = `<tr><td colspan="6" class="text-center" style="color:var(--text-color); opacity:0.7;">Access Restricted. You do not have permission to view legal cases.</td></tr>`;
        } else {
            tableBody.innerHTML = `<tr><td colspan="6" class="text-center" style="color:var(--danger-color)">Failed to load cases. ${escapeHTML(err.message)}</td></tr>`;
        }
    }
}

/**
 * Render list of cases inside table
 * @param {Array} casesList 
 */
function renderCasesTable(casesList) {
    const tableBody = document.getElementById('cases-table-body');
    if (!tableBody) return;
    
    if (casesList.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center">No cases found. Click "Add Case" to create one.</td></tr>`;
        return;
    }
    
    tableBody.innerHTML = casesList.map(item => {
        let statusBadgeClass = 'badge-info';
        const status = item.caseStatus ? item.caseStatus.toLowerCase() : '';
        if (status.includes('active') || status.includes('open') || status.includes('won')) {
            statusBadgeClass = 'badge-success';
        } else if (status.includes('pending') || status.includes('hearing')) {
            statusBadgeClass = 'badge-warning';
        } else if (status.includes('closed') || status.includes('settled') || status.includes('lost')) {
            statusBadgeClass = 'badge-danger';
        }
        
        return `
            <tr>
                <td><strong>${escapeHTML(item.caseNumber)}</strong></td>
                <td>${escapeHTML(item.title)}</td>
                <td>${escapeHTML(item.courtName)}</td>
                <td>${escapeHTML(item.filingDate)}</td>
                <td><span class="badge ${statusBadgeClass}">${escapeHTML(item.caseStatus)}</span></td>
                <td>
                    <div class="actions-cell">
                        <button class="btn btn-secondary btn-sm" onclick="viewCaseDetail(${item.id})">Details</button>
                        <button class="btn btn-primary btn-sm" onclick="openCaseForm(${item.id})">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteCase(${item.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Search cases locally
 */
function searchCases() {
    const query = document.getElementById('cases-search')?.value.toLowerCase() || '';
    const filtered = allCases.filter(item => 
        item.caseNumber.toLowerCase().includes(query) ||
        item.title.toLowerCase().includes(query) ||
        item.courtName.toLowerCase().includes(query) ||
        item.caseStatus.toLowerCase().includes(query)
    );
    renderCasesTable(filtered);
}

/**
 * Open Case Form Modal (for Add or Edit)
 * @param {number|null} id - Case ID (null for adding new case)
 */
function openCaseForm(id = null) {
    const modalTitle = document.getElementById('case-modal-title');
    const form = document.getElementById('case-form');
    
    if (!form) return;
    form.reset();
    
    if (id) {
        modalTitle.textContent = 'Edit Case';
        const item = allCases.find(c => c.id === id);
        if (item) {
            document.getElementById('case-id').value = item.id;
            document.getElementById('case-number').value = item.caseNumber;
            document.getElementById('case-title').value = item.title;
            document.getElementById('case-description').value = item.description || '';
            document.getElementById('case-court').value = item.courtName;
            document.getElementById('case-filing-date').value = item.filingDate;
            document.getElementById('case-status').value = item.caseStatus;
        }
    } else {
        modalTitle.textContent = 'Add New Case';
        document.getElementById('case-id').value = '';
    }
    
    document.getElementById('case-modal').classList.add('active');
}

/**
 * Close Case Form Modal
 */
function closeCaseModal() {
    document.getElementById('case-modal').classList.remove('active');
}

/**
 * Save Case (Create or Update)
 */
async function saveCase(event) {
    event.preventDefault();
    
    const id = document.getElementById('case-id').value;
    const caseNumber = document.getElementById('case-number').value.trim();
    const title = document.getElementById('case-title').value.trim();
    const description = document.getElementById('case-description').value.trim();
    const courtName = document.getElementById('case-court').value.trim();
    const filingDate = document.getElementById('case-filing-date').value.trim();
    const caseStatus = document.getElementById('case-status').value.trim();
    
    // Validations matching backend limits
    if (caseNumber.length < 3 || caseNumber.length > 50) {
        showToast('Case Number must be between 3 and 50 characters', 'error');
        return;
    }
    if (title.length < 3 || title.length > 150) {
        showToast('Title must be between 3 and 150 characters', 'error');
        return;
    }
    if (description.length > 1000) {
        showToast('Description cannot exceed 1000 characters', 'error');
        return;
    }
    if (!courtName || !filingDate || !caseStatus) {
        showToast('Please fill out all required fields', 'error');
        return;
    }
    
    const payload = { caseNumber, title, description, courtName, filingDate, caseStatus };
    if (id) {
        payload.id = parseInt(id);
    }
    
    const btn = document.getElementById('case-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    
    try {
        if (id) {
            await apiCall(`/legal/api/lev/${id}`, 'PUT', payload);
            showToast('Case updated successfully');
        } else {
            await apiCall('/legal/api/postData', 'POST', payload);
            showToast('Case created successfully');
        }
        closeCaseModal();
        loadCases();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save Case';
    }
}

/**
 * Delete Case
 * @param {number} id 
 */
async function deleteCase(id) {
    if (!confirm('Are you sure you want to delete this case? This cannot be undone.')) return;
    
    try {
        await apiCall(`/legal/api/mep/${id}`, 'DELETE');
        showToast('Case deleted successfully');
        loadCases();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/**
 * View Case details in a read-only popup/modal
 */
function viewCaseDetail(id) {
    const item = allCases.find(c => c.id === id);
    if (!item) return;
    
    const body = document.getElementById('view-modal-body');
    document.getElementById('view-modal-title').textContent = `Case: ${item.caseNumber}`;
    
    body.innerHTML = `
        <div style="display:flex; flex-direction:column; gap: 14px;">
            <div>
                <strong>Title:</strong>
                <div>${escapeHTML(item.title)}</div>
            </div>
            <div>
                <strong>Court Name:</strong>
                <div>${escapeHTML(item.courtName)}</div>
            </div>
            <div>
                <strong>Filing Date:</strong>
                <div>${escapeHTML(item.filingDate)}</div>
            </div>
            <div>
                <strong>Status:</strong>
                <div><span class="badge badge-info">${escapeHTML(item.caseStatus)}</span></div>
            </div>
            <div>
                <strong>Description:</strong>
                <div style="background-color:#f1f5f9; padding: 10px; border-radius:4px; font-size:13px; white-space:pre-wrap;">${escapeHTML(item.description || 'No description provided')}</div>
            </div>
        </div>
    `;
    
    document.getElementById('view-modal').classList.add('active');
}

function closeViewModal() {
    document.getElementById('view-modal').classList.remove('active');
}
