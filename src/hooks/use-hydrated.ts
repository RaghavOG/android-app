import { useEffect, useState } from 'react';

import { useFocus } from '@/features/focus/store';
import { useSettings } from '@/features/settings/store';
import { useTasks } from '@/features/tasks/store';

const stores = [useSettings, useTasks, useFocus];
const allHydrated = () => stores.every((store) => store.persist?.hasHydrated());

/** True once saved data has been read from disk. */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const check = () => setHydrated(allHydrated());
    const unsubscribe = stores.map((store) => store.persist.onFinishHydration(check));
    check();
    return () => unsubscribe.forEach((off) => off());
  }, []);

  return hydrated;
}
