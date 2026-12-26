import { router } from 'expo-router';
import { ChartNoAxesColumn, Flame, Plus, Timer, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { NexusMark } from '@/components/nexus-mark';
import { SectionHeader } from '@/components/ui/controls';
import { CountUp } from '@/components/ui/count-up';
import { DotMatrix } from '@/components/ui/dot-matrix';
import { EmptyState } from '@/components/ui/empty-state';
import { Press } from '@/components/ui/press';
import { Ring } from '@/components/ui/ring';
import { Screen } from '@/components/ui/screen';
import { AppText } from '@/components/ui/text';
import { useFocus } from '@/features/focus/store';
import { useSettings } from '@/features/settings/store';
import { dailySeries, streaks, todayFocus } from '@/features/stats/logic';
import { Check } from '@/features/tasks/components/check';
import { PriorityMark } from '@/features/tasks/components/priority-mark';
import { dayProgress, isOverdue, timelineFor, topPriorities } from '@/features/tasks/logic';
import { useTasks } from '@/features/tasks/store';
import { CATEGORY_META, type Task } from '@/features/tasks/types';
import { useNow } from '@/hooks/use-now';
import { formatDuration, formatTime, greeting, MONTHS, toDayKey, toTimeString, WEEKDAYS } from '@/lib/date';
import { alpha, Fonts, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const openTask = (id: string) => router.push({ pathname: '/task/[id]', params: { id } });

export default function CommandCenter() {
  const theme = useTheme();
  const now = useNow();
  const date = new Date(now);
  const today = toDayKey(now);
  const name = useSettings((s) => s.name);
  const goal = useSettings((s) => s.dailyTaskGoal);
  const tasks = useTasks((s) => s.tasks);
  const toggle = useTasks((s) => s.toggle);
  const sessions = useFocus((s) => s.sessions);

  const progress = dayProgress(tasks, today);
  const priorities = topPriorities(tasks, today);
  const timeline = timelineFor(tasks, today);
  const { current: streak } = streaks(tasks, sessions, today);
  const focus = todayFocus(sessions, today);
  const week = dailySeries(tasks, sessions, today, 7);
  const weekMax = Math.max(goal, ...week.map((d) => d.tasks));
  const overdue = tasks.filter((t) => isOverdue(t, today)).length;
  const clockNow = toTimeString(date);
  const nextIndex = timeline.findIndex((t) => t.time! > clockNow);
  const nowSlot = nextIndex === -1 ? timeline.length : nextIndex;

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.brand}>
          <NexusMark size={30} />
          <AppText variant="eyebrow">Nexus</AppText>
        </View>
        <Press
          accessibilityLabel="Open profile"
          onPress={() => router.navigate('/profile')}
          style={[styles.avatar, { backgroundColor: alpha(theme.accent, 0.14), borderColor: alpha(theme.accent, 0.5) }]}>
          <AppText variant="heading" tone="accent">
            {name.charAt(0).toUpperCase()}
          </AppText>
        </Press>
      </View>

      <Animated.View entering={FadeInDown.duration(500)}>
        <AppText variant="display" tone="dim" style={styles.light}>
          {greeting(date.getHours())},
        </AppText>
        <AppText variant="display" numberOfLines={1} adjustsFontSizeToFit>
          {name}.
        </AppText>

        <View style={styles.clock}>
          <DotMatrix value={clockNow} dot={9} color={theme.accent} />
          <View style={styles.date}>
            <AppText variant="eyebrow" tone="faint">
              {WEEKDAYS[date.getDay()]}
            </AppText>
            <AppText variant="heading">
              {date.getDate()} {MONTHS[date.getMonth()].slice(0, 3)}
            </AppText>
          </View>
        </View>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.pulse}>
        <Ring size={168} stroke={13} progress={progress.ratio}>
          <CountUp value={Math.round(progress.ratio * 100)} suffix="%" variant="display" />
          <AppText variant="caption" tone="faint">
            {progress.total ? `${progress.done} of ${progress.total} done` : 'No tasks due'}
          </AppText>
        </Ring>
        <View style={styles.stats}>
          <Stat label="Streak" value={streak} suffix={streak === 1 ? ' day' : ' days'} icon={Flame} />
          <Stat label="Focused" text={formatDuration(focus.minutes)} icon={Timer} />
        </View>
      </Animated.View>

      <Press
        accessibilityLabel="This week, open insights"
        onPress={() => router.navigate('/insights')}
        style={styles.week}>
        {week.map((d) => (
          <View key={d.day} style={styles.weekColumn}>
            <View style={styles.weekTrack}>
              <View
                style={[
                  styles.weekBar,
                  {
                    height: `${Math.max(8, (d.tasks / weekMax) * 100)}%`,
                    backgroundColor: d.day === today ? theme.accent : alpha(theme.accent, 0.3),
                  },
                ]}
              />
            </View>
            <AppText variant="caption" tone={d.day === today ? 'accent' : 'faint'}>
              {d.label.charAt(0)}
            </AppText>
          </View>
        ))}
      </Press>

      <View style={styles.actions}>
        <Action label="New task" icon={Plus} primary onPress={() => router.push('/compose')} />
        <Action label="Focus" icon={Timer} onPress={() => router.navigate('/focus')} />
        <Action
          label={overdue ? `${overdue} overdue` : 'Overdue'}
          icon={TriangleAlert}
          alert={overdue > 0}
          onPress={() => router.navigate({ pathname: '/tasks', params: { filter: 'overdue' } })}
        />
        <Action label="Insights" icon={ChartNoAxesColumn} onPress={() => router.navigate('/insights')} />
      </View>

      <SectionHeader
        title="Today's priorities"
        action="All tasks"
        onAction={() => router.navigate({ pathname: '/tasks', params: { filter: 'open' } })}
      />
      {priorities.length === 0 ? (
        <EmptyState
          title={progress.done ? 'Clear skies' : 'Nothing queued'}
          message={progress.done ? 'Everything due today is done. Enjoy it.' : 'Add a task due today and it will surface here.'}
          action="Add a task"
          onAction={() => router.push('/compose')}
        />
      ) : (
        priorities.map((task, index) => (
          <Press
            key={task.id}
            scaleTo={0.985}
            accessibilityLabel={`Open ${task.title}`}
            onPress={() => openTask(task.id)}
            style={[styles.priority, { borderBottomColor: theme.line }]}>
            <AppText variant="display" style={[styles.rank, { color: index === 0 ? theme.accent : theme.textFaint }]}>
              0{index + 1}
            </AppText>
            <View style={styles.flex}>
              <AppText variant="heading" numberOfLines={2}>
                {task.title}
              </AppText>
              <View style={styles.meta}>
                <PriorityMark priority={task.priority} />
                <AppText variant="caption" tone={isOverdue(task, today) ? 'danger' : 'dim'}>
                  {CATEGORY_META[task.category].label}
                  {isOverdue(task, today) ? ' · Overdue' : task.time ? ` · ${formatTime(task.time)}` : ''}
                </AppText>
              </View>
            </View>
            <Check done={false} label={`Complete ${task.title}`} onToggle={() => toggle(task.id)} />
          </Press>
        ))
      )}

      <SectionHeader title="Timeline" />
      {timeline.length === 0 ? (
        <AppText tone="dim">Give a task a time today to plot it on your timeline.</AppText>
      ) : (
        <View>
          {timeline.map((task, index) => (
            <View key={task.id}>
              {index === nowSlot && <NowMarker time={clockNow} />}
              <TimelineItem task={task} last={index === timeline.length - 1} onToggle={() => toggle(task.id)} />
            </View>
          ))}
          {nowSlot === timeline.length && <NowMarker time={clockNow} />}
        </View>
      )}
    </Screen>
  );
}

function Stat({
  label,
  value,
  suffix,
  text,
  icon: Icon,
}: {
  label: string;
  value?: number;
  suffix?: string;
  text?: string;
  icon: LucideIcon;
}) {
  const theme = useTheme();
  return (
    <View style={[styles.stat, { borderLeftColor: theme.line }]}>
      <View style={styles.meta}>
        <Icon size={13} color={theme.accent} />
        <AppText variant="eyebrow" tone="faint">
          {label}
        </AppText>
      </View>
      {value === undefined ? (
        <AppText variant="title">{text}</AppText>
      ) : (
        <CountUp value={value} suffix={suffix} variant="title" />
      )}
    </View>
  );
}

function Action({
  label,
  icon: Icon,
  onPress,
  primary,
  alert,
}: {
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  primary?: boolean;
  alert?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.action}>
      <Press
        onPress={onPress}
        accessibilityLabel={label}
        style={[
          styles.actionIcon,
          primary
            ? { backgroundColor: theme.accent, borderColor: theme.accent, boxShadow: `0 6px 24px ${alpha(theme.accent, 0.4)}` }
            : { backgroundColor: theme.surface, borderColor: alert ? alpha(theme.danger, 0.6) : theme.line },
        ]}>
        <Icon size={22} color={primary ? theme.accentInk : alert ? theme.danger : theme.text} />
      </Press>
      <AppText variant="caption" tone="dim" numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

function NowMarker({ time }: { time: string }) {
  const theme = useTheme();
  return (
    <View style={styles.now}>
      <AppText variant="eyebrow" tone="accent" style={styles.nowLabel}>
        Now
      </AppText>
      <View style={[styles.nowDot, { backgroundColor: theme.accent, boxShadow: `0 0 12px ${theme.accent}` }]} />
      <View style={[styles.nowLine, { backgroundColor: alpha(theme.accent, 0.5) }]} />
      <AppText variant="caption" tone="accent">
        {formatTime(time)}
      </AppText>
    </View>
  );
}

function TimelineItem({ task, last, onToggle }: { task: Task; last: boolean; onToggle: () => void }) {
  const theme = useTheme();
  const done = !!task.completedAt;
  const [clock, period] = formatTime(task.time!).split(' ');
  const color = CATEGORY_META[task.category].color;
  return (
    <View style={styles.timeRow}>
      <View style={styles.timeColumn}>
        <AppText variant="label" tone={done ? 'faint' : 'text'}>
          {clock}
        </AppText>
        <AppText variant="caption" tone="faint">
          {period}
        </AppText>
      </View>
      <View style={styles.rail}>
        <View style={[styles.node, { borderColor: color, backgroundColor: done ? color : theme.bg }]} />
        {!last && <View style={[styles.line, { backgroundColor: theme.line }]} />}
      </View>
      <Press
        scaleTo={0.98}
        accessibilityLabel={`Open ${task.title}`}
        onPress={() => openTask(task.id)}
        style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={styles.flex}>
          <AppText variant="label" tone={done ? 'faint' : 'text'} numberOfLines={2} style={done && styles.struck}>
            {task.title}
          </AppText>
          <AppText variant="caption" tone="faint">
            {CATEGORY_META[task.category].label}
          </AppText>
        </View>
        <Check size={24} done={done} label={`Complete ${task.title}`} onToggle={onToggle} />
      </Press>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  light: { fontFamily: Fonts.light },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Space.xl },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  avatar: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  clock: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: Space.xl },
  date: { alignItems: 'flex-end' },
  pulse: { flexDirection: 'row', alignItems: 'center', gap: Space.lg, marginTop: Space.xxl },
  stats: { flex: 1, gap: Space.xl },
  stat: { borderLeftWidth: 1, paddingLeft: Space.lg, gap: Space.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  week: { flexDirection: 'row', gap: Space.sm, marginTop: Space.xl },
  weekColumn: { flex: 1, alignItems: 'center', gap: 6 },
  weekTrack: { height: 40, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  weekBar: { width: 10, borderRadius: 4 },
  actions: { flexDirection: 'row', gap: Space.sm, marginTop: Space.xxl },
  action: { flex: 1, alignItems: 'center', gap: Space.sm },
  actionIcon: { width: 58, height: 58, borderRadius: 29, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  priority: { flexDirection: 'row', alignItems: 'center', gap: Space.lg, paddingVertical: Space.lg, borderBottomWidth: 1 },
  rank: { width: 60, fontFamily: Fonts.light },
  now: { flexDirection: 'row', alignItems: 'center', gap: Space.sm, paddingVertical: Space.sm },
  nowLabel: { width: 46 },
  nowDot: { width: 8, height: 8, borderRadius: 4, marginHorizontal: 4 },
  nowLine: { flex: 1, height: 1 },
  timeRow: { flexDirection: 'row', gap: Space.sm },
  timeColumn: { width: 46, paddingTop: Space.md },
  rail: { width: 16, alignItems: 'center', paddingTop: Space.lg + 2 },
  node: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  line: { width: 1, flex: 1, marginTop: 4, marginBottom: -Space.lg },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.md,
    padding: Space.md,
    marginBottom: Space.sm,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  struck: { textDecorationLine: 'line-through' },
});
