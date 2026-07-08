/**
 * CourtLink Clients CRUD Handler
 * Manages fetching, listing, creating, updating, and deleting Clients.
 */

// Global state for clients
let allClients = [];

document.addEventListener('DOMContentLoaded', () => {
    // Initial fetch
    loadClients();
    
    // Bind form submit
    document.getElementById('client-form')?.addEventListener('submit', saveClient);
    
    // Bind search input
    document.getElementById('clients-search')?.addEventListener('input', searchClients);
});

/**
 * Load all clients from backend and render the table list
 */
async function loadClients() {
    const tableBody = document.getElementById('clients-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = `<tr><td colspan="6" class="text-center">Loading clients...</td></tr>`;
    
    try {
        allClients = await apiCall('/client/api/cli', 'GET');
        renderClientsTable(allClients);
    } catch (err) {
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center" style="color:var(--danger-color)">Failed to load clients. ${escapeHTML(err.message)}</td></tr>`;
    }
}

/**
 * Render list of clients inside table
 * @param {Array} clientsList 
 */
function renderClientsTable(clientsList) {
    const tableBody = document.getElementById('clients-table-body');
    if (!tableBody) return;
    
    if (clientsList.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="6" class="text-center">No clients found. Click "Add Client" to create one.</td></tr>`;
        return;
    }
    
    tableBody.innerHTML = clientsList.map(item => {
        let statusBadgeClass = 'badge-info';
        const status = item.status ? item.status.toLowerCase() : '';
        if (status.includes('active') || status.includes('good') || status.includes('represented')) {
            statusBadgeClass = 'badge-success';
        } else if (status.includes('pending') || status.includes('inactive')) {
            statusBadgeClass = 'badge-warning';
        } else if (status.includes('terminated') || status.includes('closed')) {
            statusBadgeClass = 'badge-danger';
        }
        
        return `
            <tr>
                <td><strong>${escapeHTML(item.name)}</strong></td>
                <td>${escapeHTML(item.email)}</td>
                <td>${escapeHTML(item.phone)}</td>
                <td>${escapeHTML(item.caseType)}</td>
                <td><span class="badge ${statusBadgeClass}">${escapeHTML(item.status)}</span></td>
                <td>
                    <div class="actions-cell">
                        <button class="btn btn-secondary btn-sm" onclick="viewClientDetail(${item.id})">Details</button>
                        <button class="btn btn-primary btn-sm" onclick="openClientForm(${item.id})">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteClient(${item.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Search clients locally
 */
function searchClients() {
    const query = document.getElementById('clients-search')?.value.toLowerCase() || '';
    const filtered = allClients.filter(item => 
        item.name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.phone.toLowerCase().includes(query) ||
        item.caseType.toLowerCase().includes(query) ||
        item.status.toLowerCase().includes(query)
    );
    renderClientsTable(filtered);
}

/**
 * Open Client Form Modal (for Add or Edit)
 * @param {number|null} id - Client ID (null for adding new client)
 */
function openClientForm(id = null) {
    const modalTitle = document.getElementById('client-modal-title');
    const form = document.getElementById('client-form');
    
    if (!form) return;
    form.reset();
    
    if (id) {
        modalTitle.textContent = 'Edit Client Details';
        const item = allClients.find(c => c.id === id);
        if (item) {
            document.getElementById('client-id').value = item.id;
            document.getElementById('client-name').value = item.name;
            document.getElementById('client-email').value = item.email;
            document.getElementById('client-phone').value = item.phone;
            document.getElementById('client-address').value = item.address;
            document.getElementById('client-casetype').value = item.caseType;
            document.getElementById('client-status').value = item.status;
        }
    } else {
        modalTitle.textContent = 'Add New Client';
        document.getElementById('client-id').value = '';
    }
    
    document.getElementById('client-modal').classList.add('active');
}

/**
 * Close Client Form Modal
 */
function closeClientModal() {
    document.getElementById('client-modal').classList.remove('active');
}

/**
 * Save Client (Create or Update)
 */
async function saveClient(event) {
    event.preventDefault();
    
    const id = document.getElementById('client-id').value;
    const name = document.getElementById('client-name').value.trim();
    const email = document.getElementById('client-email').value.trim();
    const phone = document.getElementById('client-phone').value.trim();
    const address = document.getElementById('client-address').value.trim();
    const caseType = document.getElementById('client-casetype').value.trim();
    const status = document.getElementById('client-status').value.trim();
    
    // Front-end Validations matching backend parameters
    if (name.length < 2 || name.length > 100) {
        showToast('Name must be between 2 and 100 characters', 'error');
        return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phone)) {
        showToast('Phone number must be exactly 10 digits', 'error');
        return;
    }
    if (address.length > 255) {
        showToast('Address cannot exceed 255 characters', 'error');
        return;
    }
    if (!caseType || !status || !address) {
        showToast('Please fill out all required fields', 'error');
        return;
    }
    
    const payload = { name, email, phone, address, caseType, status };
    if (id) {
        payload.id = parseInt(id);
    }
    
    const btn = document.getElementById('client-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    
    try {
        if (id) {
            await apiCall(`/client/api/client/${id}`, 'PUT', payload);
            showToast('Client updated successfully');
        } else {
            await apiCall('/client/api/client', 'POST', payload);
            showToast('Client created successfully');
        }
        closeClientModal();
        loadClients();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save Client';
    }
}

/**
 * Delete Client
 * @param {number} id 
 */
async function deleteClient(id) {
    if (!confirm('Are you sure you want to delete this client profile?')) return;
    
    try {
        await apiCall(`/client/api/lie/${id}`, 'DELETE');
        showToast('Client profile deleted');
        loadClients();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

/**
 * View Client details in a read-only popup/modal
 */
function viewClientDetail(id) {
    const item = allClients.find(c => c.id === id);
    if (!item) return;
    
    const body = document.getElementById('view-modal-body');
    document.getElementById('view-modal-title').textContent = `Client Profile: ${item.name}`;
    
    body.innerHTML = `
        <div style="display:flex; flex-direction:column; gap: 14px;">
            <div>
                <strong>Client Name:</strong>
                <div>${escapeHTML(item.name)}</div>
            </div>
            <div>
                <strong>Email Address:</strong>
                <div>${escapeHTML(item.email)}</div>
            </div>
            <div>
                <strong>Phone Number:</strong>
                <div>${escapeHTML(item.phone)}</div>
            </div>
            <div>
                <strong>Case Category / Type:</strong>
                <div>${escapeHTML(item.caseType)}</div>
            </div>
            <div>
                <strong>Status:</strong>
                <div><span class="badge badge-info">${escapeHTML(item.status)}</span></div>
            </div>
            <div>
                <strong>Residential/Billing Address:</strong>
                <div style="background-color:#f1f5f9; padding: 10px; border-radius:4px; font-size:13px; white-space:pre-wrap;">${escapeHTML(item.address)}</div>
            </div>
        </div>
    `;
    
    document.getElementById('view-modal').classList.add('active');
}

function closeViewModal() {
    document.getElementById('view-modal').classList.remove('active');
}
