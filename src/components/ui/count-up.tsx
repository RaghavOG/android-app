import { useEffect, useRef, useState, type ComponentProps } from 'react';

import { AppText } from './text';

/** A number that rolls to its new value. */
export function CountUp({
  value,
  suffix = '',
  ...props
}: Omit<ComponentProps<typeof AppText>, 'children'> & { value: number; suffix?: string }) {
  const [shown, setShown] = useState(0);
  const from = useRef(0);

  useEffect(() => {
    const start = from.current;
    const began = Date.now();
    let frame = requestAnimationFrame(function step() {
      const t = Math.min(1, (Date.now() - began) / 700);
      const next = Math.round(start + (value - start) * (1 - (1 - t) ** 3));
      from.current = next;
      setShown(next);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <AppText {...props}>
      {shown}
      {suffix}
    </AppText>
  );
}
