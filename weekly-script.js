// Weekly dashboard: donut + editable task rows with checkboxes and persistence
(function(){
    // Get user-specific localStorage key
    function getUserStorageKey(key) {
        const currentUser = AuthSystem.getCurrentUser();
        const username = currentUser ? currentUser.username : 'guest';
        return `${username}_${key}`;
    }
    
    const STORAGE_KEY = getUserStorageKey('weeklyTasksV2');
    const ROWS_PER_DAY = 5; // default number of empty task rows per day (users can add more)
    let data = {};
    let weeklyInitialized = false;

    async function load(){
        if (weeklyInitialized) return; // Prevent loading multiple times
        weeklyInitialized = true;
        
        const currentUser = AuthSystem.getCurrentUser();
        let cloudData = null;
        
        // Try to load fresh data from cloud
        if (currentUser && typeof CloudSync !== 'undefined') {
            console.log('[WeeklyTasks] Loading data from cloud...');
            try {
                cloudData = await CloudSync.loadDataFromCloud();
                
                if (cloudData && cloudData.weeklyTasksV2) {
                    console.log('[WeeklyTasks] ✓ Cloud data loaded');
                    data = cloudData.weeklyTasksV2;
                    return;
                }
            } catch (error) {
                console.error('[WeeklyTasks] Cloud load failed:', error);
            }
        }
        
        // Fallback: Load from localStorage
        try { 
            data = JSON.parse(localStorage.getItem(getUserStorageKey('weeklyTasksV2'))) || {}; 
        } catch(e){ 
            data = {}; 
        }
    }
    function save(){ 
        localStorage.setItem(getUserStorageKey('weeklyTasksV2'), JSON.stringify(data));
        
        // Sync to cloud if available
        if (typeof CloudSync !== 'undefined' && AuthSystem.getCurrentUser()) {
            try {
                CloudSync.syncNow();
            } catch (e) {
                console.error('[WeeklyTasks] Cloud sync failed:', e);
            }
        }
    }

    function startOfWeek(d){
        const date = new Date(d);
        const day = (date.getDay() + 6) % 7; // 0 = Monday
        date.setDate(date.getDate() - day);
        date.setHours(0,0,0,0);
        return date;
    }

    function toISO(d){ return d.toISOString().slice(0,10); }
    function toIndian(d){ const D = String(d.getDate()).padStart(2,'0'); const M = String(d.getMonth()+1).padStart(2,'0'); const Y = d.getFullYear(); return `${D}-${M}-${Y}`; }

    // Ensure day entry exists
    function ensureDay(dateISO){
        if (!data[dateISO]) {
            data[dateISO] = Array.from({length: ROWS_PER_DAY}, (_,i)=>({ id: i+1, text: '', done: false }));
            return;
        }
        // ensure at least ROWS_PER_DAY entries
        const arr = data[dateISO];
        let changed = false;
        while (arr.length < ROWS_PER_DAY){
            const newId = arr.length ? (Math.max(...arr.map(x=>x.id||0)) + 1) : 1;
            arr.push({ id: newId, text: '', done: false });
            changed = true;
        }
        // If there are more entries than ROWS_PER_DAY, remove trailing empty placeholders
        // but preserve any task that has text or is checked.
        while (arr.length > ROWS_PER_DAY){
            const last = arr[arr.length-1];
            const isEmpty = !last || !last.text || String(last.text).trim() === '';
            if (isEmpty && !last.done){ arr.pop(); changed = true; }
            else break;
        }
        if (changed) { data[dateISO] = arr; save(); }
    }

    // Percentage is calculated based on non-empty tasks only (real tasks the user added/filled)
    function percentDoneFor(dateISO){
        const list = data[dateISO]||[];
        const nonEmpty = list.filter(t=>t && t.text && String(t.text).trim() !== '');
        const total = nonEmpty.length;
        if (!total) return 0;
        const done = nonEmpty.filter(t=>t.done).length;
        return Math.round((done/total)*100);
    }

    function renderDonut(percent){
        const r = 40; const c = 2*Math.PI*r; const offset = Math.round(c * (1 - percent/100));
        return `<svg width="100" height="100" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#eef2ff" stroke-width="14"></circle><circle cx="60" cy="60" r="${r}" fill="none" stroke="#4b6bff" stroke-width="14" stroke-dasharray="${c}" stroke-dashoffset="${offset}" transform="rotate(-90 60 60)"></circle><text x="60" y="66" text-anchor="middle" font-size="16" fill="#333">${percent}%</text></svg>`;
    }

    async function render(){
        await load();
        const container = document.getElementById('weekGrid'); if (!container) return;
        const start = startOfWeek(new Date());
        const todayISO = toISO(new Date());
        const end = new Date(start); end.setDate(start.getDate()+6);
        const weekRange = document.getElementById('weekRange'); if (weekRange) weekRange.textContent = `${toIndian(start)} → ${toIndian(end)}`;
        container.innerHTML = '';

        const dayNames = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];

        for (let i=0;i<7;i++){
            const day = new Date(start); day.setDate(start.getDate()+i);
            const iso = toISO(day);
            const indian = toIndian(day);
            ensureDay(iso);

            const card = document.createElement('div'); card.className = 'day-card';
            // highlight today's card
            if (iso === todayISO) card.classList.add('today');
            const header = document.createElement('div'); header.className = 'day-header'; header.innerHTML = `<div class="day-name">${dayNames[i]}</div><div class="day-date">${indian}</div>`;
            const donutWrap = document.createElement('div'); donutWrap.className = 'donut'; donutWrap.innerHTML = renderDonut(percentDoneFor(iso));

            const tasksWrap = document.createElement('div'); tasksWrap.className = 'tasks-list';
            // Build rows
            data[iso].forEach((t,idx)=>{
                const row = document.createElement('div'); row.className = 'task-row';
                const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = Boolean(t.done); cb.dataset.iso = iso; cb.dataset.idx = idx;
                const input = document.createElement('input'); input.type = 'text'; input.className = 'task-text'; input.placeholder = 'Task...'; input.value = t.text || '';
                input.dataset.iso = iso; input.dataset.idx = idx;
                input.style.flex = '1'; input.style.padding = '6px 8px'; input.style.border = '1px solid #e6e9f0'; input.style.borderRadius = '4px';

                // handlers
                cb.addEventListener('change', ()=>{
                    data[iso][idx].done = cb.checked; save(); updateDonutFor(iso, donutWrap);
                });
                // Update text in real-time (so percent uses newly-entered tasks immediately)
                input.addEventListener('input', ()=>{
                    data[iso][idx].text = input.value; save(); updateDonutFor(iso, donutWrap);
                });
                input.addEventListener('blur', ()=>{ data[iso][idx].text = input.value; save(); });
                input.addEventListener('keydown', (e)=>{ if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });

                row.appendChild(cb); row.appendChild(input);
                tasksWrap.appendChild(row);
            });

            // Add Task button
            const addBtn = document.createElement('button'); addBtn.className = 'add-task-btn'; addBtn.textContent = '+ Add Task';
            addBtn.style.marginTop = '10px'; addBtn.style.padding = '8px 10px'; addBtn.style.border = 'none'; addBtn.style.background = '#4b6bff'; addBtn.style.color = '#fff'; addBtn.style.borderRadius = '6px'; addBtn.style.cursor = 'pointer';
            addBtn.addEventListener('click', ()=>{
                // append a new empty task and re-render; focus the new input
                const newId = (data[iso].length? (Math.max(...data[iso].map(x=>x.id||0))+1) : 1);
                data[iso].push({ id: newId, text: '', done: false });
                save();
                render();
                setTimeout(()=>{
                    const sel = document.querySelector(`input.task-text[data-iso="${iso}"][data-idx="${data[iso].length-1}"]`);
                    if (sel) sel.focus();
                },150);
            });

            card.appendChild(header); card.appendChild(donutWrap); card.appendChild(tasksWrap); card.appendChild(addBtn);
            container.appendChild(card);
        }
    }

    function updateDonutFor(iso, donutWrap){
        if (!donutWrap) return; const p = percentDoneFor(iso); donutWrap.innerHTML = renderDonut(p);
    }

    document.addEventListener('DOMContentLoaded', ()=>{
        // auth username
        if (typeof AuthSystem !== 'undefined' && AuthSystem.getCurrentUser()) document.getElementById('currentUsername').textContent = AuthSystem.getCurrentUser().username;
        const logoutBtn = document.getElementById('logoutBtn'); if (logoutBtn && typeof AuthSystem !== 'undefined') logoutBtn.addEventListener('click', ()=>{ AuthSystem.logout(); window.location.href='login.html'; });

        // Refresh button: handle async render
        const refresh = document.getElementById('refreshBtn'); 
        if (refresh) {
            refresh.addEventListener('click', async ()=> {
                await render();
            });
        }
        
        // Initial render: load data from cloud or localStorage
        render().catch(error => {
            console.error('[WeeklyTasks] Render error:', error);
        });

        // Auto-refresh the week view if the date changes (checks every 30s)
        let currentWeekStartISO = toISO(startOfWeek(new Date()));
        function checkWeekUpdate(){
            const newStartISO = toISO(startOfWeek(new Date()));
            if (newStartISO !== currentWeekStartISO){ 
                currentWeekStartISO = newStartISO; 
                render().catch(e => console.error('[WeeklyTasks] Auto-refresh error:', e));
            }
        }
        setInterval(checkWeekUpdate, 30*1000);
        window.addEventListener('focus', checkWeekUpdate);
        document.addEventListener('visibilitychange', ()=>{ if (!document.hidden) checkWeekUpdate(); });
    });

})();
