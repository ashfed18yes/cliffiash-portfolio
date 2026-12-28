import { engine } from '../../lib/engine';
import { carouselCount } from '../../lib/timeline';
import type { CarouselId } from '../../lib/timeline';

interface StepButtonProps {
  id: CarouselId;
  direction: 1 | -1;
  index: number;
  label: string;
}

export function StepButton({ id, direction, index, label }: StepButtonProps) {
  const end = direction > 0 ? carouselCount(id) - 1 : 0;
  return (
    <button type="button" className="round-button" onClick={() => engine.step(id, direction)} disabled={index === end} aria-label={label}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={direction < 0 ? { rotate: '180deg' } : undefined} aria-hidden="true">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </button>
  );
}
