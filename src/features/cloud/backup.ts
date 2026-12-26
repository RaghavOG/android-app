import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { useFocus, type FocusSession } from '@/features/focus/store';
import { useSettings, type Settings } from '@/features/settings/store';
import { useTasks } from '@/features/tasks/store';
import { CATEGORIES, PRIORITIES, type Task } from '@/features/tasks/types';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';
import { Accents, Surfaces } from '@/theme/tokens';

type Backup = { version: 1; savedAt: number; tasks: Task[]; sessions: FocusSession[]; settings: Partial<Settings> };

// No 0/O or 1/I, so the code can be copied by hand. 32 symbols, so bytes map evenly.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const useCloud = create<{ code: string | null; lastBackupAt: number | null }>()(
  persist(() => ({ code: null as string | null, lastBackupAt: null as number | null }), {
    name: 'nexus.cloud',
    version: 1,
    storage,
  }),
);

export const cleanCode = (input: string) => input.toUpperCase().replace(/[^A-Z0-9]/g, '');
export const formatCode = (code: string) => code.match(/.{1,4}/g)!.join('-');

/** The code identifying this install to the server, created the first time it is needed. */
export function ensureCode() {
  const existing = useCloud.getState().code;
  if (existing) return existing;
  const code = Array.from(Crypto.getRandomBytes(24), (byte) => ALPHABET[byte % ALPHABET.length]).join('');
  useCloud.setState({ code });
  return code;
}

export const authHeaders = (code = ensureCode()) => ({
  Authorization: `Bearer ${code}`,
  'Content-Type': 'application/json',
});

export async function backUp() {
  const code = ensureCode();
  const { name, role, accent, surface, dailyTaskGoal, focusMinutes, shortBreakMinutes, longBreakMinutes } =
    useSettings.getState();
  const backup: Backup = {
    version: 1,
    savedAt: Date.now(),
    tasks: useTasks.getState().tasks,
    sessions: useFocus.getState().sessions,
    settings: { name, role, accent, surface, dailyTaskGoal, focusMinutes, shortBreakMinutes, longBreakMinutes },
  };
  await api('/api/backup', { method: 'PUT', headers: authHeaders(code), body: JSON.stringify(backup) });
  useCloud.setState({ lastBackupAt: backup.savedAt });
}

const isTask = (t: Task) =>
  typeof t?.id === 'string' &&
  typeof t.title === 'string' &&
  PRIORITIES.includes(t.priority) &&
  CATEGORIES.includes(t.category) &&
  Array.isArray(t.tags) &&
  Array.isArray(t.subtasks);

/** Replaces the data on this device with the backup saved under `input`. */
export async function restore(input: string) {
  const code = cleanCode(input);
  if (code.length !== 24) throw new Error('A backup code has 24 characters.');
  const backup = await api<Backup>('/api/backup', { headers: authHeaders(code) });
  if (backup.version !== 1 || !backup.tasks?.every(isTask) || !Array.isArray(backup.sessions)) {
    throw new Error('This backup cannot be read by this version of the app.');
  }
  const { accent, surface, ...rest } = backup.settings ?? {};
  useTasks.getState().replaceAll(backup.tasks);
  useFocus.getState().replaceSessions(backup.sessions);
  useSettings.getState().set({
    ...rest,
    ...(accent && accent in Accents ? { accent } : null),
    ...(surface && surface in Surfaces ? { surface } : null),
  });
  useCloud.setState({ code, lastBackupAt: backup.savedAt });
  return backup.tasks.length;
}
