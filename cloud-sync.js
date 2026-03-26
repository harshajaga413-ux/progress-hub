// ==================== Cloud Sync Manager ====================
// This utility handles syncing data between client and cloud backend
// Automatically saves/loads data to keep all devices in sync

const CloudSync = {
    // Configuration
    API_BASE: '',  // Will use same domain as frontend
    SYNC_INTERVAL: 5 * 60 * 1000,  // Sync to cloud every 5 minutes
    AUTO_SYNC: true,
    DEBUG: true,  // Enable detailed logging
    
    // Store current user
    currentUser: null,
    syncTimeout: null,
    
    /**
     * Debug logging helper
     */
    log(message, data = null) {
        if (this.DEBUG) {
            console.log(`[CloudSync] ${message}`, data || '');
        }
    },
    
    /**
     * Error logging helper
     */
    error(message, err = null) {
        console.error(`[CloudSync ERROR] ${message}`, err || '');
    },
    
    // ==================== Authentication ====================
    
    /**
     * Create authentication headers for API requests
     */
    getAuthHeaders() {
        const currentUser = AuthSystem.getCurrentUser();
        if (!currentUser) return {};
        
        return {
            'X-Username': currentUser.username,
            'X-Password': localStorage.getItem('progressHubPassword') || ''
        };
    },
    
    /**
     * Register user on backend
     */
    async registerOnCloud(username, password) {
        const url = `${this.API_BASE}/api/register`;
        this.log(`Registering on cloud: ${url}`);
        
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            const data = await response.json();
            
            if (data.success) {
                // Store password temporarily for cloud sync
                localStorage.setItem('progressHubPassword', password);
                this.log('✓ User registered on cloud', { username });
            } else {
                this.log('Cloud registration failed', data);
            }
            
            return data;
        } catch (error) {
            this.error('Cloud registration error', error);
            return { success: false, message: 'Could not connect to cloud server. Registering locally only.' };
        }
    },
    
    /**
     * Verify login on cloud and get user's cloud data
     */
    async loginOnCloud(username, password) {
        const url = `${this.API_BASE}/api/login`;
        this.log(`Logging in on cloud: ${url}`, { username });
        
        try {
            // Verify credentials with backend
            const loginResponse = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });
            
            const loginData = await loginResponse.json();
            
            if (!loginData.success) {
                this.log('Cloud login failed', loginData);
                return { success: false, message: loginData.message || 'Cloud login failed' };
            }
            
            // Store password for future syncs
            localStorage.setItem('progressHubPassword', password);
            
            this.log('✓ Cloud login successful', { username });
            
            // Fetch user's cloud data
            const cloudData = await this.loadDataFromCloud();
            
            return { success: true, cloudData };
        } catch (error) {
            this.error('Cloud login error', error);
            // Return success even if cloud fails (allow offline mode)
            return { success: true, cloudData: null };
        }
    },
    
    // ==================== Data Sync ====================
    
    /**
     * Save all user data to cloud
     */
    async saveDataToCloud(dataObj) {
        const url = `${this.API_BASE}/api/sync`;
        try {
            const headers = {
                'Content-Type': 'application/json',
                ...this.getAuthHeaders()
            };
            
            const response = await fetch(url, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(dataObj)
            });
            
            const result = await response.json();
            if (result.success) {
                this.log('✓ Data synced to cloud');
            } else {
                this.log('Cloud sync failed', result);
            }
            return result;
        } catch (error) {
            this.error('Cloud sync error (using local storage)', error);
            return { success: false };
        }
    },
    
    /**
     * Load user data from cloud
     */
    async loadDataFromCloud() {
        const url = `${this.API_BASE}/api/sync`;
        try {
            const headers = this.getAuthHeaders();
            
            const response = await fetch(url, {
                method: 'GET',
                headers: headers
            });
            
            const result = await response.json();
            if (result.success && result.data) {
                this.log('✓ Data loaded from cloud', Object.keys(result.data));
                return result.data;
            } else {
                this.log('No cloud data found or load failed', result);
                return null;
            }
        } catch (error) {
            this.error('Could not load from cloud (using local storage)', error);
            return null;
        }
    },
    
    /**
     * Merge cloud data with local data (cloud takes precedence for conflicts)
     */
    mergeData(localData, cloudData) {
        if (!cloudData) return localData;
        
        const merged = { ...localData };
        
        // For each data type in cloud, use cloud version
        for (const key in cloudData) {
            merged[key] = cloudData[key];
        }
        
        return merged;
    },
    
    /**
     * Start automatic sync (syncs server every 5 minutes)
     */
    startAutoSync(syncFunction) {
        if (!this.AUTO_SYNC) return;
        
        // Clear existing timeout
        if (this.syncTimeout) {
            clearTimeout(this.syncTimeout);
        }
        
        // Sync every 5 minutes
        this.syncTimeout = setInterval(() => {
            const data = syncFunction();
            if (data) {
                this.saveDataToCloud(data);
            }
        }, this.SYNC_INTERVAL);
        
        console.log('✓ Auto-sync enabled (every 5 minutes)');
    },
    
    /**
     * Stop automatic sync
     */
    stopAutoSync() {
        if (this.syncTimeout) {
            clearTimeout(this.syncTimeout);
            this.syncTimeout = null;
        }
    },
    
    /**
     * Immediate sync (call this after user makes changes)
     */
    async syncNow(dataObj) {
        return await this.saveDataToCloud(dataObj);
    },
    
    // ==================== Logout ====================
    
    logout() {
        this.stopAutoSync();
        localStorage.removeItem('progressHubPassword');
    }
};

// Sync health check on startup
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => checkCloudHealth(), 500);
    });
} else {
    setTimeout(() => checkCloudHealth(), 500);
}

function checkCloudHealth() {
    const url = `${CloudSync.API_BASE}/api/health`;
    CloudSync.log(`Checking cloud server health: ${url}`);
    
    fetch(url, { timeout: 5000 })
        .then(r => r.json())
        .then(data => {
            if (data.status === 'ok') {
                console.log('%c✓ Cloud sync server CONNECTED', 'color: green; font-weight: bold;');
                CloudSync.log('Server is ready for cross-browser sync');
            }
        })
        .catch(() => {
            console.log('%c⚠ Cloud sync server NOT available', 'color: orange; font-weight: bold;');
            CloudSync.log('Running in LOCAL STORAGE mode - data will not sync across browsers');
        });
}
