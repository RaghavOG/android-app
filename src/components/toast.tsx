import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToast } from '@/features/ui/toast-store';
import { DockHeight, MaxWidth, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Press } from './ui/press';
import { AppText } from './ui/text';

export function Toast() {
  const toast = useToast((s) => s.toast);
  const hide = useToast((s) => s.hide);
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, 4500);
    return () => clearTimeout(timer);
  }, [toast, hide]);

  if (!toast) return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + DockHeight + Space.lg }]}>
      <Animated.View
        key={toast.id}
        entering={FadeInDown.springify()}
        exiting={FadeOutDown}
        accessibilityLiveRegion="polite"
        style={[styles.toast, { backgroundColor: theme.raised, borderColor: theme.lineStrong }]}>
        <AppText variant="label" style={styles.message} numberOfLines={2}>
          {toast.message}
        </AppText>
        {toast.action && (
          <Press
            hitSlop={12}
            onPress={() => {
              toast.onAction?.();
              hide();
            }}>
            <AppText variant="label" tone="accent">
              {toast.action}
            </AppText>
          </Press>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: Space.xl, right: Space.xl, alignItems: 'center' },
  toast: {
    width: '100%',
    maxWidth: MaxWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
    paddingHorizontal: Space.xl,
    paddingVertical: Space.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  message: { flex: 1 },
});
