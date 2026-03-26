// Category page script - reads gym data from localStorage and renders exercises for a given category

// Get user-specific localStorage key
function getUserStorageKey(key) {
    const currentUser = AuthSystem.getCurrentUser();
    const username = currentUser ? currentUser.username : 'guest';
    return `${username}_${key}`;
}

const CATEGORY_KEY = getUserStorageKey('gymTrackerData');
let categoryName = null;
let gymData = { exercises: [], workouts: {} };
let currentExerciseId = null;

function loadData() {
    const raw = localStorage.getItem(getUserStorageKey('gymTrackerData'));
    if (raw) {
        try {
            gymData = JSON.parse(raw);
        } catch (e) {
            console.error('Failed to parse gym data', e);
            gymData = { exercises: [], workouts: {} };
        }
    } else {
        // no data - use defaults (light copy from gym-script.js defaults)
        gymData = { exercises: [
            { id: 1, name: 'Bench Press', category: 'Chest' },
            { id: 2, name: 'Dumbbell Press', category: 'Chest' },
            { id: 3, name: 'Incline Press', category: 'Chest' },
            { id: 4, name: 'Barbell Rows', category: 'Back' },
            { id: 5, name: 'Pull-ups', category: 'Back' },
            { id: 6, name: 'Lat Pulldowns', category: 'Back' },
            { id: 7, name: 'Squats', category: 'Legs' },
            { id: 8, name: 'Deadlifts', category: 'Legs' },
            { id: 9, name: 'Leg Press', category: 'Legs' },
            { id: 10, name: 'Barbell Curls', category: 'Biceps' },
            { id: 11, name: 'Dumbbell Curls', category: 'Biceps' },
            { id: 12, name: 'Cable Curls', category: 'Biceps' },
            { id: 13, name: 'Tricep Dips', category: 'Triceps' },
            { id: 14, name: 'Tricep Pushdowns', category: 'Triceps' },
            { id: 15, name: 'Overhead Press', category: 'Triceps' },
            { id: 16, name: 'Shoulder Press', category: 'Shoulders' },
            { id: 17, name: 'Lateral Raises', category: 'Shoulders' },
            { id: 18, name: 'Face Pulls', category: 'Shoulders' },
            { id: 19, name: 'Crunches', category: 'Core' },
            { id: 20, name: 'Planks', category: 'Core' },
            { id: 21, name: 'Leg Raises', category: 'Core' }
        ], workouts: {} };
        saveData();
    }
}

function saveData() {
    localStorage.setItem(getUserStorageKey('gymTrackerData'), JSON.stringify(gymData));
}

function getQueryParam(name) {
    const params = new URLSearchParams(window.location.search);
    return params.get(name);
}

function getExercisesByCategory(cat) {
    return gymData.exercises.filter(e => (e.category || 'Other') === cat);
}

function getExerciseWorkouts(exId) {
    return (gymData.workouts && gymData.workouts[exId]) ? gymData.workouts[exId] : [];
}

function getPR(exId) {
    const workouts = getExerciseWorkouts(exId);
    if (!workouts.length) return null;
    // Each workout may have a `sets` array [{weight,reps},...]
    // Find the single set across all workouts with the highest weight
    let best = null;
    workouts.forEach(w => {
        const sets = w.sets || [];
        sets.forEach((s, idx) => {
            if (s && typeof s.weight === 'number') {
                if (!best || s.weight > best.weight) {
                    best = { weight: s.weight, reps: s.reps || 0, setIndex: idx + 1, date: w.date, totalSets: sets.length };
                }
            }
        });
    });
    return best;
}

function renderExercises() {
    const list = document.getElementById('exercisesList');
    list.innerHTML = '';
    const exercises = getExercisesByCategory(categoryName);
    if (!exercises || !exercises.length) {
        list.innerHTML = '<p class="empty-state">No exercises found for this category.</p>';
        return;
    }

    exercises.forEach(exercise => {
        const pr = getPR(exercise.id);
        const workoutCount = getExerciseWorkouts(exercise.id).length;

        const card = document.createElement('div');
        card.className = 'exercise-card-detail';
        card.innerHTML = `
            <div class="exercise-header-detail">
                <h4 class="exercise-title-detail">${exercise.name}</h4>
                <button class="exercise-delete-btn" data-id="${exercise.id}">Delete</button>
            </div>
            ${pr ? `
            <div class="pr-box-detail">
                <div class="pr-label">Personal Record</div>
                <div class="pr-value">${pr.weight} kg</div>
                <div style="font-size:0.85em; margin-top:5px;">${pr.reps} reps × ${pr.sets} sets</div>
            </div>
            ` : `
            <div class="pr-box-detail" style="opacity:0.6;">
                <div class="pr-label">Personal Record</div>
                <div class="pr-value">-</div>
                <div style="font-size:0.85em; margin-top:5px;">No workouts yet</div>
            </div>
            `}
            <div style="margin-bottom:15px; font-size:0.9em; color:#666;">Workouts logged: <strong>${workoutCount}</strong></div>
            <div class="exercise-actions">
                <button class="btn-log" data-id="${exercise.id}" data-name="${exercise.name}">📝 Log Workout</button>
                <button class="btn-history" data-id="${exercise.id}" data-name="${exercise.name}">📊 History</button>
            </div>
        `;
        list.appendChild(card);
    });

    // attach event listeners
    document.querySelectorAll('.btn-log').forEach(btn => btn.addEventListener('click', (e) => {
        const id = parseInt(e.currentTarget.dataset.id, 10);
        const name = e.currentTarget.dataset.name;
        openLogWorkout(id, name);
    }));

    document.querySelectorAll('.btn-history').forEach(btn => btn.addEventListener('click', (e) => {
        const id = parseInt(e.currentTarget.dataset.id, 10);
        const name = e.currentTarget.dataset.name;
        openExerciseHistory(id, name);
    }));

    document.querySelectorAll('.exercise-delete-btn').forEach(btn => btn.addEventListener('click', (e) => {
        const id = parseInt(e.currentTarget.dataset.id, 10);
        if (confirm('Delete exercise and all its workouts? This cannot be undone.')) {
            deleteExercise(id);
            renderExercises();
        }
    }));
}

function deleteExercise(id) {
    gymData.exercises = gymData.exercises.filter(e => e.id !== id);
    if (gymData.workouts && gymData.workouts[id]) delete gymData.workouts[id];
    saveData();
}

// Modal helpers
function showModal(modalEl) { modalEl.classList.remove('hidden'); }
function hideModal(modalEl) { modalEl.classList.add('hidden'); }

function openLogWorkout(exerciseId, exerciseName) {
    currentExerciseId = exerciseId;
    document.getElementById('exerciseModalTitle').textContent = `Log Workout - ${exerciseName}`;
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('workoutDate').value = today;
    document.getElementById('notes').value = '';

    // Reset sets container to 3 empty rows by default
    const setsContainer = document.getElementById('setsContainer');
    setsContainer.innerHTML = '';
    for (let i = 1; i <= 3; i++) addSetRow(i);
    updateRemoveButtons();
    showModal(document.getElementById('logWorkoutModal'));
}

function openExerciseHistory(exerciseId, exerciseName) {
    const hist = getExerciseWorkouts(exerciseId);
    const body = document.getElementById('historyBody');
    document.getElementById('historyModalTitle').textContent = `History - ${exerciseName}`;
    body.innerHTML = '';
    if (!hist.length) {
        body.innerHTML = '<p class="empty-state">No workouts logged yet.</p>';
    } else {
        const list = document.createElement('div');
        hist.slice().reverse().forEach(w => {
            const item = document.createElement('div');
            item.style.borderBottom = '1px solid #e0e0e0';
            item.style.padding = '8px 0';
            // Render sets list
            let setsHtml = '';
            const sets = w.sets || [];
            sets.forEach((s, idx) => {
                setsHtml += `<div>Set ${idx+1}: ${s.weight || 0} kg × ${s.reps || 0} reps</div>`;
            });
            item.innerHTML = `<strong>${w.date}</strong><br>${setsHtml}<div style="margin-top:6px;">${w.notes || ''}</div>`;
            list.appendChild(item);
        });
        body.appendChild(list);
    }
    showModal(document.getElementById('historyModal'));
}

function saveWorkoutFromModal() {
    const date = document.getElementById('workoutDate').value;
    const notes = document.getElementById('notes').value || '';
    if (!currentExerciseId) return;

    // Collect all set rows
    const sets = [];
    document.querySelectorAll('#setsContainer .set-row').forEach(row => {
        const weightEl = row.querySelector('.set-weight');
        const repsEl = row.querySelector('.set-reps');
        const weight = parseFloat(weightEl.value) || 0;
        const reps = parseInt(repsEl.value, 10) || 0;
        // Only include sets with at least one value
        if (weight > 0 || reps > 0) sets.push({ weight, reps });
    });

    if (!sets.length) {
        alert('Please enter at least one set (weight or reps).');
        return;
    }

    // normalize date and include day index/name for weekly stats
    const workoutDateObj = date ? new Date(date) : new Date();
    const isoDate = workoutDateObj.toISOString();
    const dayIndex = workoutDateObj.getDay();
    const dayOfWeek = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][dayIndex];

    const entry = { date: isoDate, sets, notes, dayIndex, dayOfWeek };
    if (!gymData.workouts[currentExerciseId]) gymData.workouts[currentExerciseId] = [];
    gymData.workouts[currentExerciseId].push(entry);
    saveData();
    hideModal(document.getElementById('logWorkoutModal'));
    renderExercises();
}

// Helper to add a set row dynamically
function addSetRow(index, weight = '', reps = '') {
    const setsContainer = document.getElementById('setsContainer');
    const row = document.createElement('div');
    row.className = 'set-row';
    row.dataset.index = index;
    row.innerHTML = `
        <div class="set-label">Set ${index}</div>
        <input type="number" class="gym-input set-weight" placeholder="Weight (kg)" data-index="${index}" min="0" value="${weight}">
        <input type="number" class="gym-input set-reps" placeholder="Reps" data-index="${index}" min="0" value="${reps}">
        <button type="button" class="btn-small remove-set" title="Remove set">−</button>
    `;
    setsContainer.appendChild(row);
    // attach remove handler for the new button
    row.querySelector('.remove-set').addEventListener('click', () => {
        row.remove();
        updateSetLabels();
        updateRemoveButtons();
    });
}

function updateSetLabels() {
    let i = 1;
    document.querySelectorAll('#setsContainer .set-row').forEach(row => {
        row.dataset.index = i;
        const label = row.querySelector('.set-label');
        if (label) label.textContent = `Set ${i}`;
        i++;
    });
}

function updateRemoveButtons() {
    const rows = document.querySelectorAll('#setsContainer .set-row');
    if (rows.length <= 1) {
        rows.forEach(r => { const btn = r.querySelector('.remove-set'); if (btn) btn.style.display = 'none'; });
    } else {
        rows.forEach(r => { const btn = r.querySelector('.remove-set'); if (btn) btn.style.display = 'inline-block'; });
    }
}

// attach add set button
document.addEventListener('click', (e) => {
    if (e.target && e.target.id === 'addSetBtn') {
        const currentCount = document.querySelectorAll('#setsContainer .set-row').length;
        addSetRow(currentCount + 1);
        updateRemoveButtons();
    }
});

// Wiring up modal buttons
function attachModalHandlers() {
    document.getElementById('closeWorkoutModal').addEventListener('click', () => hideModal(document.getElementById('logWorkoutModal')));
    document.getElementById('saveWorkoutBtn').addEventListener('click', saveWorkoutFromModal);
    document.getElementById('closeHistoryModal').addEventListener('click', () => hideModal(document.getElementById('historyModal')));
}

// Page init
document.addEventListener('DOMContentLoaded', () => {
    categoryName = getQueryParam('category') || 'Other';
    document.getElementById('categoryTitle').textContent = `${categoryName} Exercises`;
    loadData();
    attachModalHandlers();
    renderExercises();

    // show username if AuthSystem exists
    if (typeof AuthSystem !== 'undefined' && AuthSystem.getCurrentUser()) {
        document.getElementById('currentUsername').textContent = AuthSystem.getCurrentUser().username;
    }

    // logout wiring
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => { AuthSystem.logout(); window.location.href = 'login.html'; });

    // Auto-refresh on date change: checks every 30s and on visibility change
    let lastDateCheck = new Date().toISOString().slice(0, 10);
    function checkDateChange() {
        const todayISO = new Date().toISOString().slice(0, 10);
        if (todayISO !== lastDateCheck) {
            lastDateCheck = todayISO;
            loadData();
            renderExercises();
        }
    }
    setInterval(checkDateChange, 30 * 1000);
    window.addEventListener('focus', checkDateChange);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDateChange(); });
});
