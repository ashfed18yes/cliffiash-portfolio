import { useEffect, useMemo, useRef } from 'react';
import type { PointerEvent } from 'react';
import { engine } from '../lib/engine';
import type { CarouselId } from '../lib/timeline';

const TAP_DISTANCE = 6;

/** Drag or swipe to spin the carousel, tap a bubble to bring it to the front. */
export function useCarouselGestures(id: CarouselId, onTapActive?: () => void) {
  const drag = useRef({ active: false, x: 0, travelled: 0, velocity: 0, time: 0 });
  const tapActive = useRef(onTapActive);
  useEffect(() => {
    tapActive.current = onTapActive;
  });

  return useMemo(() => {
    const itemWidth = () => Math.min(280, window.innerWidth * 0.34);

    const finish = (e: PointerEvent<HTMLElement>, cancelled: boolean) => {
      const d = drag.current;
      if (!d.active) return;
      d.active = false;
      e.currentTarget.removeAttribute('data-dragging');

      if (!cancelled && Math.abs(d.travelled) < TAP_DISTANCE) {
        const hit = engine.pick?.(id, e.clientX, e.clientY) ?? null;
        engine.endDrag();
        if (hit === null) return;
        if (hit === engine.getState()[id]) tapActive.current?.();
        else engine.goToItem(id, hit);
        return;
      }
      const stale = performance.now() - d.time > 80;
      engine.endDrag(stale ? 0 : (-d.velocity * 160) / itemWidth());
    };

    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { active: true, x: e.clientX, travelled: 0, velocity: 0, time: performance.now() };
        engine.beginDrag(id);
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const d = drag.current;
        if (!d.active) {
          if (e.pointerType === 'mouse') {
            e.currentTarget.toggleAttribute('data-hot', engine.pick?.(id, e.clientX, e.clientY) != null);
          }
          return;
        }
        const now = performance.now();
        const dx = e.clientX - d.x;
        d.velocity = d.velocity * 0.6 + (dx / Math.max(1, now - d.time)) * 0.4;
        d.x = e.clientX;
        d.time = now;
        d.travelled += dx;
        if (Math.abs(d.travelled) >= TAP_DISTANCE) e.currentTarget.setAttribute('data-dragging', '');
        engine.dragBy(-dx / itemWidth());
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => finish(e, false),
      onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e, true),
      onPointerLeave: (e: PointerEvent<HTMLElement>) => {
        e.currentTarget.removeAttribute('data-hot');
        engine.pick?.(id, -1e4, -1e4);
      },
    };
  }, [id]);
}
