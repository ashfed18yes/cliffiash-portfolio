import * as THREE from 'three';
import portraitUrl from '../../assets/hero-portrait.webp';
import { RANGES, clamp, easeRange, lerp } from '../../lib/timeline';
import type { Frame } from '../../lib/engine';

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying float vSide;
  void main() {
    vUv = uv;
    vec3 pos = position;
    // Shoulders curve back and the chest bows forward, so parallax reads as volume.
    pos.z += sin(uv.y * 3.14159) * 0.05 - pos.x * pos.x * 0.075;
    vSide = abs(pos.x) / 1.825;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying float vSide;
  uniform sampler2D uTexture;
  uniform float uOpacity;
  void main() {
    vec4 tex = texture2D(uTexture, vUv);
    if (tex.a < 0.01) discard;

    // Grade the photo towards the neutral studio greys.
    float grey = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
    vec3 col = mix(tex.rgb, vec3(grey) * vec3(1.0, 0.99, 0.975), 0.72);
    col = col * 1.16 + 0.012;
    col *= mix(0.74, 1.0, smoothstep(0.05, 0.45, vUv.y));

    // Hide where the photo was cropped at the shoulder.
    float low = 1.0 - smoothstep(0.30, 0.42, vUv.y);
    float crop = mix(1.0, smoothstep(0.92, 0.72, vSide), low);
    gl_FragColor = vec4(col, tex.a * crop * uOpacity);
  }
`;

export class Portrait {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  texture: THREE.Texture | null = null;

  constructor() {
    this.mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.65, 3.86, 32, 16),
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: { uTexture: { value: null }, uOpacity: { value: 0 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      })
    );
    this.mesh.renderOrder = 5;
    this.mesh.visible = false;
  }

  async load(anisotropy: number) {
    const texture = await new THREE.TextureLoader().loadAsync(portraitUrl);
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.anisotropy = anisotropy;
    this.texture = texture;
    this.mesh.material.uniforms.uTexture.value = texture;
  }

  update(frame: Frame, aspect: number) {
    const { progress, time, mouseX, mouseY, intro } = frame;
    const open = 1 - (1 - clamp(intro * 1.35)) ** 3;
    const opacity = open * (1 - easeRange(progress, RANGES.portraitExit));
    this.mesh.visible = this.texture !== null && opacity > 0.002;
    if (!this.mesh.visible) return;

    const narrow = clamp((aspect - 0.45) / 0.9);
    this.mesh.position.set(
      -0.05 + mouseX * 0.12,
      lerp(-0.5, -0.46, narrow) + mouseY * 0.06 + Math.sin(time * 0.7) * 0.012 - progress * 1.7 - (1 - open) * 0.45,
      2 - progress * 2.4
    );
    this.mesh.rotation.set(mouseY * -0.02, mouseX * 0.045, 0);
    this.mesh.scale.setScalar(lerp(0.66, 1, narrow));
    this.mesh.material.uniforms.uOpacity.value = opacity;
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.texture?.dispose();
  }
}
