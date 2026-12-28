import { useEffect, useRef } from 'react';
import { useEngineState, useFrame } from '../../hooks/useEngine';
import { engine } from '../../lib/engine';
import { clamp, lerp } from '../../lib/timeline';
import type { PortfolioSection } from '../../lib/timeline';

const LINKS: { section: PortfolioSection; label: string }[] = [
  { section: 'skills', label: 'Skills' },
  { section: 'projects', label: 'Projects' },
  { section: 'contact', label: 'Contact' },
];

export function SiteHeader() {
  const section = useEngineState((s) => s.section);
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
    const at = clamp(stage - 1, 0, list.length - 1);
    const i = Math.min(list.length - 2, Math.floor(at));
    const x = lerp(list[i].x, list[i + 1].x, at - i);
    const width = lerp(list[i].width, list[i + 1].width, at - i) * clamp(stage);
    el.style.transform = `translateX(${x.toFixed(1)}px) scaleX(${(width / 100).toFixed(4)})`;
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
        <span ref={marker} className="header-marker" aria-hidden="true" />
      </nav>
    </header>
  );
}
