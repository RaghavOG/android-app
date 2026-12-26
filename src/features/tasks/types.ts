import type { DayKey } from '@/lib/date';

export const PRIORITIES = ['low', 'medium', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_META: Record<Priority, { label: string; weight: number }> = {
  high: { label: 'High', weight: 3 },
  medium: { label: 'Medium', weight: 2 },
  low: { label: 'Low', weight: 1 },
};

export const CATEGORIES = ['work', 'personal', 'health', 'study', 'create'] as const;
export type Category = (typeof CATEGORIES)[number];

// Order and hues are validated for color-vision deficiency on the dark surface.
export const CATEGORY_META: Record<Category, { label: string; color: string }> = {
  work: { label: 'Work', color: '#3987E5' },
  personal: { label: 'Personal', color: '#199E70' },
  health: { label: 'Health', color: '#C98500' },
  study: { label: 'Study', color: '#9085E9' },
  create: { label: 'Create', color: '#D95926' },
};

export type Subtask = { id: string; title: string; done: boolean };

export type Task = {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  category: Category;
  tags: string[];
  due: DayKey | null;
  /** `HH:mm`, only meaningful when `due` is set. */
  time: string | null;
  subtasks: Subtask[];
  createdAt: number;
  completedAt: number | null;
};

export type TaskDraft = Pick<
  Task,
  'title' | 'notes' | 'priority' | 'category' | 'tags' | 'due' | 'time' | 'subtasks'
>;
