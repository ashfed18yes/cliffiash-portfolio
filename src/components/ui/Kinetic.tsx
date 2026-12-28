/** Small building blocks for moving type. */
import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame } from '../../hooks/useEngine';
import { engine } from '../../lib/engine';

/**
 * The text beside a carousel. Every page is laid out once, up front, and changing item only
 * switches which one is visible. Building new text mid-scroll cost two or three frames each time.
 * Pass `pages` from outside the component, so React can skip the ones that did not change.
 */
export function Pages({ index, pages }: { index: number; pages: ReactNode[] }) {
  return (
    <div className="pages" aria-live="polite">
      {pages.map((page, i) => (
        <div key={i} data-on={i === index ? '' : undefined}>
          {page}
        </div>
      ))}
    </div>
  );
}

interface MarqueeProps {
  items: string[];
  /** The stretch of scrolling, in screens, over which it is on show. */
  from: number;
  to: number;
}

/** Screen widths travelled per screen of scrolling. */
const PACE = 0.85;

/** An endless line of words that travels with the scroll, and rests when the page does. */
export function Marquee({ items, from, to }: MarqueeProps) {
  const strip = useRef<HTMLDivElement>(null);
  const half = useRef<HTMLDivElement>(null);
  const width = useRef(0);

  useEffect(() => {
    if (!half.current) return;
    const observer = new ResizeObserver(([entry]) => {
      width.current = entry.contentRect.width;
      engine.wake();
    });
    observer.observe(half.current);
    return () => observer.disconnect();
  }, []);

  useFrame(({ progress }) => {
    if (!strip.current || !width.current || progress < from || progress > to) return;
    const x = ((progress - from) * PACE * window.innerWidth) % width.current;
    strip.current.style.transform = `translate3d(${(-x).toFixed(1)}px, 0, 0)`;
  });

  const line = items.map((item) => (
    <span key={item} className="marquee-item">
      {item}
      <i />
    </span>
  ));
  return (
    <div className="marquee" aria-hidden="true">
      <div ref={strip} className="marquee-strip">
        <div ref={half} className="marquee-half">{line}</div>
        <div className="marquee-half">{line}</div>
      </div>
    </div>
  );
}
