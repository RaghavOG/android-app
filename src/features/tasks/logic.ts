import type { DayKey } from '@/lib/date';
import { toDayKey } from '@/lib/date';

import { PRIORITY_META, type Category, type Priority, type Task, type TaskDraft } from './types';

export const TITLE_MAX = 80;
export const TAG_MAX = 5;

export type StatusFilter = 'open' | 'today' | 'upcoming' | 'overdue' | 'done';

export const isOverdue = (task: Task, today: DayKey) =>
  !task.completedAt && task.due !== null && task.due < today;

/** Open tasks first; then by date, priority, time and age. */
export function compareTasks(a: Task, b: Task) {
  if (!!a.completedAt !== !!b.completedAt) return a.completedAt ? 1 : -1;
  if (a.completedAt && b.completedAt) return b.completedAt - a.completedAt;
  return (
    (a.due ?? '9999').localeCompare(b.due ?? '9999') ||
    PRIORITY_META[b.priority].weight - PRIORITY_META[a.priority].weight ||
    (a.time ?? '99').localeCompare(b.time ?? '99') ||
    a.createdAt - b.createdAt
  );
}

export function filterTasks(
  tasks: Task[],
  filters: {
    status: StatusFilter;
    query: string;
    category: Category | null;
    priority: Priority | null;
  },
  today: DayKey,
) {
  const query = filters.query.trim().toLowerCase().replace(/^#/, '');
  return tasks
    .filter((task) => {
      if (filters.status === 'done') {
        if (!task.completedAt) return false;
      } else if (task.completedAt) {
        return false;
      }
      if (filters.status === 'today' && task.due !== today) return false;
      if (filters.status === 'upcoming' && !(task.due && task.due > today)) return false;
      if (filters.status === 'overdue' && !isOverdue(task, today)) return false;
      if (filters.category && task.category !== filters.category) return false;
      if (filters.priority && task.priority !== filters.priority) return false;
      if (!query) return true;
      return [task.title, task.notes, ...task.tags].some((v) => v.toLowerCase().includes(query));
    })
    .sort(compareTasks);
}

/** The few open tasks that matter most now: due today or earlier, highest priority first. */
export function topPriorities(tasks: Task[], today: DayKey, limit = 3) {
  return tasks
    .filter((t) => !t.completedAt && t.due !== null && t.due <= today)
    .sort(
      (a, b) => PRIORITY_META[b.priority].weight - PRIORITY_META[a.priority].weight || compareTasks(a, b),
    )
    .slice(0, limit);
}

export function timelineFor(tasks: Task[], today: DayKey) {
  return tasks
    .filter((t) => t.due === today && t.time)
    .sort((a, b) => a.time!.localeCompare(b.time!));
}

/** Today's workload: everything due today or overdue, plus anything finished today. */
export function dayProgress(tasks: Task[], today: DayKey) {
  const scope = tasks.filter((t) =>
    t.completedAt ? toDayKey(t.completedAt) === today : t.due !== null && t.due <= today,
  );
  const done = scope.filter((t) => t.completedAt).length;
  return { done, total: scope.length, ratio: scope.length ? done / scope.length : 0 };
}

export function parseTags(input: string) {
  const tags = input
    .split(/[,\s]+/)
    .map((t) => t.replace(/^#+/, '').toLowerCase())
    .filter(Boolean);
  return [...new Set(tags)];
}

export type DraftErrors = Partial<Record<'title' | 'tags' | 'time', string>>;

export function validateDraft(draft: TaskDraft): DraftErrors {
  const errors: DraftErrors = {};
  const title = draft.title.trim();
  if (!title) errors.title = 'Give this task a name.';
  else if (title.length < 2) errors.title = 'Use at least 2 characters.';
  if (draft.tags.length > TAG_MAX) errors.tags = `Keep it to ${TAG_MAX} tags.`;
  else if (draft.tags.some((t) => t.length > 20)) errors.tags = 'Each tag can be up to 20 characters.';
  if (draft.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.time)) {
    errors.time = 'Use 24-hour time, like 14:30.';
  }
  return errors;
}
