import type { FocusSession } from '@/features/focus/store';
import { CATEGORIES, PRIORITIES, type Category, type Priority, type Task } from '@/features/tasks/types';
import { addDays, fromDayKey, toDayKey } from '@/lib/date';
import { createId } from '@/lib/id';

/** Optional sample workspace offered during onboarding and in settings. */
export function createDemoData(now = Date.now()) {
  const today = toDayKey(now);
  const task = (
    title: string,
    category: Category,
    priority: Priority,
    offset: number,
    time: string | null = null,
    extra: Partial<Task> = {},
  ): Task => ({
    id: createId(),
    title,
    notes: '',
    priority,
    category,
    tags: [],
    due: addDays(today, offset),
    time,
    subtasks: [],
    createdAt: now - 86_400_000,
    completedAt: null,
    ...extra,
  });
  const sub = (title: string, done = false) => ({ id: createId(), title, done });

  const tasks: Task[] = [
    task('Morning run, 5 km', 'health', 'medium', 0, '07:00', { completedAt: now, tags: ['routine'] }),
    task('Review the launch checklist', 'work', 'high', 0, '09:30', {
      completedAt: now,
      tags: ['launch'],
    }),
    task('Design the onboarding flow', 'create', 'high', 0, '11:00', {
      notes: 'Three screens at most. Lead with the outcome, not the features.',
      tags: ['design', 'v2'],
      subtasks: [sub('Sketch the first screen', true), sub('Write the copy'), sub('Prototype transitions')],
    }),
    task('Ship the pull request', 'work', 'high', 0, '15:00', { tags: ['code'] }),
    task('Read 20 pages', 'study', 'low', 0, '21:00', { tags: ['habit'] }),
    task('Reply to Sam about the weekend', 'personal', 'medium', -1),
    task('Plan next sprint', 'work', 'medium', 1, '10:00'),
    task('Book dentist appointment', 'health', 'low', 3),
    task('Draft portfolio case study', 'create', 'medium', 5),
  ];

  const sessions: FocusSession[] = [];
  const history = ['Inbox zero', 'Stretch session', 'Write notes', 'Code review', 'Study block', 'Sketching'];
  for (let back = 1; back <= 70; back++) {
    // A repeatable, uneven rhythm; the most recent 8 days form an unbroken streak.
    const load = back <= 8 ? 2 + ((back * 7) % 4) : (back * 13) % 6 === 0 ? 0 : (back * 11) % 5;
    const at = fromDayKey(addDays(today, -back)).setHours(17, 0);
    for (let i = 0; i < load; i++) {
      tasks.push(
        task(
          history[(back + i) % history.length],
          CATEGORIES[(back * 3 + i) % CATEGORIES.length],
          PRIORITIES[(back + i * 2) % PRIORITIES.length],
          -back,
          null,
          { completedAt: at + i * 60_000, createdAt: at - 86_400_000 },
        ),
      );
    }
    for (let i = 0; i < Math.min(load, 3); i++) {
      sessions.push({ id: createId(), endedAt: at + i * 1_800_000, minutes: 25, taskId: null });
    }
  }
  return { tasks, sessions };
}
