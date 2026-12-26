import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useToast } from '@/features/ui/toast-store';
import { haptic } from '@/lib/haptics';

import { useFocus } from './store';

/** Finishes the running timer on time, whichever screen is showing. */
export function FocusEngine() {
  const endAt = useFocus((s) => s.endAt);

  useEffect(() => {
    if (!endAt) return;
    const finish = () => {
      const { mode, endAt: current, complete } = useFocus.getState();
      if (!current || Date.now() < current) return;
      complete();
      haptic.success();
      useToast.getState().show({
        message: mode === 'focus' ? 'Focus session logged. Take a breather.' : 'Break over. Ready for another round?',
      });
    };
    const timer = setTimeout(finish, Math.max(0, endAt - Date.now()));
    // Timers are throttled in the background, so check again on return.
    const subscription = AppState.addEventListener('change', (state) => state === 'active' && finish());
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [endAt]);

  return null;
}
