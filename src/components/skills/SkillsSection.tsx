import { useRef } from 'react';
import { SKILL_ITEMS } from '../../data/skills';
import { useCarouselGestures } from '../../hooks/useCarouselGestures';
import { useEngineState, useReveal } from '../../hooks/useEngine';
import { RANGES } from '../../lib/timeline';
import { Pages } from '../ui/Kinetic';
import { StepButton } from '../ui/StepButton';
import '../../styles/carousel.css';

const PAGES = SKILL_ITEMS.map((skill) => (
  <>
    <h3>{skill.category}</h3>
    <ul className="chips">
      {skill.subSkills.map((name) => (
        <li key={name}>{name}</li>
      ))}
    </ul>
  </>
));

export function SkillsSection() {
  const root = useRef<HTMLElement>(null);
  const index = useEngineState((s) => s.skills);
  const gestures = useCarouselGestures('skills');
  useReveal(root, { enter: RANGES.skillsEnter, exit: RANGES.skillsExit });

  return (
    <section ref={root} className="section" aria-label="Skills">
      <div className="carousel-area" {...gestures} />
      <h2 className="section-title" data-reveal>
        What I do
      </h2>
      <div className="caption" data-reveal>
        <StepButton id="skills" direction={-1} index={index} label="Previous skill" />
        <div className="caption-body">
          <Pages index={index} pages={PAGES} />
        </div>
        <StepButton id="skills" direction={1} index={index} label="Next skill" />
      </div>
    </section>
  );
}
