/**
 * The one animation loop behind the whole site.
 *
 * Scroll, pointer and carousel positions are smoothed here once per frame and handed to
 * subscribers, which write straight to the DOM or to WebGL. React only re-renders when
 * something discrete changes (the current section or the active carousel item), never
 * per frame.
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
  /** Seconds since start, and since the previous frame. */
  time: number;
  dt: number;
  /** Scroll position in screens. */
  progress: number;
  /** Continuous section position: 0 hero … 3 contact. */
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
}

type FrameCallback = (frame: Frame) => void;

const INTRO_SECONDS = 1.7;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

class Engine {
  readonly frame: Frame = {
    time: 0, dt: 0, progress: 0, stage: 0, intro: 0, mouseX: 0, mouseY: 0, skills: 0, projects: 0,
  };
  /** True when the visitor asked their system for less motion. */
  calm = false;
  /** Set by the 3D stage: which bubble is under this point? */
  pick: ((id: CarouselId, x: number, y: number) => number | null) | null = null;

  private state: EngineState = { section: 'hero', skills: 0, projects: 0 };
  private stateListeners = new Set<() => void>();
  private subscribers: { run: FrameCallback; order: number }[] = [];

  private lenis: Lenis | null = null;
  private track: HTMLElement | null = null;
  private screen = 1;
  private raf = 0;
  private last = 0;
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
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: !this.calm,
      // On short windows the contact section scrolls inside itself; let the browser handle that.
      prevent: (node) =>
        node.classList?.contains('contact-overlay-container') && node.scrollHeight > node.clientHeight + 1,
    });
    this.measure();

    // Begin the opening animation once the portrait is ready, but never wait long for it.
    const introFallback = window.setTimeout(() => this.beginIntro(), 1800);

    window.addEventListener('resize', this.measure);
    window.addEventListener('pointermove', this.onPointer, { passive: true });
    window.addEventListener('keydown', this.onKey);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);

    return () => {
      window.clearTimeout(introFallback);
      window.removeEventListener('resize', this.measure);
      window.removeEventListener('pointermove', this.onPointer);
      window.removeEventListener('keydown', this.onKey);
      cancelAnimationFrame(this.raf);
      this.lenis?.destroy();
      this.lenis = null;
    };
  }

  beginIntro() {
    if (this.introAt < 0) this.introAt = performance.now();
  }

  /** Lower `order` runs first. The 3D stage runs last, so it draws this frame's values. */
  subscribe(run: FrameCallback, order = 0) {
    const entry = { run, order };
    this.subscribers = [...this.subscribers, entry].sort((a, b) => a.order - b.order);
    return () => {
      this.subscribers = this.subscribers.filter((s) => s !== entry);
    };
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
    this.lenis?.scrollTo(target * this.screen, {
      immediate: this.calm,
      duration: duration ?? clamp(0.9 + distance * 0.28, 1, 2.2),
      easing: easeInOut,
    });
  }

  /* ── Carousel dragging ── */

  beginDrag(id: CarouselId) {
    this.drag = { id, offset: this.frame[id] };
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
    const screen = this.track.offsetHeight / (TRACK_LENGTH + 1);
    if (!screen || Math.abs(screen - this.screen) < 0.5) return;
    const first = this.screen === 1;
    this.screen = screen;
    // Stay on the same section when the window changes size.
    if (!first) this.lenis?.scrollTo(this.frame.progress * screen, { immediate: true, force: true });
  };

  private onPointer = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || this.calm) return;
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
    this.raf = requestAnimationFrame(this.tick);
    this.lenis?.raf(now);

    const f = this.frame;
    f.dt = clamp((now - this.last) / 1000, 0.001, 0.05);
    this.last = now;
    f.time += this.calm ? 0 : f.dt;
    f.intro = this.introAt < 0 ? 0 : this.calm ? 1 : clamp((now - this.introAt) / 1000 / INTRO_SECONDS);

    const before = f.progress;
    f.progress = clamp((this.lenis?.scroll ?? 0) / this.screen, 0, TRACK_LENGTH);
    this.still = Math.abs(f.progress - before) > f.dt * 0.03 ? 0 : this.still + f.dt;
    f.stage = stageAt(f.progress);
    f.mouseX = damp(f.mouseX, this.pointer.x, 3.2, f.dt);
    f.mouseY = damp(f.mouseY, this.pointer.y, 3.2, f.dt);
    f.skills = damp(f.skills, this.carouselTarget('skills'), 13, f.dt);
    f.projects = damp(f.projects, this.carouselTarget('projects'), 13, f.dt);

    this.publish();
    for (const s of this.subscribers) s.run(f);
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
    if (s.section === section && s.skills === skills && s.projects === projects) return;
    this.state = { section, skills, projects };
    this.stateListeners.forEach((notify) => notify());
  }
}

export const engine = new Engine();
