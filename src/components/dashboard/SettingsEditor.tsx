'use client';

import { useEffect, useMemo, useState } from 'react';
import type { SettingsChange, SettingsView } from '@/server/botApi';

/**
 * The editable dashboard (phase 3, docs/ARCHITECTURE.md §9). One form per section with a Save
 * button (nothing saves on a click alone). Saving sends the changed fields one at a time to our
 * route, which passes them to the bot; every answer carries the fresh settings and settingsRev.
 */

type Kind = SettingsView['options']['channels'][number]['kind'];
type SectionId = 'general' | 'music' | 'tts' | 'levels' | 'noxp' | 'drops' | 'events' | 'moderation';

interface Field {
  key: string;
  section: SectionId;
  get: (v: SettingsView) => unknown;
  make: (value: never) => SettingsChange;
}

const sorted = (a: unknown) => (Array.isArray(a) ? [...a].sort() : a);
const same = (a: unknown, b: unknown) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));

// In the order they're sent: the level-up channel before where level-ups go (picking one switches it)
const FIELDS: Field[] = [
  { key: 'gamblingEnabled', section: 'general', get: (v) => v.settings.gamblingEnabled, make: (value: boolean) => ({ key: 'gamblingEnabled', value }) },
  { key: 'music.voiceStatus', section: 'music', get: (v) => v.settings.music.voiceStatus, make: (value: boolean) => ({ key: 'music.voiceStatus', value }) },
  { key: 'tts.enabled', section: 'tts', get: (v) => v.settings.tts.enabled, make: (value: boolean) => ({ key: 'tts.enabled', value }) },
  { key: 'tts.badWordFilter', section: 'tts', get: (v) => v.settings.tts.badWordFilter, make: (value: boolean) => ({ key: 'tts.badWordFilter', value }) },
  { key: 'tts.channelIds', section: 'tts', get: (v) => v.settings.tts.channelIds, make: (value: string[]) => ({ key: 'tts.channelIds', value }) },
  { key: 'levels.channelId', section: 'levels', get: (v) => v.settings.levels.channelId, make: (value: string | null) => ({ key: 'levels.channelId', value }) },
  { key: 'levels.announce', section: 'levels', get: (v) => v.settings.levels.announce, make: (value: 'same' | 'channel' | 'dm' | 'off') => ({ key: 'levels.announce', value }) },
  { key: 'levels.voiceXp', section: 'levels', get: (v) => v.settings.levels.voiceXp, make: (value: boolean) => ({ key: 'levels.voiceXp', value }) },
  { key: 'levels.weekendDoubleXp', section: 'levels', get: (v) => v.settings.levels.weekendDoubleXp, make: (value: boolean) => ({ key: 'levels.weekendDoubleXp', value }) },
  { key: 'levels.stackRewards', section: 'levels', get: (v) => v.settings.levels.stackRewards, make: (value: boolean) => ({ key: 'levels.stackRewards', value }) },
  { key: 'levels.noXpChannelIds', section: 'noxp', get: (v) => v.settings.levels.noXpChannelIds, make: (value: string[]) => ({ key: 'levels.noXpChannelIds', value }) },
  { key: 'drops.channelIds', section: 'drops', get: (v) => v.settings.drops.channelIds, make: (value: string[]) => ({ key: 'drops.channelIds', value }) },
  { key: 'drops.perHour', section: 'drops', get: (v) => v.settings.drops.perHour, make: (value: number) => ({ key: 'drops.perHour', value }) },
  { key: 'drops.enabled', section: 'drops', get: (v) => v.settings.drops.enabled, make: (value: boolean) => ({ key: 'drops.enabled', value }) },
  { key: 'events.channelId', section: 'events', get: (v) => v.settings.events.channelId, make: (value: string | null) => ({ key: 'events.channelId', value }) },
  { key: 'modLogChannelId', section: 'moderation', get: (v) => v.settings.modLogChannelId, make: (value: string | null) => ({ key: 'modLogChannelId', value }) },
  { key: 'modLogEvents', section: 'moderation', get: (v) => v.settings.modLogCategories.filter((c) => c.on).map((c) => c.key), make: (value: string[]) => ({ key: 'modLogEvents', value }) },
];

const draftOf = (v: SettingsView) => Object.fromEntries(FIELDS.map((f) => [f.key, f.get(v)])) as Record<string, unknown>;

interface Status {
  kind: 'ok' | 'error' | 'busy';
  lines: string[];
}

export function SettingsEditor({ initial, guildId, csrf, ttsLive }: { initial: SettingsView; guildId: string; csrf: string; ttsLive: boolean }) {
  const [view, setView] = useState(initial);
  const [draft, setDraft] = useState(() => draftOf(initial));
  const [status, setStatus] = useState<Partial<Record<SectionId | 'rewards', Status>>>({});
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []); // without JavaScript the controls stay disabled

  const set = (key: string, value: unknown) => setDraft((d) => ({ ...d, [key]: value }));
  const dirty = (section: SectionId) => FIELDS.some((f) => f.section === section && !same(draft[f.key], f.get(view)));
  const busy = Object.values(status).some((s) => s?.kind === 'busy');

  /** Sends one change; returns the new view, or an error line (after a 409 the view is the current one). */
  async function send(change: SettingsChange, current: SettingsView): Promise<{ view: SettingsView; line?: string; error?: string }> {
    let res: Response;
    try {
      res = await fetch(`/api/guilds/${guildId}/settings`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ rev: current.settingsRev, change }),
      });
    } catch {
      return { view: current, error: 'Couldn’t reach the server. Check your connection and try again.' };
    }
    const body = (await res.json().catch(() => ({}))) as { message?: string; warning?: string | null; error?: string; view?: SettingsView };
    if (res.ok && body.view) return { view: body.view, line: [body.message, body.warning].filter(Boolean).join(' ') };
    return { view: body.view ?? current, error: body.error ?? 'Something went wrong. Try again.' };
  }

  async function save(section: SectionId) {
    setStatus((s) => ({ ...s, [section]: { kind: 'busy', lines: ['Saving…'] } }));
    let current = view;
    const lines: string[] = [];
    // Re-diff after every answer: one change can move another (a level-up channel switches where they go)
    for (let i = 0; i < 10; i++) {
      const field = FIELDS.find((f) => f.section === section && !same(draft[f.key], f.get(current)));
      if (!field) break;
      const r = await send(field.make(draft[field.key] as never), current);
      current = r.view;
      if (r.error) {
        setView(current);
        setDraft(draftOf(current));
        setStatus((s) => ({ ...s, [section]: { kind: 'error', lines: [...lines, r.error!] } }));
        return;
      }
      if (r.line) lines.push(r.line);
    }
    setView(current);
    setDraft(draftOf(current));
    setStatus((s) => ({ ...s, [section]: { kind: 'ok', lines: lines.length ? lines : ['Nothing to save.'] } }));
  }

  async function rewardAction(change: SettingsChange) {
    setStatus((s) => ({ ...s, rewards: { kind: 'busy', lines: ['Saving…'] } }));
    const r = await send(change, view);
    setView(r.view);
    setDraft(draftOf(r.view));
    setStatus((s) => ({ ...s, rewards: r.error ? { kind: 'error', lines: [r.error] } : { kind: 'ok', lines: [r.line ?? 'Saved.'] } }));
  }

  const channels = view.options.channels;
  const pick = (...kinds: Kind[]) => channels.filter((c) => kinds.includes(c.kind));
  const limits = view.options.limits;

  const form = (section: SectionId, title: string, children: React.ReactNode, note?: string) => (
    <form
      className="set-card edit"
      onSubmit={(e) => {
        e.preventDefault();
        void save(section);
      }}
    >
      <h2>{title}</h2>
      {note && <p className="dash-muted small">{note}</p>}
      <fieldset disabled={!ready || busy}>{children}</fieldset>
      <div className="edit-foot">
        <button type="submit" className="btn btn-primary small" disabled={!ready || busy || !dirty(section)}>Save</button>
        {dirty(section) && <button type="button" className="link-btn" onClick={() => setDraft(draftOf(view))} disabled={busy}>Undo</button>}
      </div>
      <StatusLine status={status[section]} />
    </form>
  );

  return (
    <>
      <div className="settings-grid">
        {form('general', 'General', (
          <Toggle label="Gambling" note="Casino games for everyone in this server." checked={draft.gamblingEnabled as boolean} onChange={(v) => set('gamblingEnabled', v)} />
        ))}

        {form('music', 'Music', (
          <Toggle label="Song in the voice channel status" checked={draft['music.voiceStatus'] as boolean} onChange={(v) => set('music.voiceStatus', v)} />
        ))}

        {ttsLive && form('tts', 'TTS', (
          <>
            <Toggle label="TTS" checked={draft['tts.enabled'] as boolean} onChange={(v) => set('tts.enabled', v)} />
            <Toggle label="Bad-word filter" checked={draft['tts.badWordFilter'] as boolean} onChange={(v) => set('tts.badWordFilter', v)} />
            <ChannelChecks label="Only read messages typed in (none = where /join was used)" options={pick('text', 'voice', 'stage')} max={limits.maxTtsChannels}
              value={draft['tts.channelIds'] as string[]} onChange={(v) => set('tts.channelIds', v)} />
          </>
        ))}

        {form('levels', 'Levels', (
          <>
            <label className="field">
              <span>Level-up messages</span>
              <select value={draft['levels.announce'] as string} onChange={(e) => set('levels.announce', e.target.value)}>
                <option value="same">In the channel the member was chatting in</option>
                <option value="channel">In a set channel</option>
                <option value="dm">By direct message</option>
                <option value="off">Off</option>
              </select>
            </label>
            <ChannelSelect label="Level-up channel" options={pick('text', 'announcement')} value={draft['levels.channelId'] as string | null} onChange={(v) => set('levels.channelId', v)} />
            <Toggle label="Voice XP" note={`${view.facts.voiceXpPerMinute} XP a minute when not alone, muted or deafened.`} checked={draft['levels.voiceXp'] as boolean} onChange={(v) => set('levels.voiceXp', v)} />
            <Toggle label="Double XP every weekend" checked={draft['levels.weekendDoubleXp'] as boolean} onChange={(v) => set('levels.weekendDoubleXp', v)} />
            <Toggle label="Members keep all their reward roles" note="Off: only the highest." checked={draft['levels.stackRewards'] as boolean} onChange={(v) => set('levels.stackRewards', v)} />
          </>
        ), 'Timed double XP, XP multipliers and setting a member’s level stay in /levels.')}

        <Rewards view={view} disabled={!ready || busy} onAction={rewardAction} status={status.rewards} />

        {form('noxp', 'No-XP channels', (
          <ChannelChecks label="No XP is earned in these channels and categories" options={pick('text', 'announcement', 'voice', 'category', 'forum')} max={limits.maxNoXpChannels}
            value={draft['levels.noXpChannelIds'] as string[]} onChange={(v) => set('levels.noXpChannelIds', v)} />
        ))}

        {form('drops', 'Drops', (
          <>
            <ChannelChecks label="Drop channels (picking none turns drops off)" options={pick('text')} max={limits.maxDropChannels}
              value={draft['drops.channelIds'] as string[]} onChange={(v) => set('drops.channelIds', v)} />
            <label className="field">
              <span>At most, per channel</span>
              <select value={String(draft['drops.perHour'])} onChange={(e) => set('drops.perHour', Number(e.target.value))}>
                {Array.from({ length: limits.maxDropsPerHour }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} per hour</option>)}
              </select>
            </label>
            <Toggle label="Drops on" checked={draft['drops.enabled'] as boolean} onChange={(v) => set('drops.enabled', v)} />
          </>
        ), `Drops only appear while at least ${view.facts.dropMinChatters} people are chatting.`)}

        {form('events', 'Events', (
          <ChannelSelect label="Announcement channel (none = events off)" options={pick('text', 'announcement')} value={draft['events.channelId'] as string | null} onChange={(v) => set('events.channelId', v)} />
        ), 'A new boss and community goal arrive every Monday. Setting a channel starts this week’s right away.')}

        {form('moderation', 'Moderation', (
          <>
            <ChannelSelect label="Mod-log channel (none = off)" options={pick('text', 'announcement')} value={draft.modLogChannelId as string | null} onChange={(v) => set('modLogChannelId', v)} />
            <fieldset className="checks">
              <legend>Log from the audit log</legend>
              {view.settings.modLogCategories.map((c) => {
                const on = (draft.modLogEvents as string[]).includes(c.key);
                return (
                  <label key={c.key} className="check">
                    <input type="checkbox" checked={on} onChange={() => set('modLogEvents', on ? (draft.modLogEvents as string[]).filter((k) => k !== c.key) : [...(draft.modLogEvents as string[]), c.key])} />
                    <span>{c.label} <small>{c.blurb}</small></span>
                  </label>
                );
              })}
            </fieldset>
            {view.canViewAuditLog === false && <p className="dash-warn">OctBot can’t see this server’s audit log. Give it <b>View Audit Log</b>, or only actions made with OctBot are logged.</p>}
          </>
        ), 'Every settings change (here or with /settings) is also posted to the mod-log channel.')}
      </div>

      <section className="set-card recent">
        <h2>Recent changes</h2>
        {view.recent.length ? (
          <ul className="plain">
            {view.recent.map((r, i) => (
              <li key={i}>
                <time dateTime={r.at}>{new Date(r.at).toLocaleString()}</time> · <b>{r.userName}</b> {r.source === 'web' ? '(dashboard)' : '(Discord)'} · {r.text}
              </li>
            ))}
          </ul>
        ) : <p className="dash-muted">No changes yet. Changes from here and from /settings show up here for 180 days.</p>}
      </section>
    </>
  );
}

function StatusLine({ status }: { status?: Status }) {
  if (!status) return null;
  return (
    <div className={`edit-status ${status.kind}`} role={status.kind === 'error' ? 'alert' : 'status'}>
      {status.lines.map((l, i) => <p key={i}>{l}</p>)}
    </div>
  );
}

function Toggle({ label, note, checked, onChange }: { label: string; note?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="check toggle-row">
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{label}{note && <small>{note}</small>}</span>
    </label>
  );
}

type ChannelOption = SettingsView['options']['channels'][number];
const channelLabel = (c: ChannelOption) => `${c.kind === 'category' ? '' : '#'}${c.name}${c.kind === 'category' ? ' (category)' : ''}`;

function ChannelSelect({ label, options, value, onChange }: { label: string; options: ChannelOption[]; value: string | null; onChange: (v: string | null) => void }) {
  const known = !value || options.some((c) => c.id === value);
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">Not set</option>
        {!known && <option value={value!}>A deleted channel</option>}
        {options.map((c) => <option key={c.id} value={c.id}>{channelLabel(c)}{c.canPost ? '' : ' (OctBot can’t post here)'}</option>)}
      </select>
    </label>
  );
}

function ChannelChecks({ label, options, max, value, onChange }: { label: string; options: ChannelOption[]; max: number; value: string[]; onChange: (v: string[]) => void }) {
  const full = value.length >= max;
  return (
    <fieldset className="checks scroll">
      <legend>{label} <small>({value.length}/{max})</small></legend>
      {options.length === 0 && <p className="dash-muted small">No channels of this kind.</p>}
      {options.map((c) => {
        const on = value.includes(c.id);
        return (
          <label key={c.id} className="check">
            <input type="checkbox" checked={on} disabled={!on && full} onChange={() => onChange(on ? value.filter((id) => id !== c.id) : [...value, c.id])} />
            <span>{channelLabel(c)}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

function Rewards({ view, disabled, onAction, status }: { view: SettingsView; disabled: boolean; onAction: (c: SettingsChange) => void; status?: Status }) {
  const [roleId, setRoleId] = useState('');
  const [level, setLevel] = useState('');
  const rewards = useMemo(() => [...view.settings.levels.rewards].sort((a, b) => a.level - b.level), [view]);
  const roles = view.options.roles;
  const max = view.options.limits;
  const n = Number(level);
  const valid = roleId && Number.isInteger(n) && n >= 1 && n <= max.maxServerLevel;
  return (
    <section className="set-card edit">
      <h2>Level rewards</h2>
      <p className="dash-muted small">Members get the role when they reach the level. {rewards.length}/{max.maxRewardRoles} used.</p>
      {rewards.length > 0 && (
        <ul className="plain rewards">
          {rewards.map((r) => {
            const role = roles.find((x) => x.id === r.roleId) ?? (view.roles[r.roleId] ? { name: view.roles[r.roleId]!.name, color: view.roles[r.roleId]!.color } : null);
            return (
              <li key={r.level}>
                <span>Lv {r.level} → <b style={role?.color ? { color: `#${role.color.toString(16).padStart(6, '0')}` } : undefined}>{role ? `@${role.name}` : 'a deleted role'}</b></span>
                <button type="button" className="link-btn" disabled={disabled} onClick={() => { if (confirm(`Remove the reward at level ${r.level}? Members keep roles they already have.`)) onAction({ key: 'levels.rewards.remove', value: { level: r.level } }); }}>Remove</button>
              </li>
            );
          })}
        </ul>
      )}
      <form
        className="reward-add"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onAction({ key: 'levels.rewards.add', value: { level: n, roleId } });
        }}
      >
        <fieldset disabled={disabled}>
          <label className="field">
            <span>Role</span>
            <select value={roleId} onChange={(e) => setRoleId(e.target.value)}>
              <option value="">Pick a role…</option>
              {roles.map((r) => <option key={r.id} value={r.id} disabled={!!r.blocked}>@{r.name}{r.blocked ? ` — ${r.blocked}` : ''}</option>)}
            </select>
          </label>
          <label className="field narrow">
            <span>Level (1–{max.maxServerLevel})</span>
            <input type="number" inputMode="numeric" min={1} max={max.maxServerLevel} value={level} onChange={(e) => setLevel(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary small" disabled={!valid}>Add reward</button>
        </fieldset>
      </form>
      <StatusLine status={status} />
    </section>
  );
}
