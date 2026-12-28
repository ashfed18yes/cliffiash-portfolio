import { useRef } from 'react';
import { PROJECT_ITEMS } from '../../data/projects';
import { useCarouselGestures } from '../../hooks/useCarouselGestures';
import { useEngineState, useReveal } from '../../hooks/useEngine';
import { RANGES } from '../../lib/timeline';
import { CarouselCaption } from '../ui/CarouselCaption';
import '../../styles/carousel.css';

export function ProjectsSection() {
  const root = useRef<HTMLElement>(null);
  const index = useEngineState((s) => s.projects);
  const project = PROJECT_ITEMS[index];
  const gestures = useCarouselGestures('projects', () =>
    window.open(project.liveUrl, '_blank', 'noopener,noreferrer')
  );
  useReveal(root, { enter: RANGES.projectsEnter, exit: RANGES.projectsExit });

  return (
    <section ref={root} className="section" aria-label="Projects">
      <div className="carousel-area" {...gestures} />
      <h2 className="section-title" data-reveal>
        Projects
      </h2>
      <CarouselCaption
        id="projects"
        index={index}
        itemName="project"
        title={project.name}
        detail={project.subtitle}
      >
        <a className="button" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
          Visit site
        </a>
      </CarouselCaption>
    </section>
  );
}
