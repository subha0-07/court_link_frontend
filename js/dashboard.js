/**
 * CourtLink Dashboard Script
 * Fetches arrays from the backend CRUD endpoints and updates the dashboard counters.
 */

document.addEventListener('DOMContentLoaded', () => {
    updateDashboardCounters();
});

/**
 * Fetch stats counts from APIs to render on Dashboard widgets
 */
async function updateDashboardCounters() {
    // Elements
    const caseCountEl = document.getElementById('count-cases');
    const clientCountEl = document.getElementById('count-clients');
    const hearingCountEl = document.getElementById('count-hearings');
    const docCountEl = document.getElementById('count-documents');
    const notificationCountEl = document.getElementById('count-notifications');
    const userCountEl = document.getElementById('count-users');
    
    // Set loading placeholders
    if (caseCountEl) caseCountEl.textContent = '...';
    if (clientCountEl) clientCountEl.textContent = '...';
    if (hearingCountEl) hearingCountEl.textContent = '...';
    if (docCountEl) docCountEl.textContent = '...';
    if (notificationCountEl) notificationCountEl.textContent = '...';
    if (userCountEl) userCountEl.textContent = '...';
    
    try {
        // Fetch arrays from backend endpoints
        const cases = await apiCall('/legal/api/dom', 'GET');
        if (caseCountEl) caseCountEl.textContent = cases.length;
        
        const clients = await apiCall('/client/api/cli', 'GET');
        if (clientCountEl) clientCountEl.textContent = clients.length;
        
        const hearings = await apiCall('/hearing/api/dom', 'GET');
        if (hearingCountEl) hearingCountEl.textContent = hearings.length;
        
        const docs = await apiCall('/req/api/tdo', 'GET');
        if (docCountEl) docCountEl.textContent = docs.length;
        
        const notifications = await apiCall('/assign/api/dom', 'GET');
        if (notificationCountEl) notificationCountEl.textContent = notifications.length;
        
        const users = await apiCall('/map/api/dom', 'GET');
        if (userCountEl) userCountEl.textContent = users.length;
    } catch (err) {
        console.error('Failed to load dashboard statistics:', err);
    }
}
