import type { Metadata } from 'next';
import { Notice, Shell } from '@/components/dashboard/Shell';
import { site } from '@/config/site';
import { BotApiError, botApi, type ServerLists, type ServerSummary } from '@/server/botApi';
import { dashboardConfig } from '@/server/config';
import { serverIconUrl } from '@/server/discord';
import { readLimit } from '@/server/rateLimit';
import { currentSession } from '@/server/session';

export const metadata: Metadata = { title: 'Dashboard', robots: { index: false } };
export const dynamic = 'force-dynamic';

const ERRORS: Record<string, string> = {
  cancelled: 'Login was cancelled.',
  expired: 'That login link expired or was already used. Please try again.',
  discord: 'Discord didn’t confirm the login. Please try again.',
  restarting: 'OctBot is restarting. Try again in a minute.',
  failed: 'Something went wrong signing you in. Please try again.',
  notyet: 'The dashboard isn’t open to everyone yet. Until then, use /settings in Discord.',
};

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const cfg = dashboardConfig();
  if (!cfg) {
    return (
      <Shell>
        <Notice title="Coming soon">
          <p>The web dashboard isn’t open yet. Until then, admins can change everything with <code className="cmd">/settings</code> in Discord.</p>
        </Notice>
      </Shell>
    );
  }

  const { error } = await searchParams;
  const errorText = error ? ERRORS[error] : undefined;
  const current = await currentSession(cfg);

  if (current.state === 'down') return <Restarting />;
  if (current.state === 'none' && cfg.allowedUsers) {
    // Testing: everyone sees "coming soon"; the testers on the allowlist can still sign in
    return (
      <Shell>
        <Notice title="Coming soon">
          {errorText && <p className="dash-error" role="alert">{errorText}</p>}
          <p>The web dashboard isn’t open yet. Until then, admins can change everything with <code className="cmd">/settings</code> in Discord.</p>
          <p className="dash-fine">Testing it? <a href="/api/auth/login">Sign in with Discord</a></p>
        </Notice>
      </Shell>
    );
  }
  if (current.state === 'none') {
    return (
      <Shell>
        <Notice title="Sign in with Discord">
          {errorText && <p className="dash-error" role="alert">{errorText}</p>}
          <p>Set up OctBot for the servers you manage, and control the music in any server you’re in with it.</p>
          <p><a className="btn btn-primary" href="/api/auth/login">Sign in with Discord</a></p>
          <p className="dash-fine">OctBot asks Discord for your name, avatar and server list only (no email). See the <a href="/privacy">Privacy Policy</a>.</p>
        </Notice>
      </Shell>
    );
  }

  const { session } = current;
  if (!readLimit.allow(session.userId)) return <Shell><Notice title="Slow down"><p>Too many requests. Try again in a minute.</p></Notice></Shell>;

  let lists: ServerLists;
  try {
    lists = await botApi.servers(cfg, current.id);
  } catch (e) {
    if (e instanceof BotApiError && e.kind === 'down') return <Restarting />;
    throw e;
  }

  const status = (g: ServerSummary) => {
    const st = g.status;
    if (!st) return null;
    if ('playing' in st) return <span className="d-card-status playing">Playing {st.playing.title} in {st.playing.channel}</span>;
    if (st.problems) return <span className="d-card-status problem">{st.problems} problem{st.problems === 1 ? '' : 's'}</span>;
    if (st.toSetUp) return <span className="d-card-status">{st.toSetUp} to set up</span>;
    return null;
  };
  /** One link per card: the icon, the name (2 lines at most; the full name in title and label), the status, then the action. */
  const card = (g: ServerSummary, href: string, action: string, opts: { gold?: boolean; note?: string } = {}) => {
    const icon = serverIconUrl(g.id, g.icon);
    return (
      <li key={g.id}>
        <a href={href} className="d-srv-card" aria-label={`${g.name}: ${action}`} title={g.name}>
          {icon ? <img src={icon} alt="" width={56} height={56} /> : <span className="d-srv-icon none big" aria-hidden="true">{g.id === 'another' ? '+' : g.name.slice(0, 1)}</span>}
          <span className="d-srv-card-text">
            <b className="d-clamp">{g.name}</b>
            {status(g) ?? (opts.note && <span className="d-card-status">{opts.note}</span>)}
            <span className="d-btn small d-card-action">{action}</span>
          </span>
        </a>
      </li>
    );
  };
  const invite = (id: string) => `${site.inviteUrl}&guild_id=${id}&disable_guild_select=true`;

  return (
    <Shell>
      <h1 className="dash-h1">Your servers</h1>
      {errorText && <p className="dash-error" role="alert">{errorText}</p>}
      {lists.staleLogin && (
        <p className="d-banner info">Some of your servers aren’t listed because you signed in before the dashboard kept them. <a href="/api/auth/login">Sign in again</a> to see servers you can add OctBot to and your music-only servers.</p>
      )}

      <h2 className="d-sec-title">You manage</h2>
      {lists.servers.length
        ? <ul className="d-srv-grid">{lists.servers.map((g) => card(g, `/dashboard/${g.id}`, 'Open dashboard'))}</ul>
        : <p className="dash-muted">No servers yet where you have <b>Manage Server</b> and OctBot is a member.</p>}

      {lists.musicOnly.length > 0 && (
        <>
          <h2 className="d-sec-title">Music only</h2>
          <ul className="d-srv-grid">{lists.musicOnly.map((g) => card(g, `/dashboard/${g.id}#music`, 'Open music', { note: 'You’re a member here' }))}</ul>
        </>
      )}

      <h2 className="d-sec-title">Add OctBot</h2>
      <ul className="d-srv-grid">
        {lists.addable.map((g) => card(g, invite(g.id), 'Add OctBot', { note: 'No OctBot yet' }))}
        {card({ id: 'another', name: 'Another server', icon: null }, site.inviteUrl, 'Add OctBot', { note: 'Pick one in Discord' })}
      </ul>
      <p className="dash-fine">Missing a server, or joined one since? <a href="/api/auth/login">Sign in again</a> to refresh the list.</p>
    </Shell>
  );
}

function Restarting() {
  return (
    <Shell>
      <Notice title="OctBot is restarting">
        <p>The dashboard will be back in a minute. You’re still signed in.</p>
        <p><a className="btn btn-primary" href="/dashboard">Try again</a></p>
      </Notice>
    </Shell>
  );
}
