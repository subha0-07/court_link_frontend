/**
 * CourtLink Case Hearings CRUD Handler
 * Manages fetching, listing, creating, updating, and deleting Case Hearings.
 */

// Global state for hearings
let allHearings = [];

document.addEventListener('DOMContentLoaded', () => {
    // Initial fetch
    loadHearings();
    
    // Bind form submit
    document.getElementById('hearing-form')?.addEventListener('submit', saveHearing);
    
    // Bind search input
    document.getElementById('hearings-search')?.addEventListener('input', searchHearings);
});

/**
 * Load all hearings from backend and render the table list
 */
async function loadHearings() {
    const tableBody = document.getElementById('hearings-table-body');
    if (!tableBody) return;
    
    tableBody.innerHTML = `<tr><td colspan="7" class="text-center">Loading hearings...</td></tr>`;
    
    try {
        allHearings = await apiCall('/hearing/api/dom', 'GET');
        renderHearingsTable(allHearings);
    } catch (err) {
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center" style="color:var(--danger-color)">Failed to load hearings. ${escapeHTML(err.message)}</td></tr>`;
    }
}

/**
 * Render list of hearings inside table
 * @param {Array} hearingsList 
 */
function renderHearingsTable(hearingsList) {
    const tableBody = document.getElementById('hearings-table-body');
    if (!tableBody) return;
    
    if (hearingsList.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="7" class="text-center">No hearings scheduled. Click "Schedule Hearing" to schedule one.</td></tr>`;
        return;
    }
    
    tableBody.innerHTML = hearingsList.map(item => {
        let statusBadgeClass = 'badge-info';
        const status = item.status ? item.status.toLowerCase() : '';
        if (status.includes('completed') || status.includes('done')) {
            statusBadgeClass = 'badge-success';
        } else if (status.includes('scheduled') || status.includes('active') || status.includes('upcoming')) {
            statusBadgeClass = 'badge-warning';
        } else if (status.includes('cancelled') || status.includes('postponed') || status.includes('adjourned')) {
            statusBadgeClass = 'badge-danger';
        }
        
        return `
            <tr>
                <td><strong>${escapeHTML(item.caseNumber)}</strong></td>
                <td>${escapeHTML(item.hearingDate)}</td>
                <td>${escapeHTML(item.judgeName)}</td>
                <td>${escapeHTML(item.courtRoom)}</td>
                <td><span class="badge ${statusBadgeClass}">${escapeHTML(item.status)}</span></td>
                <td>${escapeHTML(item.remarks || '-')}</td>
                <td>
                    <div class="actions-cell">
                        <button class="btn btn-primary btn-sm" onclick="openHearingForm(${item.id})">Edit</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteHearing(${item.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Search hearings locally
 */
function searchHearings() {
    const query = document.getElementById('hearings-search')?.value.toLowerCase() || '';
    const filtered = allHearings.filter(item => 
        item.caseNumber.toLowerCase().includes(query) ||
        item.judgeName.toLowerCase().includes(query) ||
        item.courtRoom.toLowerCase().includes(query) ||
        item.status.toLowerCase().includes(query) ||
        (item.remarks && item.remarks.toLowerCase().includes(query))
    );
    renderHearingsTable(filtered);
}

/**
 * Open Hearing Form Modal (for Add or Edit)
 * @param {number|null} id - Hearing ID (null for adding new hearing)
 */
function openHearingForm(id = null) {
    const modalTitle = document.getElementById('hearing-modal-title');
    const form = document.getElementById('hearing-form');
    
    if (!form) return;
    form.reset();
    
    if (id) {
        modalTitle.textContent = 'Edit Hearing Details';
        const item = allHearings.find(c => c.id === id);
        if (item) {
            document.getElementById('hearing-id').value = item.id;
            document.getElementById('hearing-casenumber').value = item.caseNumber;
            document.getElementById('hearing-date').value = item.hearingDate;
            document.getElementById('hearing-judge').value = item.judgeName;
            document.getElementById('hearing-room').value = item.courtRoom;
            document.getElementById('hearing-status').value = item.status;
            document.getElementById('hearing-remarks').value = item.remarks || '';
        }
    } else {
        modalTitle.textContent = 'Schedule New Hearing';
        document.getElementById('hearing-id').value = '';
    }
    
    document.getElementById('hearing-modal').classList.add('active');
}

/**
 * Close Hearing Form Modal
 */
function closeHearingModal() {
    document.getElementById('hearing-modal').classList.remove('active');
}

/**
 * Save Hearing (Create or Update)
 */
async function saveHearing(event) {
    event.preventDefault();
    
    const id = document.getElementById('hearing-id').value;
    const caseNumber = document.getElementById('hearing-casenumber').value.trim();
    const hearingDate = document.getElementById('hearing-date').value.trim();
    const judgeName = document.getElementById('hearing-judge').value.trim();
    const courtRoom = document.getElementById('hearing-room').value.trim();
    const status = document.getElementById('hearing-status').value.trim();
    const remarks = document.getElementById('hearing-remarks').value.trim();
    
    // Front-end Validations matching backend limits
    if (caseNumber.length < 3 || caseNumber.length > 50) {
        showToast('Case Number must be between 3 and 50 characters', 'error');
        return;
    }
    if (remarks.length > 255) {
        showToast('Remarks cannot exceed 255 characters', 'error');
        return;
    }
    if (!hearingDate || !judgeName || !courtRoom || !status) {
        showToast('Please fill out all required fields', 'error');
        return;
    }
    
    const payload = { caseNumber, hearingDate, judgeName, courtRoom, status, remarks };
    if (id) {
        payload.id = parseInt(id);
    }
    
    const btn = document.getElementById('hearing-save-btn');
    btn.disabled = true;
    btn.textContent = 'Saving...';
    
    try {
        if (id) {
            await apiCall(`/hearing/api/lev/${id}`, 'PUT', payload);
            showToast('Hearing updated successfully');
        } else {
            await apiCall('/hearing/api/postData', 'POST', payload);
            showToast('Hearing scheduled successfully');
        }
        closeHearingModal();
        loadHearings();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = 'Schedule Hearing';
    }
}

/**
 * Delete Hearing
 * @param {number} id 
 */
async function deleteHearing(id) {
    if (!confirm('Are you sure you want to remove this hearing schedule?')) return;
    
    try {
        await apiCall(`/hearing/api/mep/${id}`, 'DELETE');
        showToast('Hearing details deleted');
        loadHearings();
    } catch (err) {
        showToast(err.message, 'error');
    }
}
