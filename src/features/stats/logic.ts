import type { FocusSession } from '@/features/focus/store';
import { CATEGORIES, type Task } from '@/features/tasks/types';
import { addDays, fromDayKey, toDayKey, WEEKDAYS, type DayKey } from '@/lib/date';

export type DayStat = { day: DayKey; label: string; tasks: number; minutes: number };

function countByDay(tasks: Task[], sessions: FocusSession[]) {
  const map = new Map<DayKey, { tasks: number; minutes: number }>();
  const entry = (key: DayKey) => {
    let value = map.get(key);
    if (!value) map.set(key, (value = { tasks: 0, minutes: 0 }));
    return value;
  };
  for (const t of tasks) if (t.completedAt) entry(toDayKey(t.completedAt)).tasks += 1;
  for (const s of sessions) entry(toDayKey(s.endedAt)).minutes += s.minutes;
  return map;
}

/** Per-day totals for the `length` days ending today, oldest first. */
export function dailySeries(
  tasks: Task[],
  sessions: FocusSession[],
  today: DayKey,
  length: number,
): DayStat[] {
  const map = countByDay(tasks, sessions);
  return Array.from({ length }, (_, i) => {
    const day = addDays(today, i - length + 1);
    return { day, label: WEEKDAYS[fromDayKey(day).getDay()], tasks: 0, minutes: 0, ...map.get(day) };
  });
}

/** Consecutive active days. Today only breaks a streak once it is over. */
export function streaks(tasks: Task[], sessions: FocusSession[], today: DayKey) {
  const active = countByDay(tasks, sessions);
  let current = 0;
  for (let day = active.has(today) ? today : addDays(today, -1); active.has(day); day = addDays(day, -1)) {
    current += 1;
  }
  let best = 0;
  let run = 0;
  let previous: DayKey | null = null;
  for (const day of [...active.keys()].sort()) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  return { current, best };
}

export function categoryBreakdown(tasks: Task[]) {
  return CATEGORIES.map((category) => {
    const all = tasks.filter((t) => t.category === category);
    return { category, total: all.length, done: all.filter((t) => t.completedAt).length };
  });
}

export function todayFocus(sessions: FocusSession[], today: DayKey) {
  const list = sessions.filter((s) => toDayKey(s.endedAt) === today);
  return { count: list.length, minutes: list.reduce((sum, s) => sum + s.minutes, 0) };
}

export type Achievement = {
  id: string;
  title: string;
  description: string;
  value: number;
  target: number;
};

export function achievements(tasks: Task[], sessions: FocusSession[], today: DayKey): Achievement[] {
  const done = tasks.filter((t) => t.completedAt).length;
  const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);
  const { best } = streaks(tasks, sessions, today);
  const high = tasks.filter((t) => t.completedAt && t.priority === 'high').length;
  return [
    { id: 'first', title: 'Ignition', description: 'Complete your first task', value: done, target: 1 },
    { id: 'ten', title: 'Momentum', description: 'Complete 25 tasks', value: done, target: 25 },
    { id: 'streak', title: 'Unbroken', description: 'Reach a 7-day streak', value: best, target: 7 },
    { id: 'deep', title: 'Deep diver', description: 'Focus for 10 hours', value: Math.floor(minutes / 60), target: 10 },
    { id: 'high', title: 'Heavy lifter', description: 'Finish 10 high-priority tasks', value: high, target: 10 },
    { id: 'century', title: 'Centurion', description: 'Complete 100 tasks', value: done, target: 100 },
  ];
}
