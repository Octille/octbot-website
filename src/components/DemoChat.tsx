'use client';

import { useState } from 'react';

const DEMOS = ['work', 'rob', 'play', 'raid', 'daily'] as const;
type Demo = (typeof DEMOS)[number];

/** A mock Discord channel: pick a command and see what OctBot answers. Nothing here talks to the bot. */
export function DemoChat() {
  const [demo, setDemo] = useState<Demo>('work');
  return (
    <div className="dc tilt">
      <div className="dc-top">
        <span className="hash" aria-hidden="true">#</span>try-it-out
        <span className="try" aria-hidden="true">TRY A COMMAND ↓</span>
      </div>
      <div className="dc-body" aria-live="polite">
        <p className="dc-used">
          <img loading="lazy" src="/img/oct-avatar-64.webp" alt="" />
          <b>oct</b> used <span className="used-cmd">/{demo}</span>
        </p>
        <div className="dc-author">
          <img loading="lazy" src="/img/octbot-avatar-168.webp" alt="" />
          <span className="name">OctBot</span>
          <span className="app">APP</span>
          <span className="time">Today at 9:41 PM</span>
        </div>
        <DemoEmbed demo={demo} key={demo} />
      </div>
      <div className="demo-picker" role="group" aria-label="Try a command">
        {DEMOS.map((d) => (
          <button key={d} type="button" className={d === demo ? undefined : 'chip'} aria-pressed={d === demo} onClick={() => setDemo(d)}>
            /{d}
          </button>
        ))}
      </div>
    </div>
  );
}

function DemoEmbed({ demo }: { demo: Demo }) {
  switch (demo) {
    case 'work':
      return (
        <div className="embed">
          <p className="title"><img loading="lazy" src="/icons/work.brand.png" alt="" />Shift: Barista</p>
          <p>Match the order before the timer runs out:</p>
          <div className="embed-btns">
            <span className="dbtn">Latte</span>
            <span className="dbtn green">Mocha ✓</span>
            <span className="dbtn">Espresso</span>
          </div>
          <p className="ok">Shift done. Coins and XP added.</p>
        </div>
      );
    case 'rob':
      return (
        <div className="embed pink">
          <p className="title"><img loading="lazy" src="/icons/rob.brand.png" alt="" />ember is robbing you!</p>
          <p>They&apos;re making a getaway with part of your wallet. You have 30 seconds.</p>
          <div className="embed-btns"><span className="dbtn red">Catch them!</span></div>
        </div>
      );
    case 'play':
      return (
        <div className="embed">
          <p className="np">● NOW PLAYING</p>
          <p className="song">Midnight Drive</p>
          <p style={{ color: 'var(--muted)' }}>Neon Harbor · queued by oct</p>
          <div className="bar"><div /></div>
          <div className="embed-btns">
            <span className="dbtn icon"><img loading="lazy" src="/icons/mp_back.white.png" alt="Back" /></span>
            <span className="dbtn icon" style={{ background: 'var(--blurple)' }}><img loading="lazy" src="/icons/mp_pause.white.png" alt="Pause" /></span>
            <span className="dbtn icon"><img loading="lazy" src="/icons/mp_next.white.png" alt="Next" /></span>
          </div>
        </div>
      );
    case 'raid':
      return (
        <div className="embed pink">
          <p className="title" style={{ marginBottom: 8 }}><img loading="lazy" src="/icons/raid.brand.png" alt="" />Weekly raid: The Iron Kraken</p>
          <div className="hp"><div /></div>
          <p className="hp-meta">HP 62% · 14 players fighting · ends Sunday</p>
          <div className="embed-btns"><span className="dbtn blurple">Attack</span></div>
        </div>
      );
    case 'daily':
      return (
        <div className="embed gold">
          <p className="title"><img loading="lazy" src="/icons/daily.brand.png" alt="" />Daily reward claimed</p>
          <p>Streak: <b style={{ color: 'var(--gold)' }}>6 days</b>. Come back tomorrow to keep it going.</p>
          <div className="streak" aria-hidden="true">
            {Array.from({ length: 7 }, (_, i) => <span key={i} className={i < 6 ? undefined : 'off'} />)}
          </div>
        </div>
      );
  }
}
