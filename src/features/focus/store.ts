import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { useSettings } from '@/features/settings/store';
import { createId } from '@/lib/id';
import { storage } from '@/lib/storage';

export type FocusMode = 'focus' | 'short' | 'long';
export type TimerStatus = 'idle' | 'running' | 'paused';

export type FocusSession = { id: string; endedAt: number; minutes: number; taskId: string | null };

export const ROUNDS_PER_CYCLE = 4;

export function durationFor(mode: FocusMode) {
  const s = useSettings.getState();
  const minutes = { focus: s.focusMinutes, short: s.shortBreakMinutes, long: s.longBreakMinutes };
  return minutes[mode] * 60_000;
}

type FocusState = {
  mode: FocusMode;
  status: TimerStatus;
  /** Wall-clock end time while running, so the timer stays correct in the background. */
  endAt: number | null;
  /** Time left while paused. */
  remainingMs: number;
  /** Length of the current run, fixed at start so settings changes don't distort it. */
  totalMs: number;
  taskId: string | null;
  round: number;
  sessions: FocusSession[];
  start: () => void;
  pause: () => void;
  reset: () => void;
  setMode: (mode: FocusMode) => void;
  setTask: (taskId: string | null) => void;
  /** Ends the current run now that its time is up. */
  complete: () => void;
  replaceSessions: (sessions: FocusSession[]) => void;
};

export const useFocus = create<FocusState>()(
  persist(
    (set, get) => ({
      mode: 'focus',
      status: 'idle',
      endAt: null,
      remainingMs: 0,
      totalMs: 0,
      taskId: null,
      round: 0,
      sessions: [],
      start: () => {
        const { status, remainingMs, mode } = get();
        const left = status === 'paused' ? remainingMs : durationFor(mode);
        set({
          status: 'running',
          endAt: Date.now() + left,
          totalMs: status === 'paused' ? get().totalMs : left,
        });
      },
      pause: () => {
        const { endAt, status } = get();
        if (status !== 'running' || !endAt) return;
        set({ status: 'paused', endAt: null, remainingMs: Math.max(0, endAt - Date.now()) });
      },
      reset: () => set({ status: 'idle', endAt: null, remainingMs: 0 }),
      setMode: (mode) => set({ mode, status: 'idle', endAt: null, remainingMs: 0 }),
      setTask: (taskId) => set({ taskId }),
      complete: () => {
        const { mode, endAt, totalMs, taskId, round, sessions, status } = get();
        if (status !== 'running' || !endAt) return;
        if (mode === 'focus') {
          const nextRound = round + 1;
          set({
            sessions: [
              ...sessions,
              { id: createId(), endedAt: endAt, minutes: Math.round(totalMs / 60_000), taskId },
            ],
            round: nextRound,
            mode: nextRound % ROUNDS_PER_CYCLE === 0 ? 'long' : 'short',
          });
        } else {
          set({ mode: 'focus' });
        }
        set({ status: 'idle', endAt: null, remainingMs: 0 });
        if (mode === 'focus' && useSettings.getState().autoBreak) get().start();
      },
      replaceSessions: (sessions) =>
        set({ sessions, status: 'idle', endAt: null, remainingMs: 0, round: 0, mode: 'focus', taskId: null }),
    }),
    { name: 'nexus.focus', version: 1, storage },
  ),
);
