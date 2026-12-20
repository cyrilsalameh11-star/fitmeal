import { useState, useEffect, useMemo } from 'react';
import { CalendarRange } from 'lucide-react';
import {
  FIRST_WEEK, mondayOf, addDays, formatDay, weekLabel,
  readCurrentWeek, loadHistory, summarizeDays, summarizeSteps, fetchStepsByDate,
} from './weeklyLog';

// Week-by-week daily averages (calories, protein, steps) on the Progress page.
const WEEKS_SHOWN = 12;

// Up is good for protein and steps; calories stay neutral since the goal differs per person.
function Change({ now, before, goodWhenUp }) {
  if (now == null || before == null || now === before) return null;
  const up = now > before;
  const tone = goodWhenUp == null ? 'text-gray-400' : up === goodWhenUp ? 'text-emerald-600' : 'text-red-400';
  return (
    <span className={`block text-[10px] font-bold ${tone}`}>
      {up ? '▲' : '▼'} {Math.abs(now - before).toLocaleString()}
    </span>
  );
}

function Cell({ value, unit, days, before, goodWhenUp, note }) {
  return (
    <div className="text-right">
      <p className="text-sm font-bold text-gray-900 tabular-nums">
        {value != null ? value.toLocaleString() : '-'}
        {value != null && unit && <span className="hidden sm:inline text-[10px] font-bold text-gray-400"> {unit}</span>}
      </p>
      <Change now={value} before={before} goodWhenUp={goodWhenUp} />
      {days > 0 && days < 7 && <span className="block text-[9px] font-medium text-gray-300">{days} d</span>}
      {note && <span className="block text-[9px] font-bold text-sky-600">{note}</span>}
    </div>
  );
}

export default function WeeklyAveragesCard() {
  const currentMonday = mondayOf();
  // Reading the current week first rolls it into the history if a new week has started.
  const [history, setHistory] = useState(() => { readCurrentWeek(); return loadHistory(); });
  const [steps, setSteps] = useState({});

  useEffect(() => {
    const sync = () => setHistory(loadHistory());
    window.addEventListener('fitmeal-day-change', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('fitmeal-day-change', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Nothing before the week tracking started.
  const oldestShown = addDays(currentMonday, -7 * (WEEKS_SHOWN - 1));
  const from = oldestShown < FIRST_WEEK ? FIRST_WEEK : oldestShown;

  useEffect(() => {
    let cancelled = false;
    fetchStepsByDate(from, addDays(currentMonday, 6)).then((byDate) => {
      if (!cancelled) setSteps(byDate);
    });
    return () => { cancelled = true; };
  }, [from, currentMonday]);

  // Newest first. This week always shows; older weeks only when something was logged.
  const rows = useMemo(() => {
    const all = Array.from({ length: WEEKS_SHOWN }, (_, i) => {
      const weekStart = addDays(currentMonday, -7 * i);
      return { weekStart, ...summarizeDays(history[weekStart]?.days), steps: summarizeSteps(steps, weekStart) };
    });
    return all.filter((r, i) => r.weekStart >= FIRST_WEEK && (i === 0 || r.calories.days || r.protein.days || r.steps.days));
  }, [history, steps, currentMonday]);

  const byWeek = Object.fromEntries(rows.map((r) => [r.weekStart, r]));

  return (
    <div className="bg-white rounded-xl p-6 md:p-8 border border-gray-100 shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-semibold text-xl flex items-center gap-2">
          <CalendarRange size={18} className="text-amber-500" /> Weekly averages
        </h3>
        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">per day</span>
      </div>

      <div className="grid grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-3 pb-2 border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
        <span>Week</span>
        <span className="text-right">Calories<span className="sm:hidden"> kcal</span></span>
        <span className="text-right">Protein<span className="sm:hidden"> g</span></span>
        <span className="text-right">Steps</span>
      </div>

      <div className="divide-y divide-gray-50">
        {rows.map((r) => {
          const prev = byWeek[addDays(r.weekStart, -7)];
          return (
            <div key={r.weekStart} className="grid grid-cols-[1.4fr_1fr_1fr_1fr] gap-x-3 items-start py-3">
              <div>
                <p className={`text-sm font-bold ${r.weekStart === currentMonday ? 'text-amber-600' : 'text-gray-800'}`}>
                  {weekLabel(r.weekStart, currentMonday)}
                </p>
                <p className="text-[10px] font-medium text-gray-400">{formatDay(r.weekStart)} to {formatDay(addDays(r.weekStart, 6))}</p>
              </div>
              <Cell value={r.calories.avg} unit="kcal" days={r.calories.days} before={prev?.calories.avg} goodWhenUp={null} />
              <Cell value={r.protein.avg} unit="g" days={r.protein.days} before={prev?.protein.avg} goodWhenUp />
              <Cell value={r.steps.avg} days={r.steps.days} before={prev?.steps.avg} goodWhenUp
                note={r.steps.today != null ? (r.steps.today ? `today ${r.steps.today.toLocaleString()} so far` : 'today not synced yet') : null} />
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-[11px] text-gray-400 leading-relaxed">
        Tracking starts with the week of 14 Dec. Calories and protein come from Weekly Calories.
        Steps use each day&apos;s last count of the evening, so a day joins the average once it is over;
        today&apos;s running count shows as &quot;so far&quot;. Averages only count days with a value
        (&quot;5 d&quot; when the week is not complete).
      </p>
    </div>
  );
}
