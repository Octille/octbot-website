'use client';

import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import type { SettingsView } from '@/server/botApi';
import { Icon } from '../../icons';

/** The settings search: rows whose label doesn't match are hidden. */
export const SearchContext = createContext('');

export type Channel = SettingsView['options']['channels'][number];

const isVoice = (c: Channel) => c.kind === 'voice' || c.kind === 'stage';
/** A channel's name as text (labels for screen readers): #general, Lounge (voice channel). */
export const channelName = (c: Channel) => (isVoice(c) ? `${c.name} (voice channel)` : `${c.kind === 'category' ? '' : '#'}${c.name}${c.kind === 'category' ? ' (category)' : ''}`);
/** The same, as shown: voice channels get Discord's speaker icon instead of a #. */
export function ChannelLabel({ c }: { c: Channel }) {
  return isVoice(c) ? <span className="vc"><Icon name="speaker" />{c.name}</span> : <>{channelName(c)}</>;
}

/** One setting: label and explanation on the left, the control on the right. Hidden by the search when it doesn't match. */
export function Row({ label, desc, children, wide }: { label: string; desc?: React.ReactNode; children?: React.ReactNode; wide?: boolean }) {
  const q = useContext(SearchContext).trim().toLowerCase();
  if (q && !label.toLowerCase().includes(q)) return null;
  return (
    <div className={`d-row${wide ? ' wide' : ''}`}>
      <div className="d-row-text">
        <p className="d-row-label">{label}</p>
        {desc && <p className="d-row-desc">{desc}</p>}
      </div>
      {children && <div className="d-row-control">{children}</div>}
    </div>
  );
}

export function Card({ title, extra, children }: { title?: string; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="d-card">
      {(title || extra) && (
        <header className="d-card-head">
          {title && <h3>{title}</h3>}
          {extra}
        </header>
      )}
      {children}
    </section>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="d-switch" disabled={disabled} onClick={() => onChange(!checked)}>
      <span aria-hidden="true" />
    </button>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, label, disabled }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string; disabled?: boolean }) {
  return (
    <div className="d-seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="radio" aria-checked={o.value === value} disabled={disabled} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** A popover list with a filter: real buttons, Escape or a click outside closes it and focus returns to the trigger. */
function Popover({ open, onClose, children, anchor }: { open: boolean; onClose: () => void; children: React.ReactNode; anchor: React.RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node) && !anchor.current?.contains(e.target as Node)) onClose();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        anchor.current?.focus();
      }
    };
    document.addEventListener('mousedown', down);
    ref.current?.addEventListener('keydown', key);
    const el = ref.current;
    el?.querySelector<HTMLInputElement>('input')?.focus();
    return () => {
      document.removeEventListener('mousedown', down);
      el?.removeEventListener('keydown', key);
    };
  }, [open, onClose, anchor]);
  if (!open) return null;
  return <div ref={ref} className="d-pop">{children}</div>;
}

function ChannelList({ options, onPick, selected }: { options: Channel[]; onPick: (c: Channel) => void; selected?: string[] }) {
  const [q, setQ] = useState('');
  const id = useId();
  const shown = options.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <>
      <label htmlFor={id} className="sr-only">Filter channels</label>
      <input id={id} className="d-pop-filter" placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="d-pop-list">
        {shown.length === 0 && <p className="d-muted d-pad">No channels match.</p>}
        {shown.map((c) => (
          <button key={c.id} type="button" className="d-opt" aria-pressed={selected?.includes(c.id)} onClick={() => onPick(c)}>
            <span><ChannelLabel c={c} /></span>
            {!c.canPost && c.kind !== 'category' && c.kind !== 'voice' && c.kind !== 'stage' && <small className="d-warn-text">OctBot can’t post here</small>}
          </button>
        ))}
      </div>
    </>
  );
}

/** One channel or none. Shows "can't post" next to the pick, with what to fix. */
export function ChannelPicker({ value, options, onChange, label, disabled, noneLabel = 'Not set' }: { value: string | null; options: Channel[]; onChange: (v: string | null) => void; label: string; disabled?: boolean; noneLabel?: string }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const current = value ? options.find((c) => c.id === value) : null;
  return (
    <div className="d-picker">
      <button ref={btn} type="button" className="d-pick-btn" aria-haspopup="true" aria-expanded={open} aria-label={`${label}: ${current ? channelName(current) : value ? 'a deleted channel' : noneLabel}`} disabled={disabled} onClick={() => setOpen(!open)}>
        <span>{current ? <ChannelLabel c={current} /> : value ? 'A deleted channel' : noneLabel}</span>
        <Icon name="chevronDown" />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn}>
        <button type="button" className="d-opt" onClick={() => { onChange(null); setOpen(false); btn.current?.focus(); }}>
          <span className="d-muted">{noneLabel}</span>
        </button>
        <ChannelList options={options} onPick={(c) => { onChange(c.id); setOpen(false); btn.current?.focus(); }} />
      </Popover>
      {current && !current.canPost && (
        <p className="d-warn-text d-small" role="note">OctBot can’t post in {channelName(current)} yet. Give it <b>View Channel</b>, <b>Send Messages</b> and <b>Embed Links</b> there.</p>
      )}
    </div>
  );
}

/** How the bot's voice groups are shown ("google" is never named to users). */
const VOICE_GROUPS = { google: 'Standard voices', robot: 'Robot voices', natural: 'Natural voices' } as const;

type Voice = { key: string; label: string; language: string; group?: keyof typeof VOICE_GROUPS };

/**
 * The TTS default voice: one of the bot's voices, grouped (Standard, Robot, Natural; by language for older
 * bots that don't send groups), or null for the built-in default. The bot sends the choices
 * (options.ttsVoices) and refuses keys it doesn't know.
 */
export function VoicePicker({ value, voices, builtIn, onChange, disabled }: { value: string | null; voices: Voice[]; builtIn?: string; onChange: (v: string | null) => void; disabled?: boolean }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const grouped = voices.some((v) => v.group);
  // Grouped labels: "Standard · English (UK)" → "English (UK)"; older ones: "English (UK) · Cori (female)" → "Cori"
  const builtInName = grouped ? builtIn?.split(' · ').slice(1).join(' · ') : builtIn?.split(' · ')[1]?.replace(/ \(.*\)$/, '');
  const none = `Built-in default${builtInName ? ` (${builtInName})` : ''}`;
  const current = value ? voices.find((v) => v.key === value) : null;
  const shown = voices.filter((v) => v.label.toLowerCase().includes(q.trim().toLowerCase()) || (v.group && VOICE_GROUPS[v.group].toLowerCase().includes(q.trim().toLowerCase())));
  // In the bot's order: by group (Standard, Robot, Natural), or by language for older bots
  const headOf = (v: Voice) => (grouped ? VOICE_GROUPS[v.group ?? 'natural'] : v.label.split(' · ')[0].replace(/ \(.*\)$/, ''));
  const groups = [...new Map(shown.map((v) => [headOf(v), [] as Voice[]])).entries()];
  for (const v of shown) groups.find(([h]) => h === headOf(v))![1].push(v);
  // What a choice shows: the label without its group prefix (grouped), or the voice's name with its accent below
  const nameOf = (v: Voice) => (grouped ? v.label.split(' · ').slice(1).join(' · ') : v.label.split(' · ')[1]);
  const noteOf = (v: Voice) => (!grouped && /\(/.test(v.label.split(' · ')[0]) ? v.label.split(' · ')[0] : null);
  const pick = (v: string | null) => { onChange(v); setOpen(false); setQ(''); btn.current?.focus(); };
  return (
    <div className="d-picker">
      <button ref={btn} type="button" className="d-pick-btn" aria-haspopup="true" aria-expanded={open} aria-label={`Default voice: ${current ? nameOf(current) : none}`} disabled={disabled} onClick={() => setOpen(!open)}>
        <span>{current ? (grouped ? `${headOf(current).replace(/ voices$/, '')} · ${nameOf(current)}` : current.label) : value ? 'A voice that’s gone (the built-in default is used)' : none}</span>
        <Icon name="chevronDown" />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn}>
        <label htmlFor={id} className="sr-only">Filter voices</label>
        <input id={id} className="d-pop-filter" placeholder="Filter by language or name…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="d-pop-list">
          {!q.trim() && (
            <button type="button" className="d-opt" aria-pressed={!value} onClick={() => pick(null)}>
              <span>{none}</span>
              {builtIn && <small className="d-muted">{builtIn}</small>}
            </button>
          )}
          {groups.length === 0 && <p className="d-muted d-pad">No voices match.</p>}
          {groups.map(([head, list]) => (
            <div key={head} role="group" aria-label={head}>
              <p className="d-opt-head">{head}</p>
              {list.map((v) => (
                <button key={v.key} type="button" className="d-opt" aria-pressed={v.key === value} onClick={() => pick(v.key)}>
                  <span>{nameOf(v)}</span>
                  {noteOf(v) && <small className="d-muted">{noteOf(v)}</small>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </Popover>
    </div>
  );
}

/** Several channels as chips, with "+ Add" and a counter (x / max). */
export function ChannelChips({ value, options, onChange, max, label, disabled, empty, addId }: { value: string[]; options: Channel[]; onChange: (v: string[]) => void; max: number; label: string; disabled?: boolean; empty?: string; addId?: string }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const byId = new Map(options.map((c) => [c.id, c]));
  const left = options.filter((c) => !value.includes(c.id));
  return (
    <div className="d-chips-wrap">
      <div className="d-chips" aria-label={label}>
        {value.length === 0 && empty && <span className="d-muted d-small">{empty}</span>}
        {value.map((id) => {
          const c = byId.get(id);
          const name = c ? channelName(c) : 'deleted channel';
          return (
            <span key={id} className="d-chip">
              {c ? <ChannelLabel c={c} /> : name}
              <button type="button" aria-label={`Remove ${name}`} disabled={disabled} onClick={() => onChange(value.filter((x) => x !== id))}><Icon name="x" /></button>
            </span>
          );
        })}
        <button ref={btn} id={addId} type="button" className="d-chip add" disabled={disabled || value.length >= max} aria-expanded={open} onClick={() => setOpen(!open)}><Icon name="plus" /> Add</button>
        <span className="d-count mono">{value.length}/{max}</span>
      </div>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn}>
        <ChannelList options={left} onPick={(c) => { onChange([...value, c.id]); if (value.length + 1 >= max) setOpen(false); }} />
      </Popover>
    </div>
  );
}

export function Banner({ kind, children }: { kind: 'warn' | 'error' | 'info' | 'ok'; children: React.ReactNode }) {
  return <div className={`d-banner ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>;
}

export const clock = (ms: number | null) => {
  if (ms === null || !Number.isFinite(ms)) return 'live';
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};
