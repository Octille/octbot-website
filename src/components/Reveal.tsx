'use client';

import { usePathname } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Scroll reveals: blocks fade and rise a little (globals.css, "Motion") the first time they're 15% in
 * view. Picked by selector here, so pages need no extra markup. Without JavaScript, or with reduced
 * motion, nothing is ever hidden; blocks already on screen when the page loads aren't hidden either.
 */
const SELECTORS = [
  '.h-head', '.fan', '.grid12 > *', '.cmds', '.after', '.dp', '.note.center', '.promise', '.faq-list > details', '.cta',
  '.cl-head', '.cl-year-h', '.cl-entry', '.cmds-jump', '.cmds-cat',
].join(', ');

/** Siblings revealed together come in one after another, at most this many steps apart. */
const STAGGER_MAX = 5;

export function Reveal() {
  const path = usePathname();
  useEffect(() => {
    if (path.startsWith('/dashboard') || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const els = [...document.querySelectorAll<HTMLElement>(SELECTORS)].filter((el) => !el.closest('.h-hero'));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }, { threshold: 0.15 });
    for (const el of els) {
      // Already visible on arrival: left as it is (no flash)
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) continue;
      const siblings = el.parentElement ? [...el.parentElement.children].filter((c) => c.matches(SELECTORS)) : [];
      el.style.setProperty('--reveal-i', String(Math.min(STAGGER_MAX, Math.max(0, siblings.indexOf(el)))));
      el.classList.add('reveal');
      io.observe(el);
    }
    return () => io.disconnect();
  }, [path]);
  return null;
}
