/**
 * CourtLink API Utility
 * Provides a simple fetch wrapper to communicate with the Spring Boot backend.
 * Automatically injects the JWT token stored in localStorage into the Authorization header.
 */

const API_BASE_URL = 'https://courtlink-backend-m7ym.onrender.com';

/**
 * Perform an HTTP Request to the backend API.
 * @param {string} endpoint - The URL endpoint (e.g., '/auth/login', '/legal/api/dom')
 * @param {string} method - HTTP Method (GET, POST, PUT, DELETE, PATCH)
 * @param {Object|null} body - Request body payload (will be stringified to JSON)
 * @returns {Promise<any>} Response data parsed from JSON
 */
async function apiCall(endpoint, method = 'GET', body = null) {
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE_URL}${endpoint}`;
    
    // Set headers
    const headers = {
        'Content-Type': 'application/json'
    };
    
    // Injects the JWT Token if it exists in localStorage
    const token = localStorage.getItem('courtlink_token');
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    // Set request options
    const options = {
        method: method,
        headers: headers
    };
    
    if (body) {
        options.body = JSON.stringify(body);
    }
    
    try {
        const response = await fetch(url, options);
        
        // Handle unauthorized token responses
        if (response.status === 401 && !endpoint.includes('/auth/login')) {
            // Log out the user by clearing localStorage
            localStorage.removeItem('courtlink_token');
            localStorage.removeItem('courtlink_user_email');
            
            alert('Session expired or unauthorized. Redirecting to login.');
            window.location.replace('index.html');
            throw new Error('Unauthorized');
        }
        
        // Check if response is not ok
        if (!response.ok) {
            let errorMessage = `API Request failed with status ${response.status}`;
            try {
                const errData = await response.json();
                errorMessage = errData.message || errorMessage;
            } catch (e) {
                // Response wasn't JSON, try reading text
                try {
                    const text = await response.text();
                    if (text) errorMessage = text;
                } catch (textErr) {}
            }
            throw new Error(errorMessage);
        }
        
        // Parse JSON response or return empty if no content
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            return await response.json();
        } else {
            const textResponse = await response.text();
            try {
                // Try parsing anyway if text exists
                return textResponse ? JSON.parse(textResponse) : {};
            } catch (e) {
                return textResponse; // Return raw string (e.g. "Deleted successfully")
            }
        }
    } catch (error) {
        console.error(`API Error [${method} ${endpoint}]:`, error);
        throw error;
    }
}

/**
 * Helper to show toast messages
 */
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span>${escapeHTML(message)}</span>
        <button style="background:none;border:none;color:inherit;cursor:pointer;font-size:16px;" onclick="this.parentElement.remove()">&times;</button>
    `;
    
    container.appendChild(toast);
    
    // Animate in
    setTimeout(() => toast.classList.add('active'), 50);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
        toast.classList.remove('active');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

/**
 * Simple HTML Escaper to prevent XSS issues when rendering dynamically
 */
function escapeHTML(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
