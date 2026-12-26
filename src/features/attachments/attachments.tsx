import { Camera, CloudCheck, CloudUpload, FileText, Image as ImageIcon, MapPin, Paperclip, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Chip } from '@/components/ui/controls';
import { Press } from '@/components/ui/press';
import { AppText } from '@/components/ui/text';
import { useTasks } from '@/features/tasks/store';
import type { Attachment } from '@/features/tasks/types';
import { useToast } from '@/features/ui/toast-store';
import { apiConfigured } from '@/lib/api';
import { haptic } from '@/lib/haptics';
import { Radius, Space } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

import { currentLocation, discard, open, pickFile, pickPhoto, takePhoto, upload } from './actions';

export function Attachments({ taskId, items }: { taskId: string; items: Attachment[] }) {
  const theme = useTheme();
  const setAttachments = useTasks((s) => s.setAttachments);
  const [busy, setBusy] = useState<string | null>(null);

  const run = async (key: string, work: () => Promise<void>) => {
    if (busy) return;
    setBusy(key);
    try {
      await work();
    } catch (e) {
      haptic.warning();
      useToast.getState().show({ message: e instanceof Error ? e.message : 'Something went wrong.' });
    }
    setBusy(null);
  };

  const add = (key: string, source: () => Promise<Attachment | null>) =>
    run(key, async () => {
      const item = await source();
      if (!item) return;
      setAttachments(taskId, (list) => [...list, item]);
      haptic.success();
    });

  return (
    <View style={styles.section}>
      <AppText variant="eyebrow" tone="faint">Attachments{busy ? ' · working…' : ''}</AppText>
      <View style={styles.sources}>
        <Chip label="Camera" icon={Camera} onPress={() => add('camera', takePhoto)} />
        <Chip label="Photo" icon={ImageIcon} onPress={() => add('photo', pickPhoto)} />
        <Chip label="File" icon={Paperclip} onPress={() => add('file', pickFile)} />
        <Chip label="Location" icon={MapPin} onPress={() => add('location', currentLocation)} />
      </View>

      {items.map((item) => (
        <View key={item.id} style={[styles.item, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Press accessibilityLabel={`Open ${item.name}`} onPress={() => run(item.id, () => open(item))} style={styles.open}>
            {item.kind === 'photo' && item.uri ? (
              <Image source={{ uri: item.uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, { backgroundColor: theme.raised }]}>
                {item.kind === 'location' ? <MapPin size={20} color={theme.accent} /> : <FileText size={20} color={theme.accent} />}
              </View>
            )}
            <AppText variant="label" numberOfLines={2} style={styles.flex}>{item.name}</AppText>
          </Press>
          {apiConfigured && item.kind !== 'location' && (
            <Press
              accessibilityLabel={item.remoteId ? 'Uploaded' : `Upload ${item.name}`}
              disabled={!!item.remoteId}
              hitSlop={8}
              onPress={() =>
                run(item.id, async () => {
                  const remoteId = await upload(item);
                  setAttachments(taskId, (list) => list.map((a) => (a.id === item.id ? { ...a, remoteId } : a)));
                  haptic.success();
                  useToast.getState().show({ message: 'Uploaded' });
                })
              }>
              {item.remoteId ? <CloudCheck size={20} color={theme.accent} /> : <CloudUpload size={20} color={theme.textDim} />}
            </Press>
          )}
          <Press
            accessibilityLabel={`Remove ${item.name}`}
            hitSlop={8}
            onPress={() => {
              setAttachments(taskId, (list) => list.filter((a) => a.id !== item.id));
              discard(item);
            }}>
            <X size={20} color={theme.textDim} />
          </Press>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  section: { gap: Space.sm, marginTop: Space.sm },
  sources: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: Space.md, borderRadius: Radius.md, borderWidth: 1, padding: Space.sm, paddingRight: Space.md },
  open: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Space.md },
  thumb: { width: 48, height: 48, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
});
