import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Button } from './controls';
import { AppText } from './text';

/** A slowly orbiting satellite around a quiet core. */
function Orbit() {
  const theme = useTheme();
  const spin = useSharedValue(0);
  useEffect(() => {
    spin.set(withRepeat(withTiming(360, { duration: 9000, easing: Easing.linear }), -1));
  }, [spin]);
  const rotate = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get()}deg` }] }));

  return (
    <View style={styles.orbit}>
      <Svg width={120} height={120} style={StyleSheet.absoluteFill}>
        <Circle cx={60} cy={60} r={52} stroke={theme.lineStrong} strokeDasharray="2 7" fill="none" />
        <Circle cx={60} cy={60} r={28} stroke={theme.line} fill={theme.surface} />
        <Path d="M60 48 L64 56 L72 60 L64 64 L60 72 L56 64 L48 60 L56 56 Z" fill={theme.accent} />
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, rotate]}>
        <Svg width={120} height={120}>
          <Circle cx={60} cy={8} r={10} fill={theme.accent} opacity={0.18} />
          <Circle cx={60} cy={8} r={4} fill={theme.accent} />
        </Svg>
      </Animated.View>
    </View>
  );
}

export function EmptyState({
  title,
  message,
  action,
  onAction,
}: {
  title: string;
  message: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.wrap}>
      <Orbit />
      <AppText variant="heading" style={styles.center}>
        {title}
      </AppText>
      <AppText tone="dim" style={styles.center}>
        {message}
      </AppText>
      {action && onAction && (
        <View style={styles.action}>
          <Button label={action} onPress={onAction} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: Space.xxl, gap: Space.sm },
  orbit: { width: 120, height: 120, marginBottom: Space.md },
  center: { textAlign: 'center', maxWidth: 280 },
  action: { marginTop: Space.md },
});
