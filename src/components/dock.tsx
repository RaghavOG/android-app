import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { ChartNoAxesColumn, Hexagon, ListChecks, Timer, UserRound, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFocus } from '@/features/focus/store';
import { DockHeight, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { Press } from './ui/press';
import { AppText } from './ui/text';

const ITEMS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Home', icon: Hexagon },
  tasks: { label: 'Tasks', icon: ListChecks },
  focus: { label: 'Focus', icon: Timer },
  insights: { label: 'Insights', icon: ChartNoAxesColumn },
  profile: { label: 'You', icon: UserRound },
};

/** Floating glass tab bar. It steps aside while a focus session is running. */
export function Dock({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const running = useFocus((s) => s.status === 'running');

  if (running && state.routes[state.index].name === 'focus') return null;

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + Space.sm }]}>
      <Animated.View
        entering={FadeInDown.duration(300)}
        style={[styles.dock, { backgroundColor: `${theme.raised}F2`, borderColor: theme.lineStrong }]}>
        {state.routes.map((route, index) => {
          const item = ITEMS[route.name];
          if (!item) return null;
          const focused = state.index === index;
          const Icon = item.icon;
          return (
            <Animated.View key={route.key} layout={LinearTransition.springify().damping(20)}>
              <Press
                accessibilityRole="tab"
                accessibilityLabel={item.label}
                accessibilityState={{ selected: focused }}
                feedback="select"
                onPress={() => {
                  const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) navigateToTab(route.key);
                }}
                style={[styles.item, focused && { backgroundColor: theme.accent, paddingHorizontal: Space.lg }]}>
                <Icon size={21} color={focused ? theme.accentInk : theme.textDim} strokeWidth={focused ? 2.4 : 1.8} />
                {focused && (
                  <Animated.View entering={FadeIn.duration(200)}>
                    <AppText variant="label" tone="ink" numberOfLines={1} maxFontSizeMultiplier={1}>
                      {item.label}
                    </AppText>
                  </Animated.View>
                )}
              </Press>
            </Animated.View>
          );
        })}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  dock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.xs,
    height: DockHeight,
    paddingHorizontal: Space.sm,
    borderRadius: Radius.pill,
    borderWidth: 1,
    boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.sm,
    height: 52,
    minWidth: 52,
    borderRadius: Radius.pill,
  },
});
