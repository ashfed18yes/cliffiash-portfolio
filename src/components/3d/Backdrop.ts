/** The big soft bubbles behind the name, plus a few small ones drifting through every section. */
import * as THREE from 'three';
import { RANGES, clamp, easeRange, lerp } from '../../lib/timeline';
import type { Frame } from '../../lib/engine';
import { createClayMaterial, createGlassMaterial } from './materials';

// x, y, z, radius, parallax depth. Small ones are left out on narrow screens, where they crowd the text.
const HERO: [number, number, number, number, number][] = [
  [0.55, 0.75, -3.2, 2.75, 0.16],
  [3.15, 2.35, -3.6, 1.15, 0.12],
  [-2.95, 0.55, -1.9, 0.52, 0.34],
  [-4.7, -0.35, -2.8, 1.9, 0.2],
  [-0.3, 3.55, -2.6, 0.5, 0.26],
];

// Section it belongs to, resting x and y there, z, radius, and climb between two sections.
// The climb is always more than the screen is tall, so a bubble never rests in a neighbouring section.
const DRIFTERS: [number, number, number, number, number, number][] = [
  [1, 2.05, 1.55, -0.9, 0.22, 6.0],
  [1, 3.75, -0.95, -1.8, 0.16, 5.8],
  [2, 2.75, 1.85, -1.4, 0.24, 6.6],
  [2, -3.3, -0.95, -1.8, 0.15, 6.0],
  [3, -0.35, 1.95, -1.2, 0.2, 6.6],
  [3, -0.15, -2.25, -1.6, 0.15, 7.0],
];

export class Backdrop {
  readonly group = new THREE.Group();
  private hero = new THREE.Group();
  private heroBubbles: { mesh: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>; data: (typeof HERO)[number] }[];
  private drifters: { mesh: THREE.Mesh; data: (typeof DRIFTERS)[number] }[];
  private lens: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;

  constructor() {
    const big = new THREE.SphereGeometry(1, 96, 64);
    const small = new THREE.SphereGeometry(1, 32, 24);

    this.heroBubbles = HERO.map((data) => {
      const mesh = new THREE.Mesh(big, createClayMaterial({ wobble: data[3] > 1 ? 0.045 : 0.03, depth: clamp(-data[2] / 14) }));
      mesh.scale.setScalar(data[3]);
      // Drawn back to front without depth, so bubbles overlap softly instead of cutting into each other.
      mesh.material.depthTest = false;
      mesh.material.depthWrite = false;
      mesh.renderOrder = data[2];
      this.hero.add(mesh);
      return { mesh, data };
    });

    const drift = createClayMaterial({ depth: 0.12 });
    this.drifters = DRIFTERS.map((data) => {
      const mesh = new THREE.Mesh(small, drift);
      mesh.scale.setScalar(data[4]);
      mesh.renderOrder = 2;
      this.group.add(mesh);
      return { mesh, data };
    });

    // One large glass sphere closes the page, behind the contact form.
    this.lens = new THREE.Mesh(big, createGlassMaterial());
    this.lens.renderOrder = 3;
    this.group.add(this.hero, this.lens);
  }

  update(frame: Frame, aspect: number) {
    const { time, mouseX, mouseY, progress, stage, intro } = frame;
    const narrow = clamp(aspect / 1.6, 0.42, 1);

    const leave = easeRange(progress, [0.12, 0.72]);
    const open = 1 - (1 - intro) ** 3;
    const heroAlpha = open * (1 - leave);
    this.hero.visible = heroAlpha > 0.003;
    if (this.hero.visible) {
      this.heroBubbles.forEach(({ mesh, data: [x, y, z, radius, depth] }, i) => {
        mesh.visible = radius > 1 || aspect > 1.15;
        const side = x >= 0.3 ? 1 : -1;
        mesh.position.set(
          x * narrow + Math.cos(time * 0.28 + i * 2.1) * 0.05 + mouseX * depth + side * leave * 1.8,
          y + Math.sin(time * 0.36 + i * 1.7) * 0.09 + mouseY * depth * 0.7 + leave * 1.3 - (1 - open) * (0.7 + i * 0.25),
          z - leave * 2.2
        );
        mesh.scale.setScalar(radius * lerp(0.86, 1, open) * lerp(0.72, 1, narrow));
        mesh.material.uniforms.uOpacity.value = heroAlpha;
      });
    }

    this.drifters.forEach(({ mesh, data: [home, x, y, z, , climb] }, i) => {
      const height = y + (stage - home) * climb;
      mesh.visible = Math.abs(height) < 4.6 && !(home === 3 && aspect < 1.15);
      if (!mesh.visible) return;
      mesh.position.set(
        x * narrow + Math.cos(time * 0.4 + i) * 0.06 + mouseX * 0.2,
        height + Math.sin(time * 0.55 + i * 1.4) * 0.08 + mouseY * 0.14,
        z
      );
    });

    const contact = easeRange(progress, RANGES.contactEnter);
    this.lens.visible = contact > 0.003;
    if (this.lens.visible) {
      const wide = clamp((aspect - 0.6) / 0.9);
      this.lens.position.set(
        lerp(1.05, 2.7, wide) + mouseX * 0.16,
        lerp(-1.75, -0.12, wide) - (1 - contact) * 3.4 + Math.sin(time * 0.5) * 0.06 + mouseY * 0.1,
        -0.6 - (1 - contact) * 3
      );
      this.lens.scale.setScalar(lerp(1.45, 2.45, wide));
      this.lens.material.uniforms.uOpacity.value = contact * 0.85;
    }
  }
}
