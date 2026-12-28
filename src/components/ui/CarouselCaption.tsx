import type { ReactNode } from 'react';
import { engine } from '../../lib/engine';
import { carouselCount } from '../../lib/timeline';
import type { CarouselId } from '../../lib/timeline';

interface CarouselCaptionProps {
  id: CarouselId;
  index: number;
  title: string;
  detail: string;
  itemName: string;
  children?: ReactNode;
}

const Arrow = ({ flip }: { flip?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={flip ? { rotate: '180deg' } : undefined} aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

export function CarouselCaption({ id, index, title, detail, itemName, children }: CarouselCaptionProps) {
  const count = carouselCount(id);
  return (
    <div className={`caption caption-${id}`} data-reveal>
      <button type="button" className="round-button" onClick={() => engine.step(id, -1)} disabled={index === 0} aria-label={`Previous ${itemName}`}>
        <Arrow flip />
      </button>
      <div className="caption-body" aria-live="polite">
        {/* A new key restarts the entrance animation for each item. */}
        <div key={index} className="caption-item">
          <h3>{title}</h3>
          <p>{detail}</p>
          {children}
        </div>
      </div>
      <button type="button" className="round-button" onClick={() => engine.step(id, 1)} disabled={index === count - 1} aria-label={`Next ${itemName}`}>
        <Arrow />
      </button>
    </div>
  );
}
