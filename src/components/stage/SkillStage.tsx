import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';
import { SKILL_ITEMS } from '../../data/skills';
import { useFrame } from '../../hooks/useEngine';
import type { Camera } from '../../lib/camera';
import { put, write } from '../../lib/camera';
import { fontsReady } from '../../lib/fonts';
import { RANGES, clamp, easeRange, lerp, smoothstep } from '../../lib/timeline';

const ICONS = import.meta.glob<string>('../../assets/skills/*.webp', { eager: true, import: 'default' });

/** Words per poster line, so every line can be set as wide as the screen. */
const posterLines = (name: string) => {
  const words = name.replace(/\s*\/\s*/g, ' ').split(' ');
  return words.length === 3 ? [words[0], `${words[1]} ${words[2]}`] : words;
};
const GAP = 0.022;

/** Glass balls on an orbit, each with a chrome symbol inside, in front of poster-sized words. */
export function SkillStage({ camera }: { camera: RefObject<Camera> }) {
  const words = useRef<(HTMLDivElement | null)[]>([]);
  const balls = useRef<(HTMLDivElement | null)[]>([]);
  const icons = useRef<(HTMLImageElement | null)[]>([]);
  const fetched = useRef(false);
  const away = useRef(false);

  useEffect(() => {
    // Works out how large each line must be set to fill the width.
    const measure = () => {
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      ctx.font = `900 expanded 200px ${getComputedStyle(document.body).fontFamily}`;
      words.current.forEach((el) => {
        if (!el) return;
        const lines = Array.from(el.children) as HTMLElement[];
        let tall = GAP * (lines.length - 1);
        for (const line of lines) {
          const m = ctx.measureText(line.textContent ?? '');
          const size = 200 / m.width;
          tall += (m.actualBoundingBoxAscent / 200) * size;
          line.style.setProperty('--size', size.toFixed(4));
          line.style.setProperty('--cap', (m.actualBoundingBoxAscent / 200).toFixed(3));
        }
        el.style.setProperty('--ratio', (1 / tall).toFixed(3));
      });
    };
    // Once with the stand-in typeface, in case the real one is late.
    measure();
    void fontsReady.then(measure);
  }, []);

  useFrame(({ progress, skills, mouseX, mouseY }) => {
    // The symbols are fetched while About is being read, so they are there in time.
    if (!fetched.current && progress > RANGES.aboutEnter[0]) {
      fetched.current = true;
      icons.current.forEach((icon) => icon && (icon.loading = 'eager'));
    }
    const cam = camera.current;
    const enter = easeRange(progress, RANGES.skillsEnter);
    const exit = easeRange(progress, RANGES.skillsExit);
    const alpha = enter * (1 - exit);
    if (alpha < 0.01) {
      if (!away.current) [...words.current, ...balls.current].forEach((el) => put(el, '', 0));
      away.current = true;
      return;
    }
    away.current = false;
    const { aspect, width, height } = cam;
    const wide = smoothstep(clamp((aspect - 0.5) / 1.1));
    const tall = clamp((1.2 - aspect) / 0.6);

    words.current.forEach((el, i) => {
      const delta = i - skills;
      if (Math.abs(delta) >= 1) return put(el, '', 0);
      const y = (lerp(-0.03, 0.16, tall) + (1 - enter) * 0.32 - exit * 0.3) * height;
      put(el, `translate3d(${(delta * 1.08 * width - mouseX * 22).toFixed(1)}px, ${y.toFixed(1)}px, 0)`, alpha * (1 - Math.abs(delta) ** 3));
    });

    // Narrow screens get a tighter orbit and smaller balls.
    const radiusX = lerp(2.7, 5.5, wide);
    const base = 1.5 * lerp(0.62, 1, wide);
    const spacing = lerp(0.66, 0.52, wide);
    balls.current.forEach((el, i) => {
      if (!el) return;
      const delta = i - skills;
      const distance = Math.abs(delta);
      const visible = alpha * smoothstep(clamp(1 - (distance - 1.75) / 0.9));
      const angle = delta * spacing;
      const front = Math.exp(-distance * distance * 1.9);
      const size = base * lerp(0.46, 1, front) * lerp(1, 0.74, clamp(distance - 1));
      const y = lerp(0.74, 0.28, wide) - (1 - enter) * 3 + exit * 2.6 + mouseY * 0.08 - (1 - Math.cos(angle)) * 0.6;
      cam.place(el, [Math.sin(angle) * radiusX + mouseX * 0.14, y, Math.cos(angle) * 2.4 - 1.5 - (1 - enter) * 4 - exit * 3, size], 1, 460, visible);
      if (visible < 0.01) return;
      const order = String(50 - Math.round(distance * 10));
      if (el.style.zIndex !== order) el.style.zIndex = order;
      const icon = icons.current[i];
      if (icon) write(icon, 'transform', `perspective(900px) rotateY(${clamp(delta * 44 + mouseX * 12, -52, 52).toFixed(1)}deg)`);
    });
  });

  return (
    <>
      {SKILL_ITEMS.map((skill, i) => (
        <div key={skill.id} ref={(el) => void (words.current[i] = el)} className="wall-word" style={{ display: 'none' }}>
          {posterLines(skill.name).map((line) => (
            <span key={line}>{line}</span>
          ))}
        </div>
      ))}
      <div className="orbit">
        {SKILL_ITEMS.map((skill, i) => (
          <div key={skill.id} ref={(el) => void (balls.current[i] = el)} className="ball" data-item={i} style={{ display: 'none' }}>
            <img ref={(el) => void (icons.current[i] = el)} src={ICONS[`../../assets/skills/${skill.id}.webp`]} alt="" loading="lazy" decoding="async" />
          </div>
        ))}
      </div>
    </>
  );
}
