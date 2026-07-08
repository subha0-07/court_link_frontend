/**
 * CourtLink Assignment Notifications CRUD Handler
 * Manages fetching, listing, creating, updating, and deleting notifications.
 */

// Global state for notifications
let allNotifications = [];

document.addEventListener('DOMContentLoaded', () => {
    // Initial fetch
    loadNotifications();
    
    // Bind form submit
    document.getElementById('notification-form')?.addEventListener('submit', saveNotification);
    
    // Bind search input
    document.getElementById('notifications-search')?.addEventListener('input', searchNotifications);
});

/**
 * Load all notifications from backend and render the table list
 */
async function loadNotifications() {
    const tableBody = document.getElementById('notifications-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = `<tr><td colspan="7" class="text-center">Loading notifications...</td></tr>`;
    
    try {
        allNotifications = await apiCall('/assign/api/dom', 'GET');
        renderNotificationsTable(allNotifications);
    } catch (err) {
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center" style="color:var(--danger-color)">Failed to load notifications. ${escapeHTML(err.message)}</td></tr>`;
    }
}

/**
 * Render list of notifications inside table
 * @param {Array} notificationsList 
 */
function renderNotificationsTable(notificationsList) {
    const tableBody = document.getElementById('notifications-table-body');
    if (!tableBody) return;
    
    if (notificationsList.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center">No notifications found. Click "Add Notification" to create one.</td></tr>`;
        return;
    }
    
    tableBody.innerHTML = notificationsList.map(item => {
        return `
            <tr>
                <td><strong>${escapeHTML(item.caseName)}</strong></td>
                <td>Case ID: ${item.legalCaseId}</td>
                <td>${escapeHTML(item.fileName)}</td>
                <td><span class="badge badge-info">${escapeHTML(item.fileType)}</span></td>
                <td><a href="${escapeHTML(item.storageUrl)}" target="_blank" style="color:var(--primary-color)">Link</a></td>
                <td>${escapeHTML(item.uploadDate)}</td>
                <td>
                    <div class="actions-cell">
                        <button class="btn btn-primary btn-sm" onclick="openNotificationForm(${item.id})">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteNotification(${item.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Search notifications locally
 */
function searchNotifications() {
    const query = document.getElementById('notifications-search')?.value.toLowerCase() || '';
    const filtered = allNotifications.filter(item => 
        item.caseName.toLowerCase().includes(query) ||
        item.fileName.toLowerCase().includes(query) ||
        item.fileType.toLowerCase().includes(query) ||
        item.uploadDate.toLowerCase().includes(query)
    );
    renderNotificationsTable(filtered);
}

/**
 * Open Notification Form Modal (for Add or Edit)
 * @param {number|null} id - Notification ID (null for adding new)
 */
function openNotificationForm(id = null) {
    const modalTitle = document.getElementById('notification-modal-title');
    const form = document.getElementById('notification-form');
    
    if (!form) return;
    form.reset();
    
    if (id) {
        modalTitle.textContent = 'Edit Assignment Notification';
        const item = allNotifications.find(c => c.id === id);
        if (item) {
            document.getElementById('notification-id').value = item.id;
            document.getElementById('notification-casename').value = item.caseName;
            document.getElementById('notification-filename').value = item.fileName;
            document.getElementById('notification-filetype').value = item.fileType;
            document.getElementById('notification-url').value = item.storageUrl;
            document.getElementById('notification-date').value = item.uploadDate;
            document.getElementById('notification-caseid').value = item.legalCaseId;
        }
    } else {
        modalTitle.textContent = 'Create Assignment Notification';
        document.getElementById('notification-id').value = '';
        
        // Auto set current date string
        const today = new Date().toISOString().substring(0, 10);
        document.getElementById('notification-date').value = today;
    }
    
    document.getElementById('notification-modal').classList.add('active');
}

/**
 * Close Notification Form Modal
 */
function closeNotificationModal() {
    document.getElementById('notification-modal').classList.remove('active');
}

/**
 * Save Notification (Create or Update)
 */
async function saveNotification(event) {
    event.preventDefault();
    
    const id = document.getElementById('notification-id').value;
    const caseName = document.getElementById('notification-casename').value.trim();
    const fileName = document.getElementById('notification-filename').value.trim();
    const fileType = document.getElementById('notification-filetype').value.trim();
    const storageUrl = document.getElementById('notification-url').value.trim();
    const uploadDate = document.getElementById('notification-date').value.trim();
    const legalCaseIdRaw = document.getElementById('notification-caseid').value.trim();
    
    // Front-end Validations matching backend limits
    if (caseName.length < 3 || caseName.length > 100) {
        showToast('Case Name must be between 3 and 100 characters', 'error');
        return;
    }
    if (!fileName || !fileType || !storageUrl || !uploadDate) {
        showToast('All fields are required', 'error');
        return;
    }
    const legalCaseId = parseInt(legalCaseIdRaw);
    if (isNaN(legalCaseId) || legalCaseId <= 0) {
        showToast('Legal Case ID must be a positive number starting from 1', 'error');
        return;
    }
    
    const payload = { caseName, fileName, fileType, storageUrl, uploadDate, legalCaseId };
    if (id) {
        payload.id = parseInt(id);
    }
    
    const btn = document.getElementById('notification-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    
    try {
        if (id) {
            await apiCall(`/assign/api/lev/${id}`, 'PUT', payload);
            showToast('Notification details updated');
        } else {
            await apiCall('/assign/api/postData', 'POST', payload);
            showToast('Notification created successfully');
        }
        closeNotificationModal();
        loadNotifications();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Save Assignment';
    }
}

/**
 * Delete Notification
 * @param {number} id 
 */
async function deleteNotification(id) {
    if (!confirm('Are you sure you want to delete this notification record?')) return;
    
    try {
        await apiCall(`/assign/api/mep/${id}`, 'DELETE');
        showToast('Notification deleted');
        loadNotifications();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
