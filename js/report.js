/* ============================================
   REPORT.JS — Daily Report & Analysis Module
   ============================================ */

const ReportModule = (() => {

  function init() {
    loadWaste();
    loadReflection();
    renderPastReflections();
    updateAllMetrics();
    drawWeeklyChart();
  }

  // ===== SCORE CALCULATION =====
  function calculateScore() {
    const settings = Storage.getSettings();
    const focusGoalHours = settings.focusGoalHours || 4;
    const taskGoal = settings.taskGoal || 5;

    // 1. Task completion (0–35 pts)
    const tasks = Storage.getTodayTasks();
    const total = tasks.length;
    const done = tasks.filter(t => t.done).length;
    const taskPct = total > 0 ? done / total : 0;
    const taskScore = Math.round(taskPct * 35);

    // 2. Focus hours (0–35 pts)
    const focusHours = TimerModule.getTotalFocusHours();
    const focusRatio = Math.min(focusHours / focusGoalHours, 1);
    const focusScore = Math.round(focusRatio * 35);

    // 3. Sleep consistency (0–20 pts)
    const sleepScore = Math.round((SleepModule.calcConsistencyScore() || 0) / 100 * 20);

    // 4. Time wasted penalty (0 to -10 pts)
    const wasteHours = Storage.getWasteMinutes() / 60;
    const wastePenalty = Math.min(Math.round(wasteHours * 2), 10);

    const total_score = Math.max(0, Math.min(100, taskScore + focusScore + sleepScore - wastePenalty));

    // Save
    Storage.setDailyScore(total_score);

    // Update UI
    const scoreEl = document.getElementById('report-score');
    const labelEl = document.getElementById('report-score-label');
    const headerScore = document.getElementById('header-score-val');
    const statScore = document.getElementById('stat-score');
    const cardEl = document.querySelector('.card-score');

    if (scoreEl) {
      scoreEl.textContent = total_score;
      if (cardEl) cardEl.classList.add('score-animate');
      setTimeout(() => cardEl && cardEl.classList.remove('score-animate'), 600);
    }
    if (labelEl) labelEl.textContent = getScoreLabel(total_score);
    if (headerScore) headerScore.textContent = total_score;
    if (statScore) statScore.textContent = total_score;

    // Breakdown
    setEl('sc-tasks', `${taskScore}/35`);
    setEl('sc-focus', `${focusScore}/35`);
    setEl('sc-sleep', `${sleepScore}/20`);
    setEl('sc-waste', `-${wastePenalty}/10`);

    showToast(`Daily score: ${total_score}/100 ${getScoreEmoji(total_score)}`);
    return total_score;
  }

  function getScoreLabel(score) {
    if (score >= 90) return 'Outstanding Day! 🏆';
    if (score >= 75) return 'Great Performance 🌟';
    if (score >= 60) return 'Good Progress 👍';
    if (score >= 45) return 'Room for Improvement 📈';
    if (score >= 30) return 'Tough Day — Keep Going 💪';
    return 'Fresh Start Tomorrow 🌅';
  }

  function getScoreEmoji(score) {
    if (score >= 90) return '🏆';
    if (score >= 75) return '🌟';
    if (score >= 60) return '👍';
    if (score >= 45) return '📈';
    return '💪';
  }

  // ===== WASTE =====
  function saveWaste() {
    const h = parseInt(document.getElementById('waste-hours').value) || 0;
    const m = parseInt(document.getElementById('waste-minutes').value) || 0;
    const totalMins = h * 60 + m;
    Storage.setWasteMinutes(totalMins);
    const el = document.getElementById('m-waste');
    if (el) el.textContent = `${h}h ${m}m`;
    showToast('Time waste saved ✓');
  }

  function loadWaste() {
    const totalMins = Storage.getWasteMinutes();
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    const hEl = document.getElementById('waste-hours');
    const mEl = document.getElementById('waste-minutes');
    if (hEl) hEl.value = h;
    if (mEl) mEl.value = m;
  }

  // ===== REFLECTION =====
  function saveReflection() {
    const completed = document.getElementById('reflection-completed').value.trim();
    const avoided = document.getElementById('reflection-avoided').value.trim();

    if (!completed && !avoided) {
      showToast('Please fill in at least one reflection field');
      return;
    }

    const r = { completed, avoided, savedAt: Date.now() };
    Storage.setReflection(r);
    renderPastReflections();

    const msg = document.getElementById('reflection-saved-msg');
    if (msg) {
      msg.classList.remove('hidden');
      setTimeout(() => msg.classList.add('hidden'), 2500);
    }
    showToast('Reflection saved ✓');
  }

  function loadReflection() {
    const r = Storage.getReflection();
    if (!r) return;
    const cEl = document.getElementById('reflection-completed');
    const aEl = document.getElementById('reflection-avoided');
    if (cEl) cEl.value = r.completed || '';
    if (aEl) aEl.value = r.avoided || '';
  }

  function renderPastReflections() {
    const container = document.getElementById('past-reflections');
    if (!container) return;
    const reflections = Storage.getAllReflections();

    // Skip today's (already in form)
    const today = Storage.todayKey();
    const past = reflections.filter(r => r.date !== today);

    if (past.length === 0) {
      container.innerHTML = '<p class="empty-msg">No past reflections yet.</p>';
      return;
    }

    container.innerHTML = past.slice(0, 7).map(r => `
      <div class="reflection-entry">
        <div class="reflection-date">${formatDate(r.date)}</div>
        ${r.reflection.completed ? `<div class="reflection-completed-text">✅ ${escapeHtml(r.reflection.completed)}</div>` : ''}
        ${r.reflection.avoided ? `<div class="reflection-avoided-text">⚠️ ${escapeHtml(r.reflection.avoided)}</div>` : ''}
      </div>
    `).join('');
  }

  // ===== METRICS =====
  function updateAllMetrics() {
    // Focus
    const focusH = TimerModule.getTotalFocusHours().toFixed(1);
    setEl('m-focus', focusH + 'h');

    // Tasks
    const tasks = Storage.getTodayTasks();
    const done = tasks.filter(t => t.done).length;
    setEl('m-tasks', `${done}/${tasks.length}`);

    // Waste
    const wasteM = Storage.getWasteMinutes();
    const wh = Math.floor(wasteM / 60), wm = wasteM % 60;
    setEl('m-waste', `${wh}h ${wm}m`);

    // Sleep
    const sleepH = SleepModule.calcSleepHours();
    setEl('m-sleep', sleepH !== null ? sleepH + 'h' : '—');

    // Saved score
    const score = Storage.getDailyScore();
    if (score !== null) {
      setEl('report-score', score);
      setEl('report-score-label', getScoreLabel(score));
      setEl('header-score-val', score);
      setEl('stat-score', score);
      setEl('sc-tasks', '—');
      setEl('sc-focus', '—');
      setEl('sc-sleep', '—');
      setEl('sc-waste', '—');
    }
  }

  // ===== WEEKLY CHART =====
  function drawWeeklyChart() {
    const canvas = document.getElementById('weekly-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const days = Storage.getRecentDays(7);
    const labels = days.map(d => {
      const date = new Date(d.date + 'T12:00:00');
      return date.toLocaleDateString('en', { weekday: 'short' });
    });

    const scores = days.map(d => d.score || 0);
    const focusHours = days.map(d => {
      const secs = (d.sessions || []).reduce((a, s) => a + (s.durationSeconds || 0), 0);
      return Math.min(secs / 3600, 8);
    });
    const taskPcts = days.map(d => {
      const tasks = d.tasks || [];
      if (tasks.length === 0) return 0;
      return (tasks.filter(t => t.done).length / tasks.length) * 100;
    });

    const W = canvas.width;
    const H = canvas.height;
    const PAD = { top: 10, right: 10, bottom: 30, left: 30 };
    const chartW = W - PAD.left - PAD.right;
    const chartH = H - PAD.top - PAD.bottom;
    const barW = Math.floor(chartW / labels.length) - 6;

    ctx.clearRect(0, 0, W, H);

    // Background
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1;
    [0, 25, 50, 75, 100].forEach(v => {
      const y = PAD.top + chartH - (v / 100) * chartH;
      ctx.beginPath();
      ctx.moveTo(PAD.left, y);
      ctx.lineTo(W - PAD.right, y);
      ctx.stroke();
      // Y label
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.font = '9px Space Mono, monospace';
      ctx.fillText(v, 0, y + 3);
    });

    // Bars
    labels.forEach((label, i) => {
      const x = PAD.left + i * (chartW / labels.length) + 4;
      const maxH = chartH;

      // Score bar
      const scoreH = (scores[i] / 100) * maxH;
      const grad1 = ctx.createLinearGradient(0, PAD.top + maxH - scoreH, 0, PAD.top + maxH);
      grad1.addColorStop(0, 'rgba(124,111,255,0.9)');
      grad1.addColorStop(1, 'rgba(124,111,255,0.2)');
      ctx.fillStyle = grad1;
      roundRect(ctx, x, PAD.top + maxH - scoreH, barW * 0.45, scoreH, 3);
      ctx.fill();

      // Task pct bar
      const taskH = (taskPcts[i] / 100) * maxH;
      const grad2 = ctx.createLinearGradient(0, PAD.top + maxH - taskH, 0, PAD.top + maxH);
      grad2.addColorStop(0, 'rgba(48,217,127,0.9)');
      grad2.addColorStop(1, 'rgba(48,217,127,0.2)');
      ctx.fillStyle = grad2;
      roundRect(ctx, x + barW * 0.48, PAD.top + maxH - taskH, barW * 0.45, taskH, 3);
      ctx.fill();

      // X label
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.font = '9px Space Mono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x + barW * 0.45, H - 8);
    });

    // Legend
    ctx.font = '8px Space Mono, monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(124,111,255,0.9)';
    ctx.fillRect(PAD.left, H - 24, 8, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('Score', PAD.left + 10, H - 17);

    ctx.fillStyle = 'rgba(48,217,127,0.9)';
    ctx.fillRect(PAD.left + 60, H - 24, 8, 8);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillText('Tasks%', PAD.left + 72, H - 17);
  }

  function roundRect(ctx, x, y, w, h, r) {
    if (h < r) r = h;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  // Helpers
  function setEl(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }

  function formatDate(dateStr) {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' });
  }

  function escapeHtml(str) {
    return (str || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  }

  return {
    init, calculateScore, saveWaste, saveReflection,
    updateAllMetrics, drawWeeklyChart
  };
})();

// Global bindings
function calculateScore() { ReportModule.calculateScore(); }
function saveWaste() { ReportModule.saveWaste(); }
function saveReflection() { ReportModule.saveReflection(); }
