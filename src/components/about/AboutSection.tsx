import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import balajiUrl from '../../assets/scene/balaji-small.webp';
import faceUrl from '../../assets/scene/face-small.webp';
import majisaUrl from '../../assets/scene/majisa-small.webp';
import { SKILL_ITEMS } from '../../data/skills';
import { useFrame, useReveal } from '../../hooks/useEngine';
import { RANGES, clamp, inRange, smoothstep } from '../../lib/timeline';
import { Marquee } from '../ui/Kinetic';
import '../../styles/about.css';

const words = (text: string, key: string) =>
  text.split(' ').map((w, i) => (
    <span key={`${key}${i}`}>
      <span data-word>{w}</span>{' '}
    </span>
  ));
const image = (src: string, className = ''): ReactNode => (
  <>
    <span data-word className={`about-image ${className}`} aria-hidden="true">
      <img src={src} alt="" decoding="async" />
    </span>{' '}
  </>
);

const NAMES = SKILL_ITEMS.filter((s) => s.id !== 'dsa').map((s) => s.category);

export function AboutSection() {
  const root = useRef<HTMLElement>(null);
  const text = useRef<HTMLParagraphElement>(null);
  const list = useRef<HTMLElement[]>([]);
  const last = useRef(-1);
  const sunken = useRef<HTMLDivElement>(null);
  useReveal(root, { enter: RANGES.aboutEnter, exit: RANGES.aboutExit });
  useReveal(sunken, { enter: RANGES.aboutEnter, exit: RANGES.aboutExit });

  useEffect(() => {
    list.current = Array.from(text.current?.querySelectorAll<HTMLElement>('[data-word]') ?? []);
  }, []);

  // The sentence lights up word by word as you scroll through it.
  useFrame(({ progress }) => {
    const read = inRange(progress, RANGES.aboutRead);
    if (read === last.current) return;
    last.current = read;
    const n = list.current.length;
    list.current.forEach((el, i) => {
      const lit = smoothstep(clamp(read * (n + 5) - i, 0, 5) / 5);
      el.style.opacity = (0.13 + lit * 0.87).toFixed(3);
      // Pictures open from the middle.
      if (el.classList.contains('about-image')) el.style.clipPath = `inset(0 ${((1 - lit) * 50).toFixed(1)}% round 0.36em)`;
    });
  });

  return (
    <>
      {/* Between the two picture layers, so the liquid in front swallows its lower half. */}
      <div ref={sunken} className="about-words">
        <div data-reveal>
          <Marquee items={NAMES} from={RANGES.aboutEnter[0]} to={RANGES.aboutExit[1]} />
        </div>
      </div>

      <section ref={root} className="section about" aria-label="About">
        <p ref={text} className="about-text" data-reveal>
          {words('I’m a computer science student who builds', 'a')}
          <em>{words('websites, apps', 'b')}</em>
          {image(balajiUrl)}
          {words('and', 'c')}
          <em>{words('automations', 'd')}</em>
          {words('for real people', 'e')}
          {image(faceUrl, 'about-face')}
          {words('and real problems, from the first idea', 'f')}
          {image(majisaUrl)}
          {words('to the day', 'g')}
          <span className="about-end">{words('it goes live.', 'h')}</span>
        </p>
      </section>
    </>
  );
}
