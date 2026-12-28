import { useRef } from 'react';
import type { RefObject } from 'react';
import { PROJECT_ITEMS } from '../../data/projects';
import { useFrame } from '../../hooks/useEngine';
import type { Camera } from '../../lib/camera';
import { put, write } from '../../lib/camera';
import { RANGES, clamp, easeRange, lerp, smoothstep } from '../../lib/timeline';

/** One picture per project, named after its `previewType`. Phones get the small ones. */
const SHOTS = import.meta.glob<string>('../../assets/work/*.webp', { eager: true, import: 'default' });
const SMALL = import.meta.glob<string>('../../assets/work/small/*.webp', { eager: true, import: 'default' });

const RATIO = 1.5;
/** The drum, in screen heights. */
const RADIUS = 1.45;
const STEP = 1.1 / RADIUS;

/** Project screens on a turning drum. The one in front is bright; its neighbours peek in. */
export function WorkStage({ camera }: { camera: RefObject<Camera> }) {
  const root = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const veils = useRef<(HTMLElement | null)[]>([]);
  const shots = useRef<(HTMLImageElement | null)[]>([]);
  const width = useRef(0);
  const away = useRef(false);

  useFrame(({ progress, projects, mouseX, mouseY }) => {
    const cam = camera.current;
    const enter = easeRange(progress, RANGES.projectsEnter);
    const exit = easeRange(progress, RANGES.projectsExit);
    const alpha = enter * (1 - exit);
    const wide = smoothstep(clamp((cam.aspect - 0.75) / 0.75));

    // Each picture is fetched two projects ahead, and none before Skills.
    if (progress > RANGES.skillsEnter[0]) {
      shots.current.forEach((shot, i) => {
        if (shot?.loading === 'lazy' && Math.abs(i - projects) < 2.6) shot.loading = 'eager';
      });
    }
    if (alpha < 0.01) {
      if (!away.current) cards.current.forEach((el) => put(el, '', 0));
      away.current = true;
      return;
    }
    away.current = false;

    const w = Math.round(Math.min(cam.width * lerp(0.86, 0.455, wide), cam.height * 0.92));
    if (w !== width.current && root.current) {
      width.current = w;
      root.current.style.setProperty('--shot', `${w}px`);
    }
    const h = w / RATIO;
    const x = cam.width * 0.215 * wide + mouseX * 10;
    const y = (lerp(-0.155, -0.01, wide) + (1 - enter) * 0.55 - exit * 0.49) * cam.height;
    const turn = `rotateX(${(mouseY * 3).toFixed(2)}deg) rotateY(${(lerp(-3, -13, wide) + mouseX * 5 - (1 - enter) * 26).toFixed(2)}deg) rotateZ(${(-2 * wide).toFixed(2)}deg)`;

    cards.current.forEach((el, i) => {
      const delta = i - projects;
      const distance = Math.abs(delta);
      if (distance >= 2.1) return put(el, '', 0);
      const angle = delta * STEP;
      // The one above dissolves before it reaches the navigation.
      const edge = lerp(1, delta < 0 ? 0.95 : 2.1, delta < 0 ? 1 : wide);
      put(
        el,
        `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) ${turn} translate3d(0, ${(Math.sin(angle) * h * RADIUS).toFixed(1)}px, ${((Math.cos(angle) - 1) * h * RADIUS).toFixed(1)}px) rotateX(${(-angle).toFixed(4)}rad)`,
        alpha * smoothstep(clamp((edge - distance) * 1.4))
      );
      const veil = veils.current[i];
      if (veil) write(veil, 'opacity', (smoothstep(clamp(distance)) * 0.74).toFixed(2));
    });
  });

  return (
    <div ref={root} className="drum">
      {PROJECT_ITEMS.map((project, i) => {
        const src = SHOTS[`../../assets/work/${project.previewType}.webp`];
        return (
          <div key={project.name} ref={(el) => void (cards.current[i] = el)} className="shot" data-item={i} style={{ display: 'none' }}>
            {src ? (
              <picture>
                <source media="(max-width: 760px)" srcSet={SMALL[`../../assets/work/small/${project.previewType}.webp`] ?? src} />
                <img ref={(el) => void (shots.current[i] = el)} src={src} alt="" loading="lazy" decoding="async" />
              </picture>
            ) : (
              <span style={{ color: project.accent }}>{project.tagline}</span>
            )}
            <i ref={(el) => void (veils.current[i] = el)} />
          </div>
        );
      })}
    </div>
  );
}
