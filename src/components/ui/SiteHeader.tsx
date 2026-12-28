import { useEffect, useRef } from 'react';
import { PROJECT_ITEMS } from '../../data/projects';
import { useEngineState, useFrame } from '../../hooks/useEngine';
import { write } from '../../lib/camera';
import { engine } from '../../lib/engine';
import { clamp, lerp } from '../../lib/timeline';
import type { PortfolioSection } from '../../lib/timeline';

/** `at` is the section's place in the scroll order. */
const LINKS: { section: PortfolioSection; label: string; at: number }[] = [
  { section: 'about', label: 'About', at: 1 },
  { section: 'skills', label: 'Skills', at: 2 },
  { section: 'projects', label: 'Work', at: 3 },
  { section: 'contact', label: 'Contact', at: 5 },
];

export function SiteHeader() {
  const section = useEngineState((s) => s.section);
  /** The underline takes the colour of the project on show. */
  const accent = useEngineState((s) => (s.section === 'projects' ? PROJECT_ITEMS[s.projects].accent : ''));
  const links = useRef<(HTMLAnchorElement | null)[]>([]);
  const marker = useRef<HTMLSpanElement>(null);
  const boxes = useRef<{ x: number; width: number }[]>([]);

  useEffect(() => {
    const measure = () => {
      boxes.current = links.current.map((el) => ({ x: el?.offsetLeft ?? 0, width: el?.offsetWidth ?? 0 }));
    };
    const observer = new ResizeObserver(measure);
    links.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, []);

  // The underline glides between links with the scroll, instead of jumping.
  useFrame(({ stage }) => {
    const el = marker.current;
    const list = boxes.current;
    if (!el || !list.length) return;
    const i = clamp(LINKS.findLastIndex((l) => l.at <= stage), 0, LINKS.length - 2);
    const t = clamp((stage - LINKS[i].at) / (LINKS[i + 1].at - LINKS[i].at));
    let x = lerp(list[i].x, list[i + 1].x, t);
    let width = lerp(list[i].width, list[i + 1].width, t) * clamp(stage);
    if (LINKS[i + 1].at - LINKS[i].at > 1) {
      // A section without a link lies in between: slip away here and come back over there.
      const side = list[t < 0.5 ? i : i + 1];
      x = side.x;
      width = side.width * clamp(Math.abs(t - 0.5) * 4 - 1);
    }
    write(el, 'transform', `translateX(${x.toFixed(1)}px) scaleX(${(width / 100).toFixed(4)})`);
  });

  const go = (target: PortfolioSection) => (e: React.MouseEvent) => {
    e.preventDefault();
    engine.goToSection(target);
  };

  return (
    <header className="header">
      <a className="header-logo" href="#home" onClick={go('hero')} aria-label="Ankit Sharma, back to start">
        AS
      </a>
      <nav className="header-nav" aria-label="Main">
        {LINKS.map((link, i) => (
          <a
            key={link.section}
            ref={(el) => {
              links.current[i] = el;
            }}
            href={`#${link.section}`}
            onClick={go(link.section)}
            aria-current={section === link.section ? 'true' : undefined}
          >
            {link.label}
          </a>
        ))}
        <span ref={marker} className="header-marker" style={{ backgroundColor: accent }} aria-hidden="true" />
      </nav>
    </header>
  );
}
