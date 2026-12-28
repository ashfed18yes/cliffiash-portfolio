import { useRef } from 'react';
import type { CSSProperties } from 'react';
import { PROJECT_ITEMS } from '../../data/projects';
import { useCarouselGestures } from '../../hooks/useCarouselGestures';
import { useEngineState, useReveal } from '../../hooks/useEngine';
import { RANGES } from '../../lib/timeline';
import { Pages } from '../ui/Kinetic';
import { StepButton } from '../ui/StepButton';
import { Ticks } from '../ui/Ticks';
import '../../styles/projects-show.css';

const NAMES = PROJECT_ITEMS.map((p) => p.name);

const PAGES = PROJECT_ITEMS.map((project) => {
  // As large as the column allows: limited by the longest word, and by the number of lines.
  const longest = Math.max(...project.name.split(' ').map((w) => w.length));
  const size = Math.min(7.6, 53 / longest, project.name.length > 18 ? 5.4 : 8);
  return (
    <>
      <h3 className="work-name" style={{ '--size': size.toFixed(2) } as CSSProperties}>
        {project.name}
      </h3>
      <p className="work-tagline" style={{ '--accent': project.accent } as CSSProperties}>
        {project.subtitle}
      </p>
      <p className="work-text">{project.description}</p>
      <ul className="chips">
        {project.techPills.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
    </>
  );
});

export function ProjectsSection() {
  const root = useRef<HTMLElement>(null);
  const index = useEngineState((s) => s.projects);
  const project = PROJECT_ITEMS[index];
  const gestures = useCarouselGestures('projects', () => window.open(project.liveUrl, '_blank', 'noopener,noreferrer'));
  useReveal(root, { enter: RANGES.projectsEnter, exit: RANGES.projectsExit });

  return (
    <section ref={root} className="section work" aria-label="Projects">
      <div className="carousel-area work-area" {...gestures} />
      <h2 className="section-title" data-reveal>
        Selected work
      </h2>
      <div className="work-copy" data-reveal>
        <Pages index={index} pages={PAGES} />
      </div>
      <div className="work-actions" style={{ '--accent': project.accent } as CSSProperties} data-reveal>
        <a className="button button-solid" href={project.liveUrl} target="_blank" rel="noopener noreferrer">
          Visit site
        </a>
        <StepButton id="projects" direction={-1} index={index} label="Previous project" />
        <StepButton id="projects" direction={1} index={index} label="Next project" />
        <Ticks id="projects" index={index} names={NAMES} />
      </div>
    </section>
  );
}
