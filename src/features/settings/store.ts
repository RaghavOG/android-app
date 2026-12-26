import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { storage } from '@/lib/storage';
import type { AccentKey, SurfaceKey } from '@/theme/tokens';

export type Settings = {
  onboarded: boolean;
  name: string;
  role: string;
  accent: AccentKey;
  surface: SurfaceKey;
  haptics: boolean;
  keepAwake: boolean;
  autoBreak: boolean;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  dailyTaskGoal: number;
  reminders: boolean;
  dailyNudge: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  name: '',
  role: '',
  accent: 'lime',
  surface: 'charcoal',
  haptics: true,
  keepAwake: true,
  autoBreak: false,
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  dailyTaskGoal: 5,
  reminders: false,
  dailyNudge: false,
};

type SettingsState = Settings & {
  set: (patch: Partial<Settings>) => void;
  reset: () => void;
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
      reset: () => set(DEFAULT_SETTINGS),
    }),
    { name: 'nexus.settings', version: 1, storage },
  ),
);
