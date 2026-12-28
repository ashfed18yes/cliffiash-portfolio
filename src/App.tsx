import { Suspense, lazy, useEffect, useRef } from 'react';
import { ContactLayer } from './components/contact/ContactLayer';
import { HeroSection } from './components/hero/HeroSection';
import { ProjectsSection } from './components/projects/ProjectsSection';
import { SkillsSection } from './components/skills/SkillsSection';
import { CustomCursor } from './components/ui/CustomCursor';
import { SiteHeader } from './components/ui/SiteHeader';
import { engine } from './lib/engine';
import { TRACK_LENGTH } from './lib/timeline';
import './styles/index.css';

// The 3D code loads separately so the page itself appears right away.
const Stage = lazy(() => import('./components/stage/Stage'));

export function App() {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => (track.current ? engine.start(track.current) : undefined), []);

  return (
    <>
      <main className="viewport">
        <Suspense fallback={null}>
          <Stage />
        </Suspense>
        <SiteHeader />
        <HeroSection />
        <SkillsSection />
        <ProjectsSection />
        <ContactLayer />
      </main>
      <CustomCursor />

      {/* Gives the page its scroll length; everything visible is pinned above. */}
      <div ref={track} className="scroll-track" style={{ height: `${(TRACK_LENGTH + 1) * 100}vh` }} aria-hidden="true" />
    </>
  );
}

export default App;
