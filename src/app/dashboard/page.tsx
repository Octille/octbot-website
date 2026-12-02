import type { Metadata } from 'next';
import { Notice, Shell } from '@/components/dashboard/Shell';
import { site } from '@/config/site';
import { BotApiError, botApi, type ServerSummary } from '@/server/botApi';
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
          <p>See your servers’ OctBot settings. You’ll only see servers where you have <b>Manage Server</b> and OctBot is a member.</p>
          <p><a className="btn btn-primary" href="/api/auth/login">Sign in with Discord</a></p>
          <p className="dash-fine">OctBot asks Discord for your name, avatar and server list only (no email). See the <a href="/privacy">Privacy Policy</a>.</p>
        </Notice>
      </Shell>
    );
  }

  const { session } = current;
  if (!readLimit.allow(session.userId)) return <Shell session={session}><Notice title="Slow down"><p>Too many requests. Try again in a minute.</p></Notice></Shell>;

  let servers: ServerSummary[];
  try {
    servers = await botApi.servers(cfg, current.id);
  } catch (e) {
    if (e instanceof BotApiError && e.kind === 'down') return <Restarting />;
    throw e;
  }

  return (
    <Shell session={session}>
      <h1 className="dash-h1">Your servers</h1>
      {errorText && <p className="dash-error" role="alert">{errorText}</p>}
      {servers.length ? (
        <ul className="server-list">
          {servers.map((s) => {
            const icon = serverIconUrl(s.id, s.icon);
            return (
              <li key={s.id}>
                <a href={`/dashboard/${s.id}`} className="server-card lift">
                  {icon ? <img src={icon} alt="" width={48} height={48} /> : <span className="server-initial" aria-hidden="true">{s.name.slice(0, 1)}</span>}
                  <span>{s.name}</span>
                </a>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="dash-muted">No servers yet. You need <b>Manage Server</b> in a server that has OctBot.</p>
      )}
      <p className="dash-fine">
        Missing a server? <a href={site.inviteUrl}>Add OctBot to it</a>, then <a href="/api/auth/login">sign in again</a> to refresh the list.
      </p>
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
