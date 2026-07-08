/**
 * CourtLink System Users CRUD Handler
 * Manages fetching, listing, creating, updating, and deleting System User profiles.
 */

// Global state for users
let allUsers = [];

document.addEventListener('DOMContentLoaded', () => {
    // Initial fetch
    loadUsers();
    
    // Bind form submit
    document.getElementById('user-form')?.addEventListener('submit', saveUser);
    
    // Bind search input
    document.getElementById('users-search')?.addEventListener('input', searchUsers);
});

/**
 * Load all user profiles from backend and render the table list
 */
async function loadUsers() {
    const tableBody = document.getElementById('users-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = `<tr><td colspan="4" class="text-center">Loading user profiles...</td></tr>`;
    
    try {
        allUsers = await apiCall('/map/api/dom', 'GET');
        renderUsersTable(allUsers);
    } catch (err) {
        if (err.message && err.message.includes('403')) {
            tableBody.innerHTML = `<tr><td colspan="4" class="text-center" style="color:var(--text-color); opacity:0.7;">Access Restricted. You do not have permission to view user profiles.</td></tr>`;
        } else {
            tableBody.innerHTML = `<tr><td colspan="4" class="text-center" style="color:var(--danger-color)">Failed to load user profiles. ${escapeHTML(err.message)}</td></tr>`;
        }
    }
}

/**
 * Render list of user profiles inside table
 * @param {Array} usersList 
 */
function renderUsersTable(usersList) {
    const tableBody = document.getElementById('users-table-body');
    if (!tableBody) return;
    
    if (usersList.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="4" class="text-center">No user profiles found. Click "Add User Profile" to create one.</td></tr>`;
        return;
    }
    
    tableBody.innerHTML = usersList.map(item => {
        return `
            <tr>
                <td><strong>${escapeHTML(item.username)}</strong></td>
                <td>${escapeHTML(item.email)}</td>
                <td>••••••••</td>
                <td>
                    <div class="actions-cell">
                        <button class="btn btn-primary btn-sm" onclick="openUserForm(${item.id})">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteUser(${item.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Search users locally
 */
function searchUsers() {
    const query = document.getElementById('users-search')?.value.toLowerCase() || '';
    const filtered = allUsers.filter(item => 
        item.username.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query)
    );
    renderUsersTable(filtered);
}

/**
 * Open User Form Modal (for Add or Edit)
 * @param {number|null} id - User ID (null for adding new user profile)
 */
function openUserForm(id = null) {
    const modalTitle = document.getElementById('user-modal-title');
    const form = document.getElementById('user-form');
    const pwdHelp = document.getElementById('user-password-help');
    
    if (!form) return;
    form.reset();
    
    if (id) {
        modalTitle.textContent = 'Edit System User Profile';
        pwdHelp.classList.remove('hidden');
        const item = allUsers.find(c => c.id === id);
        if (item) {
            document.getElementById('user-id').value = item.id;
            document.getElementById('user-username').value = item.username;
            document.getElementById('user-email').value = item.email;
            document.getElementById('user-password').value = '';
        }
    } else {
        modalTitle.textContent = 'Add System User Profile';
        pwdHelp.classList.add('hidden');
        document.getElementById('user-id').value = '';
    }
    
    document.getElementById('user-modal').classList.add('active');
}

/**
 * Close User Form Modal
 */
function closeUserModal() {
    document.getElementById('user-modal').classList.remove('active');
}

/**
 * Save User (Create or Update)
 */
async function saveUser(event) {
    event.preventDefault();
    
    const id = document.getElementById('user-id').value;
    const username = document.getElementById('user-username').value.trim();
    const email = document.getElementById('user-email').value.trim();
    const password = document.getElementById('user-password').value;
    
    // Front-end Validations matching backend limits
    if (username.length < 3 || username.length > 50) {
        showToast('Username must be between 3 and 50 characters', 'error');
        return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }
    
    if (!id && (password.length < 6 || password.length > 100)) {
        showToast('Password must be between 6 and 100 characters', 'error');
        return;
    }
    
    const payload = { username, email };
    if (password) {
        payload.password = password;
    } else if (id) {
        showToast('Password must be re-entered to save edits', 'error');
        return;
    }
    
    if (id) {
        payload.id = parseInt(id);
    }
    
    const btn = document.getElementById('user-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    
    try {
        if (id) {
            await apiCall(`/map/api/lev/${id}`, 'PUT', payload);
            showToast('System user profile updated');
        } else {
            await apiCall('/map/api/postData', 'POST', payload);
            showToast('System user profile created');
        }
        closeUserModal();
        loadUsers();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save User Profile';
    }
}

/**
 * Delete User
 * @param {number} id 
 */
async function deleteUser(id) {
    if (!confirm('Are you sure you want to delete this system user profile?')) return;
    
    try {
        await apiCall(`/map/api/mep/${id}`, 'DELETE');
        showToast('System user profile deleted');
        loadUsers();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
