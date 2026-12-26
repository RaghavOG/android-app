import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { createId } from '@/lib/id';
import { storage } from '@/lib/storage';

import type { Attachment, Task, TaskDraft } from './types';

type TasksState = {
  tasks: Task[];
  /** The last deleted task, kept in memory so it can be restored. */
  deleted: Task | null;
  add: (draft: TaskDraft) => string;
  update: (id: string, draft: TaskDraft) => void;
  toggle: (id: string) => void;
  toggleSubtask: (taskId: string, subtaskId: string) => void;
  remove: (id: string) => void;
  setAttachments: (taskId: string, next: (current: Attachment[]) => Attachment[]) => void;
  restore: () => void;
  dismissDeleted: () => void;
  replaceAll: (tasks: Task[]) => void;
};

export const useTasks = create<TasksState>()(
  persist(
    (set, get) => ({
      tasks: [],
      deleted: null,
      add: (draft) => {
        const id = createId();
        set((s) => ({
          tasks: [...s.tasks, { ...draft, id, createdAt: Date.now(), completedAt: null }],
        }));
        return id;
      },
      update: (id, draft) =>
        set((s) => ({ tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...draft } : t)) })),
      toggle: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, completedAt: t.completedAt ? null : Date.now() } : t,
          ),
        })),
      toggleSubtask: (taskId, subtaskId) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  subtasks: t.subtasks.map((x) => (x.id === subtaskId ? { ...x, done: !x.done } : x)),
                }
              : t,
          ),
        })),
      setAttachments: (taskId, next) =>
        set((s) => ({
          tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, attachments: next(t.attachments ?? []) } : t)),
        })),
      remove: (id) =>
        set({
          deleted: get().tasks.find((t) => t.id === id) ?? null,
          tasks: get().tasks.filter((t) => t.id !== id),
        }),
      restore: () => {
        const { deleted, tasks } = get();
        if (deleted) set({ tasks: [...tasks, deleted], deleted: null });
      },
      dismissDeleted: () => set({ deleted: null }),
      replaceAll: (tasks) => set({ tasks, deleted: null }),
    }),
    { name: 'nexus.tasks', version: 1, storage, partialize: (s) => ({ tasks: s.tasks }) },
  ),
);
