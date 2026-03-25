/* ============================================
   TASKS.JS — Task Management Module
   ============================================ */

const TasksModule = (() => {
  let currentFilter = 'all';
  let editingId = null;

  function init() {
    renderTaskList();
    updateTaskStats();
    populateTimerTaskSelect();
  }

  function genId() {
    return 't_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
  }

  function addTask() {
    const textEl = document.getElementById('task-input');
    const priorityEl = document.getElementById('task-priority');
    const estEl = document.getElementById('task-est');

    const text = textEl.value.trim();
    if (!text) { showToast('Please enter a task description'); return; }

    const task = {
      id: genId(),
      text,
      priority: priorityEl.value,
      estimatedMins: parseInt(estEl.value) || 0,
      done: false,
      createdAt: Date.now(),
      completedAt: null
    };

    const tasks = Storage.getTodayTasks();
    tasks.push(task);
    Storage.setTodayTasks(tasks);

    textEl.value = '';
    estEl.value = '';

    renderTaskList();
    updateTaskStats();
    populateTimerTaskSelect();
    showToast('Task added ✓');
  }

  function toggleTask(id) {
    const tasks = Storage.getTodayTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    task.done = !task.done;
    task.completedAt = task.done ? Date.now() : null;
    Storage.setTodayTasks(tasks);
    renderTaskList();
    updateTaskStats();

    if (task.done) showToast('Task completed! ✅');
  }

  function deleteTask(id) {
    const el = document.querySelector(`[data-task-id="${id}"]`);
    if (el) {
      el.classList.add('item-delete');
      setTimeout(() => {
        const tasks = Storage.getTodayTasks().filter(t => t.id !== id);
        Storage.setTodayTasks(tasks);
        renderTaskList();
        updateTaskStats();
        populateTimerTaskSelect();
      }, 220);
    }
  }

  function openEditModal(id) {
    const tasks = Storage.getTodayTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    editingId = id;
    document.getElementById('edit-task-id').value = id;
    document.getElementById('edit-task-text').value = task.text;
    document.getElementById('edit-task-priority').value = task.priority;
    document.getElementById('edit-task-est').value = task.estimatedMins || '';
    document.getElementById('edit-modal').classList.remove('hidden');
  }

  function closeEditModal(event) {
    if (event && event.target !== document.getElementById('edit-modal')) return;
    document.getElementById('edit-modal').classList.add('hidden');
    editingId = null;
  }

  function saveEditTask() {
    const id = editingId;
    if (!id) return;

    const tasks = Storage.getTodayTasks();
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const newText = document.getElementById('edit-task-text').value.trim();
    if (!newText) { showToast('Task text cannot be empty'); return; }

    task.text = newText;
    task.priority = document.getElementById('edit-task-priority').value;
    task.estimatedMins = parseInt(document.getElementById('edit-task-est').value) || 0;

    Storage.setTodayTasks(tasks);
    document.getElementById('edit-modal').classList.add('hidden');
    editingId = null;

    renderTaskList();
    updateTaskStats();
    populateTimerTaskSelect();
    showToast('Task updated ✓');
  }

  function filterTasks(filter, btn) {
    currentFilter = filter;
    document.querySelectorAll('.filter-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    renderTaskList();
  }

  function getFilteredTasks() {
    const tasks = Storage.getTodayTasks();
    switch (currentFilter) {
      case 'pending': return tasks.filter(t => !t.done);
      case 'done':    return tasks.filter(t => t.done);
      case 'high':    return tasks.filter(t => t.priority === 'high');
      default:        return tasks;
    }
  }

  function renderTaskList() {
    const container = document.getElementById('task-list');
    if (!container) return;
    const tasks = getFilteredTasks();

    if (tasks.length === 0) {
      container.innerHTML = '<p class="empty-msg">No tasks match this filter.</p>';
      return;
    }

    container.innerHTML = tasks.map(task => `
      <div class="task-item ${task.done ? 'done-task' : ''}" data-task-id="${task.id}">
        <div class="task-checkbox ${task.done ? 'checked' : ''}" onclick="TasksModule.toggleTask('${task.id}')">
          ${task.done ? '✓' : ''}
        </div>
        <div class="task-info">
          <div class="task-text ${task.done ? 'done' : ''}">${escapeHtml(task.text)}</div>
          <div class="task-meta">
            ${task.estimatedMins ? `⏱ ${task.estimatedMins}m est.` : ''}
            ${task.done && task.completedAt ? ` · Done at ${formatTime12(task.completedAt)}` : ''}
          </div>
        </div>
        <span class="priority-badge p-${task.priority}">${task.priority}</span>
        <div class="task-actions">
          <button class="task-action-btn" onclick="TasksModule.openEditModal('${task.id}')" title="Edit">✏️</button>
          <button class="task-action-btn" onclick="TasksModule.deleteTask('${task.id}')" title="Delete">🗑</button>
        </div>
      </div>
    `).join('');

    // Also update home preview
    renderHomeTaskPreview();
  }

  function renderHomeTaskPreview() {
    const container = document.getElementById('home-task-list');
    if (!container) return;
    const tasks = Storage.getTodayTasks();

    if (tasks.length === 0) {
      container.innerHTML = '<p class="empty-msg">No tasks yet. Add some!</p>';
      return;
    }

    // Show up to 4 tasks on home
    const preview = tasks.slice(0, 4);
    container.innerHTML = preview.map(t => `
      <div class="task-preview-item">
        <span class="task-check">${t.done ? '✅' : '⬜'}</span>
        <span class="task-preview-text ${t.done ? 'done' : ''}">${escapeHtml(t.text)}</span>
        <span class="task-priority-dot dot-${t.priority}"></span>
      </div>
    `).join('');

    if (tasks.length > 4) {
      container.innerHTML += `<p style="font-size:0.72rem;color:var(--text-2);text-align:center;margin-top:4px">+${tasks.length - 4} more</p>`;
    }
  }

  function updateTaskStats() {
    const tasks = Storage.getTodayTasks();
    const total = tasks.length;
    const done = tasks.filter(t => t.done).length;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    // Stat card
    const statEl = document.getElementById('stat-tasks');
    if (statEl) statEl.textContent = `${done}/${total}`;

    // Progress bar on home
    const bar = document.getElementById('task-progress-bar');
    const label = document.getElementById('task-progress-label');
    if (bar) bar.style.width = pct + '%';
    if (label) label.textContent = `${pct}% complete`;

    // Ring on tasks page
    updateCompletionRing(pct);

    // Report metrics
    const mTasks = document.getElementById('m-tasks');
    if (mTasks) mTasks.textContent = `${done}/${total}`;

    return { total, done, pct };
  }

  function updateCompletionRing(pct) {
    const fill = document.getElementById('ring-fill-circle');
    const label = document.getElementById('ring-pct');
    if (!fill || !label) return;

    const circ = 2 * Math.PI * 15.9;
    const offset = circ - (pct / 100) * circ;
    fill.style.strokeDasharray = `${(pct / 100) * 100} ${100 - (pct / 100) * 100}`;
    label.textContent = pct + '%';
  }

  function populateTimerTaskSelect() {
    const sel = document.getElementById('timer-task-select');
    if (!sel) return;
    const tasks = Storage.getTodayTasks().filter(t => !t.done);
    sel.innerHTML = '<option value="">— None —</option>';
    tasks.forEach(t => {
      sel.innerHTML += `<option value="${t.id}">${escapeHtml(t.text)}</option>`;
    });
  }

  function getStats() {
    return updateTaskStats();
  }

  function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function formatTime12(ts) {
    const d = new Date(ts);
    let h = d.getHours(), m = d.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${m.toString().padStart(2,'0')} ${ampm}`;
  }

  return {
    init, addTask, toggleTask, deleteTask,
    openEditModal, closeEditModal, saveEditTask,
    filterTasks, renderTaskList, updateTaskStats,
    renderHomeTaskPreview, populateTimerTaskSelect,
    getStats
  };
})();

// Global bindings
function addTask() { TasksModule.addTask(); }
function filterTasks(f, btn) { TasksModule.filterTasks(f, btn); }
function closeEditModal(e) { TasksModule.closeEditModal(e); }
function saveEditTask() { TasksModule.saveEditTask(); }
