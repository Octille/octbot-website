'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { KaraokeView, MusicState, TrackView } from '@/server/botApi';
import { Banner, Card, clock, Row, Switch } from './controls';
import { FadeImg } from '../../FadeImg';
import { Marquee } from '../../Marquee';
import { Icon as Glyph } from '../../icons';
import { KaraokeScreen, useKaraokeScreen } from './karaoke';
import { LyricsPanel } from './lyrics';

/**
 * Music: polled every 3 s while something plays (10 s otherwise, never while the tab is hidden).
 * The progress bar ticks locally between polls. Actions go through our route to the bot, which
 * checks live that you're in its voice channel and posts the action in the music channel.
 */

export type MusicAction =
  | { type: 'pause' | 'back' | 'skip' | 'shuffle' | 'clear' | 'stop' | 'replay' | 'dedupe' }
  | { type: 'seek'; ms: number }
  | { type: 'loop'; mode: 'off' | 'track' | 'queue' }
  | { type: 'volume'; value: number }
  | { type: 'jump' | 'remove' | 'playnow'; position: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'add'; query: string; next?: boolean }
  | { type: 'requeue'; index: number };

export function useMusic(guildId: string, csrf: string, initial: MusicState | null) {
  const [state, setState] = useState<MusicState | null>(initial);
  const [received, setReceived] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'error' } | null>(null);
  const [busy, setBusy] = useState(false);
  const playing = !!state?.playing && !state.paused;

  const take = useCallback((s: MusicState) => {
    setState(s);
    setReceived(Date.now());
  }, []);

  const poll = useCallback(async () => {
    if (document.hidden) return;
    const res = await fetch(`/api/guilds/${guildId}/music`, { cache: 'no-store' }).catch(() => null);
    if (res?.ok) take(await res.json());
  }, [guildId, take]);

  useEffect(() => {
    const t = setInterval(poll, state?.playing ? 3000 : 10000);
    const vis = () => { if (!document.hidden) void poll(); };
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [poll, state?.playing]);

  // The local tick for the progress bar
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [playing]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const act = useCallback(async (action: MusicAction) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/guilds/${guildId}/music`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-csrf-token': csrf },
        body: JSON.stringify({ action }),
      });
      const body = (await res.json().catch(() => ({}))) as { line?: string; error?: string; state?: MusicState };
      if (body.state) take(body.state);
      const text = res.ok ? body.line ?? 'Done.' : body.error ?? 'That didn’t work. Try again.';
      setToast({ text, kind: res.ok ? 'ok' : 'error' });
      return { ok: res.ok, text };
    } catch {
      const text = 'Couldn’t reach the server. Check your connection.';
      setToast({ text, kind: 'error' });
      return { ok: false, text };
    } finally {
      setBusy(false);
    }
  }, [guildId, csrf, take]);

  const position = state?.now ? Math.min(state.now.durationMs ?? Infinity, state.positionMs + (playing ? Math.max(0, now - received) : 0)) : 0;
  /** The position at any moment, for the lyrics, which tick faster than the progress bar. Re-synced by every poll. */
  const positionAt = useCallback((t: number) => {
    if (!state?.now) return 0;
    return Math.min(state.now.durationMs ?? Infinity, state.positionMs + (playing ? Math.max(0, t - received) : 0));
  }, [state, playing, received]);
  return { state, position, positionAt, playing, act, busy, toast };
}

export type Music = ReturnType<typeof useMusic>;

export function Art({ track, size }: { track: TrackView | null; size: 'big' | 'small' }) {
  return track?.artworkUrl
    ? <FadeImg className={`d-art ${size}`} src={track.artworkUrl} alt="" referrerPolicy="no-referrer" />
    : <span className={`d-art ${size} none`} aria-hidden="true"><Glyph name="music" /></span>;
}

export function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

/** A voice channel's name the way Discord shows it: a speaker, not a #. */
export function VoiceChannel({ name }: { name: string }) {
  return (
    <span className="vc">
      <Glyph name="speaker" />
      <span className="sr-only">voice channel </span>{name}
    </span>
  );
}

export const ICONS = {
  back: 'M19 20 9 12l10-8zM5 19V5',
  play: 'M7 4v16l13-8z',
  pause: 'M8 4v16M16 4v16',
  skip: 'M5 4l10 8-10 8zM19 5v14',
  shuffle: 'M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  loop: 'M17 2l4 4-4 4M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 01-3 3H3',
  up: 'M12 19V5M5 12l7-7 7 7',
  down: 'M12 5v14M19 12l-7 7-7-7',
  x: 'M18 6 6 18M6 6l12 12',
  playnow: 'M5 3v18l15-9z',
  lyrics: 'M4 6h16M4 12h10M4 18h7M17 14v6a2 2 0 11-2-2h2',
  expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  totop: 'M5 4h14M12 20V9M6.5 14.5 12 9l5.5 5.5',
  replay: 'M3 12a9 9 0 109-9 9.5 9.5 0 00-6.6 2.7L3 8M3 3v5h5',
  dedupe: 'M8 8h11v11H8zM5 16V5h11',
  grip: 'M9 5h.01M9 12h.01M9 19h.01M15 5h.01M15 12h.01M15 19h.01',
  volume: 'M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 010 7M19 5a10 10 0 010 14',
  mute: 'M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-4.3-4.3',
  plus: 'M12 5v14M5 12h14',
};

/**
 * A slider that commits when you let go (one action per drag, not one per pixel). The part before
 * the thumb is filled; with `hover`, the value under the mouse shows above it (the seek bar's time).
 */
function CommitSlider({ value, max, label, disabled, onCommit, format, hover }: { value: number; max: number; label: string; disabled?: boolean; onCommit: (v: number) => void; format: (v: number) => string; hover?: boolean }) {
  const [drag, setDrag] = useState<number | null>(null);
  const [tip, setTip] = useState<{ x: number; v: number } | null>(null);
  const shown = drag ?? value;
  const top = Math.max(1, max);
  const commit = () => {
    if (drag !== null) onCommit(drag);
    setDrag(null);
  };
  const input = (
    <input
      type="range"
      className="d-range"
      min={0}
      max={top}
      value={Math.min(shown, max)}
      style={{ '--fill': `${(Math.min(shown, top) / top) * 100}%` } as React.CSSProperties}
      aria-label={label}
      aria-valuetext={format(shown)}
      disabled={disabled}
      onChange={(e) => setDrag(Number(e.target.value))}
      onPointerUp={commit}
      onKeyUp={commit}
      onBlur={commit}
      onPointerMove={hover ? (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        setTip({ x: f * r.width, v: Math.round(f * top) });
      } : undefined}
      onPointerLeave={hover ? () => setTip(null) : undefined}
    />
  );
  if (!hover) return input;
  return (
    <span className="d-range-wrap">
      {input}
      {tip && !disabled && <span className="d-range-tip mono" style={{ transform: `translateX(${tip.x}px) translateX(-50%)` }} aria-hidden="true">{format(tip.v)}</span>}
    </span>
  );
}

const LOOP_NEXT = { off: 'track', track: 'queue', queue: 'off' } as const;
const LOOP_LABEL = { off: 'Loop: off', track: 'Loop: this song', queue: 'Loop: whole queue' } as const;

/** Browsers show no tooltip on a disabled button, so the reason sits on a wrapper. */
function Why({ why, children }: { why?: string | null; children: React.ReactNode }) {
  return why ? <span className="d-why" title={why}>{children}</span> : <>{children}</>;
}

/** Starts the song again. Beside the main buttons (not in the row), so play stays in the middle. */
function Replay({ music }: { music: Music }) {
  const off = !music.state!.canControl || music.busy;
  return <button type="button" className="d-icon-btn d-replay" aria-label="Replay this song from the start" title="Replay" disabled={off} onClick={() => music.act({ type: 'replay' })}><Icon d={ICONS.replay} /></button>;
}

/** Shuffle and back, play in the middle, skip and loop (like Spotify); the small bar has back, play and skip. */
export function Controls({ music, big }: { music: Music; big?: boolean }) {
  const s = music.state!;
  const off = !s.canControl || music.busy;
  // Karaoke: the singer line decides what plays (pause, skip, seek and volume still work)
  const karaoke = !!s.karaoke;
  const notInKaraoke = karaoke && !off ? 'Not during karaoke' : null;
  return (
    <div className={`d-controls${big ? ' big' : ''}`}>
      {big && (
        <Why why={notInKaraoke ?? (!off && s.queueCount < 2 ? 'Add a few songs first' : null)}>
          <button type="button" className="d-icon-btn" aria-label="Shuffle the queue" disabled={off || karaoke || s.queueCount < 2} onClick={() => music.act({ type: 'shuffle' })}><Icon d={ICONS.shuffle} /></button>
        </Why>
      )}
      <Why why={notInKaraoke}>
        <button type="button" className="d-icon-btn" aria-label="Back" disabled={off || karaoke} onClick={() => music.act({ type: 'back' })}><Icon d={ICONS.back} /></button>
      </Why>
      <button type="button" className="d-icon-btn play" aria-label={s.paused ? 'Play' : 'Pause'} disabled={off} onClick={() => music.act({ type: 'pause' })}><Icon d={s.paused ? ICONS.play : ICONS.pause} /></button>
      <button type="button" className="d-icon-btn" aria-label={s.skipVotes ? `Skip (vote: ${s.skipVotes.votes} of ${s.skipVotes.needed})` : s.voteSkip ? 'Skip (or vote to skip)' : 'Skip'} title={s.skipVotes ? `${s.skipVotes.votes} of ${s.skipVotes.needed} votes to skip` : undefined} disabled={off} onClick={() => music.act({ type: 'skip' })}>
        <Icon d={ICONS.skip} />
        {s.skipVotes && <span className="d-vote-badge" aria-hidden="true">{s.skipVotes.votes}/{s.skipVotes.needed}</span>}
      </button>
      {big && (
        <button type="button" className={`d-icon-btn${s.loop !== 'off' ? ' on' : ''}`} aria-label={`${LOOP_LABEL[s.loop]}. Change`} title={karaoke ? 'Not during karaoke' : LOOP_LABEL[s.loop]} disabled={off || karaoke} onClick={() => music.act({ type: 'loop', mode: LOOP_NEXT[s.loop] })}>
          <Icon d={ICONS.loop} />{s.loop === 'track' && <span className="d-loop1" aria-hidden="true">1</span>}
          {s.loop !== 'off' && <span className="d-on-dot" aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}

/** The sticky bar on every section but Music. Clicking the song opens Music. */
export function MusicBar({ music, onOpen, onLyrics }: { music: Music; onOpen: () => void; onLyrics: () => void }) {
  const s = music.state;
  if (!s?.playing || !s.now) return null;
  const dur = s.now.durationMs;
  return (
    <div className="d-musicbar" role="region" aria-label="Now playing">
      <button type="button" className="d-musicbar-song" onClick={onOpen} aria-label={`Now playing: ${s.now.title} by ${s.now.author}. Open Music`}>
        <Art track={s.now} size="small" />
        <span className="d-musicbar-text"><b><Marquee>{s.now.title}</Marquee></b><small>{s.now.author}</small></span>
      </button>
      <Controls music={music} />
      <div className="d-musicbar-progress">
        <span className="mono">{clock(music.position)}</span>
        <span className="d-bar" aria-hidden="true"><span style={{ width: dur ? `${Math.min(100, (music.position / dur) * 100)}%` : '100%' }} /></span>
        <span className="mono">{clock(dur)}</span>
      </div>
      <button type="button" className="d-icon-btn d-musicbar-lyrics" aria-label="Lyrics" title="Lyrics" onClick={onLyrics}><Icon d={ICONS.lyrics} /></button>
      <span className="d-musicbar-meta">{s.queueCount} up next</span>
      <div className="d-musicbar-vol">
        <span className="d-small" aria-hidden="true">Vol {s.volume}%</span>
        <CommitSlider value={s.volume} max={100} label="Volume" disabled={!s.canControl || music.busy} onCommit={(v) => music.act({ type: 'volume', value: v })} format={(v) => `${v}%`} />
      </div>
    </div>
  );
}

/** Rendered on <body>: an animated section around it would otherwise pin it to the page instead of the screen. */
function Toast({ music }: { music: Music }) {
  if (!music.toast || typeof document === 'undefined') return null;
  return createPortal(<div className={`d-toast ${music.toast.kind}`} role="status"><span className="d-toast-ico" aria-hidden="true"><Glyph name={music.toast.kind === 'ok' ? 'check' : 'alert'} /></span>{music.toast.text}</div>, document.body);
}

function AddSong({ music, guildId, disabled }: { music: Music; guildId: string; disabled: boolean }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);
  /** Why the last add was refused (e.g. a YouTube link: the same message /play gives), until the text changes. */
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const seq = useRef(0);
  useEffect(() => {
    const text = q.trim();
    if (text.length < 2 || /^https?:\/\//i.test(text)) {
      setResults([]);
      setSearching(false);
      return;
    }
    const n = ++seq.current;
    setSearching(true);
    const t = setTimeout(async () => {
      const res = await fetch(`/api/guilds/${guildId}/music/search?q=${encodeURIComponent(text)}`, { cache: 'no-store' }).catch(() => null);
      if (n !== seq.current) return;
      setSearching(false);
      if (!res?.ok) return;
      setResults(((await res.json()) as { results: { label: string; value: string }[] }).results);
    }, 350);
    return () => clearTimeout(t);
  }, [q, guildId]);
  const add = async (query: string, next = false) => {
    const r = await music.act({ type: 'add', query, ...(next ? { next: true } : {}) });
    if (r.ok) {
      setQ('');
      setResults([]);
      setError(null);
    } else {
      setError(r.text);
    }
  };
  return (
    <div className="d-addbox">
      <form className="d-add" role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim()) void add(q.trim()); }}>
        <label htmlFor="d-add-q" className="sr-only">Add a song: name or link</label>
        <span className="d-add-icon" aria-hidden="true">{searching ? <span className="spin" /> : <Icon d={ICONS.search} />}</span>
        <input id="d-add-q" className="d-input" placeholder={disabled ? 'Join the voice channel to add songs' : 'Add a song: search or paste a link'} value={q} onChange={(e) => { setQ(e.target.value); setError(null); }} disabled={disabled} maxLength={300} aria-describedby={error ? 'd-add-err' : 'd-add-hint'} autoComplete="off" />
        <Why why={!disabled && !q.trim() ? 'Type a song first' : null}>
          <button type="submit" className="d-btn small" disabled={disabled || !q.trim() || music.busy}>{music.busy && q.trim() ? <span className="spin" aria-hidden="true" /> : null}Add</button>
        </Why>
        <button type="button" className="d-btn small ghost d-add-next" disabled={disabled || !q.trim() || music.busy} title="Play it after the current song" onClick={() => { if (q.trim()) void add(q.trim(), true); }}>Play next</button>
      </form>
      <p id="d-add-hint" className="sr-only">Spotify, SoundCloud, Apple Music and Bandcamp links work too.</p>
      {error && <p id="d-add-err" className="d-add-err" role="alert">{error}</p>}
      {results.length > 0 && (
        <ul className="d-results">
          {results.map((r) => (
            <li key={r.value}>
              <span>{r.label}</span>
              <span className="d-result-acts">
                <button type="button" className="d-q-act" aria-label={`Play ${r.label} next`} title="Play next" disabled={disabled || music.busy} onClick={() => void add(r.value, true)}><Icon d={ICONS.totop} /></button>
                <button type="button" className="d-q-act" aria-label={`Add ${r.label}`} title="Add to the queue" disabled={disabled || music.busy} onClick={() => void add(r.value)}><Icon d={ICONS.plus} /></button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** "22 min", "1 h 5 min". */
const minutes = (ms: number) => {
  const m = Math.round(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
};

function Thumb({ track }: { track: TrackView }) {
  return track.artworkUrl
    ? <FadeImg className="d-q-art" src={track.artworkUrl} alt="" width={40} height={40} loading="lazy" referrerPolicy="no-referrer" />
    : <span className="d-q-art none" aria-hidden="true"><Glyph name="music" /></span>;
}

/** Three bars that dance while music plays (still when paused, or with reduced motion). */
function Equalizer({ on }: { on: boolean }) {
  return <span className={`d-eq${on ? ' on' : ''}`} aria-hidden="true"><span /><span /><span /></span>;
}

/** Volume with a speaker button that mutes and brings the last volume back. */
function Volume({ music, off }: { music: Music; off: boolean }) {
  const s = music.state!;
  const last = useRef(s.volume || 80);
  useEffect(() => {
    if (s.volume > 0) last.current = s.volume;
  }, [s.volume]);
  const muted = s.volume === 0;
  return (
    <div className="d-vol">
      <button type="button" className="d-q-act" aria-label={muted ? `Unmute (back to ${last.current}%)` : 'Mute'} title={muted ? 'Unmute' : 'Mute'} disabled={off} onClick={() => music.act({ type: 'volume', value: muted ? last.current : 0 })}>
        <Icon d={muted ? ICONS.mute : ICONS.volume} />
      </button>
      <CommitSlider value={s.volume} max={100} label="Volume" disabled={off} onCommit={(v) => music.act({ type: 'volume', value: v })} format={(v) => `${v}%`} />
      <span className="d-vol-n mono" aria-hidden="true">{s.volume}</span>
    </div>
  );
}

/** Songs that played before, newest first: queue one again. */
function RecentList({ music, off }: { music: Music; off: boolean }) {
  const s = music.state!;
  if (!s.history.length) return <p className="d-q-empty">Songs you play show up here.</p>;
  return (
    <ol className="d-q">
      {s.history.map((t, i) => (
        <li key={`${i}-${t.title}`} className="d-q-row">
          <Thumb track={t} />
          <span className="d-q-text"><b>{t.title}</b><small>{t.author}{t.addedBy ? ` · added by ${t.addedBy}` : ''}</small></span>
          <span className="d-q-time mono">{clock(t.durationMs)}</span>
          {!off && s.now && (
            <span className="d-q-acts">
              <button type="button" className="d-q-act" aria-label={`Queue ${t.title} again`} title="Queue again" onClick={() => music.act({ type: 'requeue', index: i })}><Icon d={ICONS.plus} /></button>
            </span>
          )}
        </li>
      ))}
    </ol>
  );
}

/**
 * Up next, Spotify-style: drag a song by its handle to move it (mouse or touch), or focus the handle
 * and use the arrow keys. "Play now" and "Remove" sit quietly on the row and show on hover or focus
 * (always on touch screens). Nothing moves until the bot confirms; the next state redraws the list.
 */
/**
 * The queue past the first 100 (the poll lists those): loads 100 more when you scroll to the end of
 * the list (or press Show more), and reloads what's loaded when the queue changes.
 */
function useMoreQueue(guildId: string, s: MusicState) {
  const [tracks, setTracks] = useState<TrackView[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const fetchRange = useCallback(async (offset: number, count: number) => {
    const out: TrackView[] = [];
    for (let at = offset; at < offset + count; at += 100) {
      const res = await fetch(`/api/guilds/${guildId}/music/queue?offset=${at}&limit=${Math.min(100, offset + count - at)}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(String(res.status));
      const page = (await res.json()) as { tracks: TrackView[] };
      out.push(...page.tracks);
      if (page.tracks.length < 100) break;
    }
    return out;
  }, [guildId]);
  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const page = await fetchRange(s.queue.length + tracks.length, 100);
      setTracks((t) => [...t, ...page]);
    } catch {
      setFailed(true);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [fetchRange, s.queue.length, tracks.length]);
  // The queue changed (a song ended, someone moved or added songs): reload what was loaded, in place
  const signature = `${s.queueCount}|${s.queue[0]?.title ?? ''}|${s.queue.at(-1)?.title ?? ''}`;
  const loaded = tracks.length;
  useEffect(() => {
    if (!loaded || busy.current) return;
    busy.current = true;
    void fetchRange(s.queue.length, loaded).then(setTracks, () => setTracks([])).finally(() => { busy.current = false; });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);
  useEffect(() => { if (s.queueCount <= s.queue.length) setTracks([]); }, [s.queueCount, s.queue.length]);
  // Covers for these songs are fetched by the bot when they're first asked for: look again a few
  // seconds later (up to 3 times) while some are still missing, so they appear without a refresh
  const missingArt = tracks.some((t) => !t.artworkUrl);
  const artTries = useRef(0);
  useEffect(() => { artTries.current = 0; }, [signature]);
  useEffect(() => {
    if (!missingArt || !loaded || artTries.current >= 3) return;
    const t = setTimeout(() => {
      if (busy.current) return;
      artTries.current += 1;
      busy.current = true;
      void fetchRange(s.queue.length, loaded).then(setTracks, () => {}).finally(() => { busy.current = false; });
    }, 6000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [missingArt, loaded, tracks]);
  // Scrolling to the end of the list loads the next 100 on its own
  const sentinel = useCallback((el: HTMLDivElement | null) => {
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((e) => { if (e[0]?.isIntersecting) void load(); }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, [load]);
  return { tracks, loading, failed, load, sentinel };
}

function QueueList({ music, off, guildId }: { music: Music; off: boolean; guildId: string }) {
  const s = music.state!;
  const more = useMoreQueue(guildId, s);
  // The first 100 come with every poll; the rest load as you scroll to them
  const items = more.tracks.length ? [...s.queue, ...more.tracks] : s.queue;
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const grips = useRef<(HTMLButtonElement | null)[]>([]);
  // A song keeps its key while it moves (the same song twice gets #2, #3), so the rows can glide
  const seen = new Map<string, number>();
  const keys = items.map((t) => {
    const k = `${t.title}\n${t.author}\n${t.durationMs}`;
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return `${k}#${n}`;
  });
  const lastTops = useRef(new Map<string, number>());
  // FLIP: after a move, each row that changed place slides from where it was (transform only)
  useLayoutEffect(() => {
    const tops = new Map<string, number>();
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    keys.forEach((k, i) => {
      const el = rows.current[i];
      if (!el) return;
      // Position in the list, not on screen: scrolling the page or the pane isn't a move
      const top = el.offsetTop;
      tops.set(k, top);
      const before = lastTops.current.get(k);
      if (!still && before !== undefined && Math.abs(before - top) > 2) {
        el.animate([{ translate: `0 ${before - top}px` }, { translate: '0 0' }], { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
      }
    });
    lastTops.current = tops;
  });
  const [drag, setDrag] = useState<{ from: number; to: number } | null>(null);
  /** After a keyboard move, focus follows the song to its new place. */
  const focusAfter = useRef<number | null>(null);
  useEffect(() => {
    if (focusAfter.current === null) return;
    grips.current[focusAfter.current]?.focus();
    focusAfter.current = null;
  }, [items]);

  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= s.queueCount) return;
    void music.act({ type: 'move', from: from + 1, to: to + 1 });
  };
  /** Where the dragged song would land: how many other rows sit above the pointer. */
  const slotAt = (from: number, y: number) => {
    let to = 0;
    rows.current.forEach((r, i) => {
      if (!r || i === from) return;
      const b = r.getBoundingClientRect();
      if (b.top + b.height / 2 < y) to++;
    });
    return to;
  };
  /** The box the queue scrolls in: the panel's own pane on wide screens, otherwise the page. */
  const scroller = (): HTMLElement | null => {
    const pane = rows.current.find(Boolean)?.closest<HTMLElement>('#d-qpane') ?? null;
    return pane && pane.scrollHeight > pane.clientHeight + 1 && getComputedStyle(pane).overflowY !== 'visible' ? pane : null;
  };
  /** Sends a song to the top and brings the top of the list into view so you can see it land. */
  const toTop = (i: number) => {
    move(i, 0);
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const box = scroller();
    if (box) box.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    else rows.current[0]?.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  };

  // While dragging near the top or bottom edge, the list scrolls by itself (faster the closer you
  // get), so a song can be taken from the bottom of a long queue to the top in one drag
  const pointerY = useRef(0);
  const dragRef = useRef(drag);
  dragRef.current = drag;
  useEffect(() => {
    if (!drag) return;
    let frame = 0;
    const EDGE = 70;
    const tick = () => {
      const d = dragRef.current;
      if (!d) return;
      const box = scroller();
      const top = box ? box.getBoundingClientRect().top : 84; // below the sticky header
      const bottom = box ? box.getBoundingClientRect().bottom : window.innerHeight;
      const y = pointerY.current;
      const speed = y < top + EDGE ? -Math.ceil(((top + EDGE - y) / EDGE) * 16) : y > bottom - EDGE ? Math.ceil(((y - (bottom - EDGE)) / EDGE) * 16) : 0;
      if (speed) {
        if (box) box.scrollTop += speed;
        else window.scrollBy(0, speed);
        const to = slotAt(d.from, y);
        if (to !== d.to) setDrag({ ...d, to });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!drag]);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>, i: number) => {
    if (off || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerY.current = e.clientY;
    setDrag({ from: i, to: i });
  };
  const onPointerMove = (e: React.PointerEvent) => {
    pointerY.current = e.clientY;
    if (drag) setDrag({ ...drag, to: slotAt(drag.from, e.clientY) });
  };
  const onPointerUp = () => {
    if (drag) move(drag.from, drag.to);
    setDrag(null);
  };
  // Arrow keys move a song one place; Home and End send it to the top or bottom
  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const last = items.length - 1;
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? last : null;
    if (to === null) return;
    e.preventDefault();
    if (to < 0 || to > last || to === i) return;
    focusAfter.current = to;
    if (to === 0 && i > 0) toTop(i);
    else move(i, to);
  };

  // While dragging, a line shows where the song will go
  const lineBefore = (i: number) => {
    if (!drag || drag.to === drag.from) return false;
    const others = items.map((_, k) => k).filter((k) => k !== drag.from);
    return others[drag.to] === i;
  };
  const lineAtEnd = !!drag && drag.to !== drag.from && drag.to >= items.length - 1;

  return (
    <>
      <p id="d-q-help" className="sr-only">To move a song, focus its handle and press the up or down arrow. Home sends it to the top, End to the bottom.</p>
      <ol className={`d-q${drag ? ' dragging' : ''}`}>
        {items.map((t, i) => (
          <li
            key={keys[i]}
            ref={(el) => { rows.current[i] = el; }}
            className={`d-q-row${drag?.from === i ? ' lifted' : ''}${lineBefore(i) ? ' line-before' : ''}${lineAtEnd && i === items.length - 1 ? ' line-after' : ''}`}
          >
            {!off && (
              <button
                type="button"
                ref={(el) => { grips.current[i] = el; }}
                className="d-q-grip"
                aria-label={`Move ${t.title}, now #${i + 1}`}
                aria-describedby="d-q-help"
                title="Drag to move"
                onPointerDown={(e) => onPointerDown(e, i)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(e) => onKeyDown(e, i)}
              >
                <Icon d={ICONS.grip} />
              </button>
            )}
            <span className="d-q-num mono" aria-hidden="true">{i + 1}</span>
            <Thumb track={t} />
            <span className="d-q-text"><b>{t.title}</b><small>{t.author}{t.addedBy ? ` · added by ${t.addedBy}` : ''}</small></span>
            <span className="d-q-time mono">{clock(t.durationMs)}</span>
            {!off && (
              <span className="d-q-acts">
                {i > 0 && <button type="button" className="d-q-act" aria-label={`Move ${t.title} to the top`} title="Move to top (plays next)" onClick={() => toTop(i)}><Icon d={ICONS.totop} /></button>}
                <button type="button" className="d-q-act" aria-label={`Play ${t.title} now`} title="Play now (the songs above it stay queued)" onClick={() => music.act({ type: 'playnow', position: i + 1 })}><Icon d={ICONS.playnow} /></button>
                <button type="button" className="d-q-act" aria-label={`Remove ${t.title}`} title="Remove" onClick={() => music.act({ type: 'remove', position: i + 1 })}><Icon d={ICONS.x} /></button>
              </span>
            )}
          </li>
        ))}
      </ol>
      {s.queueCount > items.length && (
        <div className="d-q-more" ref={more.sentinel}>
          <button type="button" className="d-btn small ghost" disabled={more.loading} onClick={more.load}>
            {more.loading ? <><span className="spin" aria-hidden="true" />Loading…</> : more.failed ? 'Couldn’t load more. Try again' : `Show ${Math.min(100, s.queueCount - items.length)} more`}
          </button>
          <span className="d-muted d-small">{s.queueCount - items.length} more in the queue</span>
        </div>
      )}
    </>
  );
}

/** Shimmering outlines of the page while the first state loads. */
function MusicSkeleton() {
  return (
    <div className="d-music" aria-busy="true" aria-label="Loading the music">
      <div className="d-music-grid">
        <div className="d-hero d-skel-hero">
          <div className="d-hero-in">
            <span className="skel" style={{ width: 200, height: 200, borderRadius: 18 }} />
            <div className="d-hero-main" style={{ display: 'grid', gap: 10 }}>
              <span className="skel" style={{ width: '40%', height: 14 }} />
              <span className="skel" style={{ width: '75%', height: 30 }} />
              <span className="skel" style={{ width: '50%', height: 16 }} />
            </div>
          </div>
          <span className="skel" style={{ display: 'block', height: 6, marginTop: 28 }} />
        </div>
        <div className="d-card d-qpanel" style={{ display: 'grid', gap: 12 }}>
          <span className="skel" style={{ height: 40, borderRadius: 14 }} />
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="skel" style={{ width: 40, height: 40, borderRadius: 8 }} />
              <span style={{ flex: 1, display: 'grid', gap: 6 }}><span className="skel" style={{ width: '70%', height: 12 }} /><span className="skel" style={{ width: '45%', height: 10 }} /></span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** The queue panel: Up next and Recently played as tabs, with "Add a song" on top. */
function QueuePanel({ music, guildId, off: notInChannel }: { music: Music; guildId: string; off: boolean }) {
  const s = music.state!;
  // During karaoke the singer line decides what plays: the queue is read-only here
  const off = notInChannel || !!s.karaoke;
  const [tab, setTab] = useState<'next' | 'recent'>('next');
  const [clearing, setClearing] = useState(false);
  // "Remove duplicates" only when there are some: the bot's count over the whole queue, or (older bots)
  // repeats among the listed songs and the one playing, as the bot counts them
  const seenSongs = new Set<string>(s.now ? [`${s.now.title.toLowerCase()}\n${s.now.author.toLowerCase()}`] : []);
  const hasDupes = typeof s.duplicates === 'number' ? s.duplicates > 0 : s.queue.some((t) => {
    const k = `${t.title.toLowerCase()}\n${t.author.toLowerCase()}`;
    if (seenSongs.has(k)) return true;
    seenSongs.add(k);
    return false;
  });
  const tabs = [
    { id: 'next' as const, label: 'Up next', n: s.queueCount },
    { id: 'recent' as const, label: 'Recently played', n: s.history.length },
  ];
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const next = tab === 'next' ? 'recent' : 'next';
    setTab(next);
    document.getElementById(`d-qtab-${next}`)?.focus();
  };
  return (
    <section className="d-card d-qpanel" aria-label="Queue">
      <div className="d-qtabs" role="tablist" aria-label="Queue" data-tab={tab}>
        {tabs.map((t) => (
          <button key={t.id} id={`d-qtab-${t.id}`} type="button" role="tab" aria-selected={tab === t.id} aria-controls="d-qpane" tabIndex={tab === t.id ? 0 : -1} onClick={() => setTab(t.id)} onKeyDown={onKeyDown}>
            {t.label}{t.n > 0 && <span className="d-qtab-n">{t.n}</span>}
          </button>
        ))}
      </div>
      <div id="d-qpane" role="tabpanel" aria-labelledby={`d-qtab-${tab}`}>
        {tab === 'next' ? (
          <>
            {s.now && !s.karaoke && <AddSong music={music} guildId={guildId} disabled={!s.canControl} />}
            {s.queueCount > 0 && (
              <div className={`d-qsum${clearing ? ' confirming' : ''}`}>
                {/* Asking to clear: the question takes the whole row (the panel is narrow) */}
                {clearing ? (
                  <span className="d-qsum-confirm" role="group" aria-label="Clear the whole queue?">
                    <span>Clear all {s.queueCount} {s.queueCount === 1 ? 'song' : 'songs'}?</span>
                    <span className="d-qsum-acts">
                      <button type="button" className="d-btn small danger" onClick={() => { setClearing(false); void music.act({ type: 'clear' }); }}>Clear</button>
                      <button type="button" className="d-btn small ghost" autoFocus onClick={() => setClearing(false)}>Cancel</button>
                    </span>
                  </span>
                ) : <span className="d-qsum-text">{s.queueCount} {s.queueCount === 1 ? 'song' : 'songs'} · {minutes(s.queueMs)}{s.queueCount >= s.maxQueue ? ' · queue full' : ''}</span>}
                {clearing
                  ? null
                  : !off && (
                    <span className="d-qsum-acts">
                      {hasDupes && <button type="button" className="d-link" title="Remove songs that are in the queue more than once" onClick={() => music.act({ type: 'dedupe' })}>Remove duplicates</button>}
                      <button type="button" className="d-link" onClick={() => setClearing(true)}>Clear</button>
                    </span>
                  )}
              </div>
            )}
            {s.queueCount === 0
              ? <p className="d-q-empty">{!s.now ? 'The queue is empty.' : s.autoplay ? 'Nothing up next. Autoplay is on, so OctBot keeps going with songs by the same artist.' : 'Nothing up next. Add a song above, or OctBot leaves 3 minutes after this one.'}</p>
              : <QueueList music={music} off={off} guildId={guildId} />}
          </>
        ) : <RecentList music={music} off={off} />}
      </div>
    </section>
  );
}

/** Karaoke is on: who's singing, who's next, and why the queue is read-only. */
function KaraokeBanner({ k, onBig }: { k: KaraokeView; onBig: () => void }) {
  const now = k.phase === 'singing' && k.singer ? <><b>{k.singer}</b> is singing{k.song ? <> {k.song.title}</> : null}.</> : k.phase === 'voting' && k.singer ? <>Voting on <b>{k.singer}</b>&apos;s song.</> : <>Waiting for the first singer.</>;
  return (
    <div className="d-karaoke" role="status">
      <span className="d-karaoke-mic" aria-hidden="true"><Glyph name="mic" /></span>
      <div>
        <p className="d-karaoke-now">Karaoke · {now}</p>
        <p className="d-karaoke-sub">
          {k.next.length ? <>Next: {k.next.map((n) => n.name).join(', ')}{k.lineCount > k.next.length ? ` and ${k.lineCount - k.next.length} more` : ''}. </> : null}
          Singers sign up with <b>Sign up</b> on the karaoke panel in Discord, so the queue can&apos;t be changed here.
        </p>
      </div>
      <button type="button" className="d-btn small d-karaoke-big" onClick={onBig}><Icon d={ICONS.expand} />Big screen</button>
    </div>
  );
}

type Toggle = { value: boolean; onChange: (v: boolean) => void; disabled: boolean };

/** The Music section. `settings`: the music settings, saved with the others (admins only; null hides them). */
export function MusicPage({ music, guildId, settings }: { music: Music; guildId: string; settings: { voiceStatus: Toggle; autoplay: Toggle; voteSkip: Toggle } | null }) {
  const s = music.state;
  const [stopping, setStopping] = useState(false);
  // The karaoke big screen: #karaoke opens it (the karaoke panel links there); closing goes back to #music
  const [bigOpen, setBigOpen] = useState(false);
  useKaraokeScreen(s?.karaoke, bigOpen, setBigOpen);
  const openBig = useCallback(() => {
    history.replaceState(null, '', '#karaoke');
    setBigOpen(true);
  }, []);
  const closeBig = useCallback(() => {
    history.replaceState(null, '', '#music');
    setBigOpen(false);
  }, []);
  // Karaoke ended while it was open (or #karaoke without karaoke): back to the music page
  useEffect(() => {
    if (s && !s.karaoke && window.location.hash === '#karaoke') history.replaceState(null, '', '#music');
  }, [s]);
  if (!s) return <MusicSkeleton />;
  const off = !s.canControl || music.busy;
  const dur = s.now?.durationMs ?? null;
  const note = s.controlNote && (s.controlNote.startsWith('Join a voice channel')
    ? 'Join OctBot’s voice channel in Discord to control the music. You can still watch along here.'
    : s.controlNote.includes('Join that channel') && s.channel
      ? <>{s.controlNote.split('Join that channel')[0]}Join <VoiceChannel name={s.channel.name} />{s.controlNote.split('Join that channel')[1]}</>
      : s.controlNote);
  return (
    <div className="d-music">
      <Toast music={music} />
      {!s.available && <Banner kind="warn">Music is unavailable right now. Try again in a minute.</Banner>}
      {s.ttsMode && <Banner kind="info">OctBot is in TTS mode in this server. Start music with <code className="cmd">/play</code> in Discord.</Banner>}
      {note && <Banner kind="info"><span>{note}</span></Banner>}
      {s.karaoke && <KaraokeBanner k={s.karaoke} onBig={openBig} />}
      {bigOpen && s.karaoke && <KaraokeScreen music={music} guildId={guildId} onClose={closeBig} />}

      <div className="d-music-grid">
        <div className="d-music-stage">
          {s.now ? (
            <section className="d-hero" aria-label="Now playing">
              <div className="d-hero-bg" aria-hidden="true">{s.now.artworkUrl && <img key={s.now.artworkUrl} src={s.now.artworkUrl} alt="" referrerPolicy="no-referrer" />}</div>
              <div className="d-hero-in">
                <Art key={`${s.now.title}|${s.now.artworkUrl}`} track={s.now} size="big" />
                <div className="d-hero-main">
                  <p className="d-hero-kicker"><Equalizer on={music.playing} /><span>{s.paused ? 'Paused' : 'Now playing'}{s.channel ? <> in <b><VoiceChannel name={s.channel.name} /></b></> : null}</span></p>
                  <h2 className="d-hero-title" key={s.now.title}>{s.now.title}</h2>
                  <p className="d-hero-artist">{s.now.author}{s.now.addedBy ? <span> · added by {s.now.addedBy}</span> : null}</p>
                </div>
              </div>
              <div className="d-hero-seek">
                {dur !== null
                  ? <CommitSlider value={Math.floor(music.position / 1000)} max={Math.floor(dur / 1000)} label="Position in the song" disabled={off} onCommit={(v) => music.act({ type: 'seek', ms: v * 1000 })} format={(v) => clock(v * 1000)} hover />
                  : <span className="d-bar" aria-hidden="true"><span style={{ width: '100%' }} /></span>}
                <div className="d-hero-times mono"><span>{clock(music.position)}</span><span>{clock(dur)}</span></div>
              </div>
              <div className="d-hero-row">
                <Replay music={music} />
                <Controls music={music} big />
                <Volume music={music} off={off} />
              </div>
            </section>
          ) : (
            <section className="d-hero empty" aria-label="Now playing">
              <div className="d-hero-in">
                <span className="d-art big none" aria-hidden="true"><Glyph name="music" /></span>
                <div className="d-hero-main">
                  <p className="d-hero-kicker">Nothing playing</p>
                  <h2 className="d-hero-title">Start the music in Discord</h2>
                  <p className="d-hero-artist">Use <code className="cmd">/play</code> in a voice channel. Then you can control it here, see the lyrics and manage the queue.</p>
                </div>
              </div>
            </section>
          )}
          {s.now && <LyricsPanel music={music} guildId={guildId} />}
        </div>
        <QueuePanel music={music} guildId={guildId} off={off} />
      </div>

      <Card title="Player settings">
        {settings && (
          <>
            <Row label="Autoplay" desc="When the queue runs out, keep the music going with songs by the same artist.">
              <Switch checked={settings.autoplay.value} onChange={settings.autoplay.onChange} label="Autoplay" disabled={settings.autoplay.disabled} />
            </Row>
            <Row label="Vote skip" desc="With 3 or more people listening, skipping needs votes from half of them. Whoever added the song and members with Manage Channels still skip at once.">
              <Switch checked={settings.voteSkip.value} onChange={settings.voteSkip.onChange} label="Vote skip" disabled={settings.voteSkip.disabled} />
            </Row>
            <Row label="Song in the voice channel status" desc="Shown under the channel name while playing.">
              <Switch checked={settings.voiceStatus.value} onChange={settings.voiceStatus.onChange} label="Song in the voice channel status" disabled={settings.voiceStatus.disabled} />
            </Row>
          </>
        )}
        <Row label="Stop & leave the channel" desc="Same rule as /leave: whoever started the music, someone alone with OctBot, or a member with Manage Channels.">
          {stopping
            ? <span className="d-inline-confirm" role="group" aria-label="Stop the music and make OctBot leave?"><span>Stop and leave?</span><button type="button" className="d-btn small danger" onClick={() => { setStopping(false); void music.act({ type: 'stop' }); }}>Stop & leave</button><button type="button" className="d-btn small ghost" autoFocus onClick={() => setStopping(false)}>Cancel</button></span>
            : <button type="button" className="d-btn danger" disabled={!s.canStop || music.busy} onClick={() => setStopping(true)}>Stop & leave</button>}
        </Row>
      </Card>
    </div>
  );
}
