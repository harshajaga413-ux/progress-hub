// ==================== Helper Functions ====================
// Get user-specific localStorage key
function getUserStorageKey(key) {
    const currentUser = AuthSystem.getCurrentUser();
    const username = currentUser ? currentUser.username : 'guest';
    return `${username}_${key}`;
}

// ==================== State Management ====================
// Global state object to manage all app data
const AppState = {
    currentMonth: new Date().getMonth(), // 0-11
    currentYear: new Date().getFullYear(),
    habits: [],
    checkedDays: {}, // Format: { 'habitId-day': true/false }
    history: {}, // Format: { 'YYYY-MM': { habits: [], checkedDays: {}, progress: {} } }
    
    // Initialize state from localStorage (and cloud if available)
    async init() {
        const currentUser = AuthSystem.getCurrentUser();
        let cloudData = null;
        
        // Try to load fresh data from cloud
        if (currentUser && typeof CloudSync !== 'undefined') {
            console.log('[AppState] Attempting to load data from cloud for user:', currentUser.username);
            cloudData = await CloudSync.loadDataFromCloud();
            
            if (cloudData && cloudData.habitTrackerData) {
                console.log('[AppState] ✓ Cloud data loaded, using cloud data');
                const data = cloudData.habitTrackerData;
                
                this.habits = data.habits || this.getDefaultHabits();
                this.checkedDays = data.checkedDays || {};
                this.currentMonth = data.currentMonth || new Date().getMonth();
                this.currentYear = data.currentYear || new Date().getFullYear();
                this.history = data.history || {};
                
                // Save to local storage immediately for offline access
                this.save();
                return;
            }
        }
        
        // Fallback: Load from localStorage
        const saved = localStorage.getItem(getUserStorageKey('habitTrackerData'));
        
        if (saved) {
            console.log('[AppState] Loading data from local storage');
            const data = JSON.parse(saved);
            
            this.habits = data.habits || this.getDefaultHabits();
            this.checkedDays = data.checkedDays || {};
            this.currentMonth = data.currentMonth || new Date().getMonth();
            this.currentYear = data.currentYear || new Date().getFullYear();
            this.history = data.history || {};
        } else {
            console.log('[AppState] No data found, using defaults');
            this.habits = this.getDefaultHabits();
            this.history = {};
            this.save();
        }
    },
    
    // Default habits for new users
    getDefaultHabits() {
        return [
            { id: 1, name: '5:30 AM Wake Up' },
            { id: 3, name: 'No Porn' },
            { id: 5, name: 'No Alcohol' },
            { id: 6, name: 'No Social Media' },
            { id: 9, name: 'Cold Shower' },
            { id: 10, name: 'Daily Protein Intake' },
            { id: 11, name: 'Gym' },
            { id: 13, name: 'Meditation' },
            { id: 16, name: 'Learn New Skill' },
            { id: 17, name: 'Sleep 8 Hours' },
            { id: 19, name: 'Study/Read' },
            { id: 21, name: '4 Liters of Water' },
            { id: 22, name: 'Treadmill' }
        ];
    },
    
    // Save all state to localStorage
    save() {
        const data = {
            habits: this.habits,
            checkedDays: this.checkedDays,
            currentMonth: this.currentMonth,
            currentYear: this.currentYear,
            history: this.history
        };
        localStorage.setItem(getUserStorageKey('habitTrackerData'), JSON.stringify(data));
        
        // Save snapshot of current month to history
        this.saveMonthSnapshot();
        
        // Sync to cloud
        if (typeof CloudSync !== 'undefined' && AuthSystem.isLoggedIn()) {
            CloudSync.syncNow({ habitTrackerData: data });
        }
    },
    
    // Save a snapshot of current month to history
    saveMonthSnapshot() {
        const monthKey = `${this.currentYear}-${String(this.currentMonth + 1).padStart(2, '0')}`;
        this.history[monthKey] = {
            month: this.currentMonth + 1,
            year: this.currentYear,
            habits: JSON.parse(JSON.stringify(this.habits)),
            checkedDays: JSON.parse(JSON.stringify(this.checkedDays)),
            progress: this.getProgress(),
            lastUpdated: new Date().toISOString()
        };
        localStorage.setItem(getUserStorageKey('habitTrackerData'), JSON.stringify({
            habits: this.habits,
            checkedDays: this.checkedDays,
            currentMonth: this.currentMonth,
            currentYear: this.currentYear,
            history: this.history
        }));
    },
    
    // Get all history entries sorted by date
    getHistoryList() {
        return Object.keys(this.history)
            .sort()
            .reverse()
            .map(key => ({
                key: key,
                ...this.history[key]
            }));
    },
    
    // Get history for a specific month
    getMonthHistory(monthKey) {
        return this.history[monthKey] || null;
    },
    
    // Add a new habit
    addHabit(name) {
        if (!name.trim()) return false;
        const newHabit = {
            id: Date.now(),
            name: name.trim()
        };
        this.habits.push(newHabit);
        this.save();
        return newHabit;
    },
    
    // Remove a habit by id
    removeHabit(habitId) {
        this.habits = this.habits.filter(h => h.id !== habitId);
        // Also remove all checked days for this habit
        Object.keys(this.checkedDays).forEach(key => {
            if (key.startsWith(habitId + '-')) {
                delete this.checkedDays[key];
            }
        });
        this.save();
    },
    
    // Check if a specific day is completed for a habit
    isChecked(habitId, day) {
        const key = `${habitId}-${day}`;
        return this.checkedDays[key] === true;
    },
    
    // Toggle check status for a habit on a specific day
    toggleDay(habitId, day) {
        const key = `${habitId}-${day}`;
        this.checkedDays[key] = !this.isChecked(habitId, day);
        this.save();
    },
    
    // Get number of days in current month
    getDaysInMonth() {
        return new Date(this.currentYear, this.currentMonth + 1, 0).getDate();
    },
    
    // Calculate progress statistics
    getProgress() {
        const daysInMonth = this.getDaysInMonth();
        const totalTasks = this.habits.length * daysInMonth;
        let completed = 0;
        
        for (let day = 1; day <= daysInMonth; day++) {
            for (const habit of this.habits) {
                if (this.isChecked(habit.id, day)) {
                    completed++;
                }
            }
        }
        
        const notDone = totalTasks - completed;
        const percentage = totalTasks === 0 ? 0 : Math.round((completed / totalTasks) * 100);
        
        return { completed, notDone, percentage, totalTasks };
    }
};

// ==================== DOM Elements ====================
const monthTitle = document.getElementById('monthTitle');
const prevMonthBtn = document.getElementById('prevMonth');
const nextMonthBtn = document.getElementById('nextMonth');
const completedCount = document.getElementById('completedCount');
const notDoneCount = document.getElementById('notDoneCount');
const progressPercent = document.getElementById('progressPercent');
const progressFill = document.getElementById('progressFill');
const habitInput = document.getElementById('habitInput');
const addHabitBtn = document.getElementById('addHabitBtn');
const habitsList = document.getElementById('habitsList');
const headerRow = document.getElementById('headerRow');
const tableBody = document.getElementById('tableBody');
const resetMonthBtn = document.getElementById('resetMonthBtn');
const viewHistoryBtn = document.getElementById('viewHistoryBtn');
const exportDataBtn = document.getElementById('exportDataBtn');
const clearAllBtn = document.getElementById('clearAllBtn');
const historyModal = document.getElementById('historyModal');
const closeHistoryBtn = document.getElementById('closeHistoryBtn');
const monthHistoryModal = document.getElementById('monthHistoryModal');
const closeMonthHistoryBtn = document.getElementById('closeMonthHistoryBtn');

// ==================== Month Navigation ====================
// Update the month title display
function updateMonthTitle() {
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    monthTitle.textContent = `${monthNames[AppState.currentMonth]} ${AppState.currentYear}`;
}

// Navigate to previous month
prevMonthBtn.addEventListener('click', () => {
    AppState.currentMonth--;
    if (AppState.currentMonth < 0) {
        AppState.currentMonth = 11;
        AppState.currentYear--;
    }
    AppState.save();
    updateMonthTitle();
    renderTable();
});

// Navigate to next month
nextMonthBtn.addEventListener('click', () => {
    AppState.currentMonth++;
    if (AppState.currentMonth > 11) {
        AppState.currentMonth = 0;
        AppState.currentYear++;
    }
    AppState.save();
    updateMonthTitle();
    renderTable();
});

// ==================== Habit Management ====================
// Render the habits list
function renderHabitsList() {
    habitsList.innerHTML = '';
    AppState.habits.forEach(habit => {
        const tag = document.createElement('div');
        tag.className = 'habit-tag';
        tag.innerHTML = `
            ${habit.name}
            <button type="button" aria-label="Delete habit">×</button>
        `;
        tag.querySelector('button').addEventListener('click', () => {
            AppState.removeHabit(habit.id);
            renderHabitsList();
            renderTable();
            updateProgress();
        });
        habitsList.appendChild(tag);
    });
}

// Add new habit
function addNewHabit() {
    const habitName = habitInput.value.trim();
    if (!habitName) {
        alert('Please enter a habit name');
        return;
    }
    
    const newHabit = AppState.addHabit(habitName);
    if (newHabit) {
        habitInput.value = '';
        habitInput.focus();
        renderHabitsList();
        renderTable();
    }
}

// Event listeners for habit input
addHabitBtn.addEventListener('click', addNewHabit);
habitInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addNewHabit();
    }
});

// ==================== Table Rendering ====================
// Build the tracker table
function renderTable() {
    const daysInMonth = AppState.getDaysInMonth();
    
    // Clear and rebuild header with day columns
    headerRow.innerHTML = '<th class="habit-col">Habit</th>';
    for (let day = 1; day <= daysInMonth; day++) {
        const th = document.createElement('th');
        th.textContent = day;
        headerRow.appendChild(th);
    }
    
    // Clear table body
    tableBody.innerHTML = '';
    
    // Add rows for each habit
    AppState.habits.forEach(habit => {
        const row = document.createElement('tr');
        
        // Habit name cell
        const nameCell = document.createElement('td');
        nameCell.className = 'habit-name';
        nameCell.textContent = habit.name;
        row.appendChild(nameCell);
        
        // Day checkboxes
        for (let day = 1; day <= daysInMonth; day++) {
            const cell = document.createElement('td');
            cell.className = 'checkbox-cell';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.checked = AppState.isChecked(habit.id, day);
            
            // Event listener for checkbox changes
            checkbox.addEventListener('change', () => {
                AppState.toggleDay(habit.id, day);
                updateProgress();
            });
            
            cell.appendChild(checkbox);
            row.appendChild(cell);
        }
        
        tableBody.appendChild(row);
    });
}

// ==================== Progress Tracking ====================
// Update progress stats and progress bar
function updateProgress() {
    const { completed, notDone, percentage } = AppState.getProgress();
    
    completedCount.textContent = completed;
    notDoneCount.textContent = notDone;
    progressPercent.textContent = `${percentage}%`;
    progressFill.style.width = `${percentage}%`;
}

// ==================== Action Buttons ====================
// Reset all tasks for the current month
resetMonthBtn.addEventListener('click', () => {
    if (!confirm('Are you sure you want to reset all tasks for this month? This cannot be undone.')) {
        return;
    }
    
    const daysInMonth = AppState.getDaysInMonth();
    for (let day = 1; day <= daysInMonth; day++) {
        for (const habit of AppState.habits) {
            const key = `${habit.id}-${day}`;
            delete AppState.checkedDays[key];
        }
    }
    
    AppState.save();
    renderTable();
    updateProgress();
});

// Export data as JSON file
exportDataBtn.addEventListener('click', () => {
    const data = {
        exportDate: new Date().toISOString(),
        currentMonth: `${AppState.currentMonth + 1}/${AppState.currentYear}`,
        habits: AppState.habits,
        checkedDays: AppState.checkedDays,
        progress: AppState.getProgress(),
        completeHistory: AppState.getHistoryList()
    };
    
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `habit-tracker-complete-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    // Show confirmation
    const originalText = exportDataBtn.textContent;
    exportDataBtn.textContent = 'Data Exported! ✓';
    setTimeout(() => {
        exportDataBtn.textContent = originalText;
    }, 2000);
});

// Clear all data
clearAllBtn.addEventListener('click', () => {
    if (!confirm('Are you sure you want to clear ALL data? This cannot be undone.')) {
        return;
    }
    
    if (!confirm('This will delete all habits and all tracked data. Are you absolutely sure?')) {
        return;
    }
    
    localStorage.removeItem(getUserStorageKey('habitTrackerData'));
    AppState.init();
    renderHabitsList();
    renderTable();
    updateProgress();
});

// ==================== History Management ====================
// Render history list
function renderHistoryList() {
    const historyList = document.getElementById('historyList');
    const noHistory = document.getElementById('noHistory');
    const history = AppState.getHistoryList();
    
    if (history.length === 0) {
        historyList.innerHTML = '';
        noHistory.style.display = 'block';
        return;
    }
    
    noHistory.style.display = 'none';
    historyList.innerHTML = '';
    
    history.forEach(monthData => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
        
        const monthLabel = `${monthNames[monthData.month - 1]} ${monthData.year}`;
        const lastUpdated = new Date(monthData.lastUpdated).toLocaleDateString();
        const { completed, notDone, percentage } = monthData.progress;
        
        historyItem.innerHTML = `
            <div class="history-item-month">${monthLabel}</div>
            <div class="history-item-stats">
                <div class="history-stat-item">
                    <span class="history-stat-label">Completed</span>
                    <span class="history-stat-value">${completed}</span>
                </div>
                <div class="history-stat-item">
                    <span class="history-stat-label">Not Done</span>
                    <span class="history-stat-value">${notDone}</span>
                </div>
                <div class="history-stat-item">
                    <span class="history-stat-label">Progress</span>
                    <span class="history-stat-value">${percentage}%</span>
                </div>
            </div>
            <div class="history-item-date">Last updated: ${lastUpdated}</div>
        `;
        
        historyItem.addEventListener('click', () => {
            showMonthHistoryDetail(monthData);
        });
        
        historyList.appendChild(historyItem);
    });
}

// Show detailed view of a specific month from history
function showMonthHistoryDetail(monthData) {
    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    const monthLabel = `${monthNames[monthData.month - 1]} ${monthData.year}`;
    document.getElementById('historyMonthTitle').textContent = `${monthLabel} - Details`;
    
    const { completed, notDone, percentage } = monthData.progress;
    const totalHabits = monthData.habits.length;
    
    let contentHTML = `
        <div class="month-history-summary">
            <div class="summary-stat">
                <span class="summary-stat-label">Completed Tasks</span>
                <span class="summary-stat-value">${completed}</span>
            </div>
            <div class="summary-stat">
                <span class="summary-stat-label">Not Completed</span>
                <span class="summary-stat-value">${notDone}</span>
            </div>
            <div class="summary-stat">
                <span class="summary-stat-label">Success Rate</span>
                <span class="summary-stat-value">${percentage}%</span>
            </div>
        </div>
        <h4 style="margin-top: 20px; color: #333; font-size: 1.1em;">Habit Completion Rates</h4>
        <div class="month-history-habits">
    `;
    
    // Calculate completion percentage for each habit
    monthData.habits.forEach(habit => {
        let habitCompleted = 0;
        const daysInMonth = monthData.month === 2 ? 
            (monthData.year % 4 === 0 ? 29 : 28) : 
            [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][monthData.month - 1];
        
        for (let day = 1; day <= daysInMonth; day++) {
            const key = `${habit.id}-${day}`;
            if (monthData.checkedDays[key]) {
                habitCompleted++;
            }
        }
        
        const habitPercentage = Math.round((habitCompleted / daysInMonth) * 100);
        
        contentHTML += `
            <div class="history-habit-item">
                <span class="history-habit-name">${habit.name}</span>
                <div class="history-habit-completion">
                    <div class="history-habit-bar">
                        <div class="history-habit-bar-fill" style="width: ${habitPercentage}%"></div>
                    </div>
                    <span class="history-habit-percentage">${habitPercentage}%</span>
                </div>
            </div>
        `;
    });
    
    contentHTML += '</div>';
    
    document.getElementById('monthHistoryContent').innerHTML = contentHTML;
    monthHistoryModal.classList.remove('hidden');
}

// Open history modal
viewHistoryBtn.addEventListener('click', () => {
    renderHistoryList();
    historyModal.classList.remove('hidden');
});

// Close history modal
closeHistoryBtn.addEventListener('click', () => {
    historyModal.classList.add('hidden');
});

closeMonthHistoryBtn.addEventListener('click', () => {
    monthHistoryModal.classList.add('hidden');
});

// Close modals when clicking outside
historyModal.addEventListener('click', (e) => {
    if (e.target === historyModal) {
        historyModal.classList.add('hidden');
    }
});

monthHistoryModal.addEventListener('click', (e) => {
    if (e.target === monthHistoryModal) {
        monthHistoryModal.classList.add('hidden');
    }
});

// ==================== Initialization ====================
// Initialize app on page load
document.addEventListener('DOMContentLoaded', async () => {
    // Check if user is logged in
    if (typeof AuthSystem !== 'undefined' && !AuthSystem.isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }
    
    // Display current username
    if (typeof AuthSystem !== 'undefined') {
        const currentUser = AuthSystem.getCurrentUser();
        if (currentUser) {
            document.getElementById('currentUsername').textContent = currentUser.username;
        }
    }
    
    // Setup logout button
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn && typeof AuthSystem !== 'undefined') {
        logoutBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to logout?')) {
                AuthSystem.logout();
                if (typeof CloudSync !== 'undefined') {
                    CloudSync.logout();
                }
                window.location.href = 'login.html';
            }
        });
    }
    
    // Load saved data from localStorage (and cloud if available)
    await AppState.init();
    
    // Setup auto-sync to cloud every 5 minutes
    if (typeof CloudSync !== 'undefined') {
        CloudSync.startAutoSync(() => ({
            habitTrackerData: {
                habits: AppState.habits,
                checkedDays: AppState.checkedDays,
                currentMonth: AppState.currentMonth,
                currentYear: AppState.currentYear,
                history: AppState.history
            }
        }));
    }
    
    // Render all UI elements
    updateMonthTitle();
    renderHabitsList();
    renderTable();
    updateProgress();
    
    console.log('Habit Tracker initialized successfully with cloud sync');
    
    // Auto-refresh on date change: checks every 30s and on visibility change
    let lastDateCheck = new Date().toISOString().slice(0, 10);
    function checkDateChange() {
        const todayISO = new Date().toISOString().slice(0, 10);
        if (todayISO !== lastDateCheck) {
            lastDateCheck = todayISO;
            updateMonthTitle();
            renderHabitsList();
            renderTable();
            updateProgress();
        }
    }
    setInterval(checkDateChange, 30 * 1000);
    window.addEventListener('focus', checkDateChange);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDateChange(); });
});
