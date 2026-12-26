import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import { useSettings } from '@/features/settings/store';

const enabled = () => Platform.OS !== 'web' && useSettings.getState().haptics;
const ignore = () => {};

export const haptic = {
  tap: () => {
    if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
  },
  select: () => {
    if (enabled()) Haptics.selectionAsync().catch(ignore);
  },
  success: () => {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
  },
  warning: () => {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(ignore);
  },
};
