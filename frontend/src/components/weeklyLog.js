// The weekly calorie log, shared by the Weekly Calories page, the calorie bar and Progress.
//
// The current week lives under WEEKLY_KEY (same shape as before, plus `weekStart`). Every write
// is also copied into HISTORY_KEY, keyed by the week's Monday, so Progress can compare weeks.
// When a new week starts, the old one stays in the history and the current one starts empty.

export const WEEKLY_KEY = 'fitmeal_weekly_calories';
export const HISTORY_KEY = 'fitmeal_weekly_history';

export const DAY_ORDER = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

// Weekly tracking starts with the week of 21 Dec 2026 (Cyril's choice): earlier weeks only
// held partial data, so they are removed from the history and never listed.
export const FIRST_WEEK = '2026-12-21';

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

export function saveHistoryWeek(weekStart, entry) {
  if (weekStart < FIRST_WEEK) return;
  const history = loadHistory();
  history[weekStart] = { dailyTarget: entry.dailyTarget ?? '', days: trimDays(entry.days) };
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(history)); } catch { /* storage full: the current week still saves */ }
}

// The current week, rolled over if a new week has begun since it was last opened. Data saved
// before weeks existed is treated as this week's. Returns null when nothing was ever saved.
export function readCurrentWeek() {
  const state = readJSON(WEEKLY_KEY);
  if (!state) return null;
  const monday = mondayOf();
  if (!state.weekStart) {
    const next = { ...state, weekStart: monday, days: state.days || emptyDays() };
    writeCurrentWeek(next);
    return next;
  }
  if (state.weekStart < monday) {
    saveHistoryWeek(state.weekStart, state);
    const next = { dailyTarget: state.dailyTarget ?? '', weekStart: monday, days: emptyDays() };
    writeCurrentWeek(next);
    return next;
  }
  return state;
}

export function writeCurrentWeek(state) {
  const withWeek = { ...state, weekStart: state.weekStart || mondayOf() };
  localStorage.setItem(WEEKLY_KEY, JSON.stringify(withWeek));
  saveHistoryWeek(withWeek.weekStart, withWeek);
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
