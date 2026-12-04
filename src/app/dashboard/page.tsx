import type { Metadata } from 'next';
import { FadeImg } from '@/components/FadeImg';
import { Marquee } from '@/components/Marquee';
import { Icon } from '@/components/icons';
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

  const invite = (id: string) => `${site.inviteUrl}&guild_id=${id}&disable_guild_select=true`;
  const managed = [...lists.servers].map((g) => ({ g, line: statusLine(g) })).sort((a, b) => a.line.rank - b.line.rank || a.g.name.localeCompare(b.g.name));

  return (
    <Shell wide>
      <h1 className="dash-h1">Your servers</h1>
      <p className="d-picker-sub">Servers that still need setup come first.</p>
      {errorText && <p className="dash-error" role="alert">{errorText}</p>}
      {lists.staleLogin && (
        <p className="d-banner info">Some of your servers aren’t listed because you signed in before the dashboard kept them. <a href="/api/auth/login">Sign in again</a> to see servers you can add OctBot to and your music-only servers.</p>
      )}

      <h2 className="d-caps">You manage</h2>
      {managed.length
        ? <ul className="d-mgr-grid">{managed.map(({ g, line }) => <ServerCard key={g.id} g={g} href={`/dashboard/${g.id}`} label={`Open ${g.name} dashboard`} line={line} />)}</ul>
        : <p className="dash-muted">No servers yet where you have <b>Manage Server</b> and OctBot is a member.</p>}

      {lists.musicOnly.length > 0 && (
        <>
          <h2 className="d-caps">Music only</h2>
          <ul className="d-mgr-grid">
            {[...lists.musicOnly].sort((a, b) => a.name.localeCompare(b.name)).map((g) => (
              <ServerCard key={g.id} g={g} href={`/dashboard/${g.id}#music`} label={`Open ${g.name} music`}
                line={g.status?.playing ? statusLine(g) : { kind: 'muted', text: 'Music only', rank: 3 }} />
            ))}
          </ul>
        </>
      )}

      <h2 className="d-caps">Add OctBot</h2>
      <ul className="d-add-grid">
        {[...lists.addable].sort((a, b) => a.name.localeCompare(b.name)).map((g) => <AddCard key={g.id} g={g} href={invite(g.id)} note="No OctBot yet" />)}
        <AddCard g={{ id: 'another', name: 'Another server', icon: null }} href={site.inviteUrl} note="Pick one in Discord" />
      </ul>
      <p className="dash-fine">Missing a server, or joined one since? <a href="/api/auth/login">Sign in again</a> to refresh the list.</p>
    </Shell>
  );
}

// ── Cards ────────────────────────────────────────────────────────────────────────────

/** The setup checklist's item ids (bot: services/setupChecks.ts), worded for the status line. */
const FIX: Record<string, string> = {
  modlog: 'mod log channel', auditlog: 'audit log access', levelups: 'level-up channel', rewards: 'blocked reward role',
  drops: 'drop channel', events: 'events channel', 'music-channel': 'music player channel',
};
const SETUP: Record<string, string> = { modlog: 'mod log', rewards: 'reward roles', drops: 'drop channel', events: 'weekly events' };

const list = (labels: string[]) => (labels.length > 3 ? `${labels.slice(0, 3).join(', ')} +${labels.length - 3} more` : labels.join(', '));

interface Line { kind: 'problem' | 'playing' | 'muted'; text: string; rank: number }

/** First match wins: problems, then music playing, then what isn't set up, then "All set up". Rank sorts the cards. */
function statusLine(g: ServerSummary): Line {
  const st = g.status ?? {};
  const fix = (st.problemIds ?? []).map((id) => FIX[id] ?? id);
  const setup = (st.todoIds ?? []).map((id) => SETUP[id]).filter((x): x is string => !!x);
  const problems = fix.length || (st.problems ?? 0);
  const todo = setup.length || (st.todoIds ? 0 : st.toSetUp ?? 0);
  const rank = problems ? 0 : todo ? 1 : st.playing ? 2 : 3;
  if (problems) return { kind: 'problem', text: fix.length ? `Needs fixing: ${list(fix)}` : `Needs fixing: ${problems} item${problems === 1 ? '' : 's'}`, rank };
  if (st.playing) return { kind: 'playing', text: `${st.playing.title} in ${st.playing.channel}`, rank };
  if (todo) return { kind: 'muted', text: setup.length ? `Needs setup: ${list(setup)}` : `Needs setup: ${todo} item${todo === 1 ? '' : 's'}`, rank };
  return { kind: 'muted', text: 'All set up', rank };
}

/** A coloured rounded square with the initial, when the server has no icon (white text passes 4.5:1 on each). */
const COLORS = ['#7A52B0', '#2F7F63', '#9C6A2C', '#6066AE', '#A8434F', '#3F6FA8', '#8A4D8F'];
function Initial({ g, size }: { g: ServerSummary; size: 'big' | 'small' }) {
  const n = [...g.id].reduce((a, c) => a + c.charCodeAt(0), 0);
  const plus = g.id === 'another';
  return <span className={`d-initial ${size}${plus ? ' plus' : ''}`} style={plus ? undefined : { background: COLORS[n % COLORS.length] }} aria-hidden="true">{plus ? '+' : g.name.slice(0, 1).toUpperCase()}</span>;
}

function NoteIcon() {
  return <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13M6 21a3 3 0 100-6 3 3 0 000 6zM18 19a3 3 0 100-6 3 3 0 000 6z" /></svg>;
}

/** One link per card (its name says where it goes); the visible line is part of the card, not a separate stop. */
function ServerCard({ g, href, label, line }: { g: ServerSummary; href: string; label: string; line: Line }) {
  const icon = serverIconUrl(g.id, g.icon);
  return (
    <li>
      <a href={href} className="d-mgr-card" aria-label={label} aria-describedby={`st-${g.id}`} title={g.name}>
        {icon ? <FadeImg src={icon} alt="" width={56} height={56} /> : <Initial g={g} size="big" />}
        <span className="d-mgr-text">
          <b className="d-clamp">{g.name}</b>
          <span id={`st-${g.id}`} className={`d-mgr-line ${line.kind}`}>
            {line.kind === 'playing' && g.status?.playing ? (
              // One line: a long song name slides to show the rest
              <><NoteIcon /><Marquee>{g.status.playing.title} in <span className="vc"><Icon name="speaker" />{g.status.playing.channel}</span></Marquee></>
            ) : line.text}
          </span>
        </span>
      </a>
    </li>
  );
}

function AddCard({ g, href, note }: { g: ServerSummary; href: string; note: string }) {
  const icon = g.id === 'another' ? null : serverIconUrl(g.id, g.icon);
  return (
    <li>
      <a href={href} className="d-addc" aria-label={g.id === 'another' ? 'Add OctBot to another server' : `Add OctBot to ${g.name}`} title={g.name}>
        {icon ? <FadeImg src={icon} alt="" width={40} height={40} /> : <Initial g={g} size="small" />}
        <span className="d-addc-text"><b className="d-clamp">{g.name}</b><small>{note}</small></span>
        <span className="d-addc-go" aria-hidden="true">Add <Icon name="arrowRight" /></span>
      </a>
    </li>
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
