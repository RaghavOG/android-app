import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DockHeight, MaxWidth, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Ambient } from './ambient';

/** Edge-to-edge scrolling screen that clears the status bar and the floating dock. */
export function Screen({ children, glow = 0.18 }: { children: ReactNode; glow?: number }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Ambient intensity={glow} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Space.lg,
            paddingBottom: insets.bottom + DockHeight + Space.xxxl,
          },
        ]}>
        <View style={styles.column}>{children}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: Space.xl, alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxWidth },
});
