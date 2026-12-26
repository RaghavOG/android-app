import { useIsFocused } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { Pause, Play, RotateCcw, Target, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { Chip, IconButton, SectionHeader } from '@/components/ui/controls';
import { DotMatrix } from '@/components/ui/dot-matrix';
import { Press } from '@/components/ui/press';
import { Ring } from '@/components/ui/ring';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { AppText } from '@/components/ui/text';
import { durationFor, ROUNDS_PER_CYCLE, useFocus, type FocusMode } from '@/features/focus/store';
import { useSettings } from '@/features/settings/store';
import { todayFocus } from '@/features/stats/logic';
import { compareTasks } from '@/features/tasks/logic';
import { useTasks } from '@/features/tasks/store';
import { useNow } from '@/hooks/use-now';
import { formatClock, formatDuration, toDayKey } from '@/lib/date';
import { alpha, MaxWidth, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const MODES: { key: FocusMode; label: string }[] = [
  { key: 'focus', label: 'Focus' },
  { key: 'short', label: 'Short break' },
  { key: 'long', label: 'Long break' },
];

export default function FocusScreen() {
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const isFocused = useIsFocused();
  const { mode, status, endAt, remainingMs, totalMs, taskId, round, sessions } = useFocus();
  const { start, pause, reset, setMode, setTask } = useFocus.getState();
  // Re-render when durations change in settings.
  useSettings((s) => `${s.focusMinutes}-${s.shortBreakMinutes}-${s.longBreakMinutes}`);
  const keepAwake = useSettings((s) => s.keepAwake);
  const tasks = useTasks((s) => s.tasks);
  const now = useNow(250);
  const [choosing, setChoosing] = useState(false);

  const running = status === 'running';
  const total = status === 'idle' ? durationFor(mode) : totalMs;
  const left = running ? Math.max(0, endAt! - now) : status === 'paused' ? remainingMs : total;
  const progress = status === 'idle' ? 0 : 1 - left / total;
  const task = tasks.find((t) => t.id === taskId && !t.completedAt);
  const today = todayFocus(sessions, toDayKey(now));
  const open = tasks.filter((t) => !t.completedAt).sort(compareTasks);
  const size = Math.min(width - Space.xl * 2, height * 0.45, 380);
  const clock = formatClock(left);

  useEffect(() => {
    if (!running || !keepAwake || !isFocused) return;
    activateKeepAwakeAsync('focus').catch(() => {});
    return () => {
      deactivateKeepAwake('focus').catch(() => {});
    };
  }, [running, keepAwake, isFocused]);

  return (
    <Screen glow={running ? 0.34 : 0.18}>
      <View style={styles.header}>
        <AppText variant="display">{mode === 'focus' ? 'Focus' : 'Recharge'}</AppText>
        <AppText tone="dim">
          Round {(round % ROUNDS_PER_CYCLE) + 1} of {ROUNDS_PER_CYCLE}
        </AppText>
      </View>

      <View style={styles.modes}>
        {running ? (
          <AppText variant="eyebrow" tone="accent">In session · stay with it</AppText>
        ) : (
          MODES.map((m) => <Chip key={m.key} label={m.label} selected={mode === m.key} onPress={() => setMode(m.key)} />)
        )}
      </View>

      <View style={styles.dial}>
        <Ring size={size} stroke={12} ticks={60} duration={300} progress={progress}>
          <View accessible accessibilityRole="timer" accessibilityLabel={`${clock} remaining`} style={styles.time}>
            <DotMatrix value={clock} dot={Math.floor(size / 40)} />
            <AppText variant="eyebrow" tone="faint">
              {running ? 'Remaining' : status === 'paused' ? 'Paused' : 'Ready'}
            </AppText>
          </View>
        </Ring>
      </View>

      <View style={styles.controls}>
        <IconButton icon={RotateCcw} label="Reset timer" onPress={reset} />
        <Press
          accessibilityLabel={running ? 'Pause' : 'Start'}
          feedback="success"
          scaleTo={0.9}
          onPress={running ? pause : start}
          style={[styles.play, { backgroundColor: theme.accent, boxShadow: `0 0 48px ${alpha(theme.accent, 0.5)}` }]}>
          {running ? (
            <Pause size={34} color={theme.accentInk} fill={theme.accentInk} />
          ) : (
            <Play size={34} color={theme.accentInk} fill={theme.accentInk} />
          )}
        </Press>
        <View style={styles.spacer} />
      </View>

      <Press
        accessibilityLabel="Choose a task to focus on"
        onPress={() => setChoosing(true)}
        style={[styles.task, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Target size={20} color={theme.accent} />
        <View style={styles.flex}>
          <AppText variant="eyebrow" tone="faint">Working on</AppText>
          <AppText variant="heading" numberOfLines={1}>{task?.title ?? 'Choose a task'}</AppText>
        </View>
        {task && (
          <Press accessibilityLabel="Clear task" hitSlop={12} onPress={() => setTask(null)}>
            <X size={18} color={theme.textDim} />
          </Press>
        )}
      </Press>

      <SectionHeader title="Session statistics" />
      <View style={[styles.stats, { borderColor: theme.line }]}>
        <Stat label="Today" value={String(today.count)} unit="sessions" />
        <Stat label="Focused" value={formatDuration(today.minutes)} unit="today" />
        <Stat label="All time" value={formatDuration(sessions.reduce((sum, s) => sum + s.minutes, 0))} unit={`${sessions.length} total`} />
      </View>

      <Sheet visible={choosing} onClose={() => setChoosing(false)} title="Focus on">
        {open.length === 0 && <AppText tone="dim">No open tasks. You can still run a free session.</AppText>}
        <View style={styles.list}>
          {open.slice(0, 30).map((t) => (
            <Press
              key={t.id}
              feedback="select"
              onPress={() => {
                setTask(t.id);
                setChoosing(false);
              }}
              style={[styles.option, { borderColor: t.id === taskId ? theme.accent : theme.line, maxWidth: MaxWidth }]}>
              <AppText variant="label" numberOfLines={2}>{t.title}</AppText>
            </Press>
          ))}
        </View>
      </Sheet>
    </Screen>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <View style={styles.flex}>
      <AppText variant="eyebrow" tone="faint">{label}</AppText>
      <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit>{value}</AppText>
      <AppText variant="caption" tone="dim">{unit}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  modes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: Space.sm, minHeight: 36, marginTop: Space.lg },
  dial: { alignItems: 'center', marginVertical: Space.xl },
  time: { alignItems: 'center', gap: Space.lg },
  controls: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: Space.xxl },
  play: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center' },
  spacer: { width: 44 },
  task: { flexDirection: 'row', alignItems: 'center', gap: Space.lg, padding: Space.lg, borderRadius: Radius.lg, borderWidth: 1, marginTop: Space.xxl },
  stats: { flexDirection: 'row', gap: Space.md, borderTopWidth: 1, paddingTop: Space.lg },
  list: { gap: Space.sm },
  option: { padding: Space.lg, borderRadius: Radius.md, borderWidth: 1 },
});
