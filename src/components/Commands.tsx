'use client';

import { useRef, useState } from 'react';
import type { CommandCategory } from '@/content/commands';

export function Commands({ categories }: { categories: CommandCategory[] }) {
  const [tab, setTab] = useState(categories[0].id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = categories.find((c) => c.id === tab) ?? categories[0];

  // Arrow keys move between tabs (the WAI-ARIA tabs pattern)
  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + categories.length) % categories.length;
    setTab(categories[next].id);
    tabRefs.current[next]?.focus();
  }

  return (
    <section id="commands" className="wrap commands">
      <div className="commands-side">
        <p className="kicker">02 · commands</p>
        <h2 className="h2">Everything starts with a slash.</h2>
        <p style={{ margin: 0, color: 'var(--muted)' }}>
          <code className="cmd">/menu</code> shows what&apos;s ready right now. Pick a category to see the rest.
        </p>
        <div className="tabs" role="tablist" aria-label="Command categories" aria-orientation="vertical">
          {categories.map((c, i) => {
            const on = c.id === active.id;
            return (
              <button
                key={c.id}
                ref={(el) => { tabRefs.current[i] = el; }}
                type="button"
                role="tab"
                id={`tab-${c.id}`}
                aria-selected={on}
                aria-controls="commands-panel"
                tabIndex={on ? 0 : -1}
                className={on ? undefined : 'chip'}
                onClick={() => setTab(c.id)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <img loading="lazy" src={c.icon} alt="" />
                {c.label}
                <span className="count">{c.cmds.length}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="term tilt">
        <div className="term-top">
          <span className="dots" aria-hidden="true"><span /><span /><span /></span>
          <span className="path">octbot ~ /help {active.id}</span>
        </div>
        <div className="term-body" id="commands-panel" role="tabpanel" aria-labelledby={`tab-${active.id}`}>
          <dl>
            {active.cmds.map((c) => (
              <div className="term-row" key={c.name}>
                <dt>{c.name}</dt>
                <dd>{c.desc}</dd>
              </div>
            ))}
          </dl>
          <p className="prompt" aria-hidden="true">&gt; <span /></p>
        </div>
      </div>
    </section>
  );
}
