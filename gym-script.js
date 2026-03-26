// ==================== Helper Functions ====================
// Get user-specific localStorage key
function getUserStorageKey(key) {
    const currentUser = AuthSystem.getCurrentUser();
    const username = currentUser ? currentUser.username : 'guest';
    return `${username}_${key}`;
}

// ==================== Gym State Management ====================
// Global state for gym tracking
const GymState = {
    exercises: [],
    workouts: {}, // Format: { 'exerciseId': [{ date, weight, reps, sets, notes }, ...] }
    
    // Initialize from cloud or localStorage
    async init() {
        const currentUser = AuthSystem.getCurrentUser();
        let cloudData = null;
        
        // Try to load fresh data from cloud
        if (currentUser && typeof CloudSync !== 'undefined') {
            console.log('[GymState] Loading data from cloud...');
            cloudData = await CloudSync.loadDataFromCloud();
            
            if (cloudData && cloudData.gymTrackerData) {
                console.log('[GymState] ✓ Cloud data loaded');
                const data = cloudData.gymTrackerData;
                this.exercises = data.exercises || this.getDefaultExercises();
                this.workouts = data.workouts || {};
                this.save();
                return;
            }
        }
        
        // Fallback: Load from localStorage
        const saved = localStorage.getItem(getUserStorageKey('gymTrackerData'));
        if (saved) {
            console.log('[GymState] Loading from local storage');
            const data = JSON.parse(saved);
            this.exercises = data.exercises || this.getDefaultExercises();
            this.workouts = data.workouts || {};
        } else {
            console.log('[GymState] No data found, using defaults');
            this.exercises = this.getDefaultExercises();
            this.workouts = {};
            this.save();
        }
    },
    
    // Default exercises for new users
    getDefaultExercises() {
        return [
            // Chest
            { id: 1, name: 'Bench Press', category: 'Chest' },
            { id: 2, name: 'Dumbbell Press', category: 'Chest' },
            { id: 3, name: 'Incline Press', category: 'Chest' },
            
            // Back
            { id: 4, name: 'Barbell Rows', category: 'Back' },
            { id: 5, name: 'Pull-ups', category: 'Back' },
            { id: 6, name: 'Lat Pulldowns', category: 'Back' },
            
            // Legs
            { id: 7, name: 'Squats', category: 'Legs' },
            { id: 8, name: 'Deadlifts', category: 'Legs' },
            { id: 9, name: 'Leg Press', category: 'Legs' },
            
            // Biceps
            { id: 10, name: 'Barbell Curls', category: 'Biceps' },
            { id: 11, name: 'Dumbbell Curls', category: 'Biceps' },
            { id: 12, name: 'Cable Curls', category: 'Biceps' },
            
            // Triceps
            { id: 13, name: 'Tricep Dips', category: 'Triceps' },
            { id: 14, name: 'Tricep Pushdowns', category: 'Triceps' },
            { id: 15, name: 'Overhead Press', category: 'Triceps' },
            
            // Shoulders
            { id: 16, name: 'Shoulder Press', category: 'Shoulders' },
            { id: 17, name: 'Lateral Raises', category: 'Shoulders' },
            { id: 18, name: 'Shrugs', category: 'Shoulders' }
        ];
    },
    
    // Save all data to localStorage
    save() {
        const data = {
            exercises: this.exercises,
            workouts: this.workouts
        };
        localStorage.setItem(getUserStorageKey('gymTrackerData'), JSON.stringify(data));
    },
    
    // Add new exercise
    addExercise(name) {
        if (!name.trim()) return false;
        
        // Extract category if provided (format: "Exercise Name - Category")
        let exerciseName = name.trim();
        let category = 'Other';
        
        if (name.includes('-')) {
            const parts = name.split('-');
            exerciseName = parts[0].trim();
            category = parts[1].trim();
        }
        
        const newExercise = {
            id: Date.now(),
            name: exerciseName,
            category: category
        };
        this.exercises.push(newExercise);
        this.workouts[newExercise.id] = [];
        this.save();
        return newExercise;
    },
    
    // Remove exercise
    removeExercise(exerciseId) {
        this.exercises = this.exercises.filter(e => e.id !== exerciseId);
        delete this.workouts[exerciseId];
        this.save();
    },
    
    // Log a workout
    logWorkout(exerciseId, weight, reps, sets, notes, date = null) {
        if (!this.workouts[exerciseId]) {
            this.workouts[exerciseId] = [];
        }
        
        const workoutDate = date ? new Date(date) : new Date();
        const dayOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][workoutDate.getDay()];
        
        const workout = {
            date: workoutDate.toISOString(),
            dayOfWeek: dayOfWeek,
            dayIndex: workoutDate.getDay(),
            weight: parseFloat(weight),
            reps: parseInt(reps),
            sets: parseInt(sets),
            notes: notes.trim()
        };
        
        this.workouts[exerciseId].push(workout);
        this.save();
        return workout;
    },
    
    // Get PR for an exercise
    getPR(exerciseId) {
        if (!this.workouts[exerciseId] || this.workouts[exerciseId].length === 0) {
            return null;
        }
        
        // PR is the highest weight lifted
        return this.workouts[exerciseId].reduce((max, workout) => {
            return workout.weight > max.weight ? workout : max;
        });
    },
    
    // Get all workouts for an exercise
    getExerciseWorkouts(exerciseId) {
        return this.workouts[exerciseId] ? [...this.workouts[exerciseId]].reverse() : [];
    },
    
    // Get total workouts count
    getTotalWorkouts() {
        return Object.values(this.workouts).reduce((sum, workouts) => sum + workouts.length, 0);
    },
    
    // Get total PRs (exercises with workouts)
    getTotalPRs() {
        return Object.keys(this.workouts).filter(id => this.workouts[id].length > 0).length;
    },
    
    // Get workouts by day of week
    getWorkoutsByDay() {
        const dayStats = {
            0: { name: 'Sunday', count: 0 },
            1: { name: 'Monday', count: 0 },
            2: { name: 'Tuesday', count: 0 },
            3: { name: 'Wednesday', count: 0 },
            4: { name: 'Thursday', count: 0 },
            5: { name: 'Friday', count: 0 },
            6: { name: 'Saturday', count: 0 }
        };
        
        Object.values(this.workouts).forEach(workouts => {
            workouts.forEach(workout => {
                if (workout.dayIndex !== undefined) {
                    dayStats[workout.dayIndex].count++;
                }
            });
        });
        
        return dayStats;
    },
    
    // Get most active day
    getMostActiveDay() {
        const dayStats = this.getWorkoutsByDay();
        let maxDay = null;
        let maxCount = 0;
        
        Object.values(dayStats).forEach(day => {
            if (day.count > maxCount) {
                maxCount = day.count;
                maxDay = day.name;
            }
        });
        
        return maxDay || '-';
    }
};

// ==================== DOM Elements ====================
const totalExercises = document.getElementById('totalExercises');
const totalWorkouts = document.getElementById('totalWorkouts');
const totalPRs = document.getElementById('totalPRs');
const mostActiveDay = document.getElementById('mostActiveDay');
const categoryBoxes = document.getElementById('categoryBoxes');
const exercisesDetailSection = document.getElementById('exercisesDetailSection');
const exercisesListDetail = document.getElementById('exercisesListDetail');
const categoryDetailTitle = document.getElementById('categoryDetailTitle');
const backBtn = document.getElementById('backBtn');

let currentCategory = null;
const exerciseInput = document.getElementById('exerciseName');
const addExerciseBtn = document.getElementById('addExerciseBtn');
const exercisesContainer = document.getElementById('exercisesContainer');
const logWorkoutModal = document.getElementById('logWorkoutModal');
const closeWorkoutModal = document.getElementById('closeWorkoutModal');
const exerciseHistoryModal = document.getElementById('exerciseHistoryModal');
const closeHistoryModal = document.getElementById('closeHistoryModal');
const workoutForm = document.getElementById('workoutForm');
const exportGymDataBtn = document.getElementById('exportGymDataBtn');
const clearGymDataBtn = document.getElementById('clearGymDataBtn');

let currentExerciseId = null;

// ==================== Add Exercise ==================== 
function addNewExercise() {
    const exerciseName = exerciseInput.value.trim();
    if (!exerciseName) {
        alert('Please enter an exercise name');
        return;
    }
    
    const newExercise = GymState.addExercise(exerciseName);
    if (newExercise) {
        exerciseInput.value = '';
        exerciseInput.focus();
        renderExercises();
        updateStats();
    }
}

addExerciseBtn.addEventListener('click', addNewExercise);
exerciseInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addNewExercise();
});

// ==================== Render Exercises ==================== 
function renderExercises() {
    // Always show the 7 main categories (and include any additional categories found)
    const fixedCategories = ['Biceps','Triceps','Shoulders','Back','Legs','Chest','Core'];

    // discover any other custom categories (include 'Other' only if present)
    const uniqueAll = [...new Set(GymState.exercises.map(e => e.category || 'Other'))].filter(c => c && c.length);
    const hasOther = uniqueAll.includes('Other');
    const unique = uniqueAll.filter(c => c !== 'Other');
    const extraCategories = unique.filter(c => !fixedCategories.includes(c));

    // final ordered list: fixed categories first, then 'Other' if present, then extras
    const categories = [...fixedCategories];
    if (hasOther) categories.push('Other');
    categories.push(...extraCategories);

    categoryBoxes.innerHTML = '';

    // If there are literally no exercises at all, still render the fixed categories with zero counts
    if (!categories.length) {
        categoryBoxes.innerHTML = '<p class="empty-state">No exercises yet. Add one to get started!</p>';
        return;
    }

    // Create category boxes
    categories.forEach(category => {
        const categoryExercises = GymState.exercises.filter(e => (e.category || 'Other') === category);
        const totalWorkouts = categoryExercises.reduce((sum, ex) => sum + GymState.getExerciseWorkouts(ex.id).length, 0);

        const box = document.createElement('div');
        box.className = 'category-box';
        // Navigate to a separate category page for this muscle group
        box.onclick = () => {
            window.location.href = `category.html?category=${encodeURIComponent(category)}`;
        };

        const extraControl = '';

        box.innerHTML = `
            <div class="category-icon">
                ${getCategoryIcon(category)}
            </div>
            <div class="category-info">
                <h3 class="category-name">${category}</h3>
                <p class="category-stats">
                    <span>${categoryExercises.length} exercises</span>
                    <span>•</span>
                    <span>${totalWorkouts} workouts</span>
                </p>
                ${extraControl}
            </div>
            <div class="category-arrow">→</div>
        `;

        categoryBoxes.appendChild(box);
    });
}

// Clear all workouts for exercises in the 'Other' category
function clearOtherWorkouts(silent = false) {
    const otherExercises = GymState.exercises.filter(e => (e.category || 'Other') === 'Other');
    let found = false;
    otherExercises.forEach(ex => {
        if (GymState.workouts[ex.id] && GymState.workouts[ex.id].length) {
            GymState.workouts[ex.id] = [];
            found = true;
        }
    });
    if (found) {
        GymState.save();
        if (!silent) {
            alert('All workouts for "Other" exercises have been cleared.');
        }
    }
}

// Remove all exercises categorized as 'Other' (and their workouts)
function removeOtherExercises(silent = false) {
    const beforeCount = GymState.exercises.length;
    // Keep only those not in 'Other'
    GymState.exercises = GymState.exercises.filter(e => (e.category || 'Other') !== 'Other');
    // Remove any workouts keyed by removed exercise ids
    Object.keys(GymState.workouts).forEach(key => {
        const exId = parseInt(key, 10);
        const stillExists = GymState.exercises.some(e => e.id === exId);
        if (!stillExists) delete GymState.workouts[exId];
    });
    const afterCount = GymState.exercises.length;
    if (afterCount !== beforeCount) {
        GymState.save();
        if (!silent) alert('All exercises (and their workouts) in "Other" have been removed.');
    }
}

// Get category icon emoji
function getCategoryIcon(category) {
    const icons = {
        'Chest': '💪',
        'Back': '👤',
        'Legs': '🦵',
        'Biceps': '💪',
        'Triceps': '🦾',
        'Shoulders': '🏋️',
        'Core': '🔥',
        'Other': '⚙️'
    };
    return icons[category] || '🏋️';
}

// Show category detail view
function showCategoryDetail(category) {
    currentCategory = category;
    const categoryExercises = GymState.exercises.filter(e => (e.category || 'Other') === category);
    
    categoryDetailTitle.textContent = `${getCategoryIcon(category)} ${category} Exercises`;
    exercisesListDetail.innerHTML = '';
    
    // Create exercise cards
    categoryExercises.forEach(exercise => {
        const pr = GymState.getPR(exercise.id);
        const workoutCount = GymState.getExerciseWorkouts(exercise.id).length;
        
        const card = document.createElement('div');
        card.className = 'exercise-card-detail';
        
        card.innerHTML = `
            <div class="exercise-header-detail">
                <h4 class="exercise-title-detail">${exercise.name}</h4>
                <button class="exercise-delete-btn" onclick="deleteExercise(${exercise.id})">Delete</button>
            </div>
            
            ${pr ? `
                <div class="pr-box-detail">
                    <div class="pr-label">Personal Record</div>
                    <div class="pr-value">${pr.weight} kg</div>
                    <div style="font-size: 0.85em; margin-top: 5px;">
                        ${pr.reps} reps × ${pr.sets} sets
                    </div>
                </div>
            ` : `
                <div class="pr-box-detail" style="opacity: 0.5;">
                    <div class="pr-label">Personal Record</div>
                    <div class="pr-value">-</div>
                    <div style="font-size: 0.85em; margin-top: 5px;">No workouts yet</div>
                </div>
            `}
            
            <div style="margin-bottom: 15px; font-size: 0.9em; color: #666;">
                Workouts logged: <strong>${workoutCount}</strong>
            </div>
            
            <div class="exercise-actions">
                <button class="btn-log" onclick="openLogWorkout(${exercise.id}, '${exercise.name}')">
                    📝 Log Workout
                </button>
                <button class="btn-history" onclick="openExerciseHistory(${exercise.id}, '${exercise.name}')">
                    📊 History
                </button>
            </div>
        `;
        
        exercisesListDetail.appendChild(card);
    });
    
    // Hide category boxes and show detail section
    categoryBoxes.parentElement.style.display = 'none';
    exercisesDetailSection.classList.remove('hidden');
}

// Back to categories view function
function backToCategories() {
    exercisesDetailSection.classList.add('hidden');
    categoryBoxes.parentElement.style.display = 'block';
    currentCategory = null;
    renderExercises();
}

// Back button handler
backBtn.addEventListener('click', () => {
    backToCategories();
});

// ==================== Log Workout Functions ==================== 
function openLogWorkout(exerciseId, exerciseName) {
    currentExerciseId = exerciseId;
    document.getElementById('exerciseModalTitle').textContent = `Log Workout - ${exerciseName}`;
    
    // Set date input to today by default
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('workoutDate').value = today;
    
    document.getElementById('weight').value = '';
    document.getElementById('reps').value = '';
    document.getElementById('sets').value = '';
    document.getElementById('notes').value = '';
    logWorkoutModal.classList.remove('hidden');
}

closeWorkoutModal.addEventListener('click', () => {
    logWorkoutModal.classList.add('hidden');
});

logWorkoutModal.addEventListener('click', (e) => {
    if (e.target === logWorkoutModal) {
        logWorkoutModal.classList.add('hidden');
    }
});

workoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const workoutDate = document.getElementById('workoutDate').value;
    const weight = document.getElementById('weight').value;
    const reps = document.getElementById('reps').value;
    const sets = document.getElementById('sets').value;
    const notes = document.getElementById('notes').value;
    
    GymState.logWorkout(currentExerciseId, weight, reps, sets, notes, workoutDate);
    
    logWorkoutModal.classList.add('hidden');
    renderExercises();
    updateStats();
});

// ==================== Exercise History Functions ==================== 
function openExerciseHistory(exerciseId, exerciseName) {
    const exercise = GymState.exercises.find(e => e.id === exerciseId);
    const workouts = GymState.getExerciseWorkouts(exerciseId);
    
    document.getElementById('historyTitle').textContent = `${exerciseName} - Workout History`;
    
    let content = '';
    
    if (workouts.length === 0) {
        content = '<p class="empty-state">No workouts logged yet for this exercise.</p>';
    } else {
        content = '<div class="workout-history">';
        
        workouts.forEach((workout, index) => {
            const date = new Date(workout.date).toLocaleDateString();
            const isPR = GymState.getPR(exerciseId) === workout;
            const dayOfWeek = workout.dayOfWeek || 'Unknown';
            
            content += `
                <div class="workout-entry">
                    <div class="workout-date">${date} <span class="day-badge">${dayOfWeek}</span></div>
                    <div class="workout-details">
                        <div class="workout-detail">
                            <span class="workout-detail-label">Weight</span>
                            <span class="workout-detail-value">${workout.weight} kg</span>
                        </div>
                        <div class="workout-detail">
                            <span class="workout-detail-label">Reps</span>
                            <span class="workout-detail-value">${workout.reps}</span>
                        </div>
                        <div class="workout-detail">
                            <span class="workout-detail-label">Sets</span>
                            <span class="workout-detail-value">${workout.sets}</span>
                        </div>
                    </div>
                    ${workout.notes ? `<div class="workout-notes">Note: ${workout.notes}</div>` : ''}
                    ${isPR ? '<span class="pr-badge">🏆 PERSONAL RECORD</span>' : ''}
                </div>
            `;
        });
        
        content += '</div>';
    }
    
    document.getElementById('exerciseHistoryContent').innerHTML = content;
    exerciseHistoryModal.classList.remove('hidden');
}

closeHistoryModal.addEventListener('click', () => {
    exerciseHistoryModal.classList.add('hidden');
});

exerciseHistoryModal.addEventListener('click', (e) => {
    if (e.target === exerciseHistoryModal) {
        exerciseHistoryModal.classList.add('hidden');
    }
});

// ==================== Delete Exercise ==================== 
function deleteExercise(exerciseId) {
    if (confirm('Are you sure you want to delete this exercise and all its workouts?')) {
        GymState.removeExercise(exerciseId);
        renderExercises();
        updateStats();
    }
}

// ==================== Update Stats ==================== 
function updateStats() {
    totalExercises.textContent = GymState.exercises.length;
    totalWorkouts.textContent = GymState.getTotalWorkouts();
    totalPRs.textContent = GymState.getTotalPRs();
    mostActiveDay.textContent = GymState.getMostActiveDay();
    
    // Update weekly activity chart
    updateWeeklyChart();
}

// Update weekly activity chart
function updateWeeklyChart() {
    const dayStats = GymState.getWorkoutsByDay();
    const maxWorkouts = Math.max(...Object.values(dayStats).map(d => d.count), 1);
    
    const dayMap = {
        1: 'Mon', 2: 'Tue', 3: 'Wed', 4: 'Thu', 5: 'Fri', 6: 'Sat', 0: 'Sun'
    };
    
    Object.entries(dayMap).forEach(([dayIndex, dayShort]) => {
        const count = dayStats[dayIndex].count;
        const percentage = (count / maxWorkouts) * 100;
        
        const barElement = document.getElementById(`bar${dayShort}`);
        const countElement = document.getElementById(`count${dayShort}`);
        
        if (barElement) {
            barElement.style.height = `${percentage}%`;
        }
        if (countElement) {
            countElement.textContent = count;
        }
    });
}

// ==================== Export & Clear ==================== 
exportGymDataBtn.addEventListener('click', () => {
    const data = {
        exportDate: new Date().toISOString(),
        exercises: GymState.exercises,
        workouts: GymState.workouts,
        stats: {
            totalExercises: GymState.exercises.length,
            totalWorkouts: GymState.getTotalWorkouts(),
            totalPRs: GymState.getTotalPRs()
        }
    };
    
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gym-progress-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    const originalText = exportGymDataBtn.textContent;
    exportGymDataBtn.textContent = 'Exported! ✓';
    setTimeout(() => {
        exportGymDataBtn.textContent = originalText;
    }, 2000);
});

clearGymDataBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear all gym data?')) {
        if (confirm('This will delete all exercises and workouts. Are you absolutely sure?')) {
            localStorage.removeItem('gymTrackerData');
            GymState.init();
            renderExercises();
            updateStats();
        }
    }
});

// ==================== Initialization ==================== 
document.addEventListener('DOMContentLoaded', () => {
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
                window.location.href = 'login.html';
            }
        });
    }
    
    // Initialize GymState asynchronously (loads from cloud or localStorage)
    GymState.init().then(() => {
        // Remove any workouts that were logged under the 'Other' category (per user request)
        clearOtherWorkouts(true);
        // Additionally remove all exercises categorized as 'Other' so the category shows empty
        removeOtherExercises(true);
        renderExercises();
        updateStats();
        console.log('Gym Tracker initialized successfully');
    }).catch(error => {
        console.error('[GymState] Initialization error:', error);
        // Try to load from localStorage as fallback
        const saved = localStorage.getItem(getUserStorageKey('gymTrackerData'));
        if (saved) {
            const data = JSON.parse(saved);
            GymState.exercises = data.exercises || GymState.getDefaultExercises();
            GymState.workouts = data.workouts || {};
        } else {
            GymState.exercises = GymState.getDefaultExercises();
            GymState.workouts = {};
        }
        clearOtherWorkouts(true);
        removeOtherExercises(true);
        renderExercises();
        updateStats();
    });
    
    // Auto-refresh on date change: checks every 30s and on visibility change
    let lastDateCheck = new Date().toISOString().slice(0, 10);
    function checkDateChange() {
        const todayISO = new Date().toISOString().slice(0, 10);
        if (todayISO !== lastDateCheck) {
            lastDateCheck = todayISO;
            renderExercises();
            updateStats();
        }
    }
    setInterval(checkDateChange, 30 * 1000);
    window.addEventListener('focus', checkDateChange);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDateChange(); });
});
