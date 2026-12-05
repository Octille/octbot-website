import type { Metadata } from 'next';
import { CommandList } from '@/components/CommandList';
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
      </header>
      <CommandList categories={categories} admin={[...ADMIN]} />
    </div>
  );
}

/** Commands Discord only shows to members with a permission (default_member_permissions on the bot). */
const ADMIN = new Set(['/ban', '/kick', '/timeout', '/untimeout', '/unban', '/purge', '/warn', '/warnings', '/levels', '/rolepanel', '/settings']);
