import { useEngineState } from '../../hooks/useEngine';
import { engine } from '../../lib/engine';

/**
 * Only shown to visitors whose system asks for less motion. They get the still version
 * first, and can choose to see everything move. The choice is remembered.
 */
export function MotionSwitch() {
  const calm = useEngineState((s) => s.calm);
  if (!engine.prefersCalm) return null;
  return (
    <div className="motion-switch" data-reveal>
      <button type="button" className="button" onClick={() => engine.setCalm(!calm)}>
        {calm ? 'Turn on motion' : 'Turn off motion'}
      </button>
    </div>
  );
}
