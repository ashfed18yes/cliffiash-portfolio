/**
 * Single source of truth for the scroll choreography.
 *
 * All positions are in "screens" (1 = one viewport height of scrolling). The DOM
 * overlays, the camera, both WebGL layers and the navigation all read from here, so
 * they can never drift out of step with each other.
 */
import { PROJECT_ITEMS } from '../data/projects';
import { SKILL_ITEMS } from '../data/skills';

export type PortfolioSection = 'hero' | 'skills' | 'projects' | 'contact';

export const SECTIONS: PortfolioSection[] = ['hero', 'skills', 'projects', 'contact'];

/** Scrollable distance, in screens. `.scroll-spacer` is one screen taller than this. */
export const TRACK_LENGTH = 6.3;

type Range = readonly [start: number, end: number];

export const RANGES = {
  heroExit: [0.04, 0.5],
  portraitExit: [0.42, 0.78],

  skillsEnter: [0.52, 0.88],
  skillsCarousel: [0.95, 2.75],
  skillsExit: [2.9, 3.14],

  projectsEnter: [3.05, 3.4],
  projectsCarousel: [3.55, 5.25],
  projectsExit: [5.4, 5.64],

  contactEnter: [5.55, 5.98],
} satisfies Record<string, Range>;

/** Where the camera travels from one section's framing to the next. */
const CAMERA_MOVES: Range[] = [
  [0, 0.88],
  [2.88, 3.5],
  [5.38, 6.05],
];

/** Resting scroll position of each section (where navigation lands). */
export const SECTION_ANCHORS: Record<PortfolioSection, number> = {
  hero: 0,
  skills: RANGES.skillsCarousel[0],
  projects: RANGES.projectsCarousel[0],
  contact: TRACK_LENGTH,
};

/* ── Math helpers ─────────────────────────────────────────────── */

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => t * t * (3 - 2 * t);

/** Linear 0→1 progress through a range. */
export const inRange = (p: number, [start, end]: Range) => clamp((p - start) / (end - start));

/** Eased 0→1 progress through a range. */
export const easeRange = (p: number, range: Range) => smoothstep(inRange(p, range));

/**
 * Frame-rate independent smoothing: the same feel at 30, 60, 120 or 144 Hz.
 * Higher `lambda` follows the target more tightly.
 */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

/* ── Sections ─────────────────────────────────────────────────── */

/** Continuous section position: 0 hero, 1 skills, 2 projects, 3 contact. */
export const stageAt = (p: number) =>
  CAMERA_MOVES.reduce((sum, move) => sum + easeRange(p, move), 0);

export const sectionAt = (p: number): PortfolioSection => {
  if (p < 0.6) return 'hero';
  if (p < 3.1) return 'skills';
  if (p < 5.6) return 'projects';
  return 'contact';
};

/** Interpolates a value that is defined once per section. */
export const acrossSections = (stage: number, values: readonly number[]) => {
  const i = Math.min(values.length - 2, Math.floor(clamp(stage, 0, values.length - 1)));
  return lerp(values[i], values[i + 1], stage - i);
};

/* ── Carousels ────────────────────────────────────────────────── */

export type CarouselId = 'skills' | 'projects';

const CAROUSELS: Record<CarouselId, { range: Range; count: number }> = {
  skills: { range: RANGES.skillsCarousel, count: SKILL_ITEMS.length },
  projects: { range: RANGES.projectsCarousel, count: PROJECT_ITEMS.length },
};

export const carouselCount = (id: CarouselId) => CAROUSELS[id].count;

/**
 * Scroll → carousel position. Each item gets a small plateau, so the carousel settles
 * on an item instead of stopping halfway between two of them.
 */
export const carouselAt = (id: CarouselId, p: number) => {
  const { range, count } = CAROUSELS[id];
  const linear = inRange(p, range) * (count - 1);
  const index = Math.floor(linear);
  return index + smoothstep(clamp((linear - index - 0.18) / 0.64));
};

/** Carousel position → scroll. Exact at every whole item. */
export const carouselToScroll = (id: CarouselId, offset: number) => {
  const { range, count } = CAROUSELS[id];
  return lerp(range[0], range[1], clamp(offset / (count - 1)));
};
