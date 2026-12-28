import { useRef } from 'react';
import { SKILL_ITEMS } from '../../data/skills';
import { useCarouselGestures } from '../../hooks/useCarouselGestures';
import { useEngineState, useReveal } from '../../hooks/useEngine';
import { RANGES } from '../../lib/timeline';
import { CarouselCaption } from '../ui/CarouselCaption';
import '../../styles/carousel.css';

export function SkillsSection() {
  const root = useRef<HTMLElement>(null);
  const index = useEngineState((s) => s.skills);
  const gestures = useCarouselGestures('skills');
  useReveal(root, { enter: RANGES.skillsEnter, exit: RANGES.skillsExit });

  const skill = SKILL_ITEMS[index];
  return (
    <section ref={root} className="section" aria-label="Skills">
      <div className="carousel-area" {...gestures} />
      <h2 className="section-title" data-reveal>
        Skills
      </h2>
      <CarouselCaption
        id="skills"
        index={index}
        itemName="skill"
        title={skill.category}
        detail={skill.subSkills.join(', ')}
      />
    </section>
  );
}
