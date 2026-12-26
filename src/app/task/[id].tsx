import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Pencil, RotateCcw, Timer, Trash2 } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ambient } from '@/components/ui/ambient';
import { Button, IconButton } from '@/components/ui/controls';
import { EmptyState } from '@/components/ui/empty-state';
import { AppText } from '@/components/ui/text';
import { Attachments } from '@/features/attachments/attachments';
import { useFocus } from '@/features/focus/store';
import { Check } from '@/features/tasks/components/check';
import { PriorityMark } from '@/features/tasks/components/priority-mark';
import { deleteWithUndo } from '@/features/tasks/components/task-row';
import { isOverdue } from '@/features/tasks/logic';
import { useTasks } from '@/features/tasks/store';
import { CATEGORY_META, PRIORITY_META } from '@/features/tasks/types';
import { useNow } from '@/hooks/use-now';
import { formatDay, formatDuration, formatTime, toDayKey } from '@/lib/date';
import { MaxWidth, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const back = () => (router.canGoBack() ? router.back() : router.replace('/tasks'));

export default function TaskDetail() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const task = useTasks((s) => s.tasks.find((t) => t.id === id));
  const toggle = useTasks((s) => s.toggle);
  const toggleSubtask = useTasks((s) => s.toggleSubtask);
  const sessions = useFocus((s) => s.sessions);
  const today = toDayKey(useNow(60_000));

  const focused = sessions.filter((s) => s.taskId === id).reduce((sum, s) => sum + s.minutes, 0);

  const startFocus = () => {
    const focus = useFocus.getState();
    if (focus.status === 'idle') focus.setMode('focus');
    focus.setTask(id);
    router.dismissTo('/focus');
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <Ambient intensity={0.2} />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + Space.sm, paddingBottom: insets.bottom + Space.xl }]}>
        <View style={styles.column}>
          <View style={styles.header}>
            <IconButton icon={ArrowLeft} label="Back" onPress={back} />
            {task && (
              <View style={styles.headerActions}>
                <IconButton icon={Pencil} label="Edit task" onPress={() => router.push({ pathname: '/compose', params: { id } })} />
                <IconButton
                  icon={Trash2}
                  label="Delete task"
                  color={theme.danger}
                  onPress={() => {
                    back();
                    deleteWithUndo(id);
                  }}
                />
              </View>
            )}
          </View>

          {!task ? (
            <EmptyState title="Task not found" message="It may have been deleted." action="Go back" onAction={back} />
          ) : (
            <Animated.View entering={FadeInDown.duration(350)} style={styles.body}>
              <AppText variant="eyebrow" style={{ color: CATEGORY_META[task.category].color }}>
                {CATEGORY_META[task.category].label}
              </AppText>
              <AppText variant="display" tone={task.completedAt ? 'faint' : 'text'}>
                {task.title}
              </AppText>

              <View style={[styles.facts, { borderColor: theme.line }]}>
                <Fact label="Priority">
                  <View style={styles.inline}>
                    <PriorityMark priority={task.priority} />
                    <AppText variant="heading">{PRIORITY_META[task.priority].label}</AppText>
                  </View>
                </Fact>
                <Fact label="Due">
                  <AppText variant="heading" tone={isOverdue(task, today) ? 'danger' : 'text'}>
                    {task.due ? formatDay(task.due, today) : 'No date'}
                  </AppText>
                  {task.time && <AppText variant="caption" tone="dim">{formatTime(task.time)}</AppText>}
                </Fact>
                <Fact label="Focused">
                  <AppText variant="heading">{formatDuration(focused)}</AppText>
                </Fact>
              </View>

              {!!task.tags.length && (
                <View style={styles.tags}>
                  {task.tags.map((tag) => (
                    <View key={tag} style={[styles.tag, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                      <AppText variant="label" tone="dim">#{tag}</AppText>
                    </View>
                  ))}
                </View>
              )}

              {!!task.notes && (
                <View style={styles.section}>
                  <AppText variant="eyebrow" tone="faint">Notes</AppText>
                  <AppText selectable>{task.notes}</AppText>
                </View>
              )}

              {!!task.subtasks.length && (
                <View style={styles.section}>
                  <AppText variant="eyebrow" tone="faint">
                    Steps · {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
                  </AppText>
                  {task.subtasks.map((s) => (
                    <View key={s.id} style={[styles.step, { borderBottomColor: theme.line }]}>
                      <Check size={24} done={s.done} label={s.title} onToggle={() => toggleSubtask(task.id, s.id)} />
                      <AppText tone={s.done ? 'faint' : 'text'} style={[styles.flex, s.done && styles.struck]}>
                        {s.title}
                      </AppText>
                    </View>
                  ))}
                </View>
              )}

              <Attachments taskId={task.id} items={task.attachments ?? []} />

              <View style={styles.actions}>
                <Button
                  label={task.completedAt ? 'Reopen task' : 'Mark complete'}
                  icon={task.completedAt ? RotateCcw : undefined}
                  variant={task.completedAt ? 'ghost' : 'primary'}
                  onPress={() => toggle(task.id)}
                />
                {!task.completedAt && <Button label="Focus on this" icon={Timer} variant="ghost" onPress={startFocus} />}
              </View>
            </Animated.View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.fact}>
      <AppText variant="eyebrow" tone="faint">{label}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: Space.xl, alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxWidth },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: Space.xxl },
  headerActions: { flexDirection: 'row', gap: Space.sm },
  body: { gap: Space.lg },
  facts: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: Space.lg },
  fact: { flex: 1, gap: Space.xs },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  tag: { paddingHorizontal: Space.md, paddingVertical: 6, borderRadius: Radius.pill, borderWidth: 1 },
  section: { gap: Space.sm, marginTop: Space.sm },
  step: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingVertical: Space.md, borderBottomWidth: 1 },
  struck: { textDecorationLine: 'line-through' },
  actions: { gap: Space.sm, marginTop: Space.lg },
});
