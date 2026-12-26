export const Palette = {
  text: '#F4F7F2',
  textDim: '#A3ABA4',
  textFaint: '#7A837C',
  line: 'rgba(255,255,255,0.08)',
  lineStrong: 'rgba(255,255,255,0.16)',
  danger: '#FF5D5D',
  warning: '#FFB23E',
  info: '#5CC8FF',
} as const;

export const Accents = {
  lime: { label: 'Electric lime', color: '#C6FF3D', ink: '#0B1002' },
  neon: { label: 'Neon green', color: '#39FF88', ink: '#021208' },
  volt: { label: 'Volt', color: '#F1FF52', ink: '#121302' },
  ice: { label: 'Ice', color: '#6BE9FF', ink: '#021114' },
} as const;

export type AccentKey = keyof typeof Accents;

export const Surfaces = {
  charcoal: { label: 'Charcoal', bg: '#070908', surface: '#0F1211', raised: '#181C1A' },
  black: { label: 'Pure black', bg: '#000000', surface: '#0A0B0B', raised: '#141615' },
} as const;

export type SurfaceKey = keyof typeof Surfaces;

export const Fonts = {
  light: 'SpaceGrotesk_300Light',
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  bold: 'SpaceGrotesk_700Bold',
} as const;

export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
export const Radius = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 } as const;

/** Height of the floating tab dock, excluding the bottom safe-area inset. */
export const DockHeight = 68;
export const MaxWidth = 640;

/** Append an alpha channel to a 6-digit hex color. */
export function alpha(hex: string, opacity: number) {
  return `${hex}${Math.round(opacity * 255)
    .toString(16)
    .padStart(2, '0')}`;
}
