import { useEffect, useRef, type PointerEvent } from 'react';
import { SwipeMotion, type SwipeDir } from './swipeMotion';

export type { SwipeDir } from './swipeMotion';

export function useSwipeCard(enabled: boolean, onSwipe: (direction: SwipeDir) => void, threshold=48) {
  const cardRef = useRef<HTMLDivElement>(null);
  const tracking = useRef<{ id: number; motion: SwipeMotion } | null>(null);

  function clear() {
    const el = cardRef.current;
    const id = tracking.current?.id;
    tracking.current = null;
    if (!el) return;
    if (id !== undefined && el.hasPointerCapture?.(id)) el.releasePointerCapture(id);
    delete el.dataset.dragging;
    delete el.dataset.direction;
    el.style.removeProperty('--drag');
    el.style.removeProperty('--amount');
  }

  useEffect(() => {
    const hidden = () => { if (document.hidden) clear(); };
    window.addEventListener('blur', clear);
    document.addEventListener('visibilitychange', hidden);
    return () => {
      window.removeEventListener('blur', clear);
      document.removeEventListener('visibilitychange', hidden);
    };
  }, []);

  function read(e: PointerEvent<HTMLDivElement>) {
    const gesture = tracking.current;
    if (!gesture || gesture.id !== e.pointerId) return;
    return gesture.motion.read(e.clientX, e.clientY, e.timeStamp, threshold);
  }
  return { cardRef, handlers: {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (tracking.current) { clear(); return; }
      if (!enabled || !e.isPrimary || e.button !== 0 || (e.target as Element).closest('button,a,[data-map],[data-scrollable=true]')) return;
      tracking.current = {id:e.pointerId, motion:new SwipeMotion({x:e.clientX, y:e.clientY, time:e.timeStamp})};
      e.currentTarget.setPointerCapture?.(e.pointerId);
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      const gesture = read(e);
      if (!gesture || !enabled) return;
      const el = e.currentTarget;
      el.dataset.dragging = 'true';
      el.dataset.direction = gesture.distance > 5 ? gesture.direction : '';
      el.style.setProperty('--drag', `translate3d(${gesture.dx}px,${gesture.dy}px,0) rotate(${Math.max(-8,Math.min(8,gesture.dx*.04))}deg)`);
      el.style.setProperty('--amount', String(Math.min(1,gesture.distance/threshold)));
    },
    onPointerUp(e: PointerEvent<HTMLDivElement>) {
      const gesture = read(e);
      if (!gesture) return;
      if (enabled && gesture.committed) onSwipe(gesture.direction);
      clear();
    },
    onPointerCancel: clear,
    onLostPointerCapture: clear,
  }};
}
