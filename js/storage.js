/* ============================================
   STORAGE.JS — LocalStorage Abstraction
   ============================================ */

const Storage = (() => {
  const PREFIX = 'dwa_';

  function key(k) { return PREFIX + k; }

  function get(k, fallback = null) {
    try {
      const val = localStorage.getItem(key(k));
      if (val === null) return fallback;
      return JSON.parse(val);
    } catch (e) { return fallback; }
  }

  function set(k, v) {
    try {
      localStorage.setItem(key(k), JSON.stringify(v));
      return true;
    } catch (e) { console.error('Storage set error:', e); return false; }
  }

  function remove(k) {
    try { localStorage.removeItem(key(k)); return true; }
    catch (e) { return false; }
  }

  function clear() {
    const keys = Object.keys(localStorage).filter(k => k.startsWith(PREFIX));
    keys.forEach(k => localStorage.removeItem(k));
  }

  // Today's date key e.g. "2024-03-15"
  function todayKey() {
    return new Date().toISOString().split('T')[0];
  }

  // Get all daily data for a specific date
  function getDayData(date = todayKey()) {
    return get('day_' + date, {
      date,
      tasks: [],
      sessions: [],
      sleepData: {},
      wasteMinutes: 0,
      score: null,
      reflection: null
    });
  }

  // Save all daily data for a specific date
  function setDayData(data, date = todayKey()) {
    return set('day_' + date, data);
  }

  // Get last N days of data
  function getRecentDays(n = 7) {
    const days = [];
    for (let i = 0; i < n; i++) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      days.push(getDayData(dateStr));
    }
    return days.reverse();
  }

  // Settings
  function getSettings() {
    return get('settings', {
      name: '',
      focusGoalHours: 4,
      taskGoal: 5,
      notifWake: false,
      notifFocus: true,
      notifReflect: true,
      darkMode: true,
      reduceAnim: false,
      plannedWake: '06:00',
      plannedSleep: '22:00'
    });
  }

  function setSettings(s) {
    return set('settings', s);
  }

  // Global sessions accumulator (across pages)
  function getTodaySessions() {
    const day = getDayData();
    return day.sessions || [];
  }

  function addSession(session) {
    const day = getDayData();
    day.sessions = day.sessions || [];
    day.sessions.push(session);
    return setDayData(day);
  }

  function getTodayTasks() {
    const day = getDayData();
    return day.tasks || [];
  }

  function setTodayTasks(tasks) {
    const day = getDayData();
    day.tasks = tasks;
    return setDayData(day);
  }

  function getSleepData() {
    const day = getDayData();
    return day.sleepData || {};
  }

  function setSleepData(data) {
    const day = getDayData();
    day.sleepData = data;
    return setDayData(day);
  }

  function getWasteMinutes() {
    const day = getDayData();
    return day.wasteMinutes || 0;
  }

  function setWasteMinutes(mins) {
    const day = getDayData();
    day.wasteMinutes = mins;
    return setDayData(day);
  }

  function getDailyScore() {
    const day = getDayData();
    return day.score;
  }

  function setDailyScore(score) {
    const day = getDayData();
    day.score = score;
    return setDayData(day);
  }

  function getReflection() {
    const day = getDayData();
    return day.reflection;
  }

  function setReflection(r) {
    const day = getDayData();
    day.reflection = r;
    return setDayData(day);
  }

  function getAllReflections() {
    const reflections = [];
    const allKeys = Object.keys(localStorage).filter(k => k.startsWith(PREFIX + 'day_'));
    allKeys.forEach(k => {
      try {
        const d = JSON.parse(localStorage.getItem(k));
        if (d && d.reflection) reflections.push({ date: d.date, reflection: d.reflection });
      } catch (e) {}
    });
    return reflections.sort((a, b) => b.date.localeCompare(a.date));
  }

  function exportAll() {
    const data = {};
    Object.keys(localStorage)
      .filter(k => k.startsWith(PREFIX))
      .forEach(k => {
        try { data[k] = JSON.parse(localStorage.getItem(k)); }
        catch (e) { data[k] = localStorage.getItem(k); }
      });
    return data;
  }

  return {
    get, set, remove, clear,
    todayKey, getDayData, setDayData, getRecentDays,
    getSettings, setSettings,
    getTodaySessions, addSession,
    getTodayTasks, setTodayTasks,
    getSleepData, setSleepData,
    getWasteMinutes, setWasteMinutes,
    getDailyScore, setDailyScore,
    getReflection, setReflection, getAllReflections,
    exportAll
  };
})();
