'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MusicState, ServerLists, ServerSummary, SettingsChange, SettingsView } from '@/server/botApi';
import { FadeImg } from '../../FadeImg';
import { Icon as Glyph } from '../../icons';
import { burst } from '../../fx';
import { Banner, SearchContext } from './controls';
import { MusicBar, MusicPage, useMusic } from './music';
import { DRAFT_KEYS, DRAFT_LABELS, Economy, Events, Levels, Moderation, Overview, Recent, Tts, draftOf, same, toChange, type Draft, type DraftKey, type SectionId } from './sections';

/**
 * The dashboard for one server (docs/ARCHITECTURE.md §9 and the dashboard rebuild). Admins get every
 * section; music-only servers (`view` null) get Music alone. Settings edits collect in one draft and
 * one gold "Unsaved changes" bar saves them, one change at a time, with the settingsRev check.
 */

interface Props {
  guild: ServerSummary;
  /** Null: you can't manage this server, so Music only. */
  initialView: SettingsView | null;
  initialMusic: MusicState | null;
  lists: ServerLists;
  csrf: string;
  /** DASHBOARD_EDIT_USERS: false = everything read-only. */
  editable: boolean;
  ttsLive: boolean;
}

const NAV: { id: SectionId; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z' },
  { id: 'music', label: 'Music', icon: 'M9 18V5l12-2v13M6 21a3 3 0 100-6 3 3 0 000 6zM18 19a3 3 0 100-6 3 3 0 000 6z' },
  { id: 'levels', label: 'Levels', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { id: 'economy', label: 'Economy & casino', icon: 'M14 8a6 6 0 11-12 0 6 6 0 0112 0zM18.09 10.37A6 6 0 1110.34 18M7 6h1v4M16.71 13.88l.7.71-2.82 2.82' },
  { id: 'events', label: 'Drops & events', icon: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z' },
  { id: 'moderation', label: 'Moderation', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' },
  { id: 'tts', label: 'Text to speech', icon: 'M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 010 6' },
  { id: 'recent', label: 'Recent changes', icon: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2' },
];
const HEAD: Record<SectionId, string> = {
  overview: 'What needs fixing, what’s playing and what changed lately.',
  music: 'Control the player like the buttons in Discord. You need to be in OctBot’s voice channel.',
  levels: 'Chat and voice XP, level-up messages and reward roles.',
  economy: 'What this server can switch on or off.',
  events: 'Chat drops and weekly raid bosses with community goals.',
  moderation: 'Post what happens in your server to a private channel.',
  tts: 'Read chat out loud in voice channels.',
  recent: 'Every settings change, from here and from /settings.',
};

const iconUrl = (g: ServerSummary) => (g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=64` : null);

function ServerIcon({ g, size = 36 }: { g: ServerSummary; size?: number }) {
  const url = iconUrl(g);
  return url ? <FadeImg className="d-srv-icon" src={url} alt="" width={size} height={size} /> : <span className="d-srv-icon none" style={{ width: size, height: size }} aria-hidden="true">{g.name.slice(0, 1)}</span>;
}

function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

function ServerSwitcher({ guild, lists }: { guild: ServerSummary; lists: ServerLists }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key); };
  }, [open]);
  const group = (title: string, items: ServerSummary[], href: (g: ServerSummary) => string) => items.length > 0 && (
    <div className="d-sw-group">
      <p className="d-sw-title">{title}</p>
      {items.map((g) => (
        <a key={g.id} href={href(g)} className="d-sw-item" aria-current={g.id === guild.id ? 'page' : undefined}>
          <ServerIcon g={g} size={28} /><span>{g.name}</span>
        </a>
      ))}
    </div>
  );
  return (
    <div className="d-switcher" ref={ref}>
      <button type="button" className="d-sw-btn" aria-expanded={open} aria-haspopup="true" onClick={() => setOpen(!open)}>
        <ServerIcon g={guild} />
        <span className="d-sw-name"><b>{guild.name}</b><small>Switch server <Glyph name="chevronDown" /></small></span>
      </button>
      {open && (
        <div className="d-sw-pop">
          {group('You manage', lists.servers, (g) => `/dashboard/${g.id}`)}
          {group('Music only', lists.musicOnly, (g) => `/dashboard/${g.id}#music`)}
          <div className="d-sw-group">
            <a href="/dashboard" className="d-sw-item"><span className="d-srv-icon none" style={{ width: 28, height: 28 }} aria-hidden="true">+</span><span>All servers · Add OctBot</span></a>
          </div>
        </div>
      )}
    </div>
  );
}

export function DashboardApp({ guild, initialView, initialMusic, lists, csrf, editable, ttsLive }: Props) {
  const musicOnly = !initialView;
  const [section, setSection] = useState<SectionId>(musicOnly ? 'music' : 'overview');
  const [view, setView] = useState(initialView);
  const [draft, setDraft] = useState<Draft | null>(() => (initialView ? draftOf(initialView) : null));
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  useEffect(() => {
    if (!savedFlash) return;
    const t = setTimeout(() => setSavedFlash(false), 2200);
    return () => clearTimeout(t);
  }, [savedFlash]);
  useEffect(() => {
    if (!celebrate) return;
    const t = setTimeout(() => setCelebrate(false), 6000);
    return () => clearTimeout(t);
  }, [celebrate]);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [conflict, setConflict] = useState<{ view: SettingsView; saved: string[] } | null>(null);
  const [rewardNote, setRewardNote] = useState<{ text: string; kind: 'ok' | 'error' } | null>(null);
  const music = useMusic(guild.id, csrf, initialMusic);
  const main = useRef<HTMLDivElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState<{ left: number; width: number } | null>(null);
  // The bars (unsaved changes, music) are fixed to the window bottom, lined up with the content area
  // on every page; the page gets bottom padding of their height + the 16px gap, so nothing (the
  // footer included) is ever hidden behind them, and none when no bar shows.
  useEffect(() => {
    const a = app.current;
    const b = bottom.current;
    if (!a || !b) return;
    const measure = () => {
      const r = a.getBoundingClientRect();
      setEdges({ left: r.left, width: r.width });
      const h = b.offsetHeight;
      document.body.style.paddingBottom = h ? `calc(${h + 16}px + env(safe-area-inset-bottom, 0px))` : '';
    };
    const ro = new ResizeObserver(measure);
    ro.observe(a);
    ro.observe(b);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      document.body.style.paddingBottom = '';
    };
  }, []);

  // The section lives in the URL hash, so Back and links work (#music opens Music)
  useEffect(() => {
    const read = () => {
      // #karaoke (the karaoke panel's "Big screen" link) opens Music; the music page opens the big screen
      const raw = window.location.hash.slice(1);
      const h = (raw === 'karaoke' ? 'music' : raw) as SectionId;
      if (NAV.some((n) => n.id === h) && (!musicOnly || h === 'music')) setSection(h);
    };
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [musicOnly]);
  const go = useCallback((s: SectionId) => {
    setSection(s);
    setQuery('');
    history.replaceState(null, '', `#${s}`);
    main.current?.focus();
  }, []);

  /** The music bar's Lyrics button: open Music and bring the lyrics into view. */
  const openLyrics = useCallback(() => {
    go('music');
    setTimeout(() => {
      const el = document.getElementById('d-lyrics');
      if (!el) return;
      el.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      el.focus({ preventScroll: true });
    }, 80);
  }, [go]);

  const set = useCallback(<K extends DraftKey>(key: K, value: Draft[K]) => {
    setDraft((d) => (d ? { ...d, [key]: value } : d));
    setNotice(null);
  }, []);
  const changed = useMemo(() => (view && draft ? DRAFT_KEYS.filter((k) => !same(draft[k], draftOf(view)[k])) : []), [view, draft]);

  /** Sends the changed fields one by one; each answer carries the fresh settings and settingsRev. */
  async function save() {
    if (!view || !draft) return;
    setSaving(true);
    setNotice(null);
    const wasAllSet = allSet(view);
    let current = view;
    const saved: string[] = [];
    const warnings: string[] = [];
    try {
      for (let i = 0; i < 20; i++) {
        const key = DRAFT_KEYS.find((k) => !same(draft[k], draftOf(current)[k]));
        if (!key) break;
        const res = await fetch(`/api/guilds/${guild.id}/settings`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
          body: JSON.stringify({ rev: current.settingsRev, change: toChange(key, draft[key]) }),
        }).catch(() => null);
        const body = res ? ((await res.json().catch(() => ({}))) as { warning?: string | null; error?: string; view?: SettingsView }) : {};
        if (res?.status === 409 && body.view) {
          setView(current);
          setConflict({ view: body.view, saved });
          return;
        }
        if (!res?.ok || !body.view) {
          setView(current);
          setNotice({ kind: 'error', text: `${saved.length ? `Saved ${saved.join(', ')}. ` : ''}${body.error ?? 'Couldn’t reach the server. Try again.'}` });
          return;
        }
        current = body.view;
        saved.push(DRAFT_LABELS[key]);
        if (body.warning) warnings.push(body.warning);
      }
      setView(current);
      setDraft(draftOf(current));
      setNotice({ kind: 'ok', text: `Saved ${saved.join(', ')}.${warnings.length ? ` ${warnings.join(' ')}` : ''}` });
      setSavedFlash(true);
      // The moment the setup checklist reaches 100%: confetti and a word of thanks
      if (!wasAllSet && allSet(current)) {
        setCelebrate(true);
        burst(window.innerWidth / 2, window.innerHeight - 120, { count: 40, kind: 'confetti', spread: 260 });
      }
    } finally {
      setSaving(false);
    }
  }

  function loadTheirs() {
    if (!conflict) return;
    setView(conflict.view);
    setDraft(draftOf(conflict.view));
    setConflict(null);
    setNotice(null);
  }

  /** Reward roles and TTS pronunciations save at once (like /settings), outside the draft. */
  async function onReward(change: SettingsChange, report: (n: { text: string; kind: 'ok' | 'error' } | null) => void = setRewardNote): Promise<boolean> {
    if (!view) return false;
    report(null);
    const res = await fetch(`/api/guilds/${guild.id}/settings`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
      body: JSON.stringify({ rev: view.settingsRev, change }),
    }).catch(() => null);
    const body = res ? ((await res.json().catch(() => ({}))) as { message?: string; warning?: string | null; error?: string; view?: SettingsView }) : {};
    if (body.view) {
      setView(body.view);
      // Keep unsaved edits elsewhere: only the list saved at once (outside the draft) changed
      if (res?.status === 409) setConflict({ view: body.view, saved: [] });
    }
    report(res?.ok ? { kind: 'ok', text: [body.message, body.warning].filter(Boolean).join(' ') } : { kind: 'error', text: body.error ?? 'That didn’t work. Try again.' });
    return !!res?.ok;
  }

  const nav = musicOnly ? NAV.filter((n) => n.id === 'music') : NAV;
  const props = view && draft ? { view, draft, set, editable } : null;
  const searching = !!query.trim() && !musicOnly;
  const settingsSections: SectionId[] = ['levels', 'economy', 'events', 'moderation', 'tts'];

  const render = (s: SectionId) => {
    if (s === 'music') {
      // Admins get the music settings (saved with the other settings); music-only visitors don't
      const toggle = (key: 'music.voiceStatus' | 'music.autoplay' | 'music.voteSkip') => (props ? { value: props.draft[key], onChange: (v: boolean) => set(key, v), disabled: !editable } : null);
      return <MusicPage music={music} guildId={guild.id} settings={props ? { voiceStatus: toggle('music.voiceStatus')!, autoplay: toggle('music.autoplay')!, voteSkip: toggle('music.voteSkip')! } : null} />;
    }
    if (!props) return null;
    switch (s) {
      case 'overview': return <Overview {...props} music={music} go={go} />;
      case 'levels': return <Levels {...props} onReward={onReward} rewardNote={rewardNote} />;
      case 'economy': return <Economy {...props} />;
      case 'events': return <Events {...props} />;
      case 'moderation': return <Moderation {...props} />;
      case 'tts': return <Tts {...props} live={ttsLive} onNow={onReward} />;
      case 'recent': return <Recent view={props.view} />;
    }
  };

  return (
    <div className="d-app" ref={app}>
      {/* A thin bar across the top while something is being saved or a music action runs */}
      {(saving || music.busy) && <div className="d-busybar" aria-hidden="true" />}
      <aside className="d-side" aria-label="Dashboard">
        <ServerSwitcher guild={guild} lists={lists} />
        {!musicOnly && (
          <div className="d-search">
            <label htmlFor="d-search" className="sr-only">Search settings</label>
            <input id="d-search" className="d-input" type="search" placeholder="Search settings" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        )}
        <nav className="d-nav" aria-label="Sections">
          {nav.map((n) => (
            <button key={n.id} type="button" aria-current={section === n.id && !searching ? 'page' : undefined} onClick={() => go(n.id)}>
              <Icon d={n.icon} />{n.label}
              {n.id === 'music' && music.state?.playing && <span className="d-live" role="img" aria-label="playing" />}
            </button>
          ))}
        </nav>
        {!editable && !musicOnly && <p className="d-muted d-small d-side-note">Read-only for now: editing opens to every admin soon. Use <code className="cmd">/settings</code> in Discord.</p>}
        {musicOnly && <p className="d-muted d-small d-side-note">You can’t manage this server, so you get its music page.</p>}
      </aside>

      <div className="d-main" ref={main} tabIndex={-1}>
        {conflict && (
          <Banner kind="error">
            Someone changed these settings (here or with /settings) while you had this page open.{' '}
            {conflict.saved.length ? `Saved before that: ${conflict.saved.join(', ')}. ` : 'Nothing of yours was saved. '}
            <button type="button" className="d-btn small light" onClick={loadTheirs}>Load their changes</button>
          </Banner>
        )}
        {notice && <Banner kind={notice.kind}>{notice.text}</Banner>}

        <SearchContext.Provider value={searching ? query : ''}>
          {searching ? (
            <>
              <header className="d-head"><h1>Search: “{query.trim()}”</h1><p className="d-muted">Settings whose name matches, from every section.</p></header>
              {settingsSections.map((s) => (
                <div key={s} className="d-search-sec">
                  <h2 className="d-sec-title">{NAV.find((n) => n.id === s)!.label}</h2>
                  {render(s)}
                </div>
              ))}
            </>
          ) : (
            // Keyed by section: switching sections plays a short fade-in (globals.css, "Motion")
            <div key={section} className="d-sec-anim">
              <header className="d-head">
                <h1>{NAV.find((n) => n.id === section)!.label}</h1>
                <p className="d-muted">{HEAD[section]}</p>
              </header>
              {render(section)}
            </div>
          )}
        </SearchContext.Provider>
      </div>

      <div className="d-bottom" ref={bottom} style={edges ? { left: edges.left, width: edges.width } : undefined}>
        {editable && changed.length > 0 && !conflict && (
          <div className="d-savebar" role="region" aria-label="Unsaved changes">
            <span><b>Unsaved changes</b> · {changed.map((k) => DRAFT_LABELS[k]).join(', ')}</span>
            <span className="d-savebar-btns">
              <button type="button" className="d-plain-btn" disabled={saving} onClick={() => { if (view) setDraft(draftOf(view)); }}>Reset</button>
              <button type="button" className="d-btn save" disabled={saving} onClick={() => void save()}>{saving ? <><span className="spin" aria-hidden="true" />Saving…</> : 'Save changes'}</button>
            </span>
          </div>
        )}
        {(savedFlash || celebrate) && !changed.length && (
          <div className={`d-saved${celebrate ? ' party' : ''}`} role="status">
            <span className="d-saved-check" aria-hidden="true"><Glyph name="check" /></span>
            {celebrate ? <span><b>All set up!</b> Your server&apos;s ready to play.</span> : <span>Saved</span>}
          </div>
        )}
        {section !== 'music' && <MusicBar music={music} onOpen={() => go('music')} onLyrics={openLyrics} />}
      </div>
    </div>
  );
}

/** Every item on the setup checklist is done. */
const allSet = (v: SettingsView) => v.checklist.length > 0 && v.checklist.every((c) => c.state === 'ok');
