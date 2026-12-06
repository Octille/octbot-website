'use client';

import { useEffect, useRef, useState } from 'react';
import { burst, centreOf, floatText } from '../fx';
import { Icon } from '../icons';

const DEMOS = [
  { id: 'rob', rest: 'your friends.' },
  { id: 'raid', rest: 'the boss.' },
  { id: 'play', rest: 'a song.' },
  { id: 'work', rest: 'a shift.' },
  { id: 'fish', rest: 'for legends.' },
] as const;
type Demo = (typeof DEMOS)[number]['id'];

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * The hero headline and the mock Discord channel under it: picking a command changes both, and each
 * reply is a tiny game you can play. Nothing here talks to the bot. The headline only animates after
 * a pick, so the first paint is still; replies show "OctBot is thinking…" for a moment first.
 */
export function HeroDemo({ intro, side }: { intro: React.ReactNode; side: React.ReactNode }) {
  const [demo, setDemo] = useState<Demo>('rob');
  const [picked, setPicked] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [round, setRound] = useState(0);
  const rest = DEMOS.find((d) => d.id === demo)!.rest;

  useEffect(() => {
    if (!thinking) return;
    const t = setTimeout(() => setThinking(false), 450);
    return () => clearTimeout(t);
  }, [thinking]);

  const pick = (id: Demo) => {
    setDemo(id);
    setPicked(true);
    setRound((r) => r + 1);
    if (!reducedMotion()) setThinking(true);
  };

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
            {thinking
              ? <p className="dc-thinking"><span className="dots" aria-hidden="true"><i /><i /><i /></span>OctBot is thinking…</p>
              : <DemoEmbed demo={demo} key={`${demo}-${round}`} />}
          </div>
          <div className="demo-picker" role="group" aria-label="Try a command">
            {DEMOS.map((d) => (
              <button key={d.id} type="button" aria-pressed={d.id === demo} onClick={() => pick(d.id)}>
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
    case 'work': return <WorkGame />;
    case 'rob': return <RobGame />;
    case 'play': return <PlayDemo />;
    case 'raid': return <RaidGame />;
    case 'fish': return <FishGame />;
  }
}

/** /work: match the order before the timer runs out. */
function WorkGame() {
  const DRINKS = ['Latte', 'Mocha', 'Espresso'] as const;
  const [order] = useState(() => DRINKS[Math.floor(Math.random() * DRINKS.length)]);
  const [state, setState] = useState<'open' | 'won' | 'wrong' | 'late'>('open');
  const [wrong, setWrong] = useState<string | null>(null);
  useEffect(() => {
    if (state !== 'open') return;
    const t = setTimeout(() => setState('late'), 8000);
    return () => clearTimeout(t);
  }, [state]);
  const choose = (d: string, el: HTMLElement) => {
    if (state !== 'open') return;
    if (d === order) {
      setState('won');
      const c = centreOf(el);
      burst(c.x, c.y, { count: 10 });
      floatText(c.x, c.y - 10, '+180 coins');
    } else setWrong(d);
  };
  return (
    <div className="dc-embed in">
      <p className="title">{icon('work')}Shift: Barista</p>
      <p>Order up: <b style={{ color: '#fff' }}>{order}</b>. Make it before the timer runs out:</p>
      {state === 'open' && <div className="meter thin"><div className="run once" /></div>}
      <div className="embed-btns">
        {DRINKS.map((d) => (
          <button key={d} type="button" className={`dbtn play${state === 'won' && d === order ? ' green' : ''}${wrong === d ? ' red' : ''}`} disabled={state !== 'open'} onClick={(e) => choose(d, e.currentTarget)}>
            {d}{state === 'won' && d === order ? <> <Icon name="check" /></> : null}
          </button>
        ))}
      </div>
      {state === 'won' && <p className="good">Shift done. +180 coins and XP.</p>}
      {state === 'open' && wrong && <p className="meta">That&apos;s a {wrong.toLowerCase()}. They wanted a {order.toLowerCase()}.</p>}
      {state === 'late' && <p className="bad">Too slow, the customer left. Try /work again.</p>}
    </div>
  );
}

/** /rob: grab part of their wallet, then try to get away. */
function RobGame() {
  const [state, setState] = useState<'run' | 'away' | 'caught'>('run');
  const run = (el: HTMLElement) => {
    const ok = Math.random() < 0.65;
    setState(ok ? 'away' : 'caught');
    const c = centreOf(el);
    if (ok) {
      burst(c.x, c.y, { count: 12 });
      floatText(c.x, c.y - 10, '+1,240 coins');
    } else floatText(c.x, c.y - 10, '−500 coins', 'var(--pink)');
  };
  return (
    <div className="dc-embed pink in">
      <p className="title">{icon('rob')}You&apos;re robbing ember!</p>
      <p>You grabbed part of their wallet. Get away before they catch you.</p>
      {state === 'run' && <div className="meter pink"><div className="run" /></div>}
      {state === 'run' && (
        <div className="embed-btns">
          <button type="button" className="dbtn play red" onClick={(e) => run(e.currentTarget)}>Make a run for it</button>
        </div>
      )}
      {state === 'run' && <p className="meta">ember has 30 seconds to stop you</p>}
      {state === 'away' && <p className="good">You got away with 1,240 coins.</p>}
      {state === 'caught' && <p className="bad">ember caught you! You paid a 500 coin fine.</p>}
    </div>
  );
}

const SONGS = [
  { title: 'Midnight Drive', by: 'Neon Harbor' },
  { title: 'Paper Lanterns', by: 'Kite Season' },
  { title: 'Static Hearts', by: 'The Overpass' },
];

/** /play: pause, skip and go back actually work. */
function PlayDemo() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const song = SONGS[i];
  return (
    <div className="dc-embed in">
      <p className="np">{paused ? <><Icon name="pause" /> Paused</> : <><span className="live-dot" aria-hidden="true" />Now playing</>} in General</p>
      <p className="song" key={song.title}>{song.title}</p>
      <p className="muted">{song.by} · queued by oct</p>
      <div className="meter thin"><div className={`run slow${paused ? ' paused' : ''}`} key={song.title} /></div>
      <div className="embed-btns">
        <button type="button" className="dbtn icon play" aria-label="Back" onClick={() => setI((i + SONGS.length - 1) % SONGS.length)}><img src="/icons/mp_back.white.png" alt="" width={14} height={14} /></button>
        <button type="button" className="dbtn icon play blurple" aria-label={paused ? 'Play' : 'Pause'} onClick={() => setPaused(!paused)}>
          {paused ? <span className="play-tri" aria-hidden="true" /> : <img src="/icons/mp_pause.white.png" alt="" width={14} height={14} />}
        </button>
        <button type="button" className="dbtn icon play" aria-label="Next" onClick={() => setI((i + 1) % SONGS.length)}><img src="/icons/mp_next.white.png" alt="" width={14} height={14} /></button>
      </div>
    </div>
  );
}

/** /raid: hit the Kraken until it goes down. */
function RaidGame() {
  const [hp, setHp] = useState(62);
  const hit = (el: HTMLElement) => {
    if (hp <= 0) return;
    const dmg = 4 + Math.floor(Math.random() * 6);
    const next = Math.max(0, hp - dmg);
    setHp(next);
    const c = centreOf(el);
    floatText(c.x, c.y - 14, `−${dmg}%`, 'var(--pink)');
    if (next === 0) burst(c.x, c.y, { count: 18, kind: 'confetti', spread: 180 });
  };
  return (
    <div className="dc-embed pink in">
      <p className="title">{icon('raid')}Weekly raid: The Kraken</p>
      <div className="hp"><div className="hp-fill" style={{ transform: `scaleX(${hp / 100})` }} /></div>
      <p className="meta">{hp > 0 ? `${hp}% health left · 14 players fighting` : 'The Kraken is down! Everyone who hit it gets loot.'}</p>
      {hp > 0 && <div className="embed-btns"><button type="button" className="dbtn play blurple" onClick={(e) => hit(e.currentTarget)}>Attack</button></div>}
      {hp === 0 && <p className="good">Raid won. Loot crates are on their way.</p>}
    </div>
  );
}

/** /fish: hit Reel while the marker is in the green. */
function FishGame() {
  const [state, setState] = useState<'wait' | 'caught' | 'lost'>('wait');
  const start = useRef(0);
  const PERIOD = 1400; // ms for the marker to cross and come back
  useEffect(() => { start.current = performance.now(); }, []);
  const reel = (el: HTMLElement) => {
    if (state !== 'wait') return;
    // Where the marker is: a triangle wave across the bar (matches the CSS animation)
    const t = ((performance.now() - start.current) % PERIOD) / PERIOD;
    const pos = reducedMotion() ? 0.5 : t < 0.5 ? t * 2 : 2 - t * 2;
    const hit = pos > 0.38 && pos < 0.62;
    setState(hit ? 'caught' : 'lost');
    const c = centreOf(el);
    if (hit) {
      burst(c.x, c.y, { count: 12, kind: 'fish' });
      floatText(c.x, c.y - 10, 'Legendary!');
    }
  };
  return (
    <div className="dc-embed gold in">
      {state === 'wait' && (
        <>
          <p className="title">{icon('fish')}Something&apos;s biting…</p>
          <p>Hit Reel while the marker is in the green.</p>
          <div className="reel-bar" aria-hidden="true"><span className="reel-zone" /><span className="reel-mark" style={{ animationDuration: `${PERIOD}ms` }} /></div>
          <div className="embed-btns"><button type="button" className="dbtn play blurple" onClick={(e) => reel(e.currentTarget)}>Reel!</button></div>
        </>
      )}
      {state === 'caught' && (
        <>
          <div className="catch">
            <div>
              <p className="title">{icon('fish')}You caught a Golden Koi!</p>
              <p>7.4 kg · <span style={{ color: 'var(--gold)', fontWeight: 800 }}>Legendary</span></p>
              <p className="good gold">New Fishdex entry!</p>
            </div>
            <img className="px" src="/items/fish_koi.png" alt="Golden Koi" width={96} height={96} />
          </div>
        </>
      )}
      {state === 'lost' && (
        <>
          <p className="title">{icon('fish')}It got away…</p>
          <p>Something legendary was on the line. Try /fish again.</p>
        </>
      )}
    </div>
  );
}
