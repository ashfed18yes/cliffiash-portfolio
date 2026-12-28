import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import portraitUrl from '../../assets/hero-portrait.webp';
import { PROJECT_ITEMS } from '../../data/projects';
import { SKILL_ITEMS } from '../../data/skills';
import { engine } from '../../lib/engine';
import type { Frame } from '../../lib/engine';
import { RANGES, acrossSections, easeRange } from '../../lib/timeline';
import { createProjectPreviewTexture } from '../../utils/projectPreviews';
import { createSkillIconTexture } from '../../utils/skillIcons';
import { Backdrop } from '../3d/Backdrop';
import { BubbleOrbit } from '../3d/BubbleOrbit';
import { Waves } from '../3d/Waves';
import { sharedTime } from '../3d/materials';
import { Portrait } from '../3d/Portrait';

// Camera framing per section: hero, skills, projects, contact.
const CAMERA_Y = [0, -0.3, 0.1, 0.15];
const CAMERA_Z = [8.5, 7.9, 7.9, 8.1];
const LOOK_Y = [0, -0.1, 0.05, 0.05];

const MAX_PIXEL_RATIO = 1.5;
const MIN_PIXEL_RATIO = 0.8;

const idle = () =>
  new Promise<void>((resolve) => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 300 });
    else setTimeout(resolve, 30);
  });

function createLayer(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;
  // Reading shader logs makes the browser wait for the graphics card, so only do it while developing.
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  host.appendChild(renderer.domElement);
  return { renderer, scene: new THREE.Scene() };
}

/**
 * Lowers the render resolution one notch if this device cannot keep up, and puts it
 * back if that did not help (which means the graphics card was not the bottleneck).
 */
function createQualityGuard(apply: (ratio: number) => void) {
  let ratio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  let sum = 0;
  let frames = 0;
  let before = 0;
  let settled = false;
  apply(ratio);
  return (frame: Frame) => {
    if (settled || frame.time < 4 || frame.dt >= 0.05) return;
    sum += frame.dt;
    if (++frames < 90) return;
    const average = sum / frames;
    sum = 0;
    frames = 0;
    if (before && average > before * 0.92) {
      ratio = Math.min(ratio / 0.8, window.devicePixelRatio, MAX_PIXEL_RATIO);
      settled = true;
      apply(ratio);
    } else if (average > 0.0195 && ratio > MIN_PIXEL_RATIO) {
      before = average;
      ratio = Math.max(MIN_PIXEL_RATIO, ratio * 0.8);
      apply(ratio);
    } else {
      before = 0;
    }
  };
}

/** Two transparent canvases with the big name sandwiched between them. */
export default function Stage() {
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    const backHost = backRef.current;
    const frontHost = frontRef.current;
    if (!backHost || !frontHost) return;

    let back: ReturnType<typeof createLayer>;
    let front: ReturnType<typeof createLayer>;
    try {
      back = createLayer(backHost);
      front = createLayer(frontHost);
    } catch {
      queueMicrotask(() => setUnsupported(true));
      engine.beginIntro();
      return;
    }

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
    const backdrop = new Backdrop();
    const skills = new BubbleOrbit({ size: 1.12, y: 0.22, picture: { width: 1.55, height: 1.55, y: -0.15 } });
    const projects = new BubbleOrbit({ size: 1.32, y: 0.42, picture: { width: 1.5, height: 1.125 } });
    const portrait = new Portrait();
    const waves = new Waves();
    back.scene.add(backdrop.group, skills.group, projects.group);
    front.scene.add(portrait.mesh, waves.mesh);

    /* ── Size: applied right before drawing, so resizing never flashes ── */
    let aspect = 1;
    let pixelRatio = 1;
    let resized = true;
    const observer = new ResizeObserver(() => (resized = true));
    observer.observe(backHost);
    const guard = createQualityGuard((ratio) => {
      pixelRatio = ratio;
      resized = true;
    });
    const resize = () => {
      resized = false;
      const { clientWidth: width, clientHeight: height } = backHost;
      if (!width || !height) return;
      aspect = width / height;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      for (const { renderer } of [back, front]) {
        renderer.setPixelRatio(pixelRatio);
        renderer.setSize(width, height);
      }
    };

    const draw = (frame: Frame) => {
      if (resized) resize();
      guard(frame);
      sharedTime.value = frame.time;

      const { stage, progress, mouseX, mouseY } = frame;
      camera.position.set(
        mouseX * 0.26,
        acrossSections(stage, CAMERA_Y) + mouseY * 0.16,
        acrossSections(stage, CAMERA_Z)
      );
      camera.lookAt(0, acrossSections(stage, LOOK_Y), 0);

      backdrop.update(frame, aspect);
      skills.update(frame, frame.skills, easeRange(progress, RANGES.skillsEnter), easeRange(progress, RANGES.skillsExit), aspect);
      projects.update(frame, frame.projects, easeRange(progress, RANGES.projectsEnter), easeRange(progress, RANGES.projectsExit), aspect);
      portrait.update(frame, aspect);
      waves.update(frame, aspect);

      back.renderer.render(back.scene, camera);
      front.renderer.render(front.scene, camera);
    };

    /* ── Picking bubbles with the pointer ── */
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    engine.pick = (id, x, y) => {
      const box = backHost.getBoundingClientRect();
      pointer.set(((x - box.left) / box.width) * 2 - 1, 1 - ((y - box.top) / box.height) * 2);
      raycaster.setFromCamera(pointer, camera);
      const orbit = id === 'skills' ? skills : projects;
      const hit = orbit.hit(raycaster.ray);
      orbit.setHovered(hit);
      return hit;
    };

    /* ── Loading: everything is compiled and uploaded before it is first needed ── */
    let disposed = false;
    let stop = () => {};
    const load = async () => {
      SKILL_ITEMS.forEach((item) => skills.add(createSkillIconTexture(item)));
      await portrait.load(Math.min(4, front.renderer.capabilities.getMaxAnisotropy())).catch(() => {});
      if (disposed) return;
      await Promise.all([
        back.renderer.compileAsync(back.scene, camera),
        front.renderer.compileAsync(front.scene, camera),
      ]);
      if (disposed) return;
      if (portrait.texture) front.renderer.initTexture(portrait.texture);
      skills.textures.forEach((texture) => back.renderer.initTexture(texture));
      stop = engine.subscribe(draw, 10);
      engine.beginIntro();

      // Project pictures are the heaviest, so they are prepared one per idle moment.
      for (const item of PROJECT_ITEMS) {
        await idle();
        if (disposed) return;
        const texture = createProjectPreviewTexture(item);
        projects.add(texture);
        back.renderer.initTexture(texture);
      }
    };
    void load();

    return () => {
      disposed = true;
      stop();
      engine.pick = null;
      observer.disconnect();
      skills.dispose();
      projects.dispose();
      portrait.dispose();
      for (const { renderer } of [back, front]) {
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      }
    };
  }, []);

  return (
    <>
      <div ref={backRef} className="stage stage-back" aria-hidden="true" />
      <div ref={frontRef} className="stage stage-front" aria-hidden="true">
        {unsupported && <img className="stage-fallback" src={portraitUrl} alt="" />}
      </div>
    </>
  );
}
