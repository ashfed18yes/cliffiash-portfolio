import { useEffect, useRef, useSyncExternalStore } from 'react';
import type { RefObject } from 'react';
import { engine } from '../lib/engine';
import type { EngineState, FrameCallback } from '../lib/engine';
import { clamp, inRange, smoothstep } from '../lib/timeline';

/**
 * Runs on every frame while something on the page moves, without re-rendering the component.
 * Return true from the callback to ask for another frame.
 */
export function useFrame(callback: FrameCallback) {
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  useEffect(() => engine.subscribe((frame) => latest.current(frame)), []);
}

/** Re-renders only when the selected value changes. */
export function useEngineState<T extends string | number | boolean>(select: (state: EngineState) => T): T {
  return useSyncExternalStore(engine.onState, () => select(engine.getState()));
}

interface Reveal {
  /** Scroll range over which the section appears. Omit to use the opening animation. */
  enter?: readonly [number, number];
  exit?: readonly [number, number];
  /** Which elements follow with a stagger. */
  items?: string;
}

const STAGGER = 0.14;
const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Fades a section in and out with the scroll position. Every `[data-reveal]` element
 * inside (or whatever `items` selects) follows with a slight stagger. Hidden sections cost nothing to draw and are
 * unreachable by keyboard and screen readers.
 */
export function useReveal(ref: RefObject<HTMLElement | null>, { enter, exit, items: selector = '[data-reveal]' }: Reveal) {
  const items = useRef<HTMLElement[]>([]);
  const previous = useRef('');

  useEffect(() => {
    items.current = Array.from(ref.current?.querySelectorAll<HTMLElement>(selector) ?? []);
    previous.current = '';
  }, [ref, selector]);

  useFrame((frame) => {
    const root = ref.current;
    if (!root) return;
    const shown = enter ? inRange(frame.progress, enter) : frame.intro;
    const gone = exit ? inRange(frame.progress, exit) : 0;

    const key = `${shown.toFixed(4)}|${gone.toFixed(4)}`;
    if (key === previous.current) return;
    previous.current = key;

    root.style.visibility = shown > 0 && gone < 1 ? 'visible' : 'hidden';
    root.inert = shown < 0.5 || gone > 0.5;

    const list = items.current;
    const span = 1 + STAGGER * (list.length - 1);
    const leave = smoothstep(gone);
    list.forEach((el, i) => {
      const arrive = easeOut(clamp(shown * span - STAGGER * i));
      const shift = engine.calm ? 0 : (1 - arrive) * 44 - leave * 56;
      el.style.opacity = (arrive * (1 - leave)).toFixed(3);
      el.style.translate = `0 ${shift.toFixed(2)}px`;
    });
  });
}
