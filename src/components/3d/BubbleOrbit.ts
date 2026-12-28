/** Glass bubbles travelling along an orbit. Used for both Skills and Projects. */
import * as THREE from 'three';
import { clamp, damp, lerp, smoothstep } from '../../lib/timeline';
import type { Frame } from '../../lib/engine';
import { createGlassMaterial } from './materials';

export interface OrbitOptions {
  /** Size of the picture inside each bubble, relative to a bubble of radius 1. */
  picture: { width: number; height: number; y?: number };
  /** Radius of the bubble in front. */
  size: number;
  y: number;
}

interface Bubble {
  root: THREE.Group;
  glass: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
  picture: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  hover: number;
}

const SPHERE = new THREE.SphereGeometry(1, 64, 48);
const sphere = new THREE.Sphere();
const point = new THREE.Vector3();

export class BubbleOrbit {
  readonly group = new THREE.Group();
  readonly textures: THREE.Texture[] = [];
  private bubbles: Bubble[] = [];
  private options: OrbitOptions;
  private hovered = -1;

  constructor(options: OrbitOptions) {
    this.options = options;
    this.group.visible = false;
  }

  /** Called once per item, spread over idle moments so loading never blocks scrolling. */
  add(texture: THREE.Texture) {
    texture.colorSpace = THREE.SRGBColorSpace;
    const { width, height, y = 0 } = this.options.picture;
    const picture = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
    );
    picture.position.set(0, y, 0.12);
    const glass = new THREE.Mesh(SPHERE, createGlassMaterial());
    const root = new THREE.Group();
    root.add(picture, glass);
    this.group.add(root);
    this.bubbles.push({ root, picture, glass, hover: 0 });
    this.textures.push(texture);
  }

  /** `enter` and `exit` are eased 0→1 values. */
  update(frame: Frame, offset: number, enter: number, exit: number, aspect: number) {
    const alpha = enter * (1 - exit);
    this.group.visible = alpha > 0.002;
    if (!this.group.visible) return;

    // Narrow screens get a tighter orbit and smaller bubbles.
    const wide = smoothstep(clamp((aspect - 0.5) / 1.1));
    const radiusX = lerp(2.5, 4.85, wide);
    const size = this.options.size * lerp(0.62, 1, wide);
    const spacing = lerp(0.62, 0.5, wide);

    this.group.position.set(
      frame.mouseX * 0.12,
      this.options.y + (1 - enter) * -2.6 + exit * 2.2 + frame.mouseY * 0.08,
      (1 - enter) * -5 - exit * 4
    );

    this.bubbles.forEach((b, i) => {
      const delta = i - offset;
      const distance = Math.abs(delta);
      const visibility = alpha * smoothstep(clamp(1 - (distance - 1.75) / 1.1));
      b.root.visible = visibility > 0.004;
      if (!b.root.visible) return;

      const angle = delta * spacing;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const front = Math.exp(-distance * distance * 1.9);

      b.hover = damp(b.hover, this.hovered === i ? 1 : 0, 10, frame.dt);
      b.root.position.set(
        sin * radiusX,
        (1 - cos) * -0.5 + Math.sin(frame.time * 0.9 + i * 1.3) * 0.035,
        cos * 2.4 - 1.2
      );
      b.root.rotation.set(frame.mouseY * -0.05, angle * -0.35 + frame.mouseX * 0.08, 0);
      b.root.scale.setScalar(size * lerp(0.56, 1, front) * lerp(1, 0.78, clamp(distance - 1)) * (1 + b.hover * 0.045));

      const depth = 1 - Math.exp(-distance * 0.55);
      b.glass.material.uniforms.uOpacity.value = visibility;
      b.glass.material.uniforms.uDepth.value = depth;
      b.picture.material.opacity = visibility * lerp(1, 0.62, depth);

      // Nearest bubble always draws last.
      const order = 100 - Math.round(distance * 10) * 2;
      b.picture.renderOrder = order;
      b.glass.renderOrder = order + 1;
    });
  }

  /** Which bubble does this ray touch first? Plain sphere maths, so it is safe to call on every move. */
  hit(ray: THREE.Ray): number | null {
    if (!this.group.visible) return null;
    let best: number | null = null;
    let nearest = Infinity;
    this.bubbles.forEach((b, i) => {
      if (!b.root.visible) return;
      b.root.getWorldPosition(sphere.center);
      sphere.radius = b.root.scale.x;
      if (!ray.intersectSphere(sphere, point)) return;
      const distance = ray.origin.distanceToSquared(point);
      if (distance < nearest) {
        nearest = distance;
        best = i;
      }
    });
    return best;
  }

  setHovered(index: number | null) {
    this.hovered = index ?? -1;
  }

  dispose() {
    this.bubbles.forEach((b) => {
      b.picture.geometry.dispose();
      b.picture.material.dispose();
      b.glass.material.dispose();
    });
    this.textures.forEach((t) => t.dispose());
  }
}
