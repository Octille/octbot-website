import type { Metadata } from 'next';
import { CopyCommand } from '@/components/CopyCommand';
import { commandCategories } from '@/content/commands';

export const metadata: Metadata = {
  title: 'Commands',
  description: 'Every OctBot slash command: the economy game, levels, the casino, music and server tools.',
};

// /winter drops off the list by itself when the event ends
export const revalidate = 3600;

export default function Commands() {
  const categories = commandCategories(new Date(), { full: true });
  return (
    <div className="cl">
      <div className="read-progress" aria-hidden="true" />
      <header className="cl-head">
        <span className="cmd-chip">/help</span>
        <h1>Every command.</h1>
        <p>
          Type <code className="cmd">/menu</code> in Discord to see what you can do right now. Commands marked{' '}
          <span className="admin-mark">admin</span> need the matching permission in your server.
        </p>
        <nav className="cmds-jump" aria-label="Command categories">
          {categories.map((c) => (
            <a key={c.id} href={`#${c.id}`}>
              <img src={c.icon} alt="" width={18} height={18} />
              {c.label}
            </a>
          ))}
        </nav>
      </header>
      {categories.map((c) => (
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
                  {ADMIN.has(x.name) && <span className="admin-mark">admin</span>}
                  <CopyCommand name={x.name} />
                </dt>
                <dd>{x.desc}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** Commands Discord only shows to members with a permission (default_member_permissions on the bot). */
const ADMIN = new Set(['/ban', '/kick', '/timeout', '/untimeout', '/unban', '/purge', '/warn', '/warnings', '/levels', '/rolepanel', '/settings']);
