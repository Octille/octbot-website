'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { SettingsChange, SettingsView } from '@/server/botApi';
import { Banner, Card, ChannelChips, ChannelPicker, Row, Segmented, Switch, VoicePicker, type Channel } from './controls';
import type { Music } from './music';
import { Icon as Glyph } from '../../icons';

/** The draft: every editable setting, by its change key (bot: services/guildSettings.ts). */
export type Draft = {
  gamblingEnabled: boolean;
  economyHints: boolean;
  'music.voiceStatus': boolean;
  'music.autoplay': boolean;
  'music.voteSkip': boolean;
  'tts.enabled': boolean;
  'tts.badWordFilter': boolean;
  'tts.channelIds': string[];
  'tts.defaultVoice': string | null;
  'tts.allowedRoleIds': string[];
  'tts.announceNames': 'always' | 'change' | 'never';
  'tts.ignorePrefixes': string[];
  'tts.maxChars': number;
  'tts.speed': 'slow' | 'normal' | 'fast';
  'tts.maxQueue': number;
  'levels.channelId': string | null;
  'levels.announce': 'same' | 'channel' | 'dm' | 'off';
  'levels.voiceXp': boolean;
  'levels.weekendDoubleXp': boolean;
  'levels.stackRewards': boolean;
  'levels.noXpChannelIds': string[];
  'drops.channelIds': string[];
  'drops.perHour': number;
  'drops.enabled': boolean;
  'events.channelId': string | null;
  modLogChannelId: string | null;
  modLogEvents: string[];
};
export type DraftKey = keyof Draft;

/** In the order they're sent: the level-up channel before where level-ups go (picking one switches it). */
export const DRAFT_KEYS: DraftKey[] = ['gamblingEnabled', 'economyHints', 'music.voiceStatus', 'music.autoplay', 'music.voteSkip', 'tts.enabled', 'tts.badWordFilter', 'tts.channelIds', 'tts.defaultVoice', 'tts.allowedRoleIds', 'tts.announceNames', 'tts.ignorePrefixes', 'tts.maxChars', 'tts.speed', 'tts.maxQueue', 'levels.channelId', 'levels.announce', 'levels.voiceXp', 'levels.weekendDoubleXp', 'levels.stackRewards', 'levels.noXpChannelIds', 'drops.channelIds', 'drops.perHour', 'drops.enabled', 'events.channelId', 'modLogChannelId', 'modLogEvents'];

/** What the save bar calls each change. */
export const DRAFT_LABELS: Record<DraftKey, string> = {
  gamblingEnabled: 'gambling', economyHints: 'economy hints', 'music.voiceStatus': 'song in voice status', 'music.autoplay': 'autoplay', 'music.voteSkip': 'vote skip', 'tts.enabled': 'TTS', 'tts.badWordFilter': 'the bad-word filter', 'tts.channelIds': 'TTS channels', 'tts.defaultVoice': 'the default voice', 'tts.allowedRoleIds': 'who can use TTS', 'tts.announceNames': 'name announcements', 'tts.ignorePrefixes': 'ignored prefixes', 'tts.maxChars': 'the message length', 'tts.speed': 'the TTS speed', 'tts.maxQueue': 'the TTS queue limit',
  'levels.channelId': 'the level-up channel', 'levels.announce': 'where level-ups go', 'levels.voiceXp': 'voice XP', 'levels.weekendDoubleXp': 'weekend double XP', 'levels.stackRewards': 'keeping every reward role',
  'levels.noXpChannelIds': 'no-XP channels', 'drops.channelIds': 'drop channels', 'drops.perHour': 'drops per hour', 'drops.enabled': 'drops', 'events.channelId': 'the events channel', modLogChannelId: 'the mod-log channel', modLogEvents: 'what the mod log logs',
};

export function draftOf(v: SettingsView): Draft {
  const s = v.settings;
  return {
    gamblingEnabled: s.gamblingEnabled, economyHints: s.economyHints ?? true, 'music.voiceStatus': s.music.voiceStatus, 'music.autoplay': s.music.autoplay ?? false, 'music.voteSkip': s.music.voteSkip ?? false,
    'tts.enabled': s.tts.enabled, 'tts.badWordFilter': s.tts.badWordFilter, 'tts.channelIds': s.tts.channelIds, 'tts.defaultVoice': s.tts.defaultVoice ?? null,
    // Older bots don't send these; the rows are hidden then, so the defaults never get saved
    'tts.allowedRoleIds': s.tts.allowedRoleIds ?? [], 'tts.announceNames': s.tts.announceNames ?? 'change', 'tts.ignorePrefixes': s.tts.ignorePrefixes ?? [],
    'tts.maxChars': s.tts.maxChars ?? 300, 'tts.speed': s.tts.speed ?? 'normal', 'tts.maxQueue': s.tts.maxQueue ?? 5,
    'levels.channelId': s.levels.channelId, 'levels.announce': s.levels.announce, 'levels.voiceXp': s.levels.voiceXp, 'levels.weekendDoubleXp': s.levels.weekendDoubleXp, 'levels.stackRewards': s.levels.stackRewards,
    'levels.noXpChannelIds': s.levels.noXpChannelIds, 'drops.channelIds': s.drops.channelIds, 'drops.perHour': s.drops.perHour, 'drops.enabled': s.drops.enabled,
    'events.channelId': s.events.channelId, modLogChannelId: s.modLogChannelId, modLogEvents: s.modLogCategories.filter((c) => c.on).map((c) => c.key),
  };
}

const norm = (a: unknown) => (Array.isArray(a) ? [...a].sort() : a);
export const same = (a: unknown, b: unknown) => JSON.stringify(norm(a)) === JSON.stringify(norm(b));
export const toChange = <K extends DraftKey>(key: K, value: Draft[K]) => ({ key, value }) as SettingsChange;

export interface SectionProps {
  view: SettingsView;
  draft: Draft;
  set: <K extends DraftKey>(key: K, value: Draft[K]) => void;
  editable: boolean;
}

const pick = (v: SettingsView, ...kinds: Channel['kind'][]) => v.options.channels.filter((c) => kinds.includes(c.kind));

// ── Overview ─────────────────────────────────────────────────────────────────────────

export type SectionId = 'overview' | 'music' | 'levels' | 'economy' | 'events' | 'moderation' | 'tts' | 'recent';

export function Overview({ view, draft, set, editable, music, go }: SectionProps & { music: Music; go: (s: SectionId) => void }) {
  // The bot's checklist (also behind the server picker's "n problems / n to set up")
  const items = view.checklist;
  const done = items.filter((c) => c.state === 'ok').length;
  const order = { problem: 0, todo: 1, ok: 2 } as const;
  const m = music.state;
  const dur = m?.now?.durationMs ?? null;
  const noDropChannel = !draft['drops.channelIds'].length;
  return (
    <div className="d-grid">
      <Card title="Setup" extra={done === items.length && items.length ? <span className="d-allset"><Glyph name="check" /> All set up</span> : <span className="d-count mono">{done} of {items.length} set up</span>}>
        <ul className="d-checks">
          {[...items].sort((a, b) => order[a.state] - order[b.state]).map((c) => (
            <li key={c.id} className={`chk-${c.state}`}>
              <span className="d-dot" aria-hidden="true">{c.state === 'ok' ? <Glyph name="check" /> : c.state === 'problem' ? <Glyph name="alert" /> : null}</span>
              <span className="d-check-text">
                {c.label}
                <small>{c.state === 'ok' ? 'Set up' : c.state === 'todo' ? 'Not set up' : c.detail}</small>
              </span>
              {c.state !== 'ok' && <button type="button" className={`d-btn small${c.state === 'todo' ? ' ghost' : ' danger'}`} onClick={() => go(c.section)}>{c.state === 'todo' ? 'Set up' : 'Fix'}<span className="sr-only">: {c.label}</span></button>}
            </li>
          ))}
        </ul>
      </Card>
      <div className="d-stack">
        <Card title="Now playing" extra={<button type="button" className="d-link" onClick={() => go('music')}>Open</button>}>
          {m?.now ? (
            <div className="d-np-card">
              {m.now.artworkUrl ? <img className="d-art small" src={m.now.artworkUrl} alt="" referrerPolicy="no-referrer" /> : <span className="d-art small none" aria-hidden="true"><Glyph name="music" /></span>}
              <div className="d-np-card-main">
                <p className="d-np-mini"><b>{m.now.title}</b> · <span className="d-muted">{m.now.author}</span></p>
                <span className="d-bar" aria-hidden="true"><span style={{ width: dur ? `${Math.min(100, (music.position / dur) * 100)}%` : '100%' }} /></span>
              </div>
              <button type="button" className="d-icon-btn play" aria-label={m.paused ? 'Play' : 'Pause'} disabled={!m.canControl || music.busy} title={m.canControl ? undefined : m.controlNote ?? undefined} onClick={() => music.act({ type: 'pause' })}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={m.paused ? 'M7 4v16l13-8z' : 'M8 4v16M16 4v16'} /></svg>
              </button>
            </div>
          ) : <p className="d-muted">Nothing playing.</p>}
        </Card>
        <Card title="Quick switches">
          <Row label="Gambling"><Switch checked={draft.gamblingEnabled} onChange={(v) => set('gamblingEnabled', v)} label="Gambling" disabled={!editable} /></Row>
          <Row label="Drops" desc={noDropChannel ? <button type="button" className="d-link" onClick={() => go('events')}>Pick a drop channel first</button> : undefined}>
            <Switch checked={draft['drops.enabled']} onChange={(v) => set('drops.enabled', v)} label="Drops" disabled={!editable || noDropChannel} />
          </Row>
          <Row label="Double XP every weekend"><Switch checked={draft['levels.weekendDoubleXp']} onChange={(v) => set('levels.weekendDoubleXp', v)} label="Double XP every weekend" disabled={!editable} /></Row>
          <Row label="Song in the voice channel status"><Switch checked={draft['music.voiceStatus']} onChange={(v) => set('music.voiceStatus', v)} label="Song in the voice channel status" disabled={!editable} /></Row>
        </Card>
        <Card title="Recent changes" extra={<button type="button" className="d-link" onClick={() => go('recent')}>See all</button>}>
          {view.recent.length ? (
            <ul className="d-list">
              {view.recent.slice(0, 3).map((r, i) => <li key={i}><span><b>{r.userName}</b> {r.text}</span><small className="d-muted">{when(r.at)}</small></li>)}
            </ul>
          ) : <p className="d-muted">No changes yet.</p>}
        </Card>
      </div>
    </div>
  );
}

export const when = (iso: string) => new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

// ── Levels ───────────────────────────────────────────────────────────────────────────

export function Levels({ view, draft, set, editable, onReward, rewardNote }: SectionProps & { onReward: (c: SettingsChange) => Promise<unknown>; rewardNote: { text: string; kind: 'ok' | 'error' } | null }) {
  const [roleId, setRoleId] = useState('');
  const [level, setLevel] = useState('');
  const lim = view.options.limits;
  const rewards = [...view.settings.levels.rewards].sort((a, b) => a.level - b.level);
  const roleOf = (id: string) => view.options.roles.find((r) => r.id === id) ?? (view.roles[id] ? { id, name: view.roles[id]!.name, color: view.roles[id]!.color, blocked: null } : null);
  const n = Number(level);
  const canAdd = editable && !!roleId && Number.isInteger(n) && n >= 1 && n <= lim.maxServerLevel && rewards.length < lim.maxRewardRoles;
  const blocked = view.options.roles.filter((r) => r.blocked);
  const givable = view.options.roles.filter((r) => !r.blocked);
  const [removing, setRemoving] = useState<number | null>(null);
  return (
    <div className="d-stack">
      <Card title="Level-up messages">
        <Row label="Where they go" desc="The level-up card, with the member’s new level." wide>
          <Segmented label="Where level-ups go" value={draft['levels.announce']} onChange={(v) => set('levels.announce', v)} disabled={!editable}
            options={[{ value: 'same', label: 'Same channel' }, { value: 'channel', label: 'A set channel' }, { value: 'dm', label: 'DM' }, { value: 'off', label: 'Off' }]} />
        </Row>
        {draft['levels.announce'] === 'channel' && (
          <Row label="Level-up channel" desc="Text and announcement channels." wide>
            <ChannelPicker label="Level-up channel" value={draft['levels.channelId']} options={pick(view, 'text', 'announcement')} onChange={(v) => set('levels.channelId', v)} disabled={!editable} />
          </Row>
        )}
      </Card>
      <Card title="XP">
        <Row label="Voice XP" desc={`${view.facts.voiceXpPerMinute} XP a minute in voice, when not alone, muted or deafened.`}>
          <Switch checked={draft['levels.voiceXp']} onChange={(v) => set('levels.voiceXp', v)} label="Voice XP" disabled={!editable} />
        </Row>
        <Row label="Double XP every weekend" desc="Saturday and Sunday (UTC).">
          <Switch checked={draft['levels.weekendDoubleXp']} onChange={(v) => set('levels.weekendDoubleXp', v)} label="Double XP every weekend" disabled={!editable} />
        </Row>
        <Row label="Keep every reward role" desc="Off: members keep only their highest reward role.">
          <Switch checked={draft['levels.stackRewards']} onChange={(v) => set('levels.stackRewards', v)} label="Keep every reward role" disabled={!editable} />
        </Row>
        <Row label="No-XP channels" desc="Nothing earns XP here. A category covers every channel in it." wide>
          <ChannelChips label="No-XP channels" value={draft['levels.noXpChannelIds']} options={pick(view, 'text', 'announcement', 'voice', 'category', 'forum')} max={lim.maxNoXpChannels} onChange={(v) => set('levels.noXpChannelIds', v)} disabled={!editable} empty="None: XP counts everywhere." />
        </Row>
        <p className="d-muted d-small">Timed double XP, XP multipliers and setting a member’s level stay in <code className="cmd">/levels</code>.</p>
      </Card>
      <Card title="Reward roles" extra={<span className="d-count mono">{rewards.length}/{lim.maxRewardRoles} · saved right away</span>}>
        <p className="d-muted d-small d-card-sub">Members get the role when they reach the level.</p>
        <div className="d-rewards">
          {rewards.length === 0 && <p className="d-muted">None yet.</p>}
          {rewards.map((r) => {
            const role = roleOf(r.roleId);
            const asking = removing === r.level;
            return (
              <div key={r.level} className={`d-reward${r.blocked ? ' blocked' : ''}`}>
                <div className="d-reward-main">
                  <span className="mono d-lv">LV {r.level}</span>
                  <span className="d-role" style={role?.color ? { color: `#${role.color.toString(16).padStart(6, '0')}` } : undefined}>{role ? `@${role.name}` : 'a deleted role'}</span>
                  {!asking && <button type="button" className="d-icon-btn sm" aria-label={`Remove the reward at level ${r.level}`} disabled={!editable} onClick={() => setRemoving(r.level)}><Glyph name="x" /></button>}
                </div>
                {r.blocked && <p className="d-reward-warn" role="note">{r.blocked}</p>}
                {asking && (
                  <div className="d-inline-confirm" role="group" aria-label={`Remove the reward at level ${r.level}?`}>
                    <span>Remove? Members keep the role.</span>
                    <button type="button" className="d-btn small danger" onClick={() => { setRemoving(null); void onReward({ key: 'levels.rewards.remove', value: { level: r.level } }); }}>Remove</button>
                    <button type="button" className="d-btn small ghost" autoFocus onClick={() => setRemoving(null)}>Cancel</button>
                  </div>
                )}
              </div>
            );
          })}
          {editable && givable.length === 0 && (
            <p className="d-warn-box">No roles OctBot can give yet: create a role below OctBot’s role in Server Settings.</p>
          )}
          {editable && givable.length > 0 && (
            <form className="d-reward-add" onSubmit={(e) => { e.preventDefault(); if (canAdd) void onReward({ key: 'levels.rewards.add', value: { level: n, roleId } }).then(() => { setRoleId(''); setLevel(''); }); }}>
              <label className="d-field">
                <span>Level</span>
                <input className="d-input" type="number" inputMode="numeric" min={1} max={lim.maxServerLevel} placeholder="e.g. 10" value={level} onChange={(e) => setLevel(e.target.value)} />
              </label>
              <fieldset className="d-field roles">
                <legend>Role</legend>
                <div className="d-role-grid">
                  {view.options.roles.map((r) => (
                    <button key={r.id} type="button" className="d-role-opt" aria-pressed={roleId === r.id} disabled={!!r.blocked} title={r.blocked ?? undefined}
                      style={r.color ? { color: `#${r.color.toString(16).padStart(6, '0')}` } : undefined} onClick={() => setRoleId(r.id)}>
                      @{r.name}
                    </button>
                  ))}
                </div>
              </fieldset>
              <button type="submit" className="d-btn" disabled={!canAdd} title={canAdd ? undefined : !roleId ? 'Pick a role first' : 'Type a level from 1 to ' + lim.maxServerLevel}>Add reward</button>
            </form>
          )}
          {blocked.length > 0 && givable.length > 0 && <p className="d-muted d-small">Greyed out: {blocked.slice(0, 4).map((r) => r.blocked).join(' · ')}{blocked.length > 4 ? ` · and ${blocked.length - 4} more` : ''}</p>}
          {rewardNote && <Banner kind={rewardNote.kind === 'ok' ? 'ok' : 'error'}>{rewardNote.text}</Banner>}
        </div>
      </Card>
    </div>
  );
}

// ── Economy & casino ─────────────────────────────────────────────────────────────────

const CASINO = ['casino', 'blackjack', 'slots', 'roulette', 'coinflip', 'highlow', 'crash'];

export function Economy({ view, draft, set, editable }: SectionProps) {
  return (
    <div className="d-stack">
      <Card title="Casino">
        <Row label="Gambling" desc="Casino games for everyone in this server. Off: these commands say the server turned them off.">
          <Switch checked={draft.gamblingEnabled} onChange={(v) => set('gamblingEnabled', v)} label="Gambling" disabled={!editable} />
        </Row>
        <p className="d-cmds-line">
          <span className="d-muted d-small">{draft.gamblingEnabled ? 'Covers' : 'Turned off'}: </span>
          {CASINO.map((c, i) => <span key={c}><code className={`d-cmd-name${draft.gamblingEnabled ? '' : ' off'}`}>/{c}</code>{i < CASINO.length - 1 ? ' ' : ''}</span>)}
        </p>
      </Card>
      {view.settings.economyHints !== undefined && (
        <Card title="Tips">
          <Row label="Economy hints" desc="After /play or /tts say, a player sometimes gets a private tip like “your daily is ready” (at most one a day).">
            <Switch checked={draft.economyHints} onChange={(v) => set('economyHints', v)} label="Economy hints" disabled={!editable} />
          </Row>
        </Card>
      )}
      <Card title="Everything else is global">
        <p className="d-muted">Wallets, banks, jobs, pets, the shop and leaderboards follow each member to every server. Admin tools like <code className="cmd">/eco</code> stay in Discord.</p>
      </Card>
    </div>
  );
}

// ── Drops & events ───────────────────────────────────────────────────────────────────

export function Events({ view, draft, set, editable }: SectionProps) {
  const lim = view.options.limits;
  return (
    <div className="d-stack">
      <Card title="Chat drops">
        <Row label="Drops" desc={<>
          Coins and items the first clicker claims. Only while {view.facts.dropMinChatters}+ people are chatting, so nobody farms alone.
          {!draft['drops.channelIds'].length && <><br /><button type="button" className="d-link" onClick={() => document.getElementById('drop-channels-add')?.focus()}>Pick a drop channel first</button></>}
        </>}>
          <Switch checked={draft['drops.enabled']} onChange={(v) => set('drops.enabled', v)} label="Drops" disabled={!editable || !draft['drops.channelIds'].length} />
        </Row>
        <Row label="At most, per channel, per hour" wide>
          <Segmented label="Drops per hour" value={draft['drops.perHour']} onChange={(v) => set('drops.perHour', v)} disabled={!editable}
            options={Array.from({ length: lim.maxDropsPerHour }, (_, i) => ({ value: i + 1, label: String(i + 1) }))} />
        </Row>
        <Row label="Drop channels" wide>
          <ChannelChips addId="drop-channels-add" label="Drop channels" value={draft['drops.channelIds']} options={pick(view, 'text')} max={lim.maxDropChannels} onChange={(v) => set('drops.channelIds', v)} disabled={!editable} empty="No channels, so drops are off." />
        </Row>
      </Card>
      <Card title="Weekly events">
        <Row label="Announcement channel" desc="A new boss and community goal every Monday. Picking a channel starts this week’s right away; leave it empty to turn events off." wide>
          <ChannelPicker label="Events channel" value={draft['events.channelId']} options={pick(view, 'text', 'announcement')} onChange={(v) => set('events.channelId', v)} disabled={!editable} noneLabel="None (events are off)" />
        </Row>
      </Card>
    </div>
  );
}

// ── Moderation ───────────────────────────────────────────────────────────────────────

export function Moderation({ view, draft, set, editable }: SectionProps) {
  const on = new Set(draft.modLogEvents);
  return (
    <div className="d-stack">
      {view.canViewAuditLog === false && <Banner kind="warn">OctBot can’t see the audit log. Give it <b>View Audit Log</b>, or only actions made with OctBot get logged.</Banner>}
      <Card title="Mod log">
        <Row label="Mod-log channel" desc="Where moderation actions and settings changes (here or with /settings) are posted. Leave it empty to turn the mod log off." wide>
          <ChannelPicker label="Mod-log channel" value={draft.modLogChannelId} options={pick(view, 'text', 'announcement')} onChange={(v) => set('modLogChannelId', v)} disabled={!editable} noneLabel="None (mod log is off)" />
        </Row>
      </Card>
      <Card title="Log from the audit log" extra={<span className="d-count mono">{on.size}/{view.settings.modLogCategories.length} on</span>}>
        {view.settings.modLogCategories.map((c) => (
          <Row key={c.key} label={c.label} desc={c.blurb}>
            <Switch checked={on.has(c.key)} label={c.label} disabled={!editable} onChange={(v) => set('modLogEvents', v ? [...draft.modLogEvents, c.key] : draft.modLogEvents.filter((k) => k !== c.key))} />
          </Row>
        ))}
        <p className="d-muted d-small">Everything done with OctBot’s own commands is always logged.</p>
      </Card>
    </div>
  );
}

// ── Text to speech ───────────────────────────────────────────────────────────────────

type Note = { text: string; kind: 'ok' | 'error' } | null;
const NAMES: Record<'always' | 'change' | 'never', string> = { always: 'Always', change: 'New speaker', never: 'Never' };
const NAME_HINTS: Record<'always' | 'change' | 'never', string> = { always: '“Alex said, …” before every message.', change: '“Alex said, …” when someone new starts talking.', never: 'Messages are read without names.' };
const SPEEDS: Record<'slow' | 'normal' | 'fast', string> = { slow: 'Slow', normal: 'Normal', fast: 'Fast' };
const WORD = /^[\p{L}\p{N} '._-]{1,40}$/u;
const SAYS = /^[\p{L}\p{N} ',.-]{1,60}$/u;

/**
 * Text to speech. Reading chat automatically waits on Discord's Message Content approval (`live`: the
 * bot's features.tts, or the site flag); only the channel list waits for it. Newer bots send the
 * reading settings and pronunciations; each row shows only when its field is there. Pronunciations
 * save at once, like reward roles.
 */
export function Tts({ view, draft, set, editable, live, onNow }: SectionProps & { live: boolean; onNow: (c: SettingsChange, report: (n: Note) => void) => Promise<boolean> }) {
  const autoRead = view.features ? view.features.tts === 'live' : live;
  const t = view.settings.tts;
  const lim = view.options.limits;
  const voices = view.options.ttsVoices;
  // The voice the preview plays for "Built-in default": the one whose label the bot sends for it
  const voiceKey = draft['tts.defaultVoice'] ?? voices?.find((v) => v.label === view.options.ttsBuiltInVoice)?.key ?? null;
  const [onlyRoles, setOnlyRoles] = useState(draft['tts.allowedRoleIds'].length > 0);
  const chars = lim.ttsMaxChars ?? { min: 100, max: 500 };
  const queue = lim.ttsMaxQueue ?? { min: 1, max: 20 };
  return (
    <div className="d-stack">
      {!autoRead && <Banner kind="info"><span>Reading chat automatically turns on when Discord approves it. <code>/tts say</code>, voices and pronunciations work now.</span></Banner>}
      <Card title="Basics">
        <Row label="TTS" desc={autoRead ? 'Reading chat and /tts say in this server.' : 'Turns /tts say on or off in this server.'}><Switch checked={draft['tts.enabled']} onChange={(v) => set('tts.enabled', v)} label="TTS" disabled={!editable} /></Row>
        {t.allowedRoleIds && (
          <Row label="Who can use TTS" desc={onlyRoles ? `Only members with one of these roles (up to ${lim.maxTtsRoles ?? 5}).` : 'Anyone in the server.'} wide>
            <Segmented label="Who can use TTS" value={onlyRoles ? 'roles' : 'everyone'} disabled={!editable}
              onChange={(v) => { setOnlyRoles(v === 'roles'); if (v === 'everyone') set('tts.allowedRoleIds', []); }}
              options={[{ value: 'everyone', label: 'Everyone' }, { value: 'roles', label: 'Only these roles' }]} />
            {onlyRoles && (
              <>
                <div className="d-role-grid d-tts-roles">
                  {view.options.roles.map((r) => {
                    const on = draft['tts.allowedRoleIds'].includes(r.id);
                    const full = !on && draft['tts.allowedRoleIds'].length >= (lim.maxTtsRoles ?? 5);
                    return (
                      <button key={r.id} type="button" className="d-role-opt" aria-pressed={on} disabled={!editable || full} title={full ? 'That’s the most roles' : undefined}
                        style={r.color ? { color: `#${r.color.toString(16).padStart(6, '0')}` } : undefined}
                        onClick={() => set('tts.allowedRoleIds', on ? draft['tts.allowedRoleIds'].filter((x) => x !== r.id) : [...draft['tts.allowedRoleIds'], r.id])}>
                        @{r.name}
                      </button>
                    );
                  })}
                </div>
                {draft['tts.allowedRoleIds'].length === 0 && <p className="d-muted d-small">Pick at least one role, or it stays open to everyone.</p>}
              </>
            )}
          </Row>
        )}
        <Row label="Bad-word filter" desc="The worst words are read as “beep”."><Switch checked={draft['tts.badWordFilter']} onChange={(v) => set('tts.badWordFilter', v)} label="Bad-word filter" disabled={!editable} /></Row>
        <Row label="Only read messages typed in" desc={autoRead ? 'Leave empty to read the voice channel’s own chat and the channel where /join was used.' : 'Used when automatic reading turns on.'} wide>
          <ChannelChips label="TTS channels" value={draft['tts.channelIds']} options={pick(view, 'text', 'voice', 'stage')} max={lim.maxTtsChannels} onChange={(v) => set('tts.channelIds', v)} disabled={!editable || !autoRead} empty="Where /join was used" />
        </Row>
      </Card>

      <Card title="Voice">
        {voices && (
          <Row label="Default voice" desc="For members who haven’t picked their own." wide>
            <div className="d-voice-row">
              <VoicePicker value={draft['tts.defaultVoice']} voices={voices} builtIn={view.options.ttsBuiltInVoice} onChange={(v) => set('tts.defaultVoice', v)} disabled={!editable} />
              <PreviewButton voice={voiceKey} speed={t.speed ? draft['tts.speed'] : undefined} />
            </div>
          </Row>
        )}
        {t.speed && (
          <Row label="Speed" desc={draft['tts.speed'] === 'fast' ? 'Standard voices don’t go faster than normal.' : 'How fast messages are read.'}>
            <Segmented label="Speed" value={draft['tts.speed']} onChange={(v) => set('tts.speed', v)} disabled={!editable}
              options={(view.options.ttsSpeeds ?? ['slow', 'normal', 'fast']).map((v) => ({ value: v, label: SPEEDS[v] }))} />
          </Row>
        )}
        {t.announceNames && (
          <Row label="Say who’s talking" desc={NAME_HINTS[draft['tts.announceNames']]}>
            <Segmented label="Say who’s talking" value={draft['tts.announceNames']} onChange={(v) => set('tts.announceNames', v)} disabled={!editable}
              options={(view.options.ttsAnnounceNames ?? ['always', 'change', 'never']).map((v) => ({ value: v, label: NAMES[v] }))} />
          </Row>
        )}
      </Card>

      {(t.maxChars !== undefined || t.maxQueue !== undefined || t.ignorePrefixes) && (
        <Card title="Reading">
          {t.maxChars !== undefined && (
            <Row label="Longest message read" desc="Anything longer is cut off." wide>
              <Slider label="Longest message read" value={draft['tts.maxChars']} min={chars.min} max={chars.max} step={50} unit="characters" onChange={(v) => set('tts.maxChars', v)} disabled={!editable} />
            </Row>
          )}
          {t.maxQueue !== undefined && (
            <Row label="Waiting messages" desc="When chat is busy, the oldest messages past this are skipped so TTS keeps up." wide>
              <Slider label="Waiting messages" value={draft['tts.maxQueue']} min={queue.min} max={queue.max} step={1} unit={draft['tts.maxQueue'] === 1 ? 'message' : 'messages'} onChange={(v) => set('tts.maxQueue', v)} disabled={!editable} />
            </Row>
          )}
          {t.ignorePrefixes && (
            <Row label="Skip messages starting with" desc="For your server’s other bots. Commands like !play and // asides are already skipped." wide>
              <PrefixChips value={draft['tts.ignorePrefixes']} max={lim.maxTtsPrefixes ?? 5} chars={lim.ttsPrefixChars ?? 5} onChange={(v) => set('tts.ignorePrefixes', v)} disabled={!editable} />
            </Row>
          )}
        </Card>
      )}

      {t.pronunciations && <Pronunciations list={t.pronunciations} max={lim.maxPronunciations} editable={editable} onNow={onNow} />}
      <p className="d-muted d-small">Members pick their own voice with <code>/tts voice</code> (it has a preview){t.pronunciations ? '' : <>; server pronunciations are set with <code>/tts pronounce</code></>}. <a href="/credits#text-to-speech-voices">Voice credits</a></p>
    </div>
  );
}

/** Plays a voice's preview sentence (GET /api/tts/preview); pressing it again while playing stops it. */
function PreviewButton({ voice, speed }: { voice: string | null; speed?: string }) {
  const [state, setState] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => audio.current?.pause(), []);
  const play = async () => {
    if (!voice) return;
    if (state === 'playing') {
      audio.current?.pause();
      setState('idle');
      return;
    }
    audio.current?.pause();
    setState('loading');
    const a = new Audio(`/api/tts/preview?voice=${encodeURIComponent(voice)}${speed ? `&speed=${speed}` : ''}`);
    audio.current = a;
    a.onended = () => setState('idle');
    a.onerror = () => setState('error');
    try {
      await a.play();
      setState('playing');
    } catch {
      setState('error');
    }
  };
  return (
    <span className="d-preview">
      <button type="button" className="d-btn small ghost" disabled={!voice || state === 'loading'} onClick={() => void play()} aria-label={state === 'playing' ? 'Stop the preview' : `Preview${speed ? ` at ${speed} speed` : ' the voice'}`}>
        {state === 'loading' ? <><span className="spin" aria-hidden="true" />Loading…</> : state === 'playing' ? 'Stop' : <><Glyph name="speaker" /> Preview</>}
      </button>
      {state === 'error' && <small className="d-warn-text" role="status">Couldn’t play it. Try again in a moment.</small>}
    </span>
  );
}

/** A range input with its value written out ("300 characters"). */
function Slider({ label, value, min, max, step, unit, onChange, disabled }: { label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (v: number) => void; disabled?: boolean }) {
  return (
    <div className="d-slider">
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled} aria-label={label} aria-valuetext={`${value} ${unit}`} onChange={(e) => onChange(Number(e.target.value))} />
      <output><b>{value}</b> {unit}</output>
    </div>
  );
}

/** Prefixes as chips, with a box to add one and the usual ones as quick adds. */
function PrefixChips({ value, max, chars, onChange, disabled }: { value: string[]; max: number; chars: number; onChange: (v: string[]) => void; disabled?: boolean }) {
  const [text, setText] = useState('');
  const id = useId();
  const v = text.trim();
  const bad = v && (/\s/.test(v) || v.length > chars) ? `Up to ${chars} characters, no spaces.` : value.includes(v) ? 'Already in the list.' : null;
  const add = (p: string) => {
    if (!p || /\s/.test(p) || p.length > chars || value.includes(p) || value.length >= max) return;
    onChange([...value, p]);
    setText('');
  };
  const suggestions = ['!', '?', '.', '$'].filter((p) => !value.includes(p));
  return (
    <div className="d-prefixes">
      {value.length > 0 && (
        <div className="d-chips" aria-label="Skipped prefixes">
          {value.map((p) => (
            <span key={p} className="d-chip mono">
              {p}
              <button type="button" aria-label={`Stop skipping messages starting with ${p}`} disabled={disabled} onClick={() => onChange(value.filter((x) => x !== p))}>×</button>
            </span>
          ))}
        </div>
      )}
      {value.length < max ? (
        <form className="d-prefix-add" onSubmit={(e) => { e.preventDefault(); if (!bad) add(v); }}>
          <label htmlFor={id} className="sr-only">Prefix to skip</label>
          <input id={id} className="d-input mono" maxLength={chars} placeholder="e.g. ;" value={text} disabled={disabled} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="d-btn small" disabled={disabled || !v || !!bad}>Add</button>
          {suggestions.length > 0 && !v && (
            <span className="d-prefix-sugg">
              <span className="d-muted d-small">Common:</span>
              {suggestions.map((p) => <button key={p} type="button" className="d-chip add mono" disabled={disabled} onClick={() => add(p)} aria-label={`Skip messages starting with ${p}`}>+ {p}</button>)}
            </span>
          )}
        </form>
      ) : <p className="d-muted d-small">That’s the most ({max}). Remove one to add another.</p>}
      {bad && <p className="d-warn-text d-small" role="status">{bad}</p>}
    </div>
  );
}

/** The server's own pronunciations: add or replace, and remove, each saved at once. */
function Pronunciations({ list, max, editable, onNow }: { list: { word: string; as: string }[]; max?: number; editable: boolean; onNow: (c: SettingsChange, report: (n: Note) => void) => Promise<boolean> }) {
  const [word, setWord] = useState('');
  const [as, setAs] = useState('');
  const [note, setNote] = useState<Note>(null);
  const [busy, setBusy] = useState(false);
  const w = word.trim();
  const a = as.trim();
  const replacing = list.some((x) => x.word === w.toLowerCase());
  const full = max !== undefined && list.length >= max && !replacing;
  const problem = w && !WORD.test(w) ? 'The word: up to 40 letters, numbers, spaces and \' . - _' : a && !SAYS.test(a) ? 'How it sounds: up to 60 letters, numbers, spaces and \' , . -' : full ? 'That’s the most pronunciations. Remove one first.' : null;
  const run = async (c: SettingsChange) => {
    setBusy(true);
    const ok = await onNow(c, setNote);
    setBusy(false);
    return ok;
  };
  return (
    <Card title="Pronunciations" extra={<span className="d-count mono">{list.length}{max ? `/${max}` : ''} · saved right away</span>}>
      <p className="d-muted d-small d-card-sub">Fix how TTS says names and words. Write it the way it sounds.</p>
      {list.length ? (
        <ul className="d-pron">
          {list.map((x) => (
            <li key={x.word}>
              <b>{x.word}</b><span aria-hidden="true">→</span><span className="sr-only"> is said as </span><span>{x.as}</span>
              {editable && <button type="button" className="d-icon-btn sm" aria-label={`Remove the pronunciation of ${x.word}`} disabled={busy} onClick={() => void run({ key: 'tts.pronunciations.remove', value: { word: x.word } })}><Glyph name="x" /></button>}
            </li>
          ))}
        </ul>
      ) : <p className="d-muted">None yet. Add a name TTS gets wrong below.</p>}
      {editable && (
        <form className="d-pron-add" onSubmit={(e) => { e.preventDefault(); if (w && a && !problem) void run({ key: 'tts.pronunciations.set', value: { word: w, as: a } }).then((ok) => { if (ok) { setWord(''); setAs(''); } }); }}>
          <label className="d-field"><span>Word or name</span><input className="d-input" maxLength={40} placeholder="e.g. gif" value={word} onChange={(e) => setWord(e.target.value)} /></label>
          <span className="d-pron-arrow" aria-hidden="true">→</span>
          <label className="d-field"><span>Say it like</span><input className="d-input" maxLength={60} placeholder="e.g. jif" value={as} onChange={(e) => setAs(e.target.value)} /></label>
          <button type="submit" className="d-btn" disabled={busy || !w || !a || !!problem}>{replacing ? 'Replace' : 'Add'}</button>
        </form>
      )}
      {problem && <p className="d-warn-text d-small" role="status">{problem}</p>}
      {note && <Banner kind={note.kind === 'ok' ? 'ok' : 'error'}>{note.text}</Banner>}
      <p className="d-muted d-small">Also with <code>/tts pronounce</code> in Discord. OctBot already knows how to say its own name.</p>
    </Card>
  );
}

// ── Recent changes ───────────────────────────────────────────────────────────────────

export function Recent({ view }: { view: SettingsView }) {
  return (
    <Card>
      {view.recent.length ? (
        <div className="d-table-scroll">
          <table className="d-queue">
            <thead><tr><th scope="col">When</th><th scope="col">Change</th><th scope="col">From</th></tr></thead>
            <tbody>
              {view.recent.map((r, i) => (
                <tr key={i}>
                  <td className="mono">{when(r.at)}</td>
                  <td><b>{r.userName}</b> {r.text}</td>
                  <td><span className={`d-tag ${r.source}`}>{r.source === 'web' ? 'dashboard' : 'Discord'}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="d-muted">No changes yet.</p>}
      <p className="d-muted d-small">Kept for 180 days. If someone asks us to delete their data, their name here becomes “Deleted user”.</p>
    </Card>
  );
}
