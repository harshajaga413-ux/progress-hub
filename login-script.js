// ==================== Authentication System ====================
// Simple hash function for password (basic security)
function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16);
}

// Auth state management
const AuthSystem = {
    // Get all users from localStorage
    getAllUsers() {
        const users = localStorage.getItem('progressHubUsers');
        return users ? JSON.parse(users) : {};
    },
    
    // Save users to localStorage
    saveUsers(users) {
        localStorage.setItem('progressHubUsers', JSON.stringify(users));
    },
    
    // Register a new user
    async register(username, password) {
        if (username.length < 3) {
            return { success: false, message: 'Username must be at least 3 characters' };
        }
        if (password.length < 6) {
            return { success: false, message: 'Password must be at least 6 characters' };
        }
        
        // Try to register on cloud first (prioritize cloud)
        if (typeof CloudSync !== 'undefined') {
            try {
                const cloudResult = await CloudSync.registerOnCloud(username, password);
                if (cloudResult.success) {
                    // Cloud registration successful, also save locally
                    const users = this.getAllUsers();
                    users[username] = {
                        passwordHash: simpleHash(password),
                        createdAt: new Date().toISOString(),
                        cloudSynced: true
                    };
                    this.saveUsers(users);
                    return { success: true, message: 'Account created successfully' };
                } else if (cloudResult.message && cloudResult.message.includes('already exists')) {
                    return { success: false, message: 'Username already exists' };
                }
                // If cloud fails for other reason, continue to local registration
            } catch (e) {
                console.warn('Cloud registration failed, using local storage');
            }
        }
        
        // Fallback: Register locally only
        const users = this.getAllUsers();
        
        if (users[username]) {
            return { success: false, message: 'Username already exists' };
        }
        
        // Store hashed password locally
        users[username] = {
            passwordHash: simpleHash(password),
            createdAt: new Date().toISOString(),
            localOnly: true
        };
        
        this.saveUsers(users);
        console.warn('⚠️ Registered locally only. Cloud sync is recommended for cross-browser access.');
        return { success: true, message: 'Account created successfully (local storage)' };
    },
    
    // Login user
    async login(username, password) {
        // Try cloud first (more important for cross-browser sync)
        let cloudData = null;
        let cloudLoginSuccess = false;
        
        if (typeof CloudSync !== 'undefined') {
            try {
                const cloudResult = await CloudSync.loginOnCloud(username, password);
                if (cloudResult.success) {
                    cloudLoginSuccess = true;
                    cloudData = cloudResult.cloudData;
                    
                    // Save user locally if cloud successful (for offline access)
                    const users = this.getAllUsers();
                    if (!users[username]) {
                        users[username] = {
                            passwordHash: simpleHash(password),
                            createdAt: new Date().toISOString(),
                            syncedFromCloud: true
                        };
                        this.saveUsers(users);
                    }
                }
            } catch (e) {
                console.warn('Cloud login error, trying local storage:', e);
            }
        }
        
        // If cloud login failed, try local
        if (!cloudLoginSuccess) {
            const users = this.getAllUsers();
            
            if (!users[username]) {
                return { success: false, message: 'Username not found. Please register first.' };
            }
            
            const user = users[username];
            const passwordHash = simpleHash(password);
            
            if (user.passwordHash !== passwordHash) {
                return { success: false, message: 'Incorrect password' };
            }
        }
        
        // Set current user session with 30-day expiration
        const currentUser = {
            username: username,
            loginTime: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 days
            cloudData: cloudData  // Store cloud data in session
        };
        
        localStorage.setItem('progressHubCurrentUser', JSON.stringify(currentUser));
        return { success: true, message: 'Login successful', cloudData: cloudData };
    },
    
    // Get current logged in user
    getCurrentUser() {
        const currentUser = localStorage.getItem('progressHubCurrentUser');
        if (!currentUser) {
            return null;
        }
        
        const user = JSON.parse(currentUser);
        
        // Check if session has expired
        if (user.expiresAt && new Date(user.expiresAt) < new Date()) {
            // Session expired, logout
            localStorage.removeItem('progressHubCurrentUser');
            return null;
        }
        
        return user;
    },
    
    // Check if user is logged in
    isLoggedIn() {
        return this.getCurrentUser() !== null;
    },
    
    // Logout user
    logout() {
        localStorage.removeItem('progressHubCurrentUser');
    }
};

// ==================== DOM Elements ==================== 
const loginForm = document.getElementById('loginForm');
const signupForm = document.getElementById('signupForm');
const toggleSignupBtn = document.getElementById('toggleSignup');
const toggleLoginBtn = document.getElementById('toggleLogin');
const errorMessage = document.getElementById('errorMessage');
const successMessage = document.getElementById('successMessage');

// ==================== Toggle Forms ==================== 
toggleSignupBtn.addEventListener('click', (e) => {
    e.preventDefault();
    loginForm.classList.add('hidden');
    signupForm.classList.remove('hidden');
    clearMessages();
});

toggleLoginBtn.addEventListener('click', (e) => {
    e.preventDefault();
    signupForm.classList.add('hidden');
    loginForm.classList.remove('hidden');
    clearMessages();
});

// ==================== Message Handlers ==================== 
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.remove('hidden');
    successMessage.classList.add('hidden');
    setTimeout(() => {
        errorMessage.classList.add('hidden');
    }, 5000);
}

function showSuccess(message) {
    successMessage.textContent = message;
    successMessage.classList.remove('hidden');
    errorMessage.classList.add('hidden');
}

function clearMessages() {
    errorMessage.classList.add('hidden');
    successMessage.classList.add('hidden');
}

// ==================== Login Form Handler ==================== 
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    
    const result = await AuthSystem.login(username, password);
    
    if (result.success) {
        showSuccess(result.message);
        // Redirect to home page after 1 second
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);
    } else {
        showError(result.message);
    }
});

// ==================== Signup Form Handler ==================== 
signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('signupUsername').value.trim();
    const password = document.getElementById('signupPassword').value;
    const passwordConfirm = document.getElementById('signupPasswordConfirm').value;
    
    if (password !== passwordConfirm) {
        showError('Passwords do not match');
        return;
    }
    
    const result = await AuthSystem.register(username, password);
    
    if (result.success) {
        showSuccess('Account created! You can now login.');
        signupForm.reset();
        
        // Switch to login form after 2 seconds
        setTimeout(() => {
            signupForm.classList.add('hidden');
            loginForm.classList.remove('hidden');
            clearMessages();
        }, 2000);
    } else {
        showError(result.message);
    }
});

// ==================== Page Load ==================== 
document.addEventListener('DOMContentLoaded', () => {
    // If user is already logged in, redirect to home
    if (AuthSystem.isLoggedIn()) {
        window.location.href = 'index.html';
    }
    
    console.log('Login page loaded');
});
