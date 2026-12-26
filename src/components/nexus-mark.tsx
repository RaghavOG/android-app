import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/theme/use-theme';

/** The NEXUS glyph: two paths meeting at a lit node. */
export function NexusMark({ size = 28 }: { size?: number }) {
  const { accent, text } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path d="M10 40 V12 L38 36 V8" stroke={text} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Circle cx={24} cy={24} r={9} fill={accent} opacity={0.22} />
      <Circle cx={24} cy={24} r={5} fill={accent} />
    </Svg>
  );
}
