import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Notice, Shell } from '@/components/dashboard/Shell';
import { SettingsEditor } from '@/components/dashboard/SettingsEditor';
import { features } from '@/config/site';
import { BotApiError, botApi, type SettingsView } from '@/server/botApi';
import { canEdit, dashboardConfig } from '@/server/config';
import { serverIconUrl } from '@/server/discord';
import { readLimit } from '@/server/rateLimit';
import { currentSession } from '@/server/session';

export const metadata: Metadata = { title: 'Server settings', robots: { index: false } };
export const dynamic = 'force-dynamic';

/** One server's settings, read-only. The bot re-checks Manage Server live before answering. */
export default async function ServerSettings({ params }: { params: Promise<{ guildId: string }> }) {
  const cfg = dashboardConfig();
  if (!cfg) redirect('/dashboard');
  const { guildId } = await params;
  if (!/^\d{17,20}$/.test(guildId)) redirect('/dashboard');

  const current = await currentSession(cfg);
  if (current.state !== 'ok') redirect('/dashboard');
  const { session } = current;
  if (!readLimit.allow(session.userId)) return <Shell session={session}><Notice title="Slow down"><p>Too many requests. Try again in a minute.</p></Notice></Shell>;

  let view: SettingsView;
  try {
    view = await botApi.settings(cfg, current.id, guildId);
  } catch (e) {
    if (e instanceof BotApiError && (e.kind === 'forbidden' || e.kind === 'not-found')) {
      return (
        <Shell session={session}>
          <Notice title="You can’t see this server">
            <p>You need <b>Manage Server</b> there, and OctBot has to be a member.</p>
            <p><a href="/dashboard">Back to your servers</a></p>
          </Notice>
        </Shell>
      );
    }
    if (e instanceof BotApiError && e.kind === 'down') redirect('/dashboard');
    throw e;
  }

  if (canEdit(cfg, session.userId)) {
    return (
      <Shell session={session} editing>
        <ServerHead view={view} note="Changes save when you press Save, and are posted to the server's mod-log channel." />
        <SettingsEditor initial={view} guildId={guildId} csrf={session.csrf} ttsLive={features.tts === 'live'} />
        <p className="dash-fine"><a href="/dashboard">← All your servers</a></p>
      </Shell>
    );
  }
  return (
    <Shell session={session}>
      <ServerView view={view} />
    </Shell>
  );
}

function ServerHead({ view, note }: { view: SettingsView; note: React.ReactNode }) {
  const icon = serverIconUrl(view.guild.id, view.guild.icon);
  return (
    <div className="server-head">
      {icon ? <img src={icon} alt="" width={56} height={56} /> : <span className="server-initial big" aria-hidden="true">{view.guild.name.slice(0, 1)}</span>}
      <div>
        <h1 className="dash-h1">{view.guild.name}</h1>
        <p className="dash-muted">{note}</p>
      </div>
    </div>
  );
}

function ServerView({ view }: { view: SettingsView }) {
  const { guild, settings: s, channels, roles, facts } = view;
  const ch = (id: string | null) => (id ? (channels[id] ? `#${channels[id].name}` : 'a deleted channel') : 'Not set');
  const chList = (ids: string[], empty: string) => (ids.length ? ids.map((id) => ch(id)).join(', ') : empty);
  const onOff = (on: boolean) => (on ? 'On' : 'Off');
  const icon = serverIconUrl(guild.id, guild.icon);
  const announce = { same: 'In the channel the member was chatting in', channel: `In ${ch(s.levels.channelId)}`, dm: 'By direct message', off: 'Off' }[s.levels.announce];
  const rewards = [...s.levels.rewards].sort((a, b) => a.level - b.level);
  const logged = s.modLogCategories.filter((c) => c.on).map((c) => c.label);
  const skipped = s.modLogCategories.filter((c) => !c.on).map((c) => c.label);

  return (
    <>
      <div className="server-head">
        {icon ? <img src={icon} alt="" width={56} height={56} /> : <span className="server-initial big" aria-hidden="true">{guild.name.slice(0, 1)}</span>}
        <div>
          <h1 className="dash-h1">{guild.name}</h1>
          <p className="dash-muted">Read-only for now. To change anything, use <code className="cmd">/settings</code> in this server.</p>
        </div>
      </div>

      <div className="settings-grid">
        <Section title="General">
          <Row label="Gambling" value={onOff(s.gamblingEnabled)} note="Casino games (coinflip, slots, blackjack…) for everyone in this server." />
        </Section>

        <Section title="Music">
          <Row label="Now playing in the voice channel status" value={onOff(s.music.voiceStatus)} note="Shows the current song as the voice channel’s status while OctBot plays." />
        </Section>

        {features.tts === 'live' && (
          <Section title="TTS">
            <Row label="TTS" value={onOff(s.tts.enabled)} />
            <Row label="Reads messages typed in" value={chList(s.tts.channelIds, 'The voice channel’s chat and the channel /join was used in')} />
            <Row label="Bad-word filter" value={onOff(s.tts.badWordFilter)} />
          </Section>
        )}

        <Section title="Levels">
          <Row label="Level-up messages" value={announce} />
          <Row label="Voice XP" value={`${onOff(s.levels.voiceXp)} (${facts.voiceXpPerMinute} XP a minute when not alone, muted or deafened)`} />
          <Row label="Double XP every weekend" value={onOff(s.levels.weekendDoubleXp)} />
          <Row label="Reward roles" value={s.levels.stackRewards ? 'Members keep all of them' : 'Members keep only the highest'} />
        </Section>

        <Section title="Level rewards & XP rules">
          <div className="set-row">
            <dt>Reward roles ({rewards.length})</dt>
            <dd>
              {rewards.length ? (
                <ul className="plain">
                  {rewards.map((r) => {
                    const role = roles[r.roleId];
                    return (
                      <li key={r.level}>
                        Lv {r.level} → <span className="role" style={role?.color ? { color: `#${role.color.toString(16).padStart(6, '0')}` } : undefined}>{role ? `@${role.name}` : 'a deleted role'}</span>
                      </li>
                    );
                  })}
                </ul>
              ) : 'None'}
            </dd>
          </div>
          <Row label="No-XP channels" value={chList(s.levels.noXpChannelIds, 'None')} />
        </Section>

        <Section title="Drops">
          <Row label="Drops" value={onOff(s.drops.enabled && s.drops.channelIds.length > 0)} />
          <Row label="Channels" value={chList(s.drops.channelIds, 'None')} />
          <Row label="At most" value={`${s.drops.perHour} per hour per channel`} note={`Drops only appear while at least ${facts.dropMinChatters} people are chatting.`} />
        </Section>

        <Section title="Events">
          <Row label="Announcement channel" value={ch(s.events.channelId)} note="A new boss and community goal arrive every Monday. No channel = off." />
        </Section>

        <Section
          title="Moderation"
          after={view.canViewAuditLog === false && (
            <p className="dash-warn">OctBot can’t see this server’s audit log. Give it the <b>View Audit Log</b> permission, or only actions made with OctBot are logged.</p>
          )}
        >
          <Row label="Mod log" value={ch(s.modLogChannelId)} />
          <Row label="From the audit log" value={logged.join(', ') || 'Nothing'} />
          {skipped.length > 0 && <Row label="Not logged" value={skipped.join(', ')} />}
        </Section>
      </div>
      <p className="dash-fine"><a href="/dashboard">← All your servers</a></p>
    </>
  );
}

function Section({ title, children, after }: { title: string; children: React.ReactNode; after?: React.ReactNode }) {
  return (
    <section className="set-card">
      <h2>{title}</h2>
      <dl>{children}</dl>
      {after}
    </section>
  );
}

function Row({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="set-row">
      <dt>{label}</dt>
      <dd>
        {value}
        {note && <small>{note}</small>}
      </dd>
    </div>
  );
}
