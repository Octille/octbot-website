'use client';

import { useRef } from 'react';

/**
 * A trading-card tilt with a light sheen that follows the mouse. Sets CSS variables on the element
 * (no React re-renders); mouse only, so touch scrolling isn't affected. Reduced motion: it stays flat.
 */
export function HoloCard({ children }: { children: React.ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  const move = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !el.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.current.style.setProperty('--rx', `${(0.5 - y) * 8}deg`);
    el.current.style.setProperty('--ry', `${(x - 0.5) * 10}deg`);
    el.current.style.setProperty('--mx', `${x * 100}%`);
    el.current.style.setProperty('--my', `${y * 100}%`);
  };
  const leave = () => {
    for (const p of ['--rx', '--ry', '--mx', '--my']) el.current?.style.removeProperty(p);
  };
  return (
    <div className="holo" ref={el} onPointerMove={move} onPointerLeave={leave}>
      {children}
      <span className="holo-sheen" aria-hidden="true" />
    </div>
  );
}
