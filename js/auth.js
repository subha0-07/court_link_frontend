/**
 * CourtLink Authentication & Session Controller
 * Handles checks for protected pages, logging in, registering, and logging out.
 */

// Check page context
const IS_INDEX_PAGE = window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname.endsWith('/');

/**
 * On page load, verify authentication session.
 * Protects pages from unauthorized direct URL access.
 */
function checkAuth() {
    const token = localStorage.getItem('courtlink_token');
    
    if (IS_INDEX_PAGE) {
        // If already logged in and on the login/index page, skip to dashboard
        if (token) {
            window.location.replace('dashboard.html');
        }
    } else {
        // If not logged in and trying to access a management page, kick back to login
        if (!token) {
            window.location.replace('index.html');
        }
    }
}

// Execute check immediately on script load
checkAuth();

document.addEventListener('DOMContentLoaded', () => {
    // Show current logged-in user profile info on protected pages
    if (!IS_INDEX_PAGE) {
        const userEmail = localStorage.getItem('courtlink_user_email') || 'User';
        const displayEmail = document.getElementById('profile-email');
        const displayAvatar = document.getElementById('profile-avatar');
        
        if (displayEmail) displayEmail.textContent = userEmail;
        if (displayAvatar) displayAvatar.textContent = userEmail.charAt(0).toUpperCase();
    }
});

/**
 * Submit login form credentials
 */
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    
    if (!email || !password) {
        showToast('Please enter both email and password', 'error');
        return;
    }
    
    const btn = document.getElementById('login-btn');
    btn.disabled = true;
    btn.textContent = 'Logging in...';
    
    try {
        const data = await apiCall('/auth/login', 'POST', { email, password });
        
        if (data.token) {
            localStorage.setItem('courtlink_token', data.token);
            localStorage.setItem('courtlink_user_email', email);
            
            // Redirect to dashboard page
            window.location.replace('dashboard.html');
        } else {
            showToast(data.message || 'Login failed', 'error');
        }
    } catch (err) {
        showToast(err.message || 'Invalid Email or Password', 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Log In';
        }
    }
}

/**
 * Submit registration payload
 */
async function handleRegister(event) {
    event.preventDefault();
    
    const name = document.getElementById('register-name').value.trim();
    const email = document.getElementById('register-email').value.trim();
    const password = document.getElementById('register-password').value;
    const role = document.getElementById('register-role').value;
    
    if (!name || !email || !password || !role) {
        showToast('All fields are required', 'error');
        return;
    }
    
    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'error');
        return;
    }
    
    const btn = document.getElementById('register-btn');
    btn.disabled = true;
    btn.textContent = 'Registering...';
    
    try {
        await apiCall('/auth/register', 'POST', { name, email, password, role });
        showToast('Account registered successfully! Please log in.');
        toggleAuthView('login');
    } catch (err) {
        showToast(err.message || 'Registration failed. Email might already exist.', 'error');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'Register';
        }
    }
}

/**
 * Clear session and sign out
 */
function handleLogout() {
    localStorage.removeItem('courtlink_token');
    localStorage.removeItem('courtlink_user_email');
    window.location.replace('index.html');
}

/**
 * Toggle between Login and Registration forms on index.html
 * @param {'login'|'register'} view 
 */
function toggleAuthView(view) {
    const loginSec = document.getElementById('login-section');
    const registerSec = document.getElementById('register-section');
    
    if (!loginSec || !registerSec) return;
    
    if (view === 'login') {
        loginSec.classList.remove('hidden');
        registerSec.classList.add('hidden');
    } else {
        loginSec.classList.add('hidden');
        registerSec.classList.remove('hidden');
    }
}
