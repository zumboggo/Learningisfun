import { useEffect, useRef, useState } from 'react';
import type { Preferences } from '@/services/study-preferences';

// Mounted per prompt. Pausing subtracts elapsed foreground time, including during arrival.
export function FocusTimer({
  seconds,
  style,
  expiry,
  paused,
  arrival,
  onReveal,
}: {
  seconds: number;
  style: Preferences['timer'];
  expiry: Preferences['expiry'];
  paused: boolean;
  arrival: number;
  onReveal: () => void;
}) {
  const node = useRef<HTMLDivElement>(null);
  const finished = useRef(false);
  const remaining = useRef(seconds * 1000 + arrival);
  const reveal = useRef(onReveal);
  reveal.current = onReveal;
  const [value, setValue] = useState(seconds);
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    let handle: ReturnType<typeof setTimeout> | undefined,
      started: number | null = null;
    function stop() {
      if (handle !== undefined) clearTimeout(handle);
      if (started !== null)
        remaining.current = Math.max(0, remaining.current - (performance.now() - started));
      started = null;
    }
    function tick() {
      if (started === null) return;
      const left = remaining.current - (performance.now() - started);
      if (left <= 0) {
        remaining.current = 0;
        started = null;
        finished.current = true;
        setExpired(true);
        setValue(0);
        if (expiry === 'reveal') reveal.current();
        if (expiry === 'haptic') navigator.vibrate?.(18);
        node.current?.style.setProperty('--remaining', '0');
        return;
      }
      const fraction = Math.min(1, left / (seconds * 1000));
      node.current?.style.setProperty('--remaining', String(fraction));
      if (style === 'number') setValue(Math.min(seconds, Math.ceil(left / 1000)));
      handle = setTimeout(
        tick,
        style === 'hidden' ? left : Math.min(left, style === 'number' ? 200 : 80),
      );
    }
    function resume() {
      stop();
      if (!paused && !document.hidden && !finished.current) {
        started = performance.now();
        tick();
      }
    }
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', resume);
    };
  }, [paused, seconds, style, expiry]);
  return (
    <div
      ref={node}
      className="recall-timer"
      data-style={style}
      data-expired={expired}
      data-action={expiry === 'haptic' && !navigator.vibrate ? 'pulse' : expiry}
      aria-hidden="true"
    >
      {style === 'number' ? value : null}
    </div>
  );
}
