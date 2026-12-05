'use client';

import { useRef, useState } from 'react';
import type { CommandCategory } from '@/content/commands';
import { CopyCommand } from '../CopyCommand';
import { SectionHead } from './SectionHead';
import { Icon } from '../icons';

/**
 * Category tabs (the WAI-ARIA tabs pattern) plus a search over every category. A tab shows its first
 * few commands (the page stays short on phones) with "Show all"; /commands has the full list.
 */
const FIRST = 6;

export function Commands({ categories }: { categories: CommandCategory[] }) {
  const [tab, setTab] = useState(categories[0].id);
  const [q, setQ] = useState('');
  const [all, setAll] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const active = categories.find((c) => c.id === tab) ?? categories[0];
  const query = q.trim().toLowerCase();
  const shown = query
    ? categories.flatMap((c) => c.cmds).filter((c) => c.name.includes(query) || c.desc.toLowerCase().includes(query))
    : active.cmds;
  const listed = query || all ? shown : shown.slice(0, FIRST);

  function onKeyDown(e: React.KeyboardEvent, i: number) {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (i + step + categories.length) % categories.length;
    setTab(categories[next].id);
    setQ('');
    setAll(false);
    tabRefs.current[next]?.focus();
  }

  return (
    <section id="commands" className="wrap">
      <SectionHead cmd="/menu" title="Everything starts with a slash.">
        <p className="sub">Type /menu in Discord to see what you can do right now, or look around here.</p>
      </SectionHead>
      <div className="dc-card cmds">
        <div className="cmds-top">
          <div className="cmds-tabs" role="tablist" aria-label="Command categories">
            {categories.map((c, i) => {
              const on = !query && c.id === active.id;
              return (
                <button
                  key={c.id}
                  ref={(el) => { tabRefs.current[i] = el; }}
                  type="button"
                  role="tab"
                  id={`tab-${c.id}`}
                  aria-selected={on}
                  aria-controls="commands-panel"
                  tabIndex={c.id === active.id ? 0 : -1}
                  onClick={() => { setTab(c.id); setQ(''); setAll(false); }}
                  onKeyDown={(e) => onKeyDown(e, i)}
                >
                  <img src={c.icon} alt="" width={18} height={18} loading="lazy" />
                  {c.label}
                </button>
              );
            })}
          </div>
          <label htmlFor="cmd-search" className="sr-only">Search commands</label>
          <input id="cmd-search" type="search" placeholder="Search: fish, rob, play" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {/* While searching, the results span every category, so this isn't a tab panel */}
        <div
          className="cmds-body"
          id="commands-panel"
          {...(query ? { 'aria-label': 'Search results' } : { role: 'tabpanel', 'aria-labelledby': `tab-${active.id}` })}
        >
          <dl>
            {listed.map((c) => (
              <div key={c.name} className="cmds-row">
                <dt>{c.name}<CopyCommand name={c.name} /></dt>
                <dd>{c.desc}</dd>
              </div>
            ))}
          </dl>
          {listed.length < shown.length && (
            <button type="button" className="cmds-more" onClick={() => setAll(true)}>Show all {shown.length} {active.label.toLowerCase()} commands</button>
          )}
          {query && !shown.length && <p className="none" role="status">No commands match &ldquo;{q}&rdquo;. Try another word, or see every command.</p>}
        </div>
      </div>
      <p className="after"><a className="strong-link" href="/commands">See every command <Icon name="arrowRight" /></a></p>
    </section>
  );
}
