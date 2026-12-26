import { Send } from 'lucide-react-native';
import { useState } from 'react';

import { Button, SectionHeader } from '@/components/ui/controls';
import { useToast } from '@/features/ui/toast-store';
import { notificationsSupported } from '@/features/notifications/notifications';
import { apiConfigured } from '@/lib/api';
import { haptic } from '@/lib/haptics';

import { sendTestPush } from './push';

export function PushSection() {
  const [busy, setBusy] = useState(false);
  if (!apiConfigured || !notificationsSupported) return null;

  const send = async () => {
    setBusy(true);
    let message = 'Sent. It should arrive in a few seconds.';
    try {
      await sendTestPush();
      haptic.success();
    } catch (e) {
      haptic.warning();
      message = e instanceof Error ? e.message : 'Something went wrong.';
    }
    useToast.getState().show({ message });
    setBusy(false);
  };

  return (
    <>
      <SectionHeader title="Server notifications" />
      <Button label={busy ? 'Sending…' : 'Send me a test push'} icon={Send} variant="ghost" disabled={busy} onPress={send} />
    </>
  );
}
