import { router, useLocalSearchParams } from 'expo-router';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated';

import { Button, Chip, IconButton, SectionHeader } from '@/components/ui/controls';
import { EmptyState } from '@/components/ui/empty-state';
import { Press } from '@/components/ui/press';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { AppText } from '@/components/ui/text';
import { TaskRow } from '@/features/tasks/components/task-row';
import { filterTasks, type StatusFilter } from '@/features/tasks/logic';
import { useTasks } from '@/features/tasks/store';
import { CATEGORIES, CATEGORY_META, PRIORITIES, PRIORITY_META, type Category, type Priority } from '@/features/tasks/types';
import { useNow } from '@/hooks/use-now';
import { toDayKey } from '@/lib/date';
import { Fonts, Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'open', label: 'All open' },
  { key: 'today', label: 'Today' },
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'done', label: 'Done' },
];

export default function TasksScreen() {
  const theme = useTheme();
  const today = toDayKey(useNow(30_000));
  const params = useLocalSearchParams<{ filter?: StatusFilter }>();
  const tasks = useTasks((s) => s.tasks);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [priority, setPriority] = useState<Priority | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // The selected status lives in the URL so other screens can deep-link to it.
  const status = FILTERS.some((f) => f.key === params.filter) ? params.filter! : 'open';
  const visible = filterTasks(tasks, { status, query, category, priority }, today);
  const openCount = tasks.filter((t) => !t.completedAt).length;
  const extraFilters = Number(!!category) + Number(!!priority);
  const narrowed = !!query || extraFilters > 0;

  const clear = () => {
    setQuery('');
    setCategory(null);
    setPriority(null);
  };

  return (
    <Screen glow={0.1}>
      <View style={styles.header}>
        <View>
          <AppText variant="display">Tasks</AppText>
          <AppText tone="dim">
            {openCount} open · {tasks.length - openCount} done
          </AppText>
        </View>
        <Press accessibilityLabel="New task" onPress={() => router.push('/compose')} style={[styles.add, { backgroundColor: theme.accent }]}>
          <Plus size={26} color={theme.accentInk} strokeWidth={2.6} />
        </Press>
      </View>

      <View style={styles.searchRow}>
        <View style={[styles.search, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Search size={18} color={theme.textFaint} />
          <TextInput
            accessibilityLabel="Search tasks"
            value={query}
            onChangeText={setQuery}
            placeholder="Search title, notes or #tag"
            placeholderTextColor={theme.textFaint}
            selectionColor={theme.accent}
            returnKeyType="search"
            autoCorrect={false}
            style={[styles.input, { color: theme.text }]}
          />
          {!!query && (
            <Press accessibilityLabel="Clear search" hitSlop={12} onPress={() => setQuery('')}>
              <X size={16} color={theme.textDim} />
            </Press>
          )}
        </View>
        <IconButton
          icon={SlidersHorizontal}
          label="Filter by category and priority"
          color={extraFilters ? theme.accent : undefined}
          onPress={() => setFiltersOpen(true)}
        />
      </View>

      <View style={styles.chips}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={status === f.key} onPress={() => router.setParams({ filter: f.key })} />
        ))}
      </View>

      <SectionHeader
        title={`${visible.length} ${visible.length === 1 ? 'result' : 'results'}`}
        action={narrowed ? 'Clear filters' : undefined}
        onAction={clear}
      />

      {visible.length === 0 ? (
        <EmptyState
          title={narrowed ? 'No matches' : status === 'done' ? 'Nothing finished yet' : 'All clear'}
          message={narrowed ? 'Try a different search or filter.' : 'Capture the next thing on your mind.'}
          action={narrowed ? 'Clear filters' : 'New task'}
          onAction={narrowed ? clear : () => router.push('/compose')}
        />
      ) : (
        <View style={styles.list}>
          {visible.map((task) => (
            <Animated.View key={task.id} entering={FadeInDown.duration(250)} exiting={FadeOut.duration(150)} layout={LinearTransition}>
              <TaskRow task={task} today={today} />
            </Animated.View>
          ))}
          <AppText variant="caption" tone="faint" style={styles.hint}>
            Swipe right to complete, left to delete.
          </AppText>
        </View>
      )}

      <Sheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters">
        <AppText variant="eyebrow" tone="faint">Category</AppText>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <Chip key={c} label={CATEGORY_META[c].label} dot={CATEGORY_META[c].color} selected={category === c} onPress={() => setCategory(category === c ? null : c)} />
          ))}
        </View>
        <AppText variant="eyebrow" tone="faint">Priority</AppText>
        <View style={styles.chips}>
          {PRIORITIES.map((p) => (
            <Chip key={p} label={PRIORITY_META[p].label} selected={priority === p} onPress={() => setPriority(priority === p ? null : p)} />
          ))}
        </View>
        <Button label={`Show ${visible.length} tasks`} onPress={() => setFiltersOpen(false)} />
        <Button label="Reset" variant="ghost" onPress={() => { setCategory(null); setPriority(null); }} />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  add: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  searchRow: { flexDirection: 'row', gap: Space.sm, alignItems: 'center', marginVertical: Space.lg },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Space.sm, height: 48, borderRadius: Radius.pill, borderWidth: 1, paddingHorizontal: Space.lg },
  input: { flex: 1, fontFamily: Fonts.regular, fontSize: 15, padding: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  list: { gap: Space.sm },
  hint: { textAlign: 'center', marginTop: Space.lg },
});
