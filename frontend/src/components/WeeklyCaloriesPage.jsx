import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Target, CheckCircle2, Circle, RotateCcw, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Footprints } from 'lucide-react';
import {
  DAY_ORDER, FIRST_WEEK, isoDate, mondayOf, addDays, emptyDays, formatDay, weekLabel,
  readCurrentWeek, writeCurrentWeek, loadHistory, saveHistoryWeek,
  summarizeDays, summarizeSteps, fetchStepsByDate,
} from './weeklyLog';

const DAY_LABELS = {
  lundi: 'Lundi', mardi: 'Mardi', mercredi: 'Mercredi', jeudi: 'Jeudi',
  vendredi: 'Vendredi', samedi: 'Samedi', dimanche: 'Dimanche',
};
const DAYS = DAY_ORDER.map((key) => ({ key, label: DAY_LABELS[key] }));

const TDEE_PROFILE_KEY = 'fitmeal_tdee_profile';

// Kept in sync with ACTIVITY_LEVELS in CaloriePage.jsx (sports-nutrition
// baselines). If those change there, mirror here.
const PROTEIN_PER_KG = {
  sedentary:   1.0,
  light:       1.4,
  moderate:    1.6,
  active:      1.8,
  very_active: 2.0,
};

// Read the saved TDEE profile and compute today's protein target in grams.
// Bumped 15% when the user set any real deficit (matches CaloriePage).
function computeProteinTarget() {
  try {
    const raw = localStorage.getItem(TDEE_PROFILE_KEY);
    if (!raw) return 0;
    const p = JSON.parse(raw);
    const w = parseFloat(p.weight) || 0;
    const perKg = PROTEIN_PER_KG[p.activity] ?? 1.6;
    if (!w) return 0;
    const deficitBump = (parseFloat(p.deficitKg) || 0) >= 0.25 ? 1.15 : 1;
    return Math.round(w * perKg * deficitBump);
  } catch { return 0; }
}

// Cyril set his own goal: 110 g a day (2026-12-21). Other users start from the TDEE estimate.
// Anyone can override it in the Daily Target card (saved with the week as proteinTarget).
const OWNER_PROTEIN_GOAL = 110;
function defaultProteinTarget() {
  const isOwner = (localStorage.getItem('fitmeal_firstname') || '').trim().toLowerCase() === 'cyril';
  return isOwner ? OWNER_PROTEIN_GOAL : computeProteinTarget();
}

function freshWeek() {
  return { dailyTarget: '', weekStart: mondayOf(), days: emptyDays() };
}

const overDays = (days) => `over ${days} day${days > 1 ? 's' : ''}`;

function AverageTile({ label, value, unit, caption, note, tone }) {
  return (
    <div className={`rounded-xl px-3 py-3 text-center ${tone}`}>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{label}</p>
      <p className="text-xl font-bold leading-tight mt-1">
        {value != null ? value.toLocaleString() : '-'}
        {value != null && unit && <span className="text-xs font-bold opacity-60"> {unit}</span>}
      </p>
      <p className="text-[10px] font-medium opacity-60 mt-0.5">{caption}</p>
      {note && <p className="text-[10px] font-bold opacity-80 mt-0.5">{note}</p>}
    </div>
  );
}

export default function WeeklyCaloriesPage() {
  const currentMonday = mondayOf();
  const [current, setCurrent] = useState(() => readCurrentWeek() || freshWeek());
  const [history, setHistory] = useState(loadHistory);
  const [viewWeek, setViewWeek] = useState(currentMonday);
  const [showTargetInput, setShowTargetInput] = useState(!current.dailyTarget);
  const [defaultProtein, setDefaultProtein] = useState(defaultProteinTarget);
  const [stepsFor, setStepsFor] = useState({ week: null, byDate: {} });

  // Keep protein target in sync with the TDEE profile even if the user updated
  // it in another tab. Poll on focus is cheap and avoids storage-event edge
  // cases across some browsers.
  useEffect(() => {
    const refresh = () => setDefaultProtein(defaultProteinTarget());
    window.addEventListener('focus', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  // Meals logged from the calorie bar or the scanner land in the same week: follow them.
  useEffect(() => {
    const sync = () => {
      setCurrent(readCurrentWeek() || freshWeek());
      setHistory(loadHistory());
    };
    window.addEventListener('fitmeal-day-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('fitmeal-day-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // The last step count synced for each day of the week shown.
  useEffect(() => {
    let cancelled = false;
    fetchStepsByDate(viewWeek, addDays(viewWeek, 6)).then((byDate) => {
      if (!cancelled) setStepsFor({ week: viewWeek, byDate });
    });
    return () => { cancelled = true; };
  }, [viewWeek]);
  const steps = stepsFor.week === viewWeek ? stepsFor.byDate : {};

  const isCurrentWeek = viewWeek === current.weekStart;
  const pastWeek = history[viewWeek];
  const state = isCurrentWeek
    ? current
    : { dailyTarget: pastWeek?.dailyTarget || current.dailyTarget, days: pastWeek?.days || emptyDays() };

  const dailyTarget = parseInt(state.dailyTarget) || 0;
  const weeklyTarget = dailyTarget * 7;
  const proteinTarget = parseInt(current.proteinTarget) || defaultProtein;

  // Running weekly remaining = weekly target - sum of all logged days (checked or not)
  const totalLogged = DAYS.reduce((sum, d) => {
    return sum + (parseInt(state.days[d.key]?.calories) || 0);
  }, 0);

  const weeklyRemaining = weeklyTarget - totalLogged;
  const averages = summarizeDays(state.days);
  const stepAverage = summarizeSteps(steps, viewWeek);

  // Weeks you can step back to: any saved week, and always the one before this one, so a late
  // Sunday entry can still be made on Monday. Never before the week tracking started.
  const oldestWeek = [addDays(currentMonday, -7), ...Object.keys(history)].sort()[0];
  const firstWeek = oldestWeek < FIRST_WEEK ? FIRST_WEEK : oldestWeek;
  const today = isoDate(new Date());

  // Applies a change to the week on screen. The current week is re-read first so a meal logged
  // elsewhere a moment ago is not overwritten.
  function updateWeek(change) {
    if (isCurrentWeek) {
      const latest = readCurrentWeek() || current;
      const next = change(latest);
      writeCurrentWeek(next);
      setCurrent(next);
      setHistory(loadHistory());
      window.dispatchEvent(new Event('fitmeal-day-change'));
    } else {
      saveHistoryWeek(viewWeek, change(state));
      setHistory(loadHistory());
    }
  }

  function setTarget(field, val) {
    const latest = readCurrentWeek() || current;
    const next = { ...latest, [field]: val };
    writeCurrentWeek(next);
    setCurrent(next);
    setHistory(loadHistory());
    window.dispatchEvent(new Event('fitmeal-day-change'));
  }

  function setDayField(key, field, val) {
    updateWeek(s => ({ ...s, days: { ...s.days, [key]: { ...s.days[key], [field]: val } } }));
  }

  function toggleDay(key) {
    updateWeek(s => ({ ...s, days: { ...s.days, [key]: { ...s.days[key], checked: !s.days[key]?.checked } } }));
  }

  function resetWeek() {
    updateWeek(s => ({ ...s, days: emptyDays() }));
  }

  // Running remaining after each day (for the arrow display)
  function remainingAfterDay(dayIndex) {
    let consumed = 0;
    for (let i = 0; i <= dayIndex; i++) {
      consumed += parseInt(state.days[DAYS[i].key]?.calories) || 0;
    }
    return weeklyTarget - consumed;
  }

  const checkedCount = DAYS.filter(d => state.days[d.key]?.checked).length;
  const progressPct = weeklyTarget > 0 ? Math.min(100, (totalLogged / weeklyTarget) * 100) : 0;

  return (
    <motion.div
      key="weekly"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto space-y-8 pb-20 px-4"
    >
      {/* Header */}
      <div className="text-center space-y-3">
        <h2 className="text-4xl lg:text-5xl  tracking-tight text-gray-900">
          Weekly <span className="italic font-normal text-gray-400">Calories.</span>
        </h2>
        <p className="text-gray-500 font-medium">Track your daily intake against your weekly calorie goal.</p>
      </div>

      {/* Week picker */}
      <div className="flex items-center justify-between bg-white border border-gray-100 rounded-xl px-2 py-2 shadow-sm">
        <button
          onClick={() => setViewWeek(w => addDays(w, -7))}
          disabled={viewWeek <= firstWeek}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-50 disabled:opacity-20"
          aria-label="Previous week"
        >
          <ChevronLeft size={18} />
        </button>
        <div className="text-center">
          <p className="text-sm font-bold text-gray-900">{weekLabel(viewWeek, currentMonday)}</p>
          <p className="text-[11px] font-medium text-gray-400">{formatDay(viewWeek)} to {formatDay(addDays(viewWeek, 6))}</p>
        </div>
        <button
          onClick={() => setViewWeek(w => addDays(w, 7))}
          disabled={viewWeek >= currentMonday}
          className="p-2 rounded-lg text-gray-500 hover:bg-gray-50 disabled:opacity-20"
          aria-label="Next week"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Daily averages for the week, also listed week by week in Progress */}
      <div className="bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-baseline justify-between">
          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Daily averages</p>
          <p className="text-[10px] font-medium text-gray-400">Saved in Progress, week by week</p>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <AverageTile label="Calories" value={averages.calories.avg} unit="kcal" tone="bg-amber-50 text-amber-900"
            caption={averages.calories.days ? overDays(averages.calories.days) : 'nothing logged'} />
          <AverageTile label="Protein" value={averages.protein.avg} unit="g" tone="bg-emerald-50 text-emerald-900"
            caption={averages.protein.days ? overDays(averages.protein.days) : 'nothing logged'} />
          <AverageTile label="Steps" value={stepAverage.avg} tone="bg-sky-50 text-sky-900"
            caption={stepAverage.days ? `${overDays(stepAverage.days)} done` : stepAverage.today != null ? 'no full day yet' : 'nothing synced'}
            note={stepAverage.today ? `today ${stepAverage.today.toLocaleString()} so far` : null} />
        </div>
        {stepAverage.today != null && (
          <p className="text-[10px] text-gray-400">
            Steps: a day counts in the average once it is over, with its last count of the evening.
          </p>
        )}
      </div>

      {/* Daily Target Card */}
      <div className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm">
        <button
          onClick={() => setShowTargetInput(v => !v)}
          className="w-full flex items-center justify-between"
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-amber-500 rounded-2xl flex items-center justify-center">
              <Target size={20} className="text-white" />
            </div>
            <div className="text-left">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Daily Target</p>
              <p className="text-xl font-bold text-gray-900">
                {dailyTarget > 0 ? `${dailyTarget.toLocaleString()} kcal / day` : 'Set your target'}
              </p>
              {proteinTarget > 0 && (
                <p className="text-[11px] font-bold text-emerald-600 mt-0.5">
                  🥩 {proteinTarget} g protein / day
                </p>
              )}
            </div>
          </div>
          {showTargetInput ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
        </button>

        {showTargetInput && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            className="mt-4 pt-4 border-t border-gray-50"
          >
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2 block">
              Daily calorie target (kcal)
            </label>
            <div className="flex space-x-3">
              <input
                type="number"
                value={current.dailyTarget}
                onChange={e => setTarget('dailyTarget', e.target.value)}
                placeholder="e.g. 1300"
                className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-5 py-3 text-lg font-bold text-gray-800 focus:ring-2 focus:ring-amber-200 outline-none"
              />
              {dailyTarget > 0 && (
                <button
                  onClick={() => setShowTargetInput(false)}
                  className="px-6 py-3 bg-gray-900 text-white rounded-2xl font-bold text-sm hover:bg-gray-800 transition-colors"
                >
                  Set
                </button>
              )}
            </div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mt-4 mb-2 block">
              Daily protein target (g)
            </label>
            <input
              type="number"
              value={current.proteinTarget || ''}
              onChange={e => setTarget('proteinTarget', e.target.value)}
              placeholder={defaultProtein ? String(defaultProtein) : 'e.g. 110'}
              className="w-full bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3 text-lg font-bold text-emerald-900 focus:ring-2 focus:ring-emerald-200 outline-none"
            />
          </motion.div>
        )}
      </div>

      {/* Weekly Summary */}
      {dailyTarget > 0 && (
        <div className="bg-gray-900 text-white rounded-xl p-6 space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1">Weekly Objective</p>
              <p className="text-2xl font-bold">
                {dailyTarget.toLocaleString()}<span className="text-gray-400 text-base font-bold"> kcal × 7 = </span>
                {weeklyTarget.toLocaleString()} <span className="text-gray-400 text-base font-bold">kcal</span>
              </p>
            </div>
            <button
              onClick={resetWeek}
              className="p-2 rounded-full bg-gray-800 hover:bg-gray-700 transition-colors"
              title="Reset week"
            >
              <RotateCcw size={16} className="text-gray-400" />
            </button>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold uppercase tracking-wider text-gray-400">
              <span>{totalLogged.toLocaleString()} kcal logged</span>
              <span>{Math.max(0, weeklyRemaining).toLocaleString()} remaining</span>
            </div>
            <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className={`h-full rounded-full ${progressPct >= 100 ? 'bg-red-400' : 'bg-amber-500'}`}
              />
            </div>
          </div>

          <div className="flex items-center space-x-2 text-gray-400 text-xs font-bold uppercase tracking-wider">
            <span className="text-white">{checkedCount}</span>
            <span>/ 7 days completed</span>
          </div>
        </div>
      )}

      {/* Day Cards */}
      <div className="space-y-3">
        {DAYS.map((day, idx) => {
          const dayData = state.days[day.key] || {};
          const consumed = parseInt(dayData.calories) || 0;
          const isOver = dailyTarget > 0 && consumed > dailyTarget;
          const remaining = remainingAfterDay(idx);
          const hasCalories = (dayData.calories ?? '') !== '';
          const date = addDays(viewWeek, idx);
          const daySteps = steps[date] || 0;

          return (
            <motion.div
              key={day.key}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.04 }}
              className={`bg-white border rounded-2xl p-5 transition-all ${
                dayData.checked
                  ? 'border-amber-200 shadow-md ring-1 ring-amber-100'
                  : 'border-gray-100 hover:border-gray-200 shadow-sm'
              }`}
            >
              <div className="flex items-start mt-1 space-x-4">
                {/* Checkbox */}
                <button
                  onClick={() => toggleDay(day.key)}
                  className="flex-shrink-0"
                >
                  {dayData.checked
                    ? <CheckCircle2 size={28} className="text-amber-500" fill="currentColor" />
                    : <Circle size={28} className="text-gray-200" />
                  }
                </button>

                {/* Day label, date and the day's steps */}
                <div className="w-24 flex-shrink-0">
                  <p className="font-bold text-gray-800 text-base">{day.label}</p>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    {formatDay(date)}{dailyTarget > 0 && ` · / ${dailyTarget.toLocaleString()}`}
                  </p>
                  <p className={`mt-1 flex items-center gap-1 text-[11px] font-bold ${daySteps ? 'text-sky-600' : 'text-gray-300'}`}>
                    <Footprints size={11} />
                    {daySteps
                      ? `${daySteps.toLocaleString()}${date === today ? ' so far' : ''}`
                      : date > today ? '' : date === today ? 'not synced yet' : 'no steps'}
                  </p>
                </div>

                {/* Calorie input ONLY */}
                <div className="flex-1">
                  <input
                    type="number"
                    value={dayData.calories || ''}
                    onChange={e => setDayField(day.key, 'calories', e.target.value)}
                    placeholder="xxxx kcal"
                    className={`w-full bg-gray-50 border rounded-xl px-4 py-2.5 text-base font-bold outline-none focus:ring-2 transition-all ${
                      isOver
                        ? 'border-red-200 text-red-600 focus:ring-red-100'
                        : 'border-gray-100 text-gray-800 focus:ring-amber-100'
                    }`}
                  />
                </div>

                {/* Remaining arrow */}
                {dailyTarget > 0 && hasCalories && (
                  <div className="flex-shrink-0 text-right min-w-[80px]">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Remaining</p>
                    <p className={`text-sm font-bold ${remaining < 0 ? 'text-red-500' : 'text-gray-700'}`}>
                      → {remaining >= 0 ? remaining.toLocaleString() : `-${Math.abs(remaining).toLocaleString()}`} kcal
                    </p>
                  </div>
                )}
              </div>

              {/* Over budget warning */}
              {isOver && (
                <p className="mt-2 ml-[136px] text-[11px] font-bold text-red-500 uppercase tracking-wider">
                  +{(consumed - dailyTarget).toLocaleString()} kcal over target
                </p>
              )}

              {/* Macro inputs - Full width row */}
              <div className="mt-4 pt-4 border-t border-gray-100/50 grid grid-cols-3 gap-3">
                {/* Protein: highlighted with progress vs daily target (see TDEE profile). */}
                {(() => {
                  const gLogged = parseInt(dayData.protein) || 0;
                  const pct = proteinTarget > 0 ? gLogged / proteinTarget : 0;
                  const hit = pct >= 1;
                  const close = pct >= 0.8;
                  const some = pct >= 0.5;
                  const box = hit
                    ? 'bg-emerald-500 border-emerald-600 text-white placeholder:text-emerald-100/60 border-b-4 border-b-emerald-700'
                    : close
                    ? 'bg-emerald-200 border-emerald-400 text-emerald-950 placeholder:text-emerald-500/60 border-b-4 border-b-emerald-400'
                    : some
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-900 placeholder:text-emerald-400/60 border-b-4 border-b-emerald-300'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900 placeholder:text-emerald-300/60 border-b-4 border-b-emerald-200';
                  return (
                    <div className="flex flex-col space-y-1">
                      <div className="relative">
                        <input
                          type="text" inputMode="numeric" pattern="[0-9]*"
                          value={dayData.protein || ''}
                          onChange={e => setDayField(day.key, 'protein', e.target.value)}
                          placeholder="0"
                          className={`w-full text-center border rounded-xl px-2 py-2 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-400 transition-all ${box}`}
                        />
                        {hit && (
                          <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-white rounded-full flex items-center justify-center shadow text-emerald-600 text-[10px] font-black leading-none">✓</span>
                        )}
                      </div>
                      <span className={`text-[10px] font-extrabold tracking-wider text-center uppercase ${hit ? 'text-emerald-600' : 'text-emerald-500'}`}>
                        {proteinTarget > 0 ? `Protein ${gLogged}/${proteinTarget}g` : 'Protein'}
                      </span>
                    </div>
                  );
                })()}

                <div className="flex flex-col space-y-1">
                  <input
                    type="text" inputMode="numeric" pattern="[0-9]*"
                    value={dayData.carbs || ''}
                    onChange={e => setDayField(day.key, 'carbs', e.target.value)}
                    placeholder="0"
                    className="w-full text-center bg-amber-50 border border-amber-200 rounded-xl px-2 py-2 text-sm font-bold text-amber-900 outline-none focus:ring-2 focus:ring-amber-400 transition-all placeholder:text-amber-300/60 border-b-4 border-b-amber-200"
                  />
                  <span className="text-[10px] font-extrabold tracking-wider text-center text-amber-500 uppercase">Carbs</span>
                </div>

                <div className="flex flex-col space-y-1">
                  <input
                    type="text" inputMode="numeric" pattern="[0-9]*"
                    value={dayData.fats || ''}
                    onChange={e => setDayField(day.key, 'fats', e.target.value)}
                    placeholder="0"
                    className="w-full text-center bg-purple-50 border border-purple-200 rounded-xl px-2 py-2 text-sm font-bold text-purple-900 outline-none focus:ring-2 focus:ring-purple-400 transition-all placeholder:text-purple-300/60 border-b-4 border-b-purple-200"
                  />
                  <span className="text-[10px] font-extrabold tracking-wider text-center text-purple-500 uppercase">Fat</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Footer tip */}
      {dailyTarget > 0 && totalLogged > 0 && (
        <div className="text-center py-4">
          <p className="text-gray-400 text-sm font-medium">
            {weeklyRemaining > 0
              ? `${weeklyRemaining.toLocaleString()} kcal left for the week, keep going!`
              : `You've reached your weekly target of ${weeklyTarget.toLocaleString()} kcal.`}
          </p>
        </div>
      )}
    </motion.div>
  );
}
