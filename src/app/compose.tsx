import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { CalendarDays, Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Chip, Field, IconButton } from '@/components/ui/controls';
import { Press } from '@/components/ui/press';
import { Sheet } from '@/components/ui/sheet';
import { AppText } from '@/components/ui/text';
import { Calendar } from '@/features/tasks/components/calendar';
import { parseTags, TITLE_MAX, validateDraft, type DraftErrors } from '@/features/tasks/logic';
import { useTasks } from '@/features/tasks/store';
import { CATEGORIES, CATEGORY_META, PRIORITIES, PRIORITY_META, type TaskDraft } from '@/features/tasks/types';
import { useNow } from '@/hooks/use-now';
import { addDays, formatDay, formatTime, toDayKey } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { createId } from '@/lib/id';
import { Fonts, MaxWidth, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const TIMES = ['09:00', '12:00', '15:00', '18:00', '21:00'];

export default function Compose() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const today = toDayKey(useNow(60_000));
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useTasks((s) => s.tasks.find((t) => t.id === id));

  const [initial] = useState<TaskDraft>(() => ({
    title: existing?.title ?? '',
    notes: existing?.notes ?? '',
    priority: existing?.priority ?? 'medium',
    category: existing?.category ?? 'work',
    tags: existing?.tags ?? [],
    due: existing ? existing.due : today,
    time: existing?.time ?? null,
    subtasks: existing?.subtasks ?? [],
  }));
  const [draft, setDraft] = useState(initial);
  const [tagText, setTagText] = useState(initial.tags.join(' '));
  const [step, setStep] = useState('');
  const [errors, setErrors] = useState<DraftErrors>({});
  const [picking, setPicking] = useState(false);
  const [saved, setSaved] = useState(false);
  const [discard, setDiscard] = useState<(() => void) | null>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial) || !!step.trim();

  usePreventRemove(dirty && !saved, ({ repeat }) => setDiscard(() => repeat));

  const patch = (values: Partial<TaskDraft>) => {
    setDraft((d) => ({ ...d, ...values }));
    setErrors({});
  };

  const addStep = () => {
    if (!step.trim()) return;
    patch({ subtasks: [...draft.subtasks, { id: createId(), title: step.trim(), done: false }] });
    setStep('');
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/tasks'));

  const save = () => {
    const pending = step.trim() ? [{ id: createId(), title: step.trim(), done: false }] : [];
    const final = {
      ...draft,
      title: draft.title.trim(),
      notes: draft.notes.trim(),
      time: draft.due ? draft.time || null : null,
      subtasks: [...draft.subtasks, ...pending],
    };
    const found = validateDraft(final);
    if (Object.keys(found).length) {
      setErrors(found);
      haptic.warning();
      return;
    }
    if (existing) useTasks.getState().update(existing.id, final);
    else useTasks.getState().add(final);
    haptic.success();
    setSaved(true);
    // Let the removal guard switch off before leaving.
    setTimeout(close, 0);
  };

  const quickDays = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
    { label: 'Next week', value: addDays(today, 7) },
  ];
  const customDay = draft.due && !quickDays.some((d) => d.value === draft.due);

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <View style={[styles.header, { paddingTop: insets.top + Space.sm }]}>
          <IconButton icon={X} label="Close" onPress={close} />
          <AppText variant="eyebrow" tone="faint">{existing ? 'Edit task' : 'New task'}</AppText>
          <View style={styles.spacer} />
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.column}>
            <View>
              <TextInput
                accessibilityLabel="Task title"
                value={draft.title}
                onChangeText={(title) => patch({ title })}
                placeholder="What needs doing?"
                placeholderTextColor={theme.textFaint}
                selectionColor={theme.accent}
                maxLength={TITLE_MAX}
                autoFocus={!existing}
                multiline
                submitBehavior="blurAndSubmit"
                style={[styles.title, { color: theme.text, borderBottomColor: errors.title ? theme.danger : theme.line }]}
              />
              {errors.title && <AppText variant="caption" tone="danger">{errors.title}</AppText>}
            </View>

            <Group label="Priority">
              {PRIORITIES.map((p) => (
                <Chip key={p} label={PRIORITY_META[p].label} selected={draft.priority === p} onPress={() => patch({ priority: p })} />
              ))}
            </Group>

            <Group label="Category">
              {CATEGORIES.map((c) => (
                <Chip key={c} label={CATEGORY_META[c].label} dot={CATEGORY_META[c].color} selected={draft.category === c} onPress={() => patch({ category: c })} />
              ))}
            </Group>

            <Group label="Due date">
              <Chip label="None" selected={!draft.due} onPress={() => patch({ due: null, time: null })} />
              {quickDays.map((d) => (
                <Chip key={d.label} label={d.label} selected={draft.due === d.value} onPress={() => patch({ due: d.value })} />
              ))}
              <Chip label={customDay ? formatDay(draft.due!, today) : 'Pick date'} icon={CalendarDays} selected={!!customDay} onPress={() => setPicking(true)} />
            </Group>

            {draft.due && (
              <>
                <Group label="Time">
                  <Chip label="Any" selected={!draft.time} onPress={() => patch({ time: null })} />
                  {TIMES.map((t) => (
                    <Chip key={t} label={formatTime(t)} selected={draft.time === t} onPress={() => patch({ time: t })} />
                  ))}
                </Group>
                <Field
                  label="Exact time (24h)"
                  placeholder="14:30"
                  keyboardType="numbers-and-punctuation"
                  maxLength={5}
                  value={draft.time ?? ''}
                  onChangeText={(time) => patch({ time: time || null })}
                  error={errors.time}
                />
              </>
            )}

            <Field label="Notes" placeholder="Details, links, context" multiline maxLength={500} value={draft.notes} onChangeText={(notes) => patch({ notes })} style={styles.notes} />

            <Field
              label="Tags"
              placeholder="design launch"
              autoCapitalize="none"
              value={tagText}
              onChangeText={(text) => {
                setTagText(text);
                patch({ tags: parseTags(text) });
              }}
              error={errors.tags}
            />

            <View style={styles.group}>
              <AppText variant="eyebrow" tone="faint">Steps</AppText>
              {draft.subtasks.map((s) => (
                <View key={s.id} style={[styles.step, { borderBottomColor: theme.line }]}>
                  <AppText style={styles.flex}>{s.title}</AppText>
                  <Press accessibilityLabel={`Remove ${s.title}`} hitSlop={12} onPress={() => patch({ subtasks: draft.subtasks.filter((x) => x.id !== s.id) })}>
                    <X size={16} color={theme.textDim} />
                  </Press>
                </View>
              ))}
              <View style={styles.addStep}>
                <TextInput
                  accessibilityLabel="Add a step"
                  value={step}
                  onChangeText={setStep}
                  onSubmitEditing={addStep}
                  submitBehavior="submit"
                  placeholder="Add a step"
                  placeholderTextColor={theme.textFaint}
                  selectionColor={theme.accent}
                  returnKeyType="done"
                  maxLength={TITLE_MAX}
                  style={[styles.stepInput, { color: theme.text, borderColor: theme.line, backgroundColor: theme.surface }]}
                />
                <IconButton icon={Plus} label="Add step" color={theme.accent} onPress={addStep} />
              </View>
            </View>
          </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + Space.md }]}>
          <View style={styles.column}>
            <Button label={existing ? 'Save changes' : 'Create task'} onPress={save} />
          </View>
        </View>
      </KeyboardAvoidingView>

      <Sheet visible={picking} onClose={() => setPicking(false)} title="Due date">
        <Calendar value={draft.due} today={today} onSelect={(due) => { patch({ due }); setPicking(false); }} />
      </Sheet>

      <Sheet visible={!!discard} onClose={() => setDiscard(null)} title="Discard changes?">
        <AppText tone="dim">Your edits have not been saved.</AppText>
        <Button
          label="Discard"
          variant="danger"
          onPress={() => {
            const leave = discard;
            setSaved(true);
            setDiscard(null);
            setTimeout(() => leave?.(), 0);
          }}
        />
        <Button label="Keep editing" variant="ghost" onPress={() => setDiscard(null)} />
      </Sheet>
    </View>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <AppText variant="eyebrow" tone="faint">{label}</AppText>
      <View style={styles.chips}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Space.xl, paddingBottom: Space.sm },
  spacer: { width: 44 },
  content: { paddingHorizontal: Space.xl, paddingBottom: Space.xl, alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxWidth, gap: Space.xl, alignSelf: 'center' },
  title: { fontFamily: Fonts.bold, fontSize: 30, letterSpacing: -0.8, paddingVertical: Space.md, borderBottomWidth: 1 },
  group: { gap: Space.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  notes: { minHeight: 96, textAlignVertical: 'top' },
  step: { flexDirection: 'row', alignItems: 'center', gap: Space.md, paddingVertical: Space.md, borderBottomWidth: 1 },
  addStep: { flexDirection: 'row', alignItems: 'center', gap: Space.sm },
  stepInput: { flex: 1, height: 48, borderRadius: 16, borderWidth: 1, paddingHorizontal: Space.lg, fontFamily: Fonts.regular, fontSize: 15 },
  footer: { paddingHorizontal: Space.xl, paddingTop: Space.md },
});
