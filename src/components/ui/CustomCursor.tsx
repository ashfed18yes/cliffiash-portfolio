import { useEffect, useRef } from 'react';
import { useFrame } from '../../hooks/useEngine';
import { damp } from '../../lib/timeline';
import '../../styles/cursor.css';

const INTERACTIVE = 'a, button, input, textarea, [data-hot], [data-dragging]';

export function CustomCursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const s = useRef({ x: 0, y: 0, ringX: 0, ringY: 0, scale: 0.6, hot: false, down: false, seen: false });

  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const page = document.documentElement;

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const c = s.current;
      c.x = e.clientX;
      c.y = e.clientY;
      c.hot = !!(e.target as Element | null)?.closest?.(INTERACTIVE);
      if (!c.seen) {
        c.seen = true;
        c.ringX = c.x;
        c.ringY = c.y;
        page.classList.add('has-cursor');
      }
    };
    const down = () => void (s.current.down = true);
    const up = () => void (s.current.down = false);
    const leave = () => {
      s.current.seen = false;
      page.classList.remove('has-cursor');
    };

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    page.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      page.removeEventListener('pointerleave', leave);
      page.classList.remove('has-cursor');
    };
  }, []);

  useFrame(({ dt }) => {
    const c = s.current;
    if (!c.seen || !dot.current || !ring.current) return;
    c.ringX = damp(c.ringX, c.x, 16, dt);
    c.ringY = damp(c.ringY, c.y, 16, dt);
    c.scale = damp(c.scale, (c.hot ? 1 : 0.6) * (c.down ? 0.8 : 1), 14, dt);
    dot.current.style.transform = `translate3d(${c.x}px, ${c.y}px, 0)`;
    ring.current.style.transform = `translate3d(${c.ringX.toFixed(1)}px, ${c.ringY.toFixed(1)}px, 0) scale(${c.scale.toFixed(3)})`;
  });

  return (
    <div className="cursor" aria-hidden="true">
      <div ref={ring} className="cursor-ring" />
      <div ref={dot} className="cursor-dot" />
    </div>
  );
}
