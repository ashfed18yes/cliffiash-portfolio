import { useEffect, useRef } from 'react';
import { useFrame, useReveal } from '../../hooks/useEngine';
import { write } from '../../lib/camera';
import { engine } from '../../lib/engine';
import { RANGES, clamp, easeOut, inRange, smoothstep } from '../../lib/timeline';
import { MotionSwitch } from '../ui/MotionSwitch';
import '../../styles/hero.css';

const NAME = ['ANKIT', 'SHARMA'];
const COUNT = NAME.join('').length;

/** Letters rise in one by one, and the two lines part like a curtain on scroll. */
function HeroName() {
  const root = useRef<HTMLDivElement>(null);
  const lines = useRef<(HTMLSpanElement | null)[]>([]);
  const letters = useRef<HTMLElement[]>([]);

  useEffect(() => {
    letters.current = Array.from(root.current?.querySelectorAll<HTMLElement>('i') ?? []);
  }, []);

  useFrame(({ intro, progress }) => {
    if (!root.current) return;
    const gone = inRange(progress, RANGES.heroExit);
    const visible = intro > 0 && gone < 1;
    root.current.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return;

    const part = engine.calm ? 0 : gone * gone;
    lines.current.forEach((el, i) => {
      if (!el) return;
      write(el, 'transform', `translate3d(${(i ? 1 : -1) * part * 46}vw, ${-gone * 8}vh, 0)`);
      write(el, 'opacity', (1 - smoothstep(clamp(gone * 1.5 - 0.5))).toFixed(3));
    });
    letters.current.forEach((el, i) => {
      const rise = engine.calm ? 1 : easeOut(clamp(intro * 1.75 - (i / COUNT) * 0.75));
      write(el, 'transform', `translate3d(0, ${((1 - rise) * 112).toFixed(2)}%, 0)`);
    });
  });

  let index = 0;
  return (
    <div ref={root} className="hero-name">
      <h1 aria-label="Ankit Sharma">
        {NAME.map((word, row) => (
          <span key={word} ref={(el) => void (lines.current[row] = el)} className="hero-line" aria-hidden="true">
            {word.split('').map((letter) => (
              <span key={index++}>
                <i>{letter}</i>
              </span>
            ))}
          </span>
        ))}
      </h1>
    </div>
  );
}

export function HeroSection() {
  const copy = useRef<HTMLElement>(null);
  useReveal(copy, { exit: RANGES.heroExit });

  return (
    <>
      {/* Sits between the two picture layers: in front of the chrome, behind the portrait. */}
      <HeroName />

      <section ref={copy} className="section hero" aria-label="Introduction">
        <p className="hero-statement" data-reveal>
          I don’t just write code. <em>I build things.</em>
        </p>
        <p className="hero-role" data-reveal>
          Developer and creative builder
          <br />
          based in Jaipur, India
        </p>
        <div className="hero-actions" data-reveal>
          <button type="button" className="button button-solid" onClick={() => engine.goToSection('projects')}>
            See my work
          </button>
          <button type="button" className="button" onClick={() => engine.goToSection('contact')}>
            Let’s talk
          </button>
        </div>
        <MotionSwitch />
      </section>
    </>
  );
}
