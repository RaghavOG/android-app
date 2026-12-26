import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/use-theme';

/** Soft pool of accent light behind a screen. */
export function Ambient({ intensity = 0.2, y = 0 }: { intensity?: number; y?: number }) {
  const { accent } = useTheme();
  const { width } = useWindowDimensions();
  const height = width * 1.15;

  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">
      <Svg width={width} height={height} style={{ marginTop: y }}>
        <Defs>
          <RadialGradient id="key" cx="85%" cy="8%" rx="75%" ry="60%" fx="85%" fy="8%">
            <Stop offset="0" stopColor={accent} stopOpacity={intensity} />
            <Stop offset="1" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="fill" cx="0%" cy="55%" rx="65%" ry="45%" fx="0%" fy="55%">
            <Stop offset="0" stopColor="#2BD9A0" stopOpacity={intensity * 0.45} />
            <Stop offset="1" stopColor="#2BD9A0" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={width} height={height} fill="url(#key)" />
        <Rect width={width} height={height} fill="url(#fill)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
