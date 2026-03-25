/* ============================================
   APP.JS — Main Application Controller
   ============================================ */

(function () {
  'use strict';

  // ===== NAVIGATION =====
  let currentPage = 'home';

  window.navigate = function (page) {
    if (page === currentPage) return;

    // Hide current
    const oldPage = document.getElementById('page-' + currentPage);
    const oldNav = document.getElementById('nav-' + currentPage);
    if (oldPage) oldPage.classList.remove('active');
    if (oldNav) oldNav.classList.remove('active');

    // Show new
    currentPage = page;
    const newPage = document.getElementById('page-' + page);
    const newNav = document.getElementById('nav-' + page);
    if (newPage) {
      newPage.classList.add('active');
      newPage.classList.add('page-transition');
      setTimeout(() => newPage.classList.remove('page-transition'), 300);
    }
    if (newNav) newNav.classList.add('active');

    // Page-specific on-enter
    onPageEnter(page);
  };

  function onPageEnter(page) {
    switch (page) {
      case 'home':
        SleepModule.init();
        TasksModule.renderHomeTaskPreview();
        TasksModule.updateTaskStats();
        TimerModule.updateHomeFocusTime();
        updateHeaderScore();
        break;
      case 'tasks':
        TasksModule.renderTaskList();
        TasksModule.updateTaskStats();
        break;
      case 'focus':
        TimerModule.renderSessions();
        TimerModule.updateTotalFocusBadge();
        TasksModule.populateTimerTaskSelect();
        break;
      case 'report':
        ReportModule.updateAllMetrics();
        ReportModule.loadReflection && (() => {
          const r = Storage.getReflection();
          if (r) {
            const cEl = document.getElementById('reflection-completed');
            const aEl = document.getElementById('reflection-avoided');
            if (cEl) cEl.value = r.completed || '';
            if (aEl) aEl.value = r.avoided || '';
          }
        })();
        ReportModule.renderPastReflections && ReportModule.renderPastReflections();
        ReportModule.drawWeeklyChart();
        updateHeaderScore();
        break;
      case 'settings':
        SettingsModule.init();
        break;
    }
  }

  function updateHeaderScore() {
    const score = Storage.getDailyScore();
    const el = document.getElementById('header-score-val');
    const statEl = document.getElementById('stat-score');
    if (el) el.textContent = score !== null ? score : '—';
    if (statEl) statEl.textContent = score !== null ? score : '—';
  }

  // ===== TOAST =====
  let toastTimer = null;
  window.showToast = function (msg, duration = 2200) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), duration);
  };

  // ===== DATE / GREETING =====
  function updateDateDisplay() {
    const dateEl = document.getElementById('current-date');
    if (dateEl) {
      const now = new Date();
      dateEl.textContent = now.toLocaleDateString('en', {
        weekday: 'long', month: 'short', day: 'numeric'
      });
    }
    SettingsModule.updateGreeting();
  }

  // ===== SPLASH =====
  function hideSplash() {
    const splash = document.getElementById('splash');
    const app = document.getElementById('app');
    splash.classList.add('fade-out');
    setTimeout(() => {
      splash.style.display = 'none';
      app.classList.remove('hidden');
      // Trigger first page render
      onPageEnter('home');
    }, 500);
  }

  // ===== INIT =====
  function init() {
    // Wait for fonts and DOM
    setTimeout(() => {
      hideSplash();
      updateDateDisplay();

      // Refresh date every minute
      setInterval(updateDateDisplay, 60000);

      // Keep home focus time live if timer might be running
      setInterval(() => {
        if (currentPage === 'home') TimerModule.updateHomeFocusTime();
      }, 10000);

    }, 2000); // Splash duration
  }

  // Boot on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // ===== SERVICE WORKER (offline support) =====
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  // ===== PREVENT ZOOM ON DOUBLE TAP =====
  let lastTap = 0;
  document.addEventListener('touchend', e => {
    const now = Date.now();
    if (now - lastTap < 300) e.preventDefault();
    lastTap = now;
  }, { passive: false });

  // ===== HANDLE ANDROID BACK =====
  window.addEventListener('popstate', () => {
    if (currentPage !== 'home') navigate('home');
  });

})();

// Expose ReportModule.loadReflection workaround
ReportModule.loadReflection = function () {
  const r = Storage.getReflection();
  if (!r) return;
  const cEl = document.getElementById('reflection-completed');
  const aEl = document.getElementById('reflection-avoided');
  if (cEl) cEl.value = r.completed || '';
  if (aEl) aEl.value = r.avoided || '';
};

ReportModule.renderPastReflections = function () {
  const container = document.getElementById('past-reflections');
  if (!container) return;
  const reflections = Storage.getAllReflections();
  const today = Storage.todayKey();
  const past = reflections.filter(r => r.date !== today);

  if (past.length === 0) {
    container.innerHTML = '<p class="empty-msg">No past reflections yet.</p>';
    return;
  }

  function esc(s) { return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function fmtDate(ds) {
    const d = new Date(ds + 'T12:00:00');
    return d.toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' });
  }

  container.innerHTML = past.slice(0, 7).map(r => `
    <div class="reflection-entry">
      <div class="reflection-date">${fmtDate(r.date)}</div>
      ${r.reflection.completed ? `<div class="reflection-completed-text">✅ ${esc(r.reflection.completed)}</div>` : ''}
      ${r.reflection.avoided ? `<div class="reflection-avoided-text">⚠️ ${esc(r.reflection.avoided)}</div>` : ''}
    </div>
  `).join('');
};
