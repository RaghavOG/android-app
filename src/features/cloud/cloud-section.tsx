import { CloudDownload, CloudUpload, Share2 } from 'lucide-react-native';
import { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';

import { Button, Field, SectionHeader } from '@/components/ui/controls';
import { Sheet } from '@/components/ui/sheet';
import { AppText } from '@/components/ui/text';
import { useToast } from '@/features/ui/toast-store';
import { apiConfigured } from '@/lib/api';
import { formatDay, toDayKey } from '@/lib/date';
import { haptic } from '@/lib/haptics';
import { Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { backUp, formatCode, restore, useCloud } from './backup';

export function CloudSection() {
  const theme = useTheme();
  const { code, lastBackupAt } = useCloud();
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string>();
  const show = useToast((s) => s.show);

  const run = async (work: () => Promise<void>, onError: (message: string) => void) => {
    setBusy(true);
    try {
      await work();
      haptic.success();
    } catch (e) {
      haptic.warning();
      onError(e instanceof Error ? e.message : 'Something went wrong.');
    }
    setBusy(false);
  };

  const save = () =>
    run(
      async () => {
        await backUp();
        show({ message: 'Backed up' });
      },
      (message) => show({ message }),
    );

  const load = () =>
    run(async () => {
      const count = await restore(input);
      setRestoring(false);
      show({ message: `Restored ${count} tasks` });
    }, setError);

  return (
    <>
      <SectionHeader title="Cloud backup" />
      <View style={styles.stack}>
        {!apiConfigured ? (
          <AppText variant="caption" tone="faint">
            This build has no server address. See docs/CLOUD.md to set one up.
          </AppText>
        ) : (
          <>
            {code && (
              <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                <AppText variant="eyebrow" tone="faint">Your backup code</AppText>
                <AppText variant="heading" tone="accent" selectable>{formatCode(code)}</AppText>
                <AppText variant="caption" tone="dim">
                  Save it somewhere safe. Anyone who has it can read your backup.
                  {lastBackupAt ? ` Last saved: ${formatDay(toDayKey(lastBackupAt), toDayKey(new Date()))}.` : ''}
                </AppText>
              </View>
            )}
            <Button label={busy ? 'Working…' : 'Back up now'} icon={CloudUpload} disabled={busy} onPress={save} />
            {code && (
              <Button
                label="Share code"
                icon={Share2}
                variant="ghost"
                onPress={() => Share.share({ message: `NEXUS backup code: ${formatCode(code)}` })}
              />
            )}
            <Button
              label="Restore from code"
              icon={CloudDownload}
              variant="ghost"
              disabled={busy}
              onPress={() => {
                setInput('');
                setError(undefined);
                setRestoring(true);
              }}
            />
          </>
        )}
      </View>

      <Sheet visible={restoring} onClose={() => setRestoring(false)} title="Restore backup">
        <AppText tone="dim">This replaces the tasks and focus history on this phone.</AppText>
        <Field
          label="Backup code"
          placeholder="XXXX-XXXX-XXXX-XXXX-XXXX-XXXX"
          value={input}
          autoCapitalize="characters"
          autoCorrect={false}
          error={error}
          onChangeText={(v) => {
            setInput(v);
            setError(undefined);
          }}
        />
        <Button label={busy ? 'Restoring…' : 'Restore'} variant="danger" disabled={busy} onPress={load} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  stack: { gap: Space.sm },
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: Space.lg, gap: Space.xs },
});
