'use client';

import { useState } from 'react';
import type { CommandCategory } from '@/content/commands';
import { CopyCommand } from './CopyCommand';

/**
 * /commands: every category, a search over all of them, and the category links in a bar that stays
 * at the top while scrolling. Rendered on the server too, so the full list is there without JS.
 */
export function CommandList({ categories, admin }: { categories: CommandCategory[]; admin: string[] }) {
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase().replace(/^\//, '');
  const match = (x: { name: string; desc: string }) => !query || x.name.includes(query) || x.desc.toLowerCase().includes(query);
  const shown = categories.map((c) => ({ ...c, cmds: c.cmds.filter(match) })).filter((c) => c.cmds.length);
  const count = shown.reduce((n, c) => n + c.cmds.length, 0);
  return (
    <>
      <div className="cmds-bar">
        <label htmlFor="all-cmd-search" className="sr-only">Search commands</label>
        <input id="all-cmd-search" type="search" placeholder="Search commands: fish, rob, play" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
        {!query && (
          <nav className="cmds-jump" aria-label="Command categories">
            {categories.map((c) => (
              <a key={c.id} href={`#${c.id}`}>
                <img src={c.icon} alt="" width={18} height={18} />
                {c.label}
              </a>
            ))}
          </nav>
        )}
        {query && <p className="cmds-count" role="status">{count ? `${count} ${count === 1 ? 'command' : 'commands'} match` : `No commands match “${q.trim()}”.`}</p>}
      </div>
      {shown.map((c) => (
        <section key={c.id} id={c.id} className="cmds-cat">
          <h2>
            <img src={c.icon} alt="" width={26} height={26} loading="lazy" />
            {c.label}
          </h2>
          <dl className="cmds-list">
            {c.cmds.map((x) => (
              <div key={x.name}>
                <dt>
                  {x.name}
                  {admin.includes(x.name) && <span className="admin-mark">admin</span>}
                  <CopyCommand name={x.name} />
                </dt>
                <dd>{x.desc}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </>
  );
}
