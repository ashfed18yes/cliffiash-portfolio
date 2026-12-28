import { useEffect, useRef, useState } from 'react';
import { AboutSection } from './components/about/AboutSection';
import { ContactLayer } from './components/contact/ContactLayer';
import { HeroSection } from './components/hero/HeroSection';
import { ProcessSection } from './components/process/ProcessSection';
import { ProjectsSection } from './components/projects/ProjectsSection';
import { SkillsSection } from './components/skills/SkillsSection';
import Stage from './components/stage/Stage';
import { CustomCursor } from './components/ui/CustomCursor';
import { SiteHeader } from './components/ui/SiteHeader';
import { useFrame } from './hooks/useEngine';
import { engine } from './lib/engine';
import { TRACK_LENGTH } from './lib/timeline';
import './styles/index.css';

/** Everything after the first screen, in the order it is reached. */
const LATER = [AboutSection, SkillsSection, ProjectsSection, ProcessSection, ContactLayer];

/**
 * The first screen is up sooner when the browser need not lay out the whole page for it. The
 * other sections follow one by one, once the opening has played or the page is scrolled.
 */
function LaterSections() {
  const [count, setCount] = useState(0);

  useFrame(({ intro, progress }) => {
    if (count === LATER.length || (intro < 1 && progress < 0.02)) return false;
    setCount(count + 1);
    return true;
  });

  // A tab in the background gets no frames, so do not depend on them alone.
  useEffect(() => {
    const timer = setTimeout(() => setCount(LATER.length), 5000);
    return () => clearTimeout(timer);
  }, []);

  return LATER.slice(0, count).map((Section, i) => <Section key={i} />);
}

export function App() {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => (track.current ? engine.start(track.current) : undefined), []);

  return (
    <>
      <main className="viewport">
        <Stage />
        <SiteHeader />
        <HeroSection />
        <LaterSections />
      </main>
      <CustomCursor />

      {/* Gives the page its scroll length; everything visible is pinned above. */}
      <div ref={track} className="scroll-track" style={{ height: `${(TRACK_LENGTH + 1) * 100}vh` }} aria-hidden="true" />
    </>
  );
}

export default App;
