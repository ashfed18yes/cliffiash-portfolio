import { useRef } from 'react';
import { useReveal } from '../../hooks/useEngine';
import { engine } from '../../lib/engine';
import { RANGES } from '../../lib/timeline';
import type { PortfolioSection } from '../../lib/timeline';
import { LocalTime } from '../ui/LocalTime';
import { ContactSection } from './ContactSection';

/** ContactSection shows itself fully from this scroll value on; its fade is driven from here instead. */
const FULLY_SHOWN = 4.5;
const goTo = (section: PortfolioSection) => engine.goToSection(section);

export function ContactLayer() {
  const root = useRef<HTMLDivElement>(null);
  useReveal(root, {
    enter: RANGES.contactEnter,
    items: '.contact-left-content, .contact-form-container, .contact-bottom-bar, .local-time',
  });

  return (
    <div ref={root} className="section">
      <ContactSection scrollProgress={FULLY_SHOWN} onNavigate={goTo} />
      <LocalTime />
    </div>
  );
}
