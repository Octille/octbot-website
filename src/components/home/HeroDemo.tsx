'use client';

import { useState } from 'react';

const DEMOS = [
  { id: 'rob', rest: 'your friends.' },
  { id: 'raid', rest: 'the boss.' },
  { id: 'play', rest: 'a song.' },
  { id: 'work', rest: 'a shift.' },
  { id: 'fish', rest: 'for legends.' },
] as const;
type Demo = (typeof DEMOS)[number]['id'];

/**
 * The hero headline and the mock Discord channel under it: picking a command changes both. Nothing
 * here talks to the bot. The headline only animates after a pick, so the first paint is still.
 */
export function HeroDemo({ intro, side }: { intro: React.ReactNode; side: React.ReactNode }) {
  const [demo, setDemo] = useState<Demo>('rob');
  const [picked, setPicked] = useState(false);
  const rest = DEMOS.find((d) => d.id === demo)!.rest;
  return (
    <>
      <h1 className="h-title">
        <span className="slash">/</span>
        <span className="h-word"><span key={demo} className={picked ? 'reel' : undefined}>{demo}</span></span> {rest}
      </h1>
      {intro}
      <div className="h-bento">
        <div className="dc-card h-chat">
          <span className="stk hide-sm" style={{ top: -16, right: 26, transform: 'rotate(4deg)' }} aria-hidden="true">try a command</span>
          <div className="dc-top"><span className="hash" aria-hidden="true">#</span>general</div>
          <div className="dc-body" aria-live="polite">
            <p className="dc-used">
              <img src="/img/oct-avatar-64.webp" alt="" width={18} height={18} />
              <b>oct</b> used <span className="used-cmd">/{demo}</span>
            </p>
            <div className="dc-author">
              <img src="/img/octbot-avatar-168.webp" alt="" width={40} height={40} />
              <span className="name">OctBot</span>
              <span className="app">APP</span>
              <span className="time">Today at 9:41 PM</span>
            </div>
            <DemoEmbed demo={demo} key={demo} />
          </div>
          <div className="demo-picker" role="group" aria-label="Try a command">
            {DEMOS.map((d) => (
              <button key={d.id} type="button" aria-pressed={d.id === demo} onClick={() => { setDemo(d.id); setPicked(true); }}>
                /{d.id}
              </button>
            ))}
          </div>
        </div>
        {side}
      </div>
    </>
  );
}

const icon = (name: string) => <img src={`/icons/${name}.brand.png`} alt="" width={18} height={18} />;

function DemoEmbed({ demo }: { demo: Demo }) {
  switch (demo) {
    case 'work':
      return (
        <div className="dc-embed in">
          <p className="title">{icon('work')}Shift: Barista</p>
          <p>Match the order before the timer runs out:</p>
          <div className="embed-btns">
            <span className="dbtn">Latte</span>
            <span className="dbtn green">Mocha ✓</span>
            <span className="dbtn">Espresso</span>
          </div>
          <p className="good">Shift done. Coins and XP added.</p>
        </div>
      );
    case 'rob':
      return (
        <div className="dc-embed pink in">
          <p className="title">{icon('rob')}You&apos;re robbing ember!</p>
          <p>You grabbed part of their wallet. Get away before they catch you.</p>
          <div className="meter pink"><div className="run" /></div>
          <p className="meta">ember has 30 seconds to stop you</p>
        </div>
      );
    case 'play':
      return (
        <div className="dc-embed in">
          <p className="np">● Now playing in General</p>
          <p className="song">Midnight Drive</p>
          <p className="muted">Neon Harbor · queued by oct</p>
          <div className="meter thin"><div className="run slow" /></div>
          <div className="embed-btns">
            <span className="dbtn icon"><img src="/icons/mp_back.white.png" alt="Back" width={14} height={14} /></span>
            <span className="dbtn icon blurple"><img src="/icons/mp_pause.white.png" alt="Pause" width={14} height={14} /></span>
            <span className="dbtn icon"><img src="/icons/mp_next.white.png" alt="Next" width={14} height={14} /></span>
          </div>
        </div>
      );
    case 'raid':
      return (
        <div className="dc-embed pink in">
          <p className="title">{icon('raid')}Weekly raid: The Kraken</p>
          <div className="hp"><div style={{ width: '62%' }} /></div>
          <p className="meta">62% health left · 14 players fighting</p>
          <div className="embed-btns"><span className="dbtn blurple">Attack</span></div>
        </div>
      );
    case 'fish':
      return (
        <div className="dc-embed gold in">
          <p className="title">{icon('fish')}You caught a Golden Koi!</p>
          <p>7.4 kg · <span style={{ color: 'var(--gold)', fontWeight: 800 }}>Legendary</span></p>
          <p className="good gold">New Fishdex entry!</p>
        </div>
      );
  }
}
