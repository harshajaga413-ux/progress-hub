// ==================== Helper Functions ====================
// Get user-specific localStorage key
function getUserStorageKey(key) {
    const currentUser = AuthSystem.getCurrentUser();
    const username = currentUser ? currentUser.username : 'guest';
    return `${username}_${key}`;
}

// Nutrition tracker: calories, protein, weight
const NUT_KEY = getUserStorageKey('nutritionData');
let nutrition = { foods: [], weights: [] };
let nutritionInitialized = false;

async function loadNutrition() {
    if (nutritionInitialized) return; // Prevent loading multiple times
    nutritionInitialized = true;
    
    const currentUser = AuthSystem.getCurrentUser();
    let cloudData = null;
    
    // Try to load fresh data from cloud
    if (currentUser && typeof CloudSync !== 'undefined') {
        console.log('[NutritionTracker] Loading data from cloud...');
        try {
            cloudData = await CloudSync.loadDataFromCloud();
            
            if (cloudData && cloudData.nutritionData) {
                console.log('[NutritionTracker] ✓ Cloud data loaded');
                nutrition = cloudData.nutritionData;
                return;
            }
        } catch (error) {
            console.error('[NutritionTracker] Cloud load failed:', error);
        }
    }
    
    // Fallback: Load from localStorage
    const raw = localStorage.getItem(getUserStorageKey('nutritionData'));
    if (raw) {
        console.log('[NutritionTracker] Loading from local storage');
        try { 
            nutrition = JSON.parse(raw); 
        } catch (e) { 
            nutrition = { foods: [], weights: [] }; 
        }
    } else {
        nutrition = { foods: [], weights: [] };
        saveNutrition();
    }
    // Ensure arrays exist even if stored value was corrupted/null
    if (!Array.isArray(nutrition.foods)) nutrition.foods = [];
    if (!Array.isArray(nutrition.weights)) nutrition.weights = [];
}

function saveNutrition() { 
    localStorage.setItem(getUserStorageKey('nutritionData'), JSON.stringify(nutrition));
    
    // Sync to cloud if available
    if (typeof CloudSync !== 'undefined' && AuthSystem.getCurrentUser()) {
        try {
            CloudSync.syncNow();
        } catch (e) {
            console.error('[NutritionTracker] Cloud sync failed:', e);
        }
    }
}

function addFoodEntry(date, calories, carbs, fat, protein, fiber, notes) {
    const id = Date.now();
    const entryDate = date ? new Date(date).toISOString() : new Date().toISOString();
    nutrition.foods.push({ 
        id, 
        date: entryDate, 
        calories: Number(calories), 
        carbs: Number(carbs),
        fat: Number(fat),
        protein: Number(protein), 
        fiber: Number(fiber),
        notes: notes || '' 
    });
    saveNutrition();
}

function addWeightEntry(date, weight, notes) {
    const id = Date.now();
    const entryDate = date ? new Date(date).toISOString() : new Date().toISOString();
    nutrition.weights.push({ id, date: entryDate, weight: Number(weight), notes: notes || '' });
    saveNutrition();
}

function getEntriesForDate(dayISO) {
    // dayISO in 'YYYY-MM-DD'
    const foods = (nutrition.foods || []).filter(f => (f && f.date && f.date.slice(0,10) === dayISO));
    const totalCalories = foods.reduce((s,f)=> s + (Number(f && f.calories) || 0), 0);
    const totalCarbs = foods.reduce((s,f)=> s + (Number(f && f.carbs) || 0), 0);
    const totalFat = foods.reduce((s,f)=> s + (Number(f && f.fat) || 0), 0);
    const totalProtein = foods.reduce((s,f)=> s + (Number(f && f.protein) || 0), 0);
    const totalFiber = foods.reduce((s,f)=> s + (Number(f && f.fiber) || 0), 0);
    return { foods, totalCalories, totalCarbs, totalFat, totalProtein, totalFiber };
}

function getLatestWeight() {
    const arr = Array.isArray(nutrition.weights) ? nutrition.weights : [];
    if (!arr.length) return null;
    const sorted = [...arr].filter(w=>w && w.date).sort((a,b)=> new Date(b.date) - new Date(a.date));
    return sorted.length ? sorted[0] : null;
}

function getAverageCalories(days = 7) {
    const today = new Date();
    let sum = 0; let count=0;
    for (let i=0;i<days;i++){
        const d = new Date(); d.setDate(today.getDate()-i);
        const key = d.toISOString().slice(0,10);
        const { totalCalories } = getEntriesForDate(key);
        // Only include days that have recorded calories (ignore empty days)
        if (Number(totalCalories) > 0) {
            sum += totalCalories;
            count++;
        }
    }
    if (count === 0) return 0;
    const avg = sum / count;
    return Number.isFinite(avg) ? Math.round(avg) : 0;
}

function renderSummary() {
    const todayISO = new Date().toISOString().slice(0,10);
    const { totalCalories, totalCarbs, totalFat, totalProtein, totalFiber } = getEntriesForDate(todayISO);
    const elCal = document.getElementById('caloriesToday'); if (elCal) elCal.textContent = Number(totalCalories) || 0;
    const elCarbs = document.getElementById('carbsToday'); if (elCarbs) elCarbs.textContent = Number(totalCarbs) || 0;
    const elFat = document.getElementById('fatToday'); if (elFat) elFat.textContent = Number(totalFat) || 0;
    const elProt = document.getElementById('proteinToday'); if (elProt) elProt.textContent = Number(totalProtein) || 0;
    const elFiber = document.getElementById('fiberToday'); if (elFiber) elFiber.textContent = Number(totalFiber) || 0;
    const latest = getLatestWeight();
    const elW = document.getElementById('latestWeight'); if (elW) elW.textContent = latest && (latest.weight || latest.weight === 0) ? `${latest.weight}` : '-';
}

function renderTodayEntries() {
    const container = document.getElementById('todayEntries');
    const todayISO = new Date().toISOString().slice(0,10);
    const { foods } = getEntriesForDate(todayISO);
    if (!container) return;
    container.innerHTML = '';
    if (!foods || !foods.length) {
        container.innerHTML = '<p class="empty-state">No entries for today.</p>';
        return;
    }
    foods.forEach(f => {
        const el = document.createElement('div');
        el.className = 'entry-row';
        el.innerHTML = `<div><strong>${f.calories} kcal</strong> | ${f.carbs}g carbs | ${f.fat}g fat | ${f.protein}g protein | ${f.fiber}g fiber<br><small>${new Date(f.date).toLocaleTimeString()} ${f.notes?'- '+f.notes:''}</small></div><div><button class="btn-small" data-id="${f.id}">Delete</button></div>`;
        container.appendChild(el);
    });
    // attach delete handlers
    container.querySelectorAll('.btn-small').forEach(btn=> btn.addEventListener('click', (e)=>{
        const id = Number(e.currentTarget.dataset.id);
        nutrition.foods = (nutrition.foods || []).filter(x=>x && x.id!==id);
        saveNutrition(); renderTodayEntries(); renderSummary();
    }));
}

function renderWeightHistory(){
    const container = document.getElementById('weightHistory');
    if (!container) return;
    container.innerHTML='';
    const arr = Array.isArray(nutrition.weights) ? nutrition.weights : [];
    if (!arr.length) { container.innerHTML = '<p class="empty-state">No weight entries.</p>'; return; }
    const sorted = [...arr].filter(w=>w && w.date).sort((a,b)=> new Date(b.date)-new Date(a.date));
    sorted.forEach(w=>{
        const el = document.createElement('div');
        el.className='entry-row';
        el.innerHTML = `<div><strong>${w.weight} kg</strong><br><small>${new Date(w.date).toLocaleDateString()} ${w.notes?'- '+w.notes:''}</small></div><div><button class="btn-small" data-id="${w.id}">Delete</button></div>`;
        container.appendChild(el);
    });
    container.querySelectorAll('.btn-small').forEach(btn=> btn.addEventListener('click', (e)=>{
        const id = Number(e.currentTarget.dataset.id);
        nutrition.weights = (nutrition.weights || []).filter(x=>x && x.id!==id);
        saveNutrition(); renderWeightHistory(); renderSummary();
    }));
}

// Wiring
document.addEventListener('DOMContentLoaded', ()=>{
    // auth username display
    if (typeof AuthSystem !== 'undefined' && AuthSystem.getCurrentUser()) document.getElementById('currentUsername').textContent = AuthSystem.getCurrentUser().username;
    const logoutBtn = document.getElementById('logoutBtn'); if (logoutBtn && typeof AuthSystem !== 'undefined') logoutBtn.addEventListener('click', ()=>{AuthSystem.logout(); window.location.href='login.html';});

    // Load nutrition data asynchronously (from cloud or localStorage)
    loadNutrition().then(() => {
        // default dates to today
        document.getElementById('foodDate').value = new Date().toISOString().slice(0,10);
        document.getElementById('weightDate').value = new Date().toISOString().slice(0,10);
        renderSummary(); renderTodayEntries(); renderWeightHistory();
    }).catch(error => {
        console.error('[NutritionTracker] Load error:', error);
        nutrition = { foods: [], weights: [] };
        document.getElementById('foodDate').value = new Date().toISOString().slice(0,10);
        document.getElementById('weightDate').value = new Date().toISOString().slice(0,10);
        renderSummary(); renderTodayEntries(); renderWeightHistory();
    });
    
    // Auto-refresh on date change: checks every 30s and on visibility change
    let lastDateCheck = new Date().toISOString().slice(0, 10);
    function checkDateChange() {
        const todayISO = new Date().toISOString().slice(0, 10);
        if (todayISO !== lastDateCheck) {
            lastDateCheck = todayISO;
            document.getElementById('foodDate').value = todayISO;
            document.getElementById('weightDate').value = todayISO;
            renderSummary(); renderTodayEntries(); renderWeightHistory();
        }
    }
    setInterval(checkDateChange, 30 * 1000);
    window.addEventListener('focus', checkDateChange);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDateChange(); });

    document.getElementById('addFoodBtn').addEventListener('click', ()=>{
        const date = document.getElementById('foodDate').value;
        const calories = Number(document.getElementById('foodCalories').value) || 0;
        const carbs = Number(document.getElementById('foodCarbs').value) || 0;
        const fat = Number(document.getElementById('foodFat').value) || 0;
        const protein = Number(document.getElementById('foodProtein').value) || 0;
        const fiber = Number(document.getElementById('foodFiber').value) || 0;
        const notes = document.getElementById('foodNotes').value || '';
        if (!calories && !carbs && !fat && !protein && !fiber) { alert('Enter at least one nutrient'); return; }
        addFoodEntry(date, calories, carbs, fat, protein, fiber, notes);
        renderSummary(); renderTodayEntries();
        document.getElementById('foodCalories').value=''; 
        document.getElementById('foodCarbs').value='';
        document.getElementById('foodFat').value='';
        document.getElementById('foodProtein').value=''; 
        document.getElementById('foodFiber').value='';
        document.getElementById('foodNotes').value='';
    });

    document.getElementById('addWeightBtn').addEventListener('click', ()=>{
        const date = document.getElementById('weightDate').value;
        const weight = Number(document.getElementById('weightValue').value);
        const notes = document.getElementById('weightNotes').value || '';
        if (!weight) { alert('Enter weight'); return; }
        addWeightEntry(date,weight,notes);
        renderSummary(); renderWeightHistory();
        document.getElementById('weightValue').value=''; document.getElementById('weightNotes').value='';
    });

    document.getElementById('exportNutritionBtn').addEventListener('click', ()=>{
        const data = { exportDate: new Date().toISOString(), nutrition };
        const blob = new Blob([JSON.stringify(data,null,2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href=url; link.download=`nutrition-${new Date().toISOString().slice(0,10)}.json`; document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(url);
    });

    document.getElementById('clearNutritionBtn').addEventListener('click', ()=>{
        if (!confirm('Clear all nutrition data?')) return;
        localStorage.removeItem(NUT_KEY);
        nutritionInitialized = false; // Reset so it can reload
        loadNutrition().then(() => {
            renderSummary(); renderTodayEntries(); renderWeightHistory();
        });
    });
});
