'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { rain } from './fx';
import { Icon } from './icons';

const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];

/**
 * A secret: the Konami code anywhere, or the logo clicked 5 times quickly on the home page, rains
 * fish, coins and crates. On the home page the logo scrolls back to the top instead of reloading.
 * With reduced motion there's no rain, just the message.
 */
export function EasterEgg() {
  const path = usePathname();
  const [found, setFound] = useState(false);
  useEffect(() => {
    const party = () => {
      rain();
      setFound(true);
      setTimeout(() => setFound(false), 4500);
    };
    let pos = 0;
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = k === KONAMI[pos] ? pos + 1 : k === KONAMI[0] ? 1 : 0;
      if (pos === KONAMI.length) {
        pos = 0;
        party();
      }
    };
    let clicks: number[] = [];
    const onClick = (e: MouseEvent) => {
      if (path !== '/' || !(e.target as Element).closest?.('.nav-logo')) return;
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      const now = Date.now();
      clicks = [...clicks.filter((t) => now - t < 2500), now];
      if (clicks.length >= 5) {
        clicks = [];
        party();
      }
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [path]);
  return found ? <div className="egg-toast" role="status"><Icon name="fish" /> You found a secret. It&apos;s raining loot!</div> : null;
}
