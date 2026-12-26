import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, G, Line, LinearGradient, Stop } from 'react-native-svg';

import { useTheme } from '@/theme/use-theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Animated progress ring with a soft halo and optional tick marks. */
export function Ring({
  size,
  stroke,
  progress,
  ticks = 0,
  duration = 900,
  children,
}: {
  size: number;
  stroke: number;
  progress: number;
  ticks?: number;
  duration?: number;
  children?: ReactNode;
}) {
  const theme = useTheme();
  const tickSpace = ticks ? 18 : 0;
  const radius = (size - stroke * 2.4) / 2 - tickSpace;
  const length = 2 * Math.PI * radius;
  const center = size / 2;
  const value = useSharedValue(0);

  useEffect(() => {
    value.set(withTiming(Math.min(1, Math.max(0, progress)), { duration, easing: Easing.out(Easing.cubic) }));
  }, [progress, duration, value]);

  const arc = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - value.get()),
    // A zero-length round cap would still paint a dot, so hide the arc entirely.
    opacity: value.get() > 0.001 ? 1 : 0,
  }));
  const halo = useAnimatedProps(() => ({
    strokeDashoffset: length * (1 - value.get()),
    opacity: value.get() > 0.001 ? 0.16 : 0,
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="arc" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={theme.accent} />
            <Stop offset="1" stopColor={theme.accent} stopOpacity={0.55} />
          </LinearGradient>
        </Defs>
        {Array.from({ length: ticks }, (_, i) => {
          const angle = (i / ticks) * 2 * Math.PI - Math.PI / 2;
          const outer = center - 2;
          const inner = outer - (i % 5 === 0 ? 10 : 5);
          return (
            <Line
              key={i}
              x1={center + Math.cos(angle) * inner}
              y1={center + Math.sin(angle) * inner}
              x2={center + Math.cos(angle) * outer}
              y2={center + Math.sin(angle) * outer}
              stroke={i / ticks < progress ? theme.accent : theme.lineStrong}
              strokeWidth={1.5}
              strokeLinecap="round"
            />
          );
        })}
        <G rotation={-90} origin={`${center}, ${center}`}>
          <Circle cx={center} cy={center} r={radius} stroke={theme.line} strokeWidth={stroke} fill="none" />
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            stroke={theme.accent}
            strokeWidth={stroke * 2.4}
            strokeLinecap="round"
            strokeDasharray={length}
            fill="none"
            animatedProps={halo}
          />
          <AnimatedCircle
            cx={center}
            cy={center}
            r={radius}
            stroke="url(#arc)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={length}
            fill="none"
            animatedProps={arc}
          />
        </G>
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
