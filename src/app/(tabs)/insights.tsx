import { router } from 'expo-router';
import { Flame, Lock, Trophy } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { SectionHeader } from '@/components/ui/controls';
import { DotMatrix } from '@/components/ui/dot-matrix';
import { EmptyState } from '@/components/ui/empty-state';
import { Screen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { useFocus } from '@/features/focus/store';
import { FocusArea, Heatmap, WeekBars } from '@/features/stats/components/charts';
import { achievements, categoryBreakdown, dailySeries, streaks } from '@/features/stats/logic';
import { useTasks } from '@/features/tasks/store';
import { CATEGORY_META } from '@/features/tasks/types';
import { useNow } from '@/hooks/use-now';
import { addDays, fromDayKey, toDayKey } from '@/lib/date';
import { alpha, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export default function Insights() {
  const theme = useTheme();
  const today = toDayKey(useNow(60_000));
  const tasks = useTasks((s) => s.tasks);
  const sessions = useFocus((s) => s.sessions);

  const hasData = sessions.length > 0 || tasks.some((t) => t.completedAt);
  const week = dailySeries(tasks, sessions, today, 7);
  const fortnight = dailySeries(tasks, sessions, today, 14);
  // Align heatmap columns to calendar weeks, ending with the current one.
  const weekEnd = addDays(today, 6 - fromDayKey(today).getDay());
  const heat = dailySeries(tasks, sessions, weekEnd, 84);
  const { current, best } = streaks(tasks, sessions, today);
  const categories = categoryBreakdown(tasks);
  const done = categories.reduce((sum, c) => sum + c.done, 0);
  const weekTotal = week.reduce((sum, d) => sum + d.tasks, 0);
  const badges = achievements(tasks, sessions, today);
  const unlocked = badges.filter((b) => b.value >= b.target).length;

  return (
    <Screen>
      <AppText variant="display">Insights</AppText>
      <AppText tone="dim">
        {weekTotal} {weekTotal === 1 ? 'task' : 'tasks'} completed in the last 7 days
      </AppText>

      {!hasData ? (
        <EmptyState
          title="No signal yet"
          message="Complete a task or a focus session and your patterns appear here."
          action="Start focusing"
          onAction={() => router.navigate('/focus')}
        />
      ) : (
        <>
          <View style={[styles.streak, { borderColor: alpha(theme.accent, 0.35), backgroundColor: alpha(theme.accent, 0.07) }]}>
            <View style={styles.gap}>
              <View style={styles.inline}>
                <Flame size={16} color={theme.accent} />
                <AppText variant="eyebrow" tone="accent">Current streak</AppText>
              </View>
              <DotMatrix value={String(current)} dot={10} color={theme.accent} />
            </View>
            <View style={styles.right}>
              <AppText variant="title">{best}</AppText>
              <AppText variant="caption" tone="dim">best, in days</AppText>
            </View>
          </View>

          <SectionHeader title="This week" />
          <WeekBars data={week} />

          <SectionHeader title="Focus time · 14 days" />
          <FocusArea data={fortnight} />

          <SectionHeader title="Activity · 12 weeks" />
          <Heatmap data={heat} />

          <SectionHeader title="Completed by category" />
          <View style={styles.gap}>
            {categories.map((c) => (
              <View key={c.category} style={styles.category}>
                <AppText variant="label" style={styles.categoryName}>{CATEGORY_META[c.category].label}</AppText>
                <View style={[styles.track, { backgroundColor: theme.raised }]}>
                  <View style={[styles.fill, { width: `${done ? (c.done / done) * 100 : 0}%`, backgroundColor: CATEGORY_META[c.category].color }]} />
                </View>
                <AppText variant="label" tone="dim" style={styles.count}>{c.done}</AppText>
              </View>
            ))}
          </View>
        </>
      )}

      <SectionHeader title={`Achievements · ${unlocked}/${badges.length}`} />
      <View style={styles.badges}>
        {badges.map((b) => {
          const open = b.value >= b.target;
          const Icon = open ? Trophy : Lock;
          return (
            <View key={b.id} style={[styles.badge, { backgroundColor: theme.surface, borderColor: open ? alpha(theme.accent, 0.5) : theme.line }]}>
              <View style={[styles.medal, { backgroundColor: open ? theme.accent : theme.raised }]}>
                <Icon size={20} color={open ? theme.accentInk : theme.textFaint} />
              </View>
              <AppText variant="heading">{b.title}</AppText>
              <AppText variant="caption" tone="dim">{b.description}</AppText>
              <View style={[styles.progress, { backgroundColor: theme.raised }]}>
                <View style={[styles.fill, { width: `${Math.min(1, b.value / b.target) * 100}%`, backgroundColor: theme.accent }]} />
              </View>
              <AppText variant="caption" tone="faint">
                {Math.min(b.value, b.target)} / {b.target}
              </AppText>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  gap: { gap: Space.md },
  right: { alignItems: 'flex-end' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  streak: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', padding: Space.xl, borderRadius: Radius.xl, borderWidth: 1, marginTop: Space.xl },
  category: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  categoryName: { width: 68 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4 },
  count: { width: 32, textAlign: 'right' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  badge: { flexGrow: 1, flexBasis: '45%', padding: Space.lg, borderRadius: Radius.lg, borderWidth: 1, gap: 6 },
  medal: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginBottom: Space.xs },
  progress: { height: 4, borderRadius: 2, overflow: 'hidden', marginTop: Space.xs },
});
