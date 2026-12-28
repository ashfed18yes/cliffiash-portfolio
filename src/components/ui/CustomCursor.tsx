import { useEffect, useRef } from 'react';
import { useFrame } from '../../hooks/useEngine';
import { damp } from '../../lib/timeline';
import '../../styles/cursor.css';

const INTERACTIVE = 'a, button, input, textarea, [data-hot], [data-dragging]';

/** A dot, and a ring that follows it and grows over anything that can be clicked. */
export function CustomCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const s = useRef({ x: 0, y: 0, ringX: 0, ringY: 0, scale: 0.6, hot: false, seen: false });

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const page = document.documentElement;
    const c = s.current;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      c.x = e.clientX;
      c.y = e.clientY;
      c.hot = !!(e.target as Element | null)?.closest?.(INTERACTIVE);
      if (c.seen) return;
      c.seen = true;
      c.ringX = c.x;
      c.ringY = c.y;
      page.classList.add('has-cursor');
    };
    const leave = () => {
      c.seen = false;
      page.classList.remove('has-cursor');
    };

    window.addEventListener('pointermove', move, { passive: true });
    page.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      page.removeEventListener('pointerleave', leave);
      leave();
    };
  }, []);

  useFrame(({ dt }) => {
    const c = s.current;
    if (!c.seen || !dot.current || !ring.current) return false;
    const size = c.hot ? 1 : 0.6;
    c.ringX = damp(c.ringX, c.x, 18, dt);
    c.ringY = damp(c.ringY, c.y, 18, dt);
    c.scale = damp(c.scale, size, 12, dt);
    dot.current.style.transform = `translate3d(${c.x}px, ${c.y}px, 0)`;
    ring.current.style.transform = `translate3d(${c.ringX.toFixed(1)}px, ${c.ringY.toFixed(1)}px, 0) scale(${c.scale.toFixed(3)})`;
    return Math.abs(c.ringX - c.x) + Math.abs(c.ringY - c.y) > 0.2 || Math.abs(c.scale - size) > 0.002;
  });

  return (
    <div className="cursor" aria-hidden="true">
      <div ref={ring} className="cursor-ring" />
      <div ref={dot} className="cursor-dot" />
    </div>
  );
}
