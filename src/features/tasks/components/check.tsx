import { Check as CheckIcon } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { Press } from '@/components/ui/press';
import { haptic } from '@/lib/haptics';
import { useTheme } from '@/theme/use-theme';

/** Completion toggle that pops when a task is ticked off. */
export function Check({
  done,
  onToggle,
  label,
  size = 28,
}: {
  done: boolean;
  onToggle: () => void;
  label: string;
  size?: number;
}) {
  const theme = useTheme();
  const pop = useSharedValue(1);
  const fill = useSharedValue(done ? 1 : 0);

  useEffect(() => {
    fill.set(withTiming(done ? 1 : 0, { duration: 180 }));
  }, [done, fill]);

  const boxStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: fill.get(), transform: [{ scale: fill.get() }] }));

  return (
    <Press
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: done }}
      feedback="none"
      hitSlop={12}
      onPress={() => {
        if (done) {
          haptic.tap();
        } else {
          haptic.success();
          pop.set(withSequence(withTiming(1.3, { duration: 110 }), withSpring(1)));
        }
        onToggle();
      }}>
      <Animated.View
        style={[
          styles.box,
          { width: size, height: size, borderRadius: size / 2, borderColor: done ? theme.accent : theme.lineStrong },
          boxStyle,
        ]}>
        <Animated.View style={[styles.fill, { backgroundColor: theme.accent, borderRadius: size / 2 }, fillStyle]}>
          <CheckIcon size={size * 0.58} color={theme.accentInk} strokeWidth={3.5} />
        </Animated.View>
      </Animated.View>
    </Press>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 2, overflow: 'hidden' },
  fill: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
