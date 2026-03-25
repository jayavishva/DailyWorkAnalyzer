/* ============================================
   SLEEP.JS — Sleep Tracker Module
   ============================================ */

const SleepModule = (() => {

  function init() {
    const settings = Storage.getSettings();
    const sleepData = Storage.getSleepData();

    // Restore planned times from settings
    const pw = document.getElementById('planned-wake');
    const ps = document.getElementById('planned-sleep');
    if (pw && settings.plannedWake) pw.value = settings.plannedWake;
    if (ps && settings.plannedSleep) ps.value = settings.plannedSleep;

    // Restore actual times from today's data
    const aw = document.getElementById('actual-wake');
    const as = document.getElementById('actual-sleep');
    if (aw && sleepData.actualWake) aw.value = sleepData.actualWake;
    if (as && sleepData.actualSleep) as.value = sleepData.actualSleep;

    updateConsistencyUI();
    updateSleepStat();
  }

  function saveSleep() {
    const plannedWake = document.getElementById('planned-wake').value;
    const plannedSleep = document.getElementById('planned-sleep').value;
    const actualWake = document.getElementById('actual-wake').value;
    const actualSleep = document.getElementById('actual-sleep').value;

    if (!plannedWake || !plannedSleep) {
      showToast('Please set planned wake and sleep times');
      return;
    }

    // Save planned to settings
    const settings = Storage.getSettings();
    settings.plannedWake = plannedWake;
    settings.plannedSleep = plannedSleep;
    Storage.setSettings(settings);

    // Save actual to today's data
    const sleepData = { plannedWake, plannedSleep, actualWake, actualSleep };
    Storage.setSleepData(sleepData);

    updateConsistencyUI();
    updateSleepStat();
    showToast('Sleep schedule saved ✓');
  }

  function parseTime(timeStr) {
    if (!timeStr) return null;
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
  }

  function timeDiffMinutes(planned, actual) {
    if (!planned || !actual) return 0;
    const diff = Math.abs(parseTime(planned) - parseTime(actual));
    return Math.min(diff, 60 * 24 - diff); // handle midnight wrap
  }

  function calcConsistencyScore(sleepData = null) {
    if (!sleepData) sleepData = Storage.getSleepData();
    const { plannedWake, plannedSleep, actualWake, actualSleep } = sleepData;

    if (!plannedWake && !actualWake) return null;

    let score = 100;

    // Penalize by deviation from planned times
    if (plannedWake && actualWake) {
      const wakeOff = timeDiffMinutes(plannedWake, actualWake);
      score -= Math.min(wakeOff * 1.5, 40); // max 40pt penalty for wake
    }
    if (plannedSleep && actualSleep) {
      const sleepOff = timeDiffMinutes(plannedSleep, actualSleep);
      score -= Math.min(sleepOff * 1.5, 40); // max 40pt penalty for sleep
    }
    // Bonus if both actual times are set
    if (!actualWake || !actualSleep) score -= 20;

    return Math.max(0, Math.round(score));
  }

  function calcSleepHours(sleepData = null) {
    if (!sleepData) sleepData = Storage.getSleepData();
    const { actualWake, actualSleep } = sleepData;
    if (!actualWake || !actualSleep) {
      // Fall back to planned
      const { plannedWake, plannedSleep } = sleepData;
      if (!plannedWake || !plannedSleep) return null;
      return calcHours(plannedSleep, plannedWake);
    }
    return calcHours(actualSleep, actualWake);
  }

  function calcHours(sleepTime, wakeTime) {
    let sleepMins = parseTime(sleepTime);
    let wakeMins = parseTime(wakeTime);
    let diff = wakeMins - sleepMins;
    if (diff < 0) diff += 24 * 60; // crossed midnight
    return Math.round((diff / 60) * 10) / 10;
  }

  function updateConsistencyUI() {
    const sleepData = Storage.getSleepData();
    const score = calcConsistencyScore(sleepData);
    const el = document.getElementById('consistency-score');
    const fill = document.getElementById('consistency-fill');
    if (!el || !fill) return;

    if (score === null) {
      el.textContent = '—';
      fill.style.width = '0%';
    } else {
      el.textContent = score + '/100';
      fill.style.width = score + '%';
    }
  }

  function updateSleepStat() {
    const sleepData = Storage.getSleepData();
    const h = calcSleepHours(sleepData);
    const el = document.getElementById('stat-sleep');
    if (el) el.textContent = h !== null ? h + 'h' : '—';
  }

  return {
    init,
    saveSleep,
    calcConsistencyScore,
    calcSleepHours,
    parseTime
  };
})();

// Global binding for HTML onclick
function saveSleep() { SleepModule.saveSleep(); }
