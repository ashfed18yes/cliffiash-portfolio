/**
 * Single source of truth for the scroll choreography.
 *
 * All positions are in "screens" (1 = one viewport height of scrolling). The text, the
 * pictures and the navigation all read from here, so they can never drift out of step
 * with each other.
 */
import { PROJECT_ITEMS } from '../data/projects';
import { SKILL_ITEMS } from '../data/skills';

export type PortfolioSection = 'hero' | 'about' | 'skills' | 'projects' | 'process' | 'contact';

export const SECTIONS: PortfolioSection[] = ['hero', 'about', 'skills', 'projects', 'process', 'contact'];

/** Scrollable distance, in screens. The scroll track is one screen taller than this. */
export const TRACK_LENGTH = 14;

type Range = readonly [start: number, end: number];

export const RANGES = {
  heroExit: [0.06, 0.62],
  portraitExit: [0.4, 0.82],

  aboutEnter: [0.58, 0.92],
  aboutRead: [0.78, 1.9],
  aboutExit: [2.14, 2.42],

  skillsEnter: [2.34, 2.74],
  skillsCarousel: [2.85, 5.45],
  skillsExit: [5.62, 5.88],

  projectsEnter: [5.82, 6.24],
  projectsCarousel: [6.35, 10.2],
  projectsExit: [10.38, 10.66],

  processEnter: [10.6, 10.92],
  processRead: [10.86, 12.3],
  processExit: [12.56, 12.84],

  contactEnter: [12.8, 13.3],
} satisfies Record<string, Range>;

/** Where the camera travels from one section's framing to the next. */
const CAMERA_MOVES: Range[] = [
  [0, 0.92],
  [2.1, 2.78],
  [5.58, 6.28],
  [10.34, 10.98],
  [12.52, 13.34],
];

/** Resting scroll position of each section (where navigation lands). */
export const SECTION_ANCHORS: Record<PortfolioSection, number> = {
  hero: 0,
  about: RANGES.aboutRead[1] + 0.08,
  skills: RANGES.skillsCarousel[0],
  projects: RANGES.projectsCarousel[0],
  process: RANGES.processRead[1],
  contact: TRACK_LENGTH,
};

/* ── Math helpers ─────────────────────────────────────────────── */

export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (t: number) => t * t * (3 - 2 * t);
export const easeOut = (t: number) => 1 - (1 - t) ** 3;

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

/** Continuous section position: 0 hero, 1 about, 2 skills, 3 projects, 4 process, 5 contact. */
export const stageAt = (p: number) => CAMERA_MOVES.reduce((sum, move) => sum + easeRange(p, move), 0);

export const sectionAt = (p: number): PortfolioSection => {
  if (p < 0.6) return 'hero';
  if (p < 2.4) return 'about';
  if (p < 5.85) return 'skills';
  if (p < 10.62) return 'projects';
  if (p < 12.8) return 'process';
  return 'contact';
};

/** Interpolates a value that is defined once per section. */
export const acrossSections = (stage: number, values: readonly number[]) => {
  const i = Math.min(values.length - 2, Math.floor(clamp(stage, 0, values.length - 1)));
  return lerp(values[i], values[i + 1], clamp(stage - i));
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
