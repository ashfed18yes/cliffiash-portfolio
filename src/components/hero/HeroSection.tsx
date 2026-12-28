import { useRef } from 'react';
import { useReveal } from '../../hooks/useEngine';
import { engine } from '../../lib/engine';
import { RANGES } from '../../lib/timeline';
import '../../styles/hero.css';

export function HeroSection() {
  const name = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLElement>(null);
  useReveal(name, { exit: RANGES.heroExit });
  useReveal(copy, { exit: RANGES.heroExit });

  return (
    <>
      {/* Sits between the two 3D layers: in front of the bubbles, behind the portrait. */}
      <div ref={name} className="hero-name">
        <h1 aria-label="Ankit Sharma">
          <span data-reveal>Ankit</span>
          <span data-reveal>Sharma</span>
        </h1>
      </div>

      <section ref={copy} className="section hero" aria-label="Introduction">
        <p className="hero-role" data-reveal>
          Developer and creative builder in Jaipur, India
        </p>
        <p className="hero-statement" data-reveal>
          I don’t just write code.
          <br />I build things.
        </p>
        <div className="hero-actions" data-reveal>
          <button type="button" className="button button-solid" onClick={() => engine.goToSection('projects')}>
            See my work
          </button>
          <button type="button" className="button" onClick={() => engine.goToSection('contact')}>
            Let’s talk
          </button>
        </div>
      </section>
    </>
  );
}
