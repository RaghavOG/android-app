import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme/use-theme';

// 5x7 glyphs, one string per row.
const GLYPHS: Record<string, string[]> = {
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['0', '0', '1', '0', '1', '0', '0'],
  '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
};

/** Numerals drawn as a lit LED grid. */
export function DotMatrix({
  value,
  dot = 6,
  color,
  ghost = true,
}: {
  value: string;
  dot?: number;
  color?: string;
  /** Show unlit dots. */
  ghost?: boolean;
}) {
  const theme = useTheme();
  const lit = color ?? theme.text;
  const glyphs = value.split('').map((c) => GLYPHS[c] ?? GLYPHS['0']);
  const columns = glyphs.reduce((sum, g) => sum + g[0].length, 0) + glyphs.length - 1;
  const width = columns * dot;
  // Offset of each glyph in grid columns, leaving one blank column between glyphs.
  const offsets = glyphs.map((_, i) => glyphs.slice(0, i).reduce((sum, g) => sum + g[0].length + 1, 0));

  return (
    <View accessible accessibilityLabel={value}>
      <Svg width={width} height={dot * 7}>
        {glyphs.map((glyph, g) =>
          glyph.map((row, y) =>
            row
              .split('')
              .map((cell, x) =>
                cell === '1' || ghost ? (
                  <Circle
                    key={`${g}-${x}-${y}`}
                    cx={(offsets[g] + x + 0.5) * dot}
                    cy={(y + 0.5) * dot}
                    r={dot * 0.4}
                    fill={cell === '1' ? lit : 'rgba(255,255,255,0.07)'}
                  />
                ) : null,
              ),
          ),
        )}
      </Svg>
    </View>
  );
}
