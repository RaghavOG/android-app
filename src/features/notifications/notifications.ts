import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { useFocus } from '@/features/focus/store';
import { useSettings } from '@/features/settings/store';
import { CATEGORY_META } from '@/features/tasks/types';
import { useTasks } from '@/features/tasks/store';
import { fromDayKey } from '@/lib/date';

const CHANNEL = 'reminders';
/** Tasks with a due date but no time are announced in the morning. */
const DEFAULT_HOUR = 9;
/** Operating systems cap pending notifications, so only the soonest are scheduled. */
const MAX_TASK_REMINDERS = 40;

export const notificationsSupported = Platform.OS !== 'web';

if (notificationsSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      // The app already shows its own message when a timer ends on screen.
      const show = notification.request.content.data?.kind !== 'focus';
      return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
    },
  });
}

async function createChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Reminders',
    // Exported through `export *`, which the import linter does not follow.
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function requestNotificationPermission() {
  if (!notificationsSupported) return false;
  // Android 13+ only shows the permission prompt once a channel exists.
  await createChannel();
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

function taskDate(due: string, time: string | null) {
  const date = fromDayKey(due);
  const [hour, minute] = time ? time.split(':').map(Number) : [DEFAULT_HOUR, 0];
  date.setHours(hour, minute, 0, 0);
  return date.getTime();
}

function at(date: number) {
  return { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL } as const;
}

async function reschedule() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { reminders, dailyNudge } = useSettings.getState();
  if (!reminders && !dailyNudge) return;
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  await createChannel();
  const now = Date.now();

  if (dailyNudge) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Plan your day', body: 'Pick the three things that matter today.', data: { url: '/tasks' } },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: DEFAULT_HOUR,
        minute: 0,
        channelId: CHANNEL,
      },
    });
  }
  if (!reminders) return;

  const upcoming = useTasks
    .getState()
    .tasks.flatMap((task) =>
      task.due && !task.completedAt ? [{ task, date: taskDate(task.due, task.time) }] : [],
    )
    .filter((item) => item.date > now)
    .sort((a, b) => a.date - b.date)
    .slice(0, MAX_TASK_REMINDERS);

  for (const { task, date } of upcoming) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: task.title,
        body: `${task.time ? 'Due now' : 'Due today'} · ${CATEGORY_META[task.category].label}`,
        data: { url: `/task/${task.id}` },
      },
      trigger: at(date),
    });
  }

  const { status, endAt, mode } = useFocus.getState();
  if (status === 'running' && endAt && endAt > now) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: mode === 'focus' ? 'Focus session complete' : 'Break over',
        body: mode === 'focus' ? 'Nice work. Take a breather.' : 'Ready for another round?',
        data: { kind: 'focus', url: '/focus' },
      },
      trigger: at(endAt),
    });
  }
}

// Runs one at a time so a quick series of edits cannot leave duplicates behind.
let queue = Promise.resolve();

export function syncNotifications() {
  if (!notificationsSupported) return;
  queue = queue.then(reschedule).catch((error) => console.warn('Could not schedule notifications', error));
}
