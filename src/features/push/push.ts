import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { authHeaders } from '@/features/cloud/backup';
import { requestNotificationPermission } from '@/features/notifications/notifications';
import { api } from '@/lib/api';

async function register() {
  if (!Device.isDevice) throw new Error('Push needs a real phone, not an emulator.');
  if (Platform.OS === 'android' && isRunningInExpoGo()) {
    throw new Error('Push does not work in Expo Go. Install the APK.');
  }
  if (!(await requestNotificationPermission())) throw new Error('Allow notifications for NEXUS in system settings.');
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api('/api/push/register', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ token: data }) });
}

/** Registers this phone, then asks the server to push to it. */
export async function sendTestPush() {
  await register();
  const { accepted, errors } = await api<{ accepted: number; errors: string[] }>('/api/push/send', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ title: 'NEXUS', body: 'Sent from your server.', url: '/tasks' }),
  });
  if (!accepted) throw new Error(errors[0] ?? 'The push service rejected the message.');
}
