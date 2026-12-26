import * as Notifications from 'expo-notifications';
import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useFocus } from '@/features/focus/store';
import { useSettings } from '@/features/settings/store';
import { useTasks } from '@/features/tasks/store';

import { notificationsSupported, syncNotifications } from './notifications';

/** Keeps scheduled notifications matching the app's data, and opens the screen behind a tapped one. */
export function NotificationSync() {
  useEffect(() => {
    syncNotifications();
    const unsubscribe = [
      useTasks.subscribe((s, prev) => s.tasks !== prev.tasks && syncNotifications()),
      useFocus.subscribe((s, prev) => s.endAt !== prev.endAt && syncNotifications()),
      useSettings.subscribe(
        (s, prev) =>
          (s.reminders !== prev.reminders || s.dailyNudge !== prev.dailyNudge) && syncNotifications(),
      ),
    ];
    // Permission may have been changed in system settings while away.
    const appState = AppState.addEventListener('change', (state) => state === 'active' && syncNotifications());
    return () => {
      unsubscribe.forEach((stop) => stop());
      appState.remove();
    };
  }, []);

  return notificationsSupported ? <TapHandler /> : null;
}

function TapHandler() {
  const onboarded = useSettings((s) => s.onboarded);
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    // Server pushes set this too, so only follow paths inside the app.
    if (!onboarded || typeof url !== 'string' || !url.startsWith('/')) return;
    router.push(url as Href);
    Notifications.clearLastNotificationResponse();
  }, [response, onboarded]);

  return null;
}
