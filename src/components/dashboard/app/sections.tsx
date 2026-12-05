'use client';

import { useState } from 'react';
import type { SettingsChange, SettingsView } from '@/server/botApi';
import { Banner, Card, ChannelChips, ChannelPicker, Row, Segmented, Switch, VoicePicker, type Channel } from './controls';
import type { Music } from './music';
import { Icon as Glyph } from '../../icons';

/** The draft: every editable setting, by its change key (bot: services/guildSettings.ts). */
export type Draft = {
  gamblingEnabled: boolean;
  'music.voiceStatus': boolean;
  'music.autoplay': boolean;
  'music.voteSkip': boolean;
  'tts.enabled': boolean;
  'tts.badWordFilter': boolean;
  'tts.channelIds': string[];
  'tts.defaultVoice': string | null;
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
export const DRAFT_KEYS: DraftKey[] = ['gamblingEnabled', 'music.voiceStatus', 'music.autoplay', 'music.voteSkip', 'tts.enabled', 'tts.badWordFilter', 'tts.channelIds', 'tts.defaultVoice', 'levels.channelId', 'levels.announce', 'levels.voiceXp', 'levels.weekendDoubleXp', 'levels.stackRewards', 'levels.noXpChannelIds', 'drops.channelIds', 'drops.perHour', 'drops.enabled', 'events.channelId', 'modLogChannelId', 'modLogEvents'];

/** What the save bar calls each change. */
export const DRAFT_LABELS: Record<DraftKey, string> = {
  gamblingEnabled: 'gambling', 'music.voiceStatus': 'song in voice status', 'music.autoplay': 'autoplay', 'music.voteSkip': 'vote skip', 'tts.enabled': 'TTS', 'tts.badWordFilter': 'the bad-word filter', 'tts.channelIds': 'TTS channels', 'tts.defaultVoice': 'the default voice',
  'levels.channelId': 'the level-up channel', 'levels.announce': 'where level-ups go', 'levels.voiceXp': 'voice XP', 'levels.weekendDoubleXp': 'weekend double XP', 'levels.stackRewards': 'keeping every reward role',
  'levels.noXpChannelIds': 'no-XP channels', 'drops.channelIds': 'drop channels', 'drops.perHour': 'drops per hour', 'drops.enabled': 'drops', 'events.channelId': 'the events channel', modLogChannelId: 'the mod-log channel', modLogEvents: 'what the mod log logs',
};

export function draftOf(v: SettingsView): Draft {
  const s = v.settings;
  return {
    gamblingEnabled: s.gamblingEnabled, 'music.voiceStatus': s.music.voiceStatus, 'music.autoplay': s.music.autoplay ?? false, 'music.voteSkip': s.music.voteSkip ?? false,
    'tts.enabled': s.tts.enabled, 'tts.badWordFilter': s.tts.badWordFilter, 'tts.channelIds': s.tts.channelIds, 'tts.defaultVoice': s.tts.defaultVoice ?? null,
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

export function Levels({ view, draft, set, editable, onReward, rewardNote }: SectionProps & { onReward: (c: SettingsChange) => Promise<void>; rewardNote: { text: string; kind: 'ok' | 'error' } | null }) {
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
            options={[{ value: 'same', label: 'Where they chatted' }, { value: 'channel', label: 'A set channel' }, { value: 'dm', label: 'DM' }, { value: 'off', label: 'Off' }]} />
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
                <input className="d-input" type="number" inputMode="numeric" min={1} max={lim.maxServerLevel} value={level} onChange={(e) => setLevel(e.target.value)} />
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

export function Economy({ draft, set, editable }: SectionProps) {
  return (
    <div className="d-stack">
      <Card>
        <Row label="Gambling" desc="Casino games for everyone in this server. Off: these commands say the server turned them off.">
          <Switch checked={draft.gamblingEnabled} onChange={(v) => set('gamblingEnabled', v)} label="Gambling" disabled={!editable} />
        </Row>
        <ul className={`d-cmds${draft.gamblingEnabled ? '' : ' off'}`} aria-label={draft.gamblingEnabled ? 'Casino commands (on)' : 'Casino commands (off)'}>
          {CASINO.map((c) => <li key={c} className="mono">/{c}</li>)}
        </ul>
      </Card>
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
        <Row label="Announcement channel" desc="A new boss and community goal every Monday. Setting a channel starts this week’s right away. Not set = off." wide>
          <ChannelPicker label="Events channel" value={draft['events.channelId']} options={pick(view, 'text', 'announcement')} onChange={(v) => set('events.channelId', v)} disabled={!editable} noneLabel="Not set (events off)" />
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
      <Card>
        <Row label="Mod-log channel" desc="Not set = off. Settings changes, here or with /settings, are posted here too." wide>
          <ChannelPicker label="Mod-log channel" value={draft.modLogChannelId} options={pick(view, 'text', 'announcement')} onChange={(v) => set('modLogChannelId', v)} disabled={!editable} noneLabel="Not set (off)" />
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

/**
 * /tts say, voices and pronunciations work now; reading chat automatically waits on Discord's Message
 * Content approval (`live`: the bot's features.tts, or the site flag). Only the auto-reading channel list
 * waits for it; the rest is editable today.
 */
export function Tts({ view, draft, set, editable, live }: SectionProps & { live: boolean }) {
  const autoRead = view.features ? view.features.tts === 'live' : live;
  const prons = view.settings.tts.pronunciations;
  return (
    <div className="d-stack">
      {!autoRead && <Banner kind="info"><span>Reading chat automatically turns on when Discord approves it. <code>/tts say</code>, voices and pronunciations work now.</span></Banner>}
      <Card>
        <Row label="TTS" desc={autoRead ? 'Reading chat and /tts say in this server.' : 'Turns /tts say on or off in this server.'}><Switch checked={draft['tts.enabled']} onChange={(v) => set('tts.enabled', v)} label="TTS" disabled={!editable} /></Row>
        <Row label="Bad-word filter" desc="The worst words are read as “beep”."><Switch checked={draft['tts.badWordFilter']} onChange={(v) => set('tts.badWordFilter', v)} label="Bad-word filter" disabled={!editable} /></Row>
        {view.options.ttsVoices && (
          <Row label="Default voice" desc="For members who haven’t picked their own." wide>
            <VoicePicker value={draft['tts.defaultVoice']} voices={view.options.ttsVoices} builtIn={view.options.ttsBuiltInVoice} onChange={(v) => set('tts.defaultVoice', v)} disabled={!editable} />
          </Row>
        )}
        <Row label="Only read messages typed in" desc={autoRead ? 'None: the voice channel’s chat and the channel /join was used in.' : 'Used when automatic reading turns on.'} wide>
          <ChannelChips label="TTS channels" value={draft['tts.channelIds']} options={pick(view, 'text', 'voice', 'stage')} max={view.options.limits.maxTtsChannels} onChange={(v) => set('tts.channelIds', v)} disabled={!editable || !autoRead} empty="Where /join was used" />
        </Row>
      </Card>
      {prons && (
        <Card title="Pronunciations" extra={view.options.limits.maxPronunciations ? <span className="d-muted d-small">{prons.length}/{view.options.limits.maxPronunciations}</span> : undefined}>
          {prons.length ? (
            <ul className="d-pron">
              {prons.map((x) => (
                <li key={x.word}><b>{x.word}</b><span aria-hidden="true">→</span><span className="sr-only"> is said as </span><span>{x.as}</span></li>
              ))}
            </ul>
          ) : <p className="d-muted">No pronunciations yet.</p>}
          <p className="d-muted d-small">Add or remove with <code>/tts pronounce</code>.</p>
        </Card>
      )}
      <p className="d-muted d-small">Members pick their own voice with <code>/tts voice</code> (it has a preview){prons ? '' : <>; server pronunciations are set with <code>/tts pronounce</code></>}. <a href="/credits">Voice credits</a></p>
    </div>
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
