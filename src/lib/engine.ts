/**
 * The one animation loop behind the whole site.
 *
 * Scroll, pointer and carousel positions are smoothed here once per frame and handed to
 * subscribers, which write straight to the DOM. React only re-renders when something
 * discrete changes (the current section or the active carousel item), never per frame.
 *
 * The loop goes to sleep as soon as everything has come to rest, so a page nobody touches
 * uses no processor time and no battery.
 */
import Lenis from 'lenis';
import {
  SECTION_ANCHORS,
  TRACK_LENGTH,
  carouselAt,
  carouselCount,
  carouselToScroll,
  clamp,
  damp,
  sectionAt,
  stageAt,
} from './timeline';
import type { CarouselId, PortfolioSection } from './timeline';

export interface Frame {
  /** Seconds since the previous frame. */
  dt: number;
  /** Scroll position in screens. */
  progress: number;
  /** Continuous section position: 0 hero … 5 contact. */
  stage: number;
  /** 0→1 opening animation. */
  intro: number;
  /** Smoothed pointer, -1…1. */
  mouseX: number;
  mouseY: number;
  /** Smoothed carousel positions, in items. */
  skills: number;
  projects: number;
}

export interface EngineState {
  section: PortfolioSection;
  skills: number;
  projects: number;
  /** True while large movements are switched off. */
  calm: boolean;
}

/** Returns true while it still has something to finish, which keeps the loop awake. */
export type FrameCallback = (frame: Frame) => boolean | void;

const INTRO_SECONDS = 1.7;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const MOTION_KEY = 'motion';
const savedMotion = () => {
  try {
    return localStorage.getItem(MOTION_KEY);
  } catch {
    return null; // storage can be blocked in private windows
  }
};

class Engine {
  readonly frame: Frame = {
    dt: 0, progress: 0, stage: 0, intro: 0, mouseX: 0, mouseY: 0, skills: 0, projects: 0,
  };
  /** The visitor's system asks websites for less motion. */
  readonly prefersCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** Large movements are off: by system preference, unless the visitor chose otherwise here. */
  calm = this.prefersCalm && savedMotion() !== 'on';

  private state: EngineState = { section: 'hero', skills: 0, projects: 0, calm: this.calm };
  private stateListeners = new Set<() => void>();
  private subscribers = new Set<FrameCallback>();

  private lenis: Lenis | null = null;
  private track: HTMLElement | null = null;
  private screen = 1;
  private raf = 0;
  private last = 0;
  private rested = true;
  /** A carousel is still easing onto its item. */
  private settling = false;
  private introAt = -1;
  private pointer = { x: 0, y: 0 };
  private drag: { id: CarouselId; offset: number } | null = null;
  /** Seconds since the page last moved. */
  private still = 0;
  /** How far each carousel is nudged from its scroll position to rest exactly on an item. */
  private settle: Record<CarouselId, { raw: number; shift: number }> = {
    skills: { raw: 0, shift: 0 },
    projects: { raw: 0, shift: 0 },
  };

  start(track: HTMLElement) {
    this.track = track;
    document.documentElement.classList.toggle('calm', this.calm);
    this.lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: !this.calm,
      // On short windows the contact section scrolls inside itself; let the browser handle that.
      prevent: (node) =>
        node.classList?.contains('contact-overlay-container') && node.scrollHeight > node.clientHeight + 1,
    });
    this.measure();

    window.addEventListener('resize', this.measure);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    window.addEventListener('keydown', this.onKey);
    for (const type of ['scroll', 'wheel', 'touchmove']) window.addEventListener(type, this.wake, { passive: true });
    this.wake();

    return () => {
      window.removeEventListener('resize', this.measure);
      window.removeEventListener('pointermove', this.onPointer);
      window.removeEventListener('keydown', this.onKey);
      for (const type of ['scroll', 'wheel', 'touchmove']) window.removeEventListener(type, this.wake);
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.track = null;
      this.lenis?.destroy();
      this.lenis = null;
    };
  }

  /** Starts the loop if it is asleep. */
  wake = () => {
    if (!this.raf && this.track) this.raf = requestAnimationFrame(this.tick);
  };

  beginIntro() {
    if (this.introAt < 0) this.introAt = performance.now();
    this.wake();
  }

  setCalm(calm: boolean) {
    this.calm = calm;
    document.documentElement.classList.toggle('calm', calm);
    if (this.lenis) this.lenis.options.smoothWheel = !calm;
    // Switching motion on plays the opening again.
    if (!calm) this.introAt = performance.now();
    this.wake();
    try {
      localStorage.setItem(MOTION_KEY, calm ? 'off' : 'on');
    } catch {
      // The choice then simply lasts until the page is closed.
    }
  }

  subscribe(run: FrameCallback) {
    this.subscribers.add(run);
    this.wake();
    return () => void this.subscribers.delete(run);
  }

  onState = (listener: () => void) => {
    this.stateListeners.add(listener);
    return () => void this.stateListeners.delete(listener);
  };
  getState = () => this.state;

  /* ── Navigation: always goes through Lenis, so nothing fights over the scrollbar ── */

  goToSection(section: PortfolioSection) {
    this.scrollTo(SECTION_ANCHORS[section]);
  }

  goToItem(id: CarouselId, index: number) {
    this.scrollTo(carouselToScroll(id, clamp(index, 0, carouselCount(id) - 1)), 0.9);
  }

  step(id: CarouselId, direction: 1 | -1) {
    this.goToItem(id, this.state[id] + direction);
  }

  private scrollTo(target: number, duration?: number) {
    const distance = Math.abs(target - this.frame.progress);
    this.wake();
    this.lenis?.scrollTo(target * this.screen, {
      immediate: this.calm,
      duration: duration ?? clamp(0.9 + distance * 0.2, 1, 2.4),
      easing: easeInOut,
    });
  }

  /* ── Carousel dragging ── */

  beginDrag(id: CarouselId) {
    this.drag = { id, offset: this.frame[id] };
    this.wake();
  }

  dragBy(items: number) {
    if (!this.drag) return;
    const { id } = this.drag;
    this.drag.offset = clamp(this.drag.offset + items, -0.35, carouselCount(id) - 0.65);
    this.lenis?.scrollTo(carouselToScroll(id, this.drag.offset) * this.screen, { immediate: true });
  }

  /** `momentum` is how many extra items the release should carry. */
  endDrag(momentum = 0) {
    if (!this.drag) return;
    const { id, offset } = this.drag;
    this.drag = null;
    this.goToItem(id, Math.round(offset + clamp(momentum, -1.5, 1.5)));
  }

  /* ── Input ── */

  private measure = () => {
    if (!this.track) return;
    this.wake();
    const screen = this.track.offsetHeight / (TRACK_LENGTH + 1);
    if (!screen || Math.abs(screen - this.screen) < 0.5) return;
    const first = this.screen === 1;
    this.screen = screen;
    // Stay on the same section when the window changes size.
    if (!first) this.lenis?.scrollTo(this.frame.progress * screen, { immediate: true, force: true });
  };

  private onPointer = (e: PointerEvent) => {
    if (this.calm || e.pointerType !== 'mouse') return;
    this.wake();
    this.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = 1 - (e.clientY / window.innerHeight) * 2;
  };

  private onKey = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.target as HTMLElement | null)?.closest?.('input, textarea, select')) return;
    const { section } = this.state;
    if (section !== 'skills' && section !== 'projects') return;
    if (e.key === 'ArrowLeft') this.step(section, -1);
    else if (e.key === 'ArrowRight') this.step(section, 1);
  };

  /* ── The loop ── */

  private tick = (now: number) => {
    this.raf = 0;
    if (this.rested) {
      // Carry on from here, instead of catching up on the time slept.
      this.rested = false;
      this.last = now - 8;
      if (this.lenis) this.lenis.time = now - 8;
    }
    this.lenis?.raf(now);

    const f = this.frame;
    f.dt = clamp((now - this.last) / 1000, 0.001, 0.05);
    this.last = now;
    f.intro = this.introAt < 0 ? 0 : this.calm ? 1 : clamp((now - this.introAt) / 1000 / INTRO_SECONDS);

    const before = f.progress;
    f.progress = clamp((this.lenis?.scroll ?? 0) / this.screen, 0, TRACK_LENGTH);
    this.still = Math.abs(f.progress - before) > f.dt * 0.03 ? 0 : this.still + f.dt;
    f.stage = stageAt(f.progress);
    f.mouseX = damp(f.mouseX, this.pointer.x, 3.2, f.dt);
    f.mouseY = damp(f.mouseY, this.pointer.y, 3.2, f.dt);
    this.settling = false;
    const skills = this.carouselTarget('skills');
    const projects = this.carouselTarget('projects');
    f.skills = damp(f.skills, skills, 13, f.dt);
    f.projects = damp(f.projects, projects, 13, f.dt);

    this.publish();
    let moving =
      this.settling ||
      this.drag !== null ||
      this.still < 0.25 ||
      (this.introAt >= 0 && f.intro < 1) ||
      this.lenis?.isScrolling === 'smooth' ||
      Math.abs(f.mouseX - this.pointer.x) + Math.abs(f.mouseY - this.pointer.y) > 0.002 ||
      Math.abs(f.skills - skills) + Math.abs(f.projects - projects) > 0.0005;
    for (const run of this.subscribers) if (run(f)) moving = true;

    if (moving) this.wake();
    else this.rested = true;
  };

  /**
   * Follows the scroll, then eases onto the nearest item once scrolling stops. The page itself
   * is never moved. While scrolling, the nudge fades with distance rather than time, so the
   * carousel can never drift against the direction of travel.
   */
  private carouselTarget(id: CarouselId) {
    const raw = carouselAt(id, this.frame.progress);
    const s = this.settle[id];
    if (this.drag?.id === id) {
      s.raw = raw;
      s.shift = 0;
      return this.drag.offset;
    }
    if (this.still > 0.12) {
      const active = this.state[id];
      const nearest = Math.abs(raw - active) < 0.55 ? active : Math.round(raw);
      s.shift = damp(s.shift, nearest - raw, 7, this.frame.dt);
      if (Math.abs(nearest - raw - s.shift) > 0.0005) this.settling = true;
    } else {
      s.shift *= Math.exp(-2 * Math.abs(raw - s.raw));
    }
    s.raw = raw;
    return raw + s.shift;
  }

  private publish() {
    const section = sectionAt(this.frame.progress);
    const skills = clamp(Math.round(this.frame.skills), 0, carouselCount('skills') - 1);
    const projects = clamp(Math.round(this.frame.projects), 0, carouselCount('projects') - 1);
    const s = this.state;
    if (s.section === section && s.skills === skills && s.projects === projects && s.calm === this.calm) return;
    this.state = { section, skills, projects, calm: this.calm };
    this.stateListeners.forEach((notify) => notify());
  }
}

export const engine = new Engine();
