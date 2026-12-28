/**
 * Places flat pictures as if a camera were looking at them, so depth and parallax still
 * read as 3D without drawing any. Positions are in world units, as in a 3D scene.
 */
import { acrossSections } from './timeline';
import type { Frame } from './engine';

// Framing per section: hero, about, skills, projects, process, contact.
const Y = [0, 0.1, -0.2, 0, 0.1, 0.15];
const Z = [8.5, 8.0, 7.9, 8.0, 7.9, 8.1];
const LOOK_Y = [0, 0, -0.05, 0, 0, 0.05];
const TAN = Math.tan((42 * Math.PI) / 360);

const written = new WeakMap<HTMLElement, Record<string, string>>();

/** Sets a style only when it differs from what was set last, so whatever rests costs nothing. */
export function write(el: HTMLElement, name: 'transform' | 'opacity' | 'display', value: string) {
  let last = written.get(el);
  if (!last) written.set(el, (last = {}));
  if (last[name] === value) return;
  last[name] = value;
  el.style[name] = value;
}

/** Moves a picture, or takes it off the page while there is nothing to see. */
export function put(el: HTMLElement | null | undefined, transform: string, opacity: number) {
  if (!el) return;
  const shown = opacity >= 0.01;
  write(el, 'display', shown ? '' : 'none');
  if (!shown) return;
  write(el, 'transform', transform);
  write(el, 'opacity', opacity > 0.995 ? '1' : opacity.toFixed(2));
}

export class Camera {
  width = 1;
  height = 1;
  aspect = 1.6;
  private x = 0;
  private y = 0;
  private z = 8;
  private look = 0;

  resize(width: number, height: number) {
    this.width = width || 1;
    this.height = height || 1;
    this.aspect = this.width / this.height;
  }

  follow({ stage, mouseX, mouseY }: Frame) {
    this.x = mouseX * 0.28;
    this.y = acrossSections(stage, Y) + mouseY * 0.18;
    this.z = acrossSections(stage, Z);
    this.look = acrossSections(stage, LOOK_Y);
  }

  /** Pixels per world unit at this depth. */
  scaleAt(z: number) {
    return this.height / (2 * (this.z - z) * TAN);
  }

  /**
   * Shows a round picture at x, y, z. `radius` is in world units; the picture is `size` pixels
   * wide and reaches `reach` radii each way. Off screen, or as a mere speck, it is taken away altogether.
   */
  place(el: HTMLElement | null, [x, y, z, radius]: number[], reach: number, size: number, opacity: number) {
    const depth = (this.z - z) / this.z;
    const k = this.scaleAt(z);
    const left = (x - this.x * (1 - depth)) * k;
    const top = (this.y + (this.look - this.y) * depth - y) * k;
    const half = reach * radius * k;
    const inside = half > 14 && Math.abs(left) - half < this.width / 2 && Math.abs(top) - half < this.height / 2;
    if (!inside || opacity < 0.01) return put(el, '', 0);
    const scale = ((2 * half) / size).toFixed(4);
    put(el, `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) scale3d(${scale}, ${scale}, 1)`, opacity);
  }
}
