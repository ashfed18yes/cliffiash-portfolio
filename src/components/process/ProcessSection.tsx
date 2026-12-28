import { useRef } from 'react';
import { useFrame, useReveal } from '../../hooks/useEngine';
import { RANGES, clamp, inRange, smoothstep } from '../../lib/timeline';
import '../../styles/process.css';

const STEPS = [
  { word: 'Ideas', text: 'It starts with the problem, and the people who have it.' },
  { word: 'Design', text: 'Layout, type and motion get worked out before the code.' },
  { word: 'Develop', text: 'React, Kotlin or Spring Boot, whichever fits the job.' },
  { word: 'Deploy', text: 'It goes live, gets used, and keeps getting better.' },
];

/** Four huge words that fill with light one after another as you scroll. */
export function ProcessSection() {
  const root = useRef<HTMLElement>(null);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const last = useRef(-1);
  useReveal(root, { enter: RANGES.processEnter, exit: RANGES.processExit });

  useFrame(({ progress }) => {
    const read = inRange(progress, RANGES.processRead) * STEPS.length;
    if (read === last.current) return;
    last.current = read;
    rows.current.forEach((row, i) => {
      if (!row) return;
      const fill = smoothstep(clamp((read - i) * 1.25));
      const [word, note] = row.children as unknown as HTMLElement[];
      // A window slides open while the word inside slides back, so only positions change.
      const light = word.lastElementChild as HTMLElement;
      const shift = ((fill - 1) * 100).toFixed(2);
      light.style.transform = `translate3d(${shift}%, 0, 0)`;
      (light.firstElementChild as HTMLElement).style.transform = `translate3d(${-shift}%, 0, 0)`;
      const show = clamp(fill * 2 - 0.9);
      note.style.opacity = show.toFixed(3);
      note.style.transform = `translate3d(${((1 - show) * 24).toFixed(1)}px, 0, 0)`;
    });
  });

  return (
    <section ref={root} className="section process" aria-label="How I work">
      <h2 className="section-title" data-reveal>
        How I work
      </h2>
      <ol>
        {STEPS.map((step, i) => (
          <li key={step.word} ref={(el) => void (rows.current[i] = el)} data-reveal>
            <h3>
              {step.word}
              <span className="process-light" aria-hidden="true">
                <span>{step.word}</span>
              </span>
            </h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
