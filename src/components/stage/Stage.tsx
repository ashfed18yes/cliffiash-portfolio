/**
 * Everything behind and in front of the text: silk, chrome, glass and liquid.
 *
 * All of it is ordinary pictures that only move while the page is scrolled or the pointer
 * moves. Nothing is drawn by the graphics card in 3D, so it stays light on phones.
 */
import { useEffect, useRef } from 'react';
import chromeUrl from '../../assets/scene/blob-2.webp';
import bigChromeUrl from '../../assets/scene/blob-3.webp';
import lensUrl from '../../assets/scene/lens.webp';
import portraitUrl from '../../assets/scene/portrait-color.webp';
import waveBackTall from '../../assets/scene/wave-back-tall.webp';
import waveBack from '../../assets/scene/wave-back.webp';
import waveFrontTall from '../../assets/scene/wave-front-tall.webp';
import waveFront from '../../assets/scene/wave-front.webp';
import { useFrame } from '../../hooks/useEngine';
import { Camera, put } from '../../lib/camera';
import { engine } from '../../lib/engine';
import { fontsReady } from '../../lib/fonts';
import { RANGES, acrossSections, clamp, easeOut, easeRange, lerp } from '../../lib/timeline';
import '../../styles/stage.css';
import { SkillStage } from './SkillStage';
import { WorkStage } from './WorkStage';

/** x, y, z, radius in each section: hero, about, skills, projects, process, contact. */
type Path = [number, number, number, number][];

// Kept clear of headlines and running text: bright chrome behind white type is unreadable.
const CHROME: { src: string; path: Path }[] = [
  { src: bigChromeUrl, path: [[0.5, 0.35, -3.0, 2.5], [3.5, -3.35, -2.4, 1.7], [-1.7, 4.0, -4.0, 1.05], [-0.7, -3.5, -3.2, 1.35], [5.0, 0.5, -2.2, 1.85], [-1.9, 4.2, -4.0, 1.25]] },
  { src: chromeUrl, path: [[-5.3, -0.5, -2.8, 1.5], [-5.6, -4.0, -3.4, 1.35], [6.9, -3.3, -3.6, 1.3], [6.6, -3.7, -3.4, 1.2], [6.1, -2.4, -3.0, 0.95], [-0.2, -4.0, -3.4, 1.25]] },
];
const GLASS: Path = [[4.75, -0.55, -0.6, 0.62], [4.5, -1.08, 0.6, 0.42], [5.0, 1.35, -0.8, 0], [5.0, 1.35, -0.8, 0], [2.95, -0.1, -0.6, 0], [2.95, -0.1, -0.6, 2.45]];

/** How far the liquid sinks in each section, in half screens: the back layer, then the front one. */
const SINK = [
  [0, 0.54, 0.54, 1.4, 1.4, 1.4],
  [0, 0.4, 0.58, 1.2, 1.2, 1.2],
];
/** The liquid gets darker the deeper it lies. Less so in About, where words run behind it. */
const SHADE = [1, 0.45, 0.85, 0, 0, 0];

/** By when, in ms after the page was opened, the opening starts even if typefaces or pictures are late. */
const LATEST_START = 1600;

const along = (path: Path, stage: number) => [0, 1, 2, 3].map((k) => acrossSections(stage, path.map((p) => p[k])));

export default function Stage() {
  const back = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const silk = useRef<HTMLDivElement>(null);
  const chrome = useRef<(HTMLImageElement | null)[]>([]);
  const glass = useRef<HTMLImageElement>(null);
  const portrait = useRef<HTMLImageElement>(null);
  const waves = useRef<(HTMLImageElement | null)[]>([]);
  const shade = useRef<HTMLDivElement>(null);
  const camera = useRef<Camera>(new Camera());

  useEffect(() => {
    const el = back.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      camera.current.resize(el.clientWidth, el.clientHeight);
      engine.wake();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    // Nothing should pop in, and the name should not change its typeface, in the middle of the opening.
    const pictures = Array.from(front.current?.querySelectorAll('img') ?? []);
    const ready = Promise.all([fontsReady, ...pictures.map((img) => img.decode())]).catch(() => {});
    const late = new Promise((resolve) => setTimeout(resolve, Math.max(200, LATEST_START - performance.now())));
    void Promise.race([ready, late]).then(() => engine.beginIntro());
  }, []);

  useFrame((frame) => {
    const cam = camera.current;
    cam.follow(frame);
    const { stage, progress, mouseX, mouseY, intro } = frame;
    const { aspect, height } = cam;
    const open = easeOut(clamp(intro * 1.2));
    const narrow = clamp(aspect / 1.6, 0.4, 1);
    const tall = clamp((1.15 - aspect) / 0.5);

    put(silk.current, `translate3d(${(mouseX * -8).toFixed(1)}px, ${(progress * -1.7).toFixed(2)}%, 0)`, 1);

    CHROME.forEach(({ path }, i) => {
      const [x, y, z, r] = along(path, stage);
      const near = 0.12 + 0.05 * i;
      const size = r * lerp(0.62, 1, narrow) * lerp(0.4, 1, open);
      // Dimmed behind the big name and the running words, and with distance. On phones they fade back behind the text.
      const dim = Math.max(clamp((-z - 2.6) / 3.2) * 0.75, 0.58 * clamp((1.55 - stage) * 2.5));
      const opacity = open * lerp(1, clamp(1.35 - stage, 0.25, 1), tall) * (1 - dim * 0.8);
      cam.place(chrome.current[i], [x * narrow + mouseX * near, y + mouseY * near * 0.7 - (1 - open) * (1.4 + i * 0.5), z, size], 1.42, 640, opacity);
    });

    {
      const [x, y, z, r] = along(GLASS, stage);
      // On tall screens it would cover the text in About, and it sits lower behind the contact form.
      const closing = clamp(stage - 4);
      const size = lerp(r * lerp(0.6, 1, narrow) * lerp(1, clamp(1 - stage * 1.4), tall), lerp(r, r * 0.59, tall), closing);
      cam.place(glass.current, [lerp(x * narrow, lerp(x, 1.05, tall), closing) + mouseX * 0.24, lerp(y, -1.75, closing * tall) + mouseY * 0.17 - (1 - open) * 1.6, z, size], 1.012, 720, open);
    }

    {
      const z = 2 - progress * 2.4;
      const k = cam.scaleAt(z) * lerp(0.66, 1, clamp((aspect - 0.45) / 0.9));
      const x = (-0.05 + mouseX * 0.12) * k;
      const y = (0.48 - mouseY * 0.06 + progress * 1.7 + (1 - open) * 0.45) * k;
      const scale = ((3.86 * k) / 952).toFixed(4);
      put(portrait.current, `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale3d(${scale}, ${scale}, 1)`, open * (1 - easeRange(progress, RANGES.portraitExit)));
    }

    const swell = Math.sin(clamp(stage) * Math.PI) * 0.1;
    waves.current.forEach((el, i) => {
      const near = i ? 1 : 0.55;
      const sink = acrossSections(stage, SINK[i]);
      const y = sink * lerp(1, 0.86, narrow) - swell * near + (1 - intro) ** 3 * (0.75 + i * 0.1) + mouseY * 0.014 * near;
      put(el, `translate3d(${(mouseX * 0.02 * near * height).toFixed(1)}px, ${((y * height) / 2).toFixed(1)}px, 0)`, sink > 1.15 ? 0 : 1);
    });
    put(shade.current, '', acrossSections(stage, SHADE));
  });

  return (
    <>
      <div ref={back} className="stage stage-back" aria-hidden="true">
        <div ref={silk} className="silk" />
        {CHROME.map(({ src }, i) => (
          <img key={src} ref={(el) => void (chrome.current[i] = el)} className="prop prop-chrome" src={src} alt="" />
        ))}
        <SkillStage camera={camera} />
        <WorkStage camera={camera} />
        <img ref={glass} className="prop prop-glass" src={lensUrl} alt="" />
      </div>
      <div ref={front} className="stage stage-front" aria-hidden="true">
        <img ref={portrait} className="portrait" src={portraitUrl} alt="" fetchPriority="high" />
        {[[waveBack, waveBackTall], [waveFront, waveFrontTall]].map(([src, tallSrc], i) => (
          <picture key={src}>
            <source media="(max-aspect-ratio: 1)" srcSet={tallSrc} />
            <img ref={(el) => void (waves.current[i] = el)} className="wave" src={src} alt="" />
          </picture>
        ))}
        <div ref={shade} className="shade" />
      </div>
    </>
  );
}
