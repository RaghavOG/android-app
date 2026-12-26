import { RotateCcw, Sparkles } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Field, SectionHeader, Stepper, Toggle } from '@/components/ui/controls';
import { Press } from '@/components/ui/press';
import { Screen } from '@/components/ui/screen';
import { Sheet } from '@/components/ui/sheet';
import { AppText } from '@/components/ui/text';
import { CloudSection } from '@/features/cloud/cloud-section';
import { createDemoData } from '@/features/demo';
import { useFocus } from '@/features/focus/store';
import { PushSection } from '@/features/push/push-section';
import { notificationsSupported, requestNotificationPermission } from '@/features/notifications/notifications';
import { useSettings } from '@/features/settings/store';
import { useTasks } from '@/features/tasks/store';
import { useToast } from '@/features/ui/toast-store';
import { formatDuration } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { Accents, alpha, Radius, Space, Surfaces, type AccentKey, type SurfaceKey } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export default function Profile() {
  const theme = useTheme();
  const settings = useSettings();
  const set = settings.set;
  const completed = useTasks((s) => s.tasks.filter((t) => t.completedAt).length);
  const sessions = useFocus((s) => s.sessions);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [error, setError] = useState<string>();
  const [confirm, setConfirm] = useState<'demo' | 'reset' | null>(null);
  const minutes = sessions.reduce((sum, s) => sum + s.minutes, 0);

  const edit = () => {
    setName(settings.name);
    setRole(settings.role);
    setError(undefined);
    setEditing(true);
  };

  const saveProfile = () => {
    if (!name.trim()) {
      setError('Your name cannot be empty.');
      haptic.warning();
      return;
    }
    set({ name: name.trim(), role: role.trim() });
    haptic.success();
    setEditing(false);
  };

  const toggleNotification = async (key: 'reminders' | 'dailyNudge', value: boolean) => {
    if (value && !(await requestNotificationPermission())) {
      haptic.warning();
      useToast.getState().show({ message: 'Allow notifications for NEXUS in system settings.' });
      return;
    }
    set({ [key]: value });
  };

  const runConfirmed = () => {
    if (confirm === 'demo') {
      const data = createDemoData();
      useTasks.getState().replaceAll(data.tasks);
      useFocus.getState().replaceSessions(data.sessions);
      useToast.getState().show({ message: 'Sample data loaded' });
    } else {
      useTasks.getState().replaceAll([]);
      useFocus.getState().replaceSessions([]);
      settings.reset();
    }
    haptic.success();
    setConfirm(null);
  };

  return (
    <Screen>
      <View style={styles.hero}>
        <View style={[styles.avatarRing, { borderColor: alpha(theme.accent, 0.35), boxShadow: `0 0 48px ${alpha(theme.accent, 0.3)}` }]}>
          <View style={[styles.avatar, { backgroundColor: theme.accent }]}>
            <AppText variant="display" tone="ink">{settings.name.charAt(0).toUpperCase()}</AppText>
          </View>
        </View>
        <AppText variant="title">{settings.name}</AppText>
        <AppText tone="dim">{settings.role || 'Commander of your own day'}</AppText>
        <Press accessibilityLabel="Edit profile" onPress={edit} style={[styles.edit, { borderColor: theme.lineStrong }]}>
          <AppText variant="label">Edit profile</AppText>
        </Press>
      </View>

      <View style={[styles.totals, { borderColor: theme.line }]}>
        {[
          [String(completed), 'tasks done'],
          [String(sessions.length), 'sessions'],
          [formatDuration(minutes), 'focused'],
        ].map(([value, label]) => (
          <View key={label} style={styles.total}>
            <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit>{value}</AppText>
            <AppText variant="caption" tone="faint">{label}</AppText>
          </View>
        ))}
      </View>

      <SectionHeader title="Accent" />
      <View style={styles.swatches}>
        {(Object.keys(Accents) as AccentKey[]).map((key) => (
          <Press key={key} feedback="select" accessibilityLabel={Accents[key].label} accessibilityState={{ selected: settings.accent === key }} onPress={() => set({ accent: key })} style={styles.swatch}>
            <View style={[styles.ring, { borderColor: settings.accent === key ? Accents[key].color : 'transparent' }]}>
              <View style={[styles.color, { backgroundColor: Accents[key].color }]} />
            </View>
            <AppText variant="caption" tone={settings.accent === key ? 'text' : 'faint'} numberOfLines={1}>{Accents[key].label}</AppText>
          </Press>
        ))}
      </View>

      <SectionHeader title="Background" />
      <View style={styles.surfaces}>
        {(Object.keys(Surfaces) as SurfaceKey[]).map((key) => (
          <Press key={key} feedback="select" accessibilityState={{ selected: settings.surface === key }} onPress={() => set({ surface: key })}
            style={[styles.surface, { backgroundColor: Surfaces[key].bg, borderColor: settings.surface === key ? theme.accent : theme.lineStrong }]}>
            <AppText variant="label">{Surfaces[key].label}</AppText>
          </Press>
        ))}
      </View>

      <SectionHeader title="Focus timer" />
      <Panel>
        <Row label="Focus">
          <Stepper label="focus minutes" value={settings.focusMinutes} min={5} max={90} step={5} suffix="m" onChange={(v) => set({ focusMinutes: v })} />
        </Row>
        <Row label="Short break">
          <Stepper label="short break minutes" value={settings.shortBreakMinutes} min={1} max={15} suffix="m" onChange={(v) => set({ shortBreakMinutes: v })} />
        </Row>
        <Row label="Long break">
          <Stepper label="long break minutes" value={settings.longBreakMinutes} min={5} max={45} step={5} suffix="m" onChange={(v) => set({ longBreakMinutes: v })} />
        </Row>
        <Row label="Start breaks automatically">
          <Toggle label="Start breaks automatically" value={settings.autoBreak} onChange={(v) => set({ autoBreak: v })} />
        </Row>
        <Row label="Keep screen awake" last>
          <Toggle label="Keep screen awake" value={settings.keepAwake} onChange={(v) => set({ keepAwake: v })} />
        </Row>
      </Panel>

      {notificationsSupported && (
        <>
          <SectionHeader title="Notifications" />
          <Panel>
            <Row label="Task and timer reminders">
              <Toggle label="Task and timer reminders" value={settings.reminders} onChange={(v) => toggleNotification('reminders', v)} />
            </Row>
            <Row label="Morning plan at 9:00" last>
              <Toggle label="Morning plan at 9:00" value={settings.dailyNudge} onChange={(v) => toggleNotification('dailyNudge', v)} />
            </Row>
          </Panel>
        </>
      )}

      <SectionHeader title="App" />
      <Panel>
        <Row label="Daily task goal">
          <Stepper label="daily task goal" value={settings.dailyTaskGoal} min={1} max={20} onChange={(v) => set({ dailyTaskGoal: v })} />
        </Row>
        <Row label="Haptic feedback" last>
          <Toggle label="Haptic feedback" value={settings.haptics} onChange={(v) => set({ haptics: v })} />
        </Row>
      </Panel>

      <CloudSection />
      <PushSection />

      <SectionHeader title="Your data" />
      <View style={styles.data}>
        <Button label="Load sample data" icon={Sparkles} variant="ghost" onPress={() => setConfirm('demo')} />
        <Button label="Erase everything" icon={RotateCcw} variant="danger" onPress={() => setConfirm('reset')} />
        <AppText variant="caption" tone="faint" style={styles.center}>NEXUS 1.0 · Stays on this device unless you back up</AppText>
      </View>

      <Sheet visible={editing} onClose={() => setEditing(false)} title="Edit profile">
        <Field label="Name" value={name} maxLength={24} error={error} onChangeText={(v) => { setName(v); setError(undefined); }} />
        <Field label="Role or motto" placeholder="Designer, student, builder…" value={role} maxLength={40} onChangeText={setRole} />
        <Button label="Save" onPress={saveProfile} />
      </Sheet>

      <Sheet visible={!!confirm} onClose={() => setConfirm(null)} title={confirm === 'demo' ? 'Load sample data?' : 'Erase everything?'}>
        <AppText tone="dim">
          {confirm === 'demo'
            ? 'This replaces your current tasks and focus history.'
            : 'Tasks, focus history and preferences are permanently deleted.'}
        </AppText>
        <Button label={confirm === 'demo' ? 'Replace my data' : 'Erase'} variant="danger" onPress={runConfirmed} />
        <Button label="Cancel" variant="ghost" onPress={() => setConfirm(null)} />
      </Sheet>
    </Screen>
  );
}

function Panel({ children }: { children: ReactNode }) {
  const theme = useTheme();
  return <View style={[styles.panel, { backgroundColor: theme.surface, borderColor: theme.line }]}>{children}</View>;
}

function Row({ label, children, last }: { label: string; children: ReactNode; last?: boolean }) {
  const theme = useTheme();
  return (
    <View style={[styles.row, !last && { borderBottomWidth: 1, borderBottomColor: theme.line }]}>
      <AppText style={styles.flex}>{label}</AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  hero: { alignItems: 'center', gap: Space.xs },
  avatarRing: { padding: 6, borderRadius: 60, borderWidth: 1, marginBottom: Space.md },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  edit: { marginTop: Space.md, paddingHorizontal: Space.xl, height: 40, borderRadius: Radius.pill, borderWidth: 1, justifyContent: 'center' },
  totals: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: Space.lg, marginTop: Space.xl },
  total: { flex: 1, alignItems: 'center' },
  swatches: { flexDirection: 'row', gap: Space.sm },
  swatch: { flex: 1, alignItems: 'center', gap: Space.sm },
  ring: { padding: 4, borderRadius: 30, borderWidth: 2 },
  color: { width: 40, height: 40, borderRadius: 20 },
  surfaces: { flexDirection: 'row', gap: Space.sm },
  surface: { flex: 1, height: 64, borderRadius: Radius.md, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  panel: { borderRadius: Radius.lg, borderWidth: 1, paddingHorizontal: Space.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: Space.md, minHeight: 60 },
  data: { gap: Space.sm },
});
