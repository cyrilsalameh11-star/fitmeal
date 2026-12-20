// The weekly calorie log, shared by the Weekly Calories page, the calorie bar and Progress.
//
// The current week lives under WEEKLY_KEY (same shape as before, plus `weekStart`). Every write
// is also copied into HISTORY_KEY, keyed by the week's Monday, so Progress can compare weeks.
// When a new week starts, the old one stays in the history and the current one starts empty.

export const WEEKLY_KEY = 'fitmeal_weekly_calories';
export const HISTORY_KEY = 'fitmeal_weekly_history';

export const DAY_ORDER = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

// Weekly tracking starts with the week of 14 Dec 2026 (Cyril's choice): earlier weeks only
// held partial data, so they are removed from the history and never listed.
export const FIRST_WEEK = '2026-12-14';

// Local-time YYYY-MM-DD (no UTC drift).
export function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Monday of the week containing `d` (Sunday counts as the last day).
export function mondayOf(d = new Date()) {
  const out = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  out.setDate(out.getDate() - ((out.getDay() + 6) % 7));
  return isoDate(out);
}

export function addDays(iso, n) {
  const [y, m, d] = iso.split('-').map(Number);
  return isoDate(new Date(y, m - 1, d + n));
}

export function emptyDays() {
  const days = {};
  DAY_ORDER.forEach((k) => { days[k] = { calories: '', protein: '', carbs: '', fats: '', checked: false }; });
  return days;
}

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}

export function loadHistory() {
  const h = readJSON(HISTORY_KEY);
  if (!h || typeof h !== 'object') return {};
  const kept = Object.fromEntries(Object.entries(h).filter(([week]) => week >= FIRST_WEEK));
  if (Object.keys(kept).length !== Object.keys(h).length) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(kept)); } catch { /* read-only storage: still hidden */ }
  }
  return kept;
}

// Totals only: the meal items stay with the current week, so the history stays small.
function trimDays(days = {}) {
  const out = {};
  DAY_ORDER.forEach((k) => {
    const d = days[k] || {};
    out[k] = { calories: d.calories ?? '', protein: d.protein ?? '', carbs: d.carbs ?? '', fats: d.fats ?? '', checked: !!d.checked };
  });
  return out;
}

// `edited` marks a change made by the user: it gets a fresh `updatedAt` and is backed up to the
// server. Automatic writes (a new empty week, archiving) keep their stamp, so an empty week
// created on another device can never overwrite real numbers saved on the server.
export function saveHistoryWeek(weekStart, entry, { edited = true } = {}) {
  if (weekStart < FIRST_WEEK) return;
  const history = loadHistory();
  history[weekStart] = {
    dailyTarget: entry.dailyTarget ?? '',
    proteinTarget: entry.proteinTarget ?? '',
    days: trimDays(entry.days),
    updatedAt: edited ? Date.now() : (entry.updatedAt ?? 0),
  };
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch { /* storage full: the current week still saves */ }
  if (edited) queueSync(weekStart, history[weekStart]);
}

// The current week, rolled over if a new week has begun since it was last opened. Data saved
// before weeks existed is treated as this week's. Returns null when nothing was ever saved.
export function readCurrentWeek() {
  const state = readJSON(WEEKLY_KEY);
  if (!state) return null;
  const monday = mondayOf();
  if (!state.weekStart) {
    const next = { ...state, weekStart: monday, days: state.days || emptyDays() };
    writeCurrentWeek(next, { edited: false });
    return next;
  }
  if (state.weekStart < monday) {
    saveHistoryWeek(state.weekStart, state, { edited: false });
    const next = { dailyTarget: state.dailyTarget ?? '', proteinTarget: state.proteinTarget ?? '', weekStart: monday, days: emptyDays(), updatedAt: 0 };
    writeCurrentWeek(next, { edited: false });
    return next;
  }
  return state;
}

export function writeCurrentWeek(state, { edited = true } = {}) {
  const withWeek = { ...state, weekStart: state.weekStart || mondayOf(), updatedAt: edited ? Date.now() : (state.updatedAt ?? 0) };
  localStorage.setItem(WEEKLY_KEY, JSON.stringify(withWeek));
  saveHistoryWeek(withWeek.weekStart, withWeek, { edited: false });
  if (edited) queueSync(withWeek.weekStart, withWeek);
}

// ── Server backup ────────────────────────────────────────────────────────────
// Calories and protein used to live only in this browser, so clearing site data (or a bad
// update) lost them for good. Every edited week is now also saved on the server under the
// user's email, and restored from there when this device has an older copy or none.

function hasData(entry) {
  return DAY_ORDER.some((k) => {
    const d = entry?.days?.[k];
    return d && ((d.calories ?? '') !== '' || (d.protein ?? '') !== '');
  });
}

// Data saved before the backup existed has no stamp: it gets the lowest one, so any copy
// that was really edited later wins over it.
function stampOf(entry) {
  return entry?.updatedAt || (hasData(entry) ? 1 : 0);
}

const pending = new Map();
let flushTimer = null;

function queueSync(weekStart, data) {
  if (weekStart < FIRST_WEEK || !localStorage.getItem('fitmeal_email')) return;
  pending.set(weekStart, data);
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flushSync, 1500);
}

export function flushSync() {
  clearTimeout(flushTimer);
  const email = localStorage.getItem('fitmeal_email');
  if (!email || pending.size === 0) return;
  const batch = [...pending];
  pending.clear();
  for (const [weekStart, data] of batch) {
    fetch('/api/weekly', {
      method: 'PUT',
      keepalive: true, // still sent if the page is closing
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, weekStart, data, updatedAt: stampOf(data) }),
    }).catch(() => {});
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSync);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSync(); });
}

let restoring = null;

// Once per page load: take newer weeks from the server, send newer local weeks to it.
export function restoreFromServer() {
  if (!restoring) restoring = restore().catch(() => false);
  return restoring;
}

async function restore() {
  const email = localStorage.getItem('fitmeal_email');
  if (!email) return false;
  const res = await fetch(`/api/weekly?${new URLSearchParams({ email })}`);
  if (!res.ok) return false;
  const { available, weeks = {} } = await res.json();
  if (!available) return false;

  const monday = mondayOf();
  const current = readCurrentWeek();
  const history = loadHistory();
  let changed = false;
  for (const [week, entry] of Object.entries(weeks)) {
    if (week < FIRST_WEEK || week > monday || !entry?.days) continue;
    const local = week === monday ? current : history[week];
    if ((entry.updatedAt || 0) <= stampOf(local)) continue;
    if (week === monday) {
      localStorage.setItem(WEEKLY_KEY, JSON.stringify({ ...entry, weekStart: week, dailyTarget: entry.dailyTarget ?? current?.dailyTarget ?? '' }));
    }
    history[week] = { dailyTarget: entry.dailyTarget ?? '', proteinTarget: entry.proteinTarget ?? '', days: trimDays(entry.days), updatedAt: entry.updatedAt };
    changed = true;
  }
  if (changed) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch { /* keep going */ }
    window.dispatchEvent(new Event('fitmeal-day-change'));
  }

  const local = { ...history };
  if (current && !changed) local[current.weekStart] = current;
  for (const [week, entry] of Object.entries(local)) {
    if (stampOf(entry) > (weeks[week]?.updatedAt || 0)) queueSync(week, entry);
  }
  return changed;
}

// Daily averages over the days that have a value, so an unlogged day doesn't count as zero.
function average(values) {
  const logged = values.filter((v) => v > 0);
  return logged.length ? { avg: Math.round(logged.reduce((a, b) => a + b, 0) / logged.length), days: logged.length } : { avg: null, days: 0 };
}

export function summarizeDays(days = {}) {
  const read = (field) => DAY_ORDER.map((k) => parseInt(days[k]?.[field]) || 0);
  return { calories: average(read('calories')), protein: average(read('protein')) };
}

// A day's steps count once the day is over: its last sync of the evening is the final number.
// Until then today's count is a running total that would pull the average down, so it is
// returned on its own as `today` (null when today is not in that week).
export function summarizeSteps(stepsByDate, weekStart, today = isoDate(new Date())) {
  const dates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const finished = average(dates.filter((d) => d < today).map((d) => stepsByDate[d] || 0));
  return { ...finished, today: dates.includes(today) ? (stepsByDate[today] || 0) : null };
}

// The last step count synced for each day between two dates: { 'YYYY-MM-DD': steps }.
export async function fetchStepsByDate(from, to) {
  const email = localStorage.getItem('fitmeal_email') || '';
  if (!email) return {};
  try {
    const params = new URLSearchParams({ email, from, to });
    const res = await fetch(`/api/steps/history?${params}`);
    if (!res.ok) return {};
    const data = await res.json();
    return Object.fromEntries((data.days || []).map((d) => [d.date, d.steps]));
  } catch {
    return {};
  }
}

export function weekLabel(weekStart, currentMonday = mondayOf()) {
  if (weekStart === currentMonday) return 'This week';
  if (weekStart === addDays(currentMonday, -7)) return 'Last week';
  if (weekStart === addDays(currentMonday, -14)) return '2 weeks ago';
  return `Week of ${formatDay(weekStart)}`;
}

export function formatDay(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
