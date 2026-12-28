import { useEffect, useMemo, useRef } from 'react';
import type { PointerEvent } from 'react';
import { engine } from '../lib/engine';
import type { CarouselId } from '../lib/timeline';

const TAP_DISTANCE = 6;

/** Which picture is under this point? The pictures lie below the area that catches the gestures. */
const itemAt = (x: number, y: number) => {
  for (const el of document.elementsFromPoint(x, y)) {
    const item = el.closest<HTMLElement>('[data-item]')?.dataset.item;
    if (item) return Number(item);
  }
  return null;
};

/** Drag or swipe to turn the carousel, tap an item to bring it to the front. */
export function useCarouselGestures(id: CarouselId, onTapActive?: () => void) {
  const drag = useRef({ active: false, x: 0, y: 0, travelled: 0, velocity: 0, time: 0 });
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
        const hit = itemAt(e.clientX, e.clientY);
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
        drag.current = { active: true, x: e.clientX, y: e.clientY, travelled: 0, velocity: 0, time: performance.now() };
        engine.beginDrag(id);
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const d = drag.current;
        if (!d.active) {
          if (e.pointerType === 'mouse') {
            e.currentTarget.toggleAttribute('data-hot', itemAt(e.clientX, e.clientY) !== null);
          }
          return;
        }
        const now = performance.now();
        // The project drum turns upwards, so it follows vertical dragging as well.
        const dx = e.clientX - d.x + (id === 'projects' ? e.clientY - d.y : 0);
        d.velocity = d.velocity * 0.6 + (dx / Math.max(1, now - d.time)) * 0.4;
        d.x = e.clientX;
        d.y = e.clientY;
        d.time = now;
        d.travelled += dx;
        if (Math.abs(d.travelled) >= TAP_DISTANCE) e.currentTarget.setAttribute('data-dragging', '');
        engine.dragBy(-dx / itemWidth());
      },
      onPointerUp: (e: PointerEvent<HTMLElement>) => finish(e, false),
      onPointerCancel: (e: PointerEvent<HTMLElement>) => finish(e, true),
      onPointerLeave: (e: PointerEvent<HTMLElement>) => e.currentTarget.removeAttribute('data-hot'),
    };
  }, [id]);
}
