import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { NexusMark } from './nexus-mark';

/** Loading state shown while fonts and saved data are read. */
export function Boot() {
  const pulse = useSharedValue(0.4);
  useEffect(() => {
    pulse.set(withRepeat(withTiming(1, { duration: 800 }), -1, true));
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.get() }));

  return (
    <View style={styles.root} accessibilityLabel="Loading NEXUS">
      <Animated.View style={style}>
        <NexusMark size={72} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#070908' },
});
