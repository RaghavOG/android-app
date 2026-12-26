import { router } from 'expo-router';
import { Check as CheckIcon, Trash2, Undo2 } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import ReanimatedSwipeable, { SwipeDirection } from 'react-native-gesture-handler/ReanimatedSwipeable';

import { Press } from '@/components/ui/press';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/features/ui/toast-store';
import { formatDay, formatTime, type DayKey } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { alpha, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { isOverdue } from '../logic';
import { useTasks } from '../store';
import { CATEGORY_META, type Task } from '../types';
import { Check } from './check';
import { PriorityMark } from './priority-mark';

export function deleteWithUndo(id: string) {
  haptic.warning();
  useTasks.getState().remove(id);
  useToast.getState().show({ message: 'Task deleted', action: 'Undo', onAction: useTasks.getState().restore });
}

/** A task line. Tap to open, swipe right to complete, swipe left to delete. */
export function TaskRow({ task, today }: { task: Task; today: DayKey }) {
  const theme = useTheme();
  const toggle = useTasks((s) => s.toggle);
  const done = !!task.completedAt;
  const overdue = isOverdue(task, today);
  const category = CATEGORY_META[task.category];
  const when = [task.due && formatDay(task.due, today), task.time && formatTime(task.time)].filter(Boolean).join(' · ');
  const subtasksDone = task.subtasks.filter((s) => s.done).length;

  return (
    <ReanimatedSwipeable
      overshootLeft={false}
      overshootRight={false}
      renderLeftActions={() => (
        <View style={[styles.action, { backgroundColor: theme.accent }]}>
          {done ? <Undo2 size={22} color={theme.accentInk} /> : <CheckIcon size={24} color={theme.accentInk} />}
        </View>
      )}
      renderRightActions={() => (
        <View style={[styles.action, { backgroundColor: theme.danger }]}>
          <Trash2 size={22} color="#1A0000" />
        </View>
      )}
      onSwipeableOpen={(direction) => {
        // `direction` is the finger's: rightwards reveals the left (complete) action.
        if (direction === SwipeDirection.RIGHT) {
          haptic.success();
          toggle(task.id);
        } else {
          deleteWithUndo(task.id);
        }
      }}
      containerStyle={styles.container}>
      <Press
        scaleTo={0.985}
        accessibilityLabel={`Open ${task.title}`}
        onPress={() => router.push({ pathname: '/task/[id]', params: { id: task.id } })}
        style={[
          styles.row,
          { backgroundColor: theme.surface, borderColor: overdue ? alpha(theme.danger, 0.4) : theme.line },
        ]}>
        <Check done={done} label={`Complete ${task.title}`} onToggle={() => toggle(task.id)} />
        <View style={styles.body}>
          <AppText variant="heading" tone={done ? 'faint' : 'text'} numberOfLines={2} style={done && styles.struck}>
            {task.title}
          </AppText>
          <View style={styles.meta}>
            <View style={[styles.dot, { backgroundColor: category.color }]} />
            <AppText variant="caption" tone="dim">
              {category.label}
            </AppText>
            {!!when && (
              <AppText variant="caption" tone={overdue ? 'danger' : 'faint'}>
                {overdue ? `Overdue · ${when}` : when}
              </AppText>
            )}
            {task.subtasks.length > 0 && (
              <AppText variant="caption" tone="faint">
                {subtasksDone}/{task.subtasks.length} steps
              </AppText>
            )}
            {task.tags.slice(0, 2).map((tag) => (
              <AppText key={tag} variant="caption" tone="faint">
                #{tag}
              </AppText>
            ))}
          </View>
        </View>
        <PriorityMark priority={task.priority} />
      </Press>
    </ReanimatedSwipeable>
  );
}

const styles = StyleSheet.create({
  container: { borderRadius: Radius.lg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.lg,
    padding: Space.lg,
    borderRadius: Radius.lg,
    borderWidth: 1,
  },
  body: { flex: 1, gap: Space.xs },
  struck: { textDecorationLine: 'line-through' },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: Space.sm },
  dot: { width: 7, height: 7, borderRadius: 4 },
  action: { width: 84, alignItems: 'center', justifyContent: 'center', borderRadius: Radius.lg },
});
