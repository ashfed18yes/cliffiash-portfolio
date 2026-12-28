/**
 * Hand-written materials for the soft studio look.
 *
 * They replace MeshPhysicalMaterial, which lit every pixel with six lights plus a
 * clearcoat pass and took seconds to compile. These need no scene lights at all.
 */
import * as THREE from 'three';

/** Breaks up banding in the smooth grey gradients. */
export const DITHER = /* glsl */ `
  float dither(vec2 p) {
    return (fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.0;
  }
`;

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  uniform float uTime;
  uniform float uWobble;

  // Slow swell travelling over the surface, with a matching tilt of the normal.
  vec3 swell(vec3 p) {
    return vec3(
      cos(p.x * 1.7 + uTime * 0.55) * cos(p.y * 1.5 + uTime * 0.4),
      -sin(p.x * 1.7 + uTime * 0.55) * sin(p.y * 1.5 + uTime * 0.4),
      -sin(p.z * 1.6 + uTime * 0.45)
    );
  }

  void main() {
    vec3 n = normal;
    vec3 p = position;
    if (uWobble > 0.0) {
      float h = sin(p.x * 1.7 + uTime * 0.55) * cos(p.y * 1.5 + uTime * 0.4) + cos(p.z * 1.6 + uTime * 0.45);
      vec3 slope = swell(p) * uWobble * 1.6;
      n = normalize(n - (slope - dot(slope, n) * n));
      p += normal * h * uWobble;
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vNormal = normalize(normalMatrix * n);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const CLAY = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  uniform float uOpacity;
  uniform float uDepth;
  ${DITHER}
  void main() {
    vec3 n = normalize(vNormal);
    float facing = clamp(dot(n, normalize(vView)), 0.0, 1.0);
    float key = dot(n, normalize(vec3(-0.45, 0.78, 0.44))) * 0.5 + 0.5;

    vec3 col = mix(vec3(0.165, 0.172, 0.188), vec3(0.500, 0.512, 0.530), smoothstep(0.1, 1.0, key));
    float rim = pow(1.0 - facing, 2.6);
    col += vec3(0.62, 0.61, 0.59) * rim * smoothstep(-0.75, 0.7, n.y + n.x * 0.25);
    col += pow(clamp(dot(n, normalize(vec3(-0.30, 0.62, 0.72))), 0.0, 1.0), 26.0) * 0.10;

    // Things further away melt into the backdrop.
    col = mix(col, vec3(0.395, 0.404, 0.418), uDepth);
    gl_FragColor = vec4(col + dither(gl_FragCoord.xy), uOpacity);
  }
`;

const GLASS = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  uniform float uOpacity;
  uniform float uDepth;
  ${DITHER}
  void main() {
    vec3 n = normalize(vNormal);
    float facing = clamp(dot(n, normalize(vView)), 0.0, 1.0);
    float edge = 1.0 - facing;

    float body = pow(edge, 1.9);
    float ring = smoothstep(0.62, 0.96, edge) * (0.55 + 0.45 * smoothstep(-0.9, 0.9, n.y));
    float gleam = pow(clamp(dot(n, normalize(vec3(-0.42, 0.66, 0.62))), 0.0, 1.0), 60.0) * 0.55;
    float bounce = pow(clamp(dot(n, normalize(vec3(0.40, -0.72, 0.56))), 0.0, 1.0), 22.0) * 0.16;

    float light = clamp(body * 0.85 + ring * 0.70 + gleam + bounce + 0.06 * n.y, 0.0, 1.0);
    vec3 col = mix(vec3(0.130, 0.137, 0.152), vec3(0.985, 0.980, 0.970), light);
    float alpha = clamp(0.26 + body * 0.52 + ring * 0.45 + gleam + bounce, 0.0, 0.96);

    // Soften the very last pixels so the outline never looks jagged.
    alpha *= smoothstep(0.0, 0.10, facing) * uOpacity * (1.0 - uDepth * 0.45);
    gl_FragColor = vec4(col + dither(gl_FragCoord.xy), alpha);
  }
`;

/** Shared clock: every material reads the same uniform object. */
export const sharedTime = { value: 0 };

const make = (fragmentShader: string, options: THREE.ShaderMaterialParameters, wobble: number, depth: number) =>
  new THREE.ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader,
    transparent: true,
    uniforms: {
      uTime: sharedTime,
      uWobble: { value: wobble },
      uOpacity: { value: 1 },
      uDepth: { value: depth },
    },
    ...options,
  });

export const createClayMaterial = ({ wobble = 0, depth = 0 } = {}) => make(CLAY, {}, wobble, depth);
export const createGlassMaterial = () => make(GLASS, { depthWrite: false }, 0, 0);
