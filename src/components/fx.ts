/**
 * Little celebrations: coin bursts, confetti, floating "+250 coins" text and the easter-egg rain.
 * Plain DOM and the Web Animations API (transform and opacity only), added to <body> and removed when
 * done. All of them do nothing when the visitor prefers reduced motion. Browser only.
 */

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

function layer(): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'fx-layer';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
  return el;
}

function sprite(parent: HTMLElement, x: number, y: number, child: Node, size: number): HTMLElement {
  const s = document.createElement('span');
  s.className = 'fx-sprite';
  s.style.left = `${x - size / 2}px`;
  s.style.top = `${y - size / 2}px`;
  s.style.width = `${size}px`;
  s.style.height = `${size}px`;
  s.appendChild(child);
  parent.appendChild(s);
  return s;
}

function img(name: string): HTMLImageElement {
  const i = document.createElement('img');
  // A bare name is a brand-colour icon; rarity gems come in their own colours ("epic.fixed")
  i.src = `/icons/${name.includes('.') ? name : `${name}.brand`}.png`;
  i.alt = '';
  return i;
}
function chip(color: string): HTMLElement {
  const i = document.createElement('i');
  i.style.background = color;
  return i;
}
const CONFETTI = ['#B9BCEB', '#F2C46D', '#6FD3A5', '#F07A86', '#8F94D6'];

/** Icons (coins by default) or confetti bursting out of a point (viewport coordinates). */
export function burst(x: number, y: number, { count = 14, kind = 'coins' as 'coins' | 'confetti' | 'fish', spread = 140 } = {}): void {
  if (reduced()) return;
  const root = layer();
  const anims: Animation[] = [];
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const d = spread * (0.55 + Math.random() * 0.6);
    const dx = Math.cos(a) * d;
    const dy = Math.sin(a) * d - 60;
    const s = kind === 'confetti'
      ? sprite(root, x, y, chip(CONFETTI[i % CONFETTI.length]), 10)
      : sprite(root, x, y, img(kind === 'fish' ? 'fish' : 'currency'), 22 + Math.random() * 10);
    const spin = (Math.random() - 0.5) * 540;
    anims.push(s.animate([
      { transform: 'translate(0, 0) scale(0.4) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(1) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx * 1.15}px, ${dy + 120}px) scale(0.8) rotate(${spin}deg)`, opacity: 0 },
    ], { duration: 900 + Math.random() * 400, easing: EASE, fill: 'forwards' }));
  }
  void Promise.all(anims.map((an) => an.finished)).finally(() => root.remove());
}

/** Text that floats up from a point and fades ("+250 coins"). */
export function floatText(x: number, y: number, text: string, color = 'var(--gold)'): void {
  if (reduced()) return;
  const root = layer();
  const s = document.createElement('span');
  s.className = 'fx-float';
  s.textContent = text;
  s.style.left = `${x}px`;
  s.style.top = `${y}px`;
  s.style.color = color;
  root.appendChild(s);
  s.animate([
    { transform: 'translate(-50%, 0) scale(0.8)', opacity: 0 },
    { transform: 'translate(-50%, -24px) scale(1.05)', opacity: 1, offset: 0.25 },
    { transform: 'translate(-50%, -70px) scale(1)', opacity: 0 },
  ], { duration: 1300, easing: EASE, fill: 'forwards' }).finished.finally(() => root.remove());
}

/** Fish, coins and crates falling across the whole window for a few seconds (the easter egg). */
export function rain(seconds = 4): void {
  if (reduced()) return;
  const root = layer();
  const icons = ['fish', 'currency', 'legendary.fixed', 'drop', 'epic.fixed'];
  const n = Math.min(60, Math.round(window.innerWidth / 24));
  for (let i = 0; i < n; i++) {
    const size = 24 + Math.random() * 26;
    const s = sprite(root, Math.random() * window.innerWidth, -40, img(icons[i % icons.length]), size);
    const fall = window.innerHeight + 120;
    s.animate([
      { transform: `translateY(0) rotate(${Math.random() * 90 - 45}deg)` },
      { transform: `translateY(${fall}px) rotate(${Math.random() * 360 - 180}deg)` },
    ], { duration: 1800 + Math.random() * 1800, delay: Math.random() * (seconds * 1000 - 1800), easing: 'cubic-bezier(0.45, 0, 0.8, 0.6)', fill: 'both' });
  }
  setTimeout(() => root.remove(), seconds * 1000 + 1800);
}

/** The centre of an element (for bursts from a button). */
export function centreOf(el: Element): { x: number; y: number } {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
