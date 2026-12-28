import { engine } from '../../lib/engine';
import type { CarouselId } from '../../lib/timeline';

interface TicksProps {
  id: CarouselId;
  index: number;
  names: string[];
}

/** A small ruler: one line per item, the current one stands tallest. Click any line to go there. */
export function Ticks({ id, index, names }: TicksProps) {
  return (
    <div className="ticks">
      {names.map((name, i) => (
        <button
          key={name}
          type="button"
          onClick={() => engine.goToItem(id, i)}
          aria-label={name}
          aria-current={i === index ? 'true' : undefined}
          style={{ '--near': Math.max(0, 1 - Math.abs(i - index) / 3) } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
