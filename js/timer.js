/* ============================================
   TIMER.JS — Focus Timer Module
   ============================================ */

const TimerModule = (() => {
  // State
  let intervalId = null;
  let startTime = null;
  let elapsedSeconds = 0;
  let isRunning = false;
  let currentMode = 'free'; // free | pomodoro | custom
  let targetSeconds = 0; // 0 = unlimited
  let sessionStartDisplay = '';

  const POMODORO_SECS = 25 * 60;
  const ARC_CIRC = 2 * Math.PI * 90; // r=90 → 565.48

  function init() {
    renderSessions();
    updateTotalFocusBadge();
    updateHomeFocusTime();
  }

  function setTimerMode(mode, btn) {
    currentMode = mode;
    document.querySelectorAll('.timer-mode-tabs .tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');

    const customWrap = document.getElementById('custom-duration-wrap');
    const label = document.getElementById('timer-mode-label');

    switch (mode) {
      case 'free':
        targetSeconds = 0;
        label.textContent = 'FREE SESSION';
        customWrap.classList.add('hidden');
        break;
      case 'pomodoro':
        targetSeconds = POMODORO_SECS;
        label.textContent = 'POMODORO · 25 MIN';
        customWrap.classList.add('hidden');
        break;
      case 'custom':
        const mins = parseInt(document.getElementById('custom-minutes').value) || 25;
        targetSeconds = mins * 60;
        label.textContent = `CUSTOM · ${mins} MIN`;
        customWrap.classList.remove('hidden');
        break;
    }

    resetArc();
    updateTimerDisplay(0);
  }

  function timerStart() {
    if (isRunning) return;

    // Recalculate target for custom mode
    if (currentMode === 'custom') {
      const mins = parseInt(document.getElementById('custom-minutes').value) || 25;
      targetSeconds = mins * 60;
      document.getElementById('timer-mode-label').textContent = `CUSTOM · ${mins} MIN`;
    }

    isRunning = true;
    startTime = Date.now() - elapsedSeconds * 1000;
    sessionStartDisplay = formatCurrentTime();

    document.getElementById('timer-start-btn').disabled = true;
    document.getElementById('timer-stop-btn').disabled = false;
    document.getElementById('timer-arc').classList.add('running');
    document.getElementById('timer-display').classList.add('timer-running-pulse');

    intervalId = setInterval(tick, 250);
    showToast('Focus session started 🎯');
  }

  function tick() {
    if (!isRunning) return;
    elapsedSeconds = Math.floor((Date.now() - startTime) / 1000);
    updateTimerDisplay(elapsedSeconds);
    updateArc(elapsedSeconds);

    // Auto-stop on target
    if (targetSeconds > 0 && elapsedSeconds >= targetSeconds) {
      timerStop(true);
      showToast('Session complete! Great work 🏆');
      playBeep();
    }
  }

  function timerStop(auto = false) {
    if (!isRunning && elapsedSeconds === 0) return;
    isRunning = false;
    clearInterval(intervalId);
    intervalId = null;

    document.getElementById('timer-start-btn').disabled = false;
    document.getElementById('timer-stop-btn').disabled = true;
    document.getElementById('timer-arc').classList.remove('running');
    document.getElementById('timer-display').classList.remove('timer-running-pulse');

    if (elapsedSeconds < 60) {
      showToast('Session too short (< 1 min), not saved');
      return;
    }

    // Save session
    const linkedTaskId = document.getElementById('timer-task-select').value;
    const linkedTaskName = linkedTaskId
      ? document.getElementById('timer-task-select').selectedOptions[0]?.text
      : '';

    const session = {
      id: 's_' + Date.now(),
      startDisplay: sessionStartDisplay,
      durationSeconds: elapsedSeconds,
      mode: currentMode,
      linkedTaskId,
      linkedTaskName,
      savedAt: Date.now()
    };

    Storage.addSession(session);
    if (!auto) showToast(`Session saved: ${formatDuration(elapsedSeconds)} ✓`);

    elapsedSeconds = 0;
    startTime = null;
    updateTimerDisplay(0);
    resetArc();

    renderSessions();
    updateTotalFocusBadge();
    updateHomeFocusTime();
    updateFocusStat();
  }

  function timerReset() {
    if (isRunning) { timerStop(); }
    elapsedSeconds = 0;
    updateTimerDisplay(0);
    resetArc();
  }

  function updateTimerDisplay(secs) {
    const el = document.getElementById('timer-display');
    if (el) el.textContent = formatHMS(secs);
  }

  function updateArc(secs) {
    const arc = document.getElementById('timer-arc');
    if (!arc) return;

    if (targetSeconds === 0) {
      // Free mode: fill slowly (assume 2hr session max)
      const pct = Math.min(secs / (2 * 3600), 1);
      arc.style.strokeDashoffset = ARC_CIRC * (1 - pct);
    } else {
      const pct = Math.min(secs / targetSeconds, 1);
      arc.style.strokeDashoffset = ARC_CIRC * (1 - pct);
    }
  }

  function resetArc() {
    const arc = document.getElementById('timer-arc');
    if (arc) arc.style.strokeDashoffset = ARC_CIRC;
  }

  function renderSessions() {
    const container = document.getElementById('session-list');
    if (!container) return;
    const sessions = Storage.getTodaySessions();

    if (sessions.length === 0) {
      container.innerHTML = '<p class="empty-msg">No sessions yet.</p>';
      return;
    }

    // Newest first
    const sorted = [...sessions].reverse();
    container.innerHTML = sorted.map(s => `
      <div class="session-item">
        <div>
          <div class="session-time">${s.startDisplay || '—'}</div>
          <div class="session-meta">${s.mode.toUpperCase()}${s.linkedTaskName ? ' · ' + escapeHtml(s.linkedTaskName) : ''}</div>
        </div>
        <div class="session-dur">${formatDuration(s.durationSeconds)}</div>
      </div>
    `).join('');
  }

  function getTotalFocusSeconds() {
    const sessions = Storage.getTodaySessions();
    return sessions.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
  }

  function updateTotalFocusBadge() {
    const total = getTotalFocusSeconds();
    const el = document.getElementById('total-focus-badge');
    if (el) el.textContent = formatDuration(total);
  }

  function updateHomeFocusTime() {
    const total = getTotalFocusSeconds();
    const el = document.getElementById('home-focus-time');
    if (el) el.textContent = formatHMS(total);
    updateFocusStat();
  }

  function updateFocusStat() {
    const total = getTotalFocusSeconds();
    const hours = (total / 3600).toFixed(1);
    const el = document.getElementById('stat-focus');
    if (el) el.textContent = hours + 'h';
    const mFocus = document.getElementById('m-focus');
    if (mFocus) mFocus.textContent = hours + 'h';
  }

  function getTotalFocusHours() {
    return getTotalFocusSeconds() / 3600;
  }

  // Utilities
  function formatHMS(secs) {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }

  function formatDuration(secs) {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m`;
  }

  function formatCurrentTime() {
    const d = new Date();
    let h = d.getHours(), min = d.getMinutes();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${pad(min)} ${ampm}`;
  }

  function pad(n) { return n.toString().padStart(2, '0'); }

  function escapeHtml(str) {
    return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  function playBeep() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.8);
    } catch (e) { /* Audio not available */ }
  }

  return {
    init,
    setTimerMode,
    timerStart, timerStop, timerReset,
    getTotalFocusHours,
    updateHomeFocusTime,
    updateFocusStat,
    renderSessions
  };
})();

// Global bindings
function timerStart() { TimerModule.timerStart(); }
function timerStop() { TimerModule.timerStop(); }
function timerReset() { TimerModule.timerReset(); }
function setTimerMode(m, btn) { TimerModule.setTimerMode(m, btn); }
