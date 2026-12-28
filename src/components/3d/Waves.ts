/**
 * The inflated wave in front of the portrait.
 *
 * Drawn as one flat shape whose mounds melt into each other (a smooth union), then
 * shaded as if it were round. This gives the liquid look of real geometry for a
 * fraction of the cost.
 */
import * as THREE from 'three';
import { acrossSections, clamp, lerp } from '../../lib/timeline';
import type { Frame } from '../../lib/engine';
import { DITHER } from './materials';

const COUNT = 6; // first three form the back layer, last three the front layer

const VERTEX = /* glsl */ `
  uniform float uTop;
  varying vec2 vScreen;
  void main() {
    // Only cover the part of the screen the wave can reach.
    vScreen = vec2(position.x, mix(-1.0, uTop, position.y * 0.5 + 0.5));
    gl_Position = vec4(vScreen, 0.0, 1.0);
  }
`;

const FRAGMENT = /* glsl */ `
  varying vec2 vScreen;
  uniform float uAspect;
  uniform float uDepth; // how far in from the edge the shading reaches
  uniform vec4 uBlobs[${COUNT}];
  ${DITHER}

  float ellipse(vec2 p, vec4 b) {
    vec2 q = (p - b.xy) / b.zw;
    float k = length(q);
    return k * (k - 1.0) / max(length(q / b.zw), 0.0001);
  }
  float melt(float a, float b, float k) {
    float h = max(k - abs(a - b), 0.0) / k;
    return min(a, b) - h * h * k * 0.25;
  }
  float back(vec2 p) {
    return melt(melt(ellipse(p, uBlobs[0]), ellipse(p, uBlobs[1]), 0.30), ellipse(p, uBlobs[2]), 0.30);
  }
  float front(vec2 p) {
    return melt(melt(ellipse(p, uBlobs[3]), ellipse(p, uBlobs[4]), 0.42), ellipse(p, uBlobs[5]), 0.42);
  }

  vec3 shade(float d, vec2 slope, float lift, vec2 p) {
    float t = clamp(1.0 + d / uDepth, 0.0, 1.0);         // 1 at the edge, 0 deep inside
    vec2 dir = slope / max(length(slope), 0.0001);
    vec3 n = vec3(dir * t, sqrt(max(1.0 - t * t, 0.0)));
    float key = dot(n, normalize(vec3(-0.40, 0.72, 0.56))) * 0.5 + 0.5;
    vec3 col = mix(vec3(0.120, 0.127, 0.143), vec3(0.420, 0.436, 0.462), smoothstep(0.25, 1.0, key));
    float rim = pow(t, 7.0) * smoothstep(-0.35, 0.85, n.y);
    col += vec3(0.60, 0.585, 0.56) * rim;
    return col * mix(0.62, 1.0, smoothstep(-1.05, -0.15, p.y)) * lift;
  }

  void main() {
    vec2 p = vec2(vScreen.x * uAspect, vScreen.y);
    const vec2 e = vec2(0.004, 0.0);

    float db = back(p);
    float df = front(p);
    float px = fwidth(p.y) * 1.2;
    float ab = smoothstep(px, -px, db);
    float af = smoothstep(px, -px, df);

    // Contact shadow the wave casts on whatever is behind it.
    float shadow = 0.34 * exp(-max(min(db, df), 0.0) * 9.0);
    if (ab + af < 0.001 && shadow < 0.004) discard;

    vec3 col = vec3(0.05, 0.053, 0.06);
    float alpha = shadow;
    if (ab > 0.0) {
      vec2 s = vec2(back(p + e.xy) - db, back(p + e.yx) - db);
      vec3 c = shade(db, s, 0.80, p);
      c *= 1.0 - 0.38 * exp(-max(df, 0.0) * 8.0);
      col = mix(col, c, ab);
      alpha = max(alpha, ab);
    }
    if (af > 0.0) {
      vec2 s = vec2(front(p + e.xy) - df, front(p + e.yx) - df);
      col = mix(col, shade(df, s, 1.0, p), af);
      alpha = max(alpha, af);
    }
    gl_FragColor = vec4(col + dither(gl_FragCoord.xy), alpha);
  }
`;

// x (fraction of half width), y, width, height. Height of the screen is 2.
const MOUNDS: [number, number, number, number][] = [
  [-0.86, -0.86, 0.8, 0.86],
  [0.34, -1.22, 0.62, 0.62],
  [0.98, -1.02, 0.86, 0.78],
  [-0.62, -1.3, 0.98, 0.84],
  [-0.02, -1.26, 0.6, 0.66],
  [0.62, -1.62, 0.9, 0.74],
];
// How far each mound sinks per section: hero, skills, projects, contact.
const SINK: number[][] = [
  [0, 0.42, 0.46, 1.3],
  [0, 0.5, 0.6, 0.7],
  [0, 0.42, 0.4, 0.62],
  [0, 0.44, 0.46, 1.1],
  [0, 0.52, 0.66, 0.7],
  [0, 0.3, 0.3, 0.5],
];

export class Waves {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private blobs = Array.from({ length: COUNT }, () => new THREE.Vector4());

  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: { uAspect: { value: 1.6 }, uDepth: { value: 0.62 }, uTop: { value: 0.4 }, uBlobs: { value: this.blobs } },
      })
    );
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  update(frame: Frame, aspect: number) {
    const { time, stage, mouseX, mouseY, intro } = frame;
    const rise = (1 - intro) ** 3;
    // A gentle swell while travelling from the hero into Skills.
    const swell = Math.sin(clamp(stage) * Math.PI) * 0.16;
    const narrow = clamp(aspect / 1.6, 0.5, 1);
    // On tall screens the mounds get lower as well as narrower, so they stay round.
    const round = lerp(0.58, 1, (narrow - 0.5) * 2);
    let top = -1;

    MOUNDS.forEach(([x, y, w, h], i) => {
      const near = i > 2 ? 1 : 0.55;
      const sink = acrossSections(stage, SINK[i]);
      const height = h * round;
      const cy =
        y + (h - height) - sink * lerp(1, 0.86, narrow) + swell * near - rise * (0.55 + i * 0.05) +
        Math.sin(time * 0.42 + i * 1.9) * 0.014 - mouseY * 0.014 * near;
      const cx = x * Math.max(aspect, 0.8) + Math.cos(time * 0.3 + i * 1.3) * 0.018 + mouseX * 0.028 * near;
      this.blobs[i].set(cx, cy, w * narrow, height);
      top = Math.max(top, cy + height);
    });

    const { uniforms } = this.mesh.material;
    uniforms.uAspect.value = aspect;
    uniforms.uDepth.value = 0.62 * lerp(0.42, 1, (narrow - 0.5) * 2);
    uniforms.uTop.value = Math.min(1, top + 0.45);
  }
}
