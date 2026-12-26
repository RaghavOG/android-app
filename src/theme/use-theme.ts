import { useSettings } from '@/features/settings/store';

import { Accents, Palette, Surfaces } from './tokens';

export function useTheme() {
  const accentKey = useSettings((s) => s.accent);
  const surfaceKey = useSettings((s) => s.surface);
  const accent = Accents[accentKey];
  return { ...Palette, ...Surfaces[surfaceKey], accent: accent.color, accentInk: accent.ink };
}

export type Theme = ReturnType<typeof useTheme>;
