/* ============================================
   SETTINGS.JS — Settings Module
   ============================================ */

const SettingsModule = (() => {

  function init() {
    const s = Storage.getSettings();
    setVal('user-name', s.name || '');
    setVal('focus-goal', s.focusGoalHours || 4);
    setVal('task-goal', s.taskGoal || 5);
    setChecked('notif-wake', s.notifWake);
    setChecked('notif-focus', s.notifFocus);
    setChecked('notif-reflect', s.notifReflect);
    setChecked('dark-mode', s.darkMode !== false);
    setChecked('reduce-anim', s.reduceAnim);
    applyTheme(s.darkMode !== false, s.reduceAnim);
  }

  function saveSettings() {
    const s = Storage.getSettings();
    s.name = getVal('user-name');
    s.focusGoalHours = parseFloat(getVal('focus-goal')) || 4;
    s.taskGoal = parseInt(getVal('task-goal')) || 5;
    s.notifWake = getChecked('notif-wake');
    s.notifFocus = getChecked('notif-focus');
    s.notifReflect = getChecked('notif-reflect');
    s.darkMode = getChecked('dark-mode');
    s.reduceAnim = getChecked('reduce-anim');

    Storage.setSettings(s);
    applyTheme(s.darkMode, s.reduceAnim);
    updateGreeting();
    showToast('Settings saved ✓');
  }

  function applyTheme(dark, reduceAnim) {
    // Already dark by default; could add light theme toggle here
    if (reduceAnim) {
      document.body.classList.add('reduce-motion');
    } else {
      document.body.classList.remove('reduce-motion');
    }
  }

  function updateGreeting() {
    const s = Storage.getSettings();
    const name = s.name ? `, ${s.name}` : '';
    const h = new Date().getHours();
    let g = 'Good Morning';
    if (h >= 12 && h < 17) g = 'Good Afternoon';
    else if (h >= 17) g = 'Good Evening';
    const el = document.getElementById('greeting');
    if (el) el.textContent = g + name;
  }

  function exportData() {
    const data = Storage.exportAll();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dwa-export-${Storage.todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Data exported ✓');
  }

  function clearDay() {
    if (!confirm('Clear all data for today? This cannot be undone.')) return;
    const today = Storage.todayKey();
    Storage.remove('day_' + today);
    location.reload();
  }

  function clearAll() {
    if (!confirm('⚠️ Factory reset — delete ALL app data? This cannot be undone!')) return;
    Storage.clear();
    location.reload();
  }

  // Helpers
  function setVal(id, v) { const el = document.getElementById(id); if (el) el.value = v; }
  function getVal(id) { const el = document.getElementById(id); return el ? el.value : ''; }
  function setChecked(id, v) { const el = document.getElementById(id); if (el) el.checked = !!v; }
  function getChecked(id) { const el = document.getElementById(id); return el ? el.checked : false; }

  return { init, saveSettings, updateGreeting, exportData, clearDay, clearAll };
})();

// Global bindings
function saveSettings() { SettingsModule.saveSettings(); }
function exportData() { SettingsModule.exportData(); }
function clearDay() { SettingsModule.clearDay(); }
function clearAll() { SettingsModule.clearAll(); }
