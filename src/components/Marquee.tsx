'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * One line of text. When it doesn't fit, it slowly slides to show the rest, pauses, and slides back
 * (like a music player's title); when it fits, it stays still. Reduced motion: cut off with "…".
 */
export function Marquee({ children, className }: { children: React.ReactNode; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(0);
  useEffect(() => {
    const b = box.current;
    const i = inner.current;
    if (!b || !i) return;
    const measure = () => {
      const d = i.scrollWidth - b.clientWidth;
      setOverflow(d > 2 ? Math.ceil(d) : 0);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(b);
    ro.observe(i);
    return () => ro.disconnect();
  }, [children]);
  // Slides at about 45 px a second each way; the pauses are a small part of the cycle (keyframes)
  const seconds = Math.max(4, ((overflow / 45) * 2) / 0.78);
  return (
    <span ref={box} className={`marquee${overflow ? ' run' : ''}${className ? ` ${className}` : ''}`} style={overflow ? ({ '--dist': `${overflow}px`, '--dur': `${seconds}s` } as React.CSSProperties) : undefined}>
      <span ref={inner} className="marquee-in">{children}</span>
    </span>
  );
}
