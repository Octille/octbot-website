'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { MusicState, TrackView } from '@/server/botApi';
import { Banner, Card, clock, Row, Switch } from './controls';
import { LyricsPanel } from './lyrics';

/**
 * Music: polled every 3 s while something plays (10 s otherwise, never while the tab is hidden).
 * The progress bar ticks locally between polls. Actions go through our route to the bot, which
 * checks live that you're in its voice channel and posts the action in the music channel.
 */

export type MusicAction =
  | { type: 'pause' | 'back' | 'skip' | 'shuffle' | 'clear' | 'stop' }
  | { type: 'seek'; ms: number }
  | { type: 'loop'; mode: 'off' | 'track' | 'queue' }
  | { type: 'volume'; value: number }
  | { type: 'jump' | 'remove'; position: number }
  | { type: 'move'; from: number; to: number }
  | { type: 'add'; query: string }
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
    ? <img className={`d-art ${size}`} src={track.artworkUrl} alt="" referrerPolicy="no-referrer" />
    : <span className={`d-art ${size} none`} aria-hidden="true">♪</span>;
}

export function Icon({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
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
  plus: 'M12 5v14M5 12h14',
};

/** A slider that commits when you let go (one action per drag, not one per pixel). */
function CommitSlider({ value, max, label, disabled, onCommit, format }: { value: number; max: number; label: string; disabled?: boolean; onCommit: (v: number) => void; format: (v: number) => string }) {
  const [drag, setDrag] = useState<number | null>(null);
  const shown = drag ?? value;
  const commit = () => {
    if (drag !== null) onCommit(drag);
    setDrag(null);
  };
  return (
    <input
      type="range"
      className="d-range"
      min={0}
      max={Math.max(1, max)}
      value={Math.min(shown, max)}
      aria-label={label}
      aria-valuetext={format(shown)}
      disabled={disabled}
      onChange={(e) => setDrag(Number(e.target.value))}
      onPointerUp={commit}
      onKeyUp={commit}
      onBlur={commit}
    />
  );
}

const LOOP_NEXT = { off: 'track', track: 'queue', queue: 'off' } as const;
const LOOP_LABEL = { off: 'Loop: off', track: 'Loop: this song', queue: 'Loop: whole queue' } as const;

/** Browsers show no tooltip on a disabled button, so the reason sits on a wrapper. */
function Why({ why, children }: { why?: string | null; children: React.ReactNode }) {
  return why ? <span className="d-why" title={why}>{children}</span> : <>{children}</>;
}

export function Controls({ music, big }: { music: Music; big?: boolean }) {
  const s = music.state!;
  const off = !s.canControl || music.busy;
  return (
    <div className={`d-controls${big ? ' big' : ''}`}>
      {big && (
        <Why why={!off && s.queueCount < 2 ? 'Add a few songs first' : null}>
          <button type="button" className="d-icon-btn" aria-label="Shuffle the queue" disabled={off || s.queueCount < 2} onClick={() => music.act({ type: 'shuffle' })}><Icon d={ICONS.shuffle} /></button>
        </Why>
      )}
      <button type="button" className="d-icon-btn" aria-label="Back" disabled={off} onClick={() => music.act({ type: 'back' })}><Icon d={ICONS.back} /></button>
      <button type="button" className="d-icon-btn play" aria-label={s.paused ? 'Play' : 'Pause'} disabled={off} onClick={() => music.act({ type: 'pause' })}><Icon d={s.paused ? ICONS.play : ICONS.pause} /></button>
      <button type="button" className="d-icon-btn" aria-label="Skip" disabled={off} onClick={() => music.act({ type: 'skip' })}><Icon d={ICONS.skip} /></button>
      {big && (
        <button type="button" className={`d-icon-btn${s.loop !== 'off' ? ' on' : ''}`} aria-label={`${LOOP_LABEL[s.loop]}. Change`} title={LOOP_LABEL[s.loop]} disabled={off} onClick={() => music.act({ type: 'loop', mode: LOOP_NEXT[s.loop] })}>
          <Icon d={ICONS.loop} />{s.loop === 'track' && <span className="d-loop1" aria-hidden="true">1</span>}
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
        <span className="d-musicbar-text"><b>{s.now.title}</b><small>{s.now.author}</small></span>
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

function Toast({ music }: { music: Music }) {
  if (!music.toast) return null;
  return <div className={`d-toast ${music.toast.kind}`} role="status">{music.toast.text}</div>;
}

function AddSong({ music, guildId, disabled }: { music: Music; guildId: string; disabled: boolean }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState<{ label: string; value: string }[]>([]);
  /** Why the last add was refused (e.g. a YouTube link: the same message /play gives), until the text changes. */
  const [error, setError] = useState<string | null>(null);
  const seq = useRef(0);
  useEffect(() => {
    const text = q.trim();
    if (text.length < 2 || /^https?:\/\//i.test(text)) {
      setResults([]);
      return;
    }
    const n = ++seq.current;
    const t = setTimeout(async () => {
      const res = await fetch(`/api/guilds/${guildId}/music/search?q=${encodeURIComponent(text)}`, { cache: 'no-store' }).catch(() => null);
      if (n !== seq.current || !res?.ok) return;
      setResults(((await res.json()) as { results: { label: string; value: string }[] }).results);
    }, 350);
    return () => clearTimeout(t);
  }, [q, guildId]);
  const add = async (query: string) => {
    const r = await music.act({ type: 'add', query });
    if (r.ok) {
      setQ('');
      setResults([]);
      setError(null);
    } else {
      setError(r.text);
    }
  };
  return (
    <Card title="Add a song">
      <form className="d-add" onSubmit={(e) => { e.preventDefault(); if (q.trim()) void add(q.trim()); }}>
        <label htmlFor="d-add-q" className="sr-only">Song name or link</label>
        <input id="d-add-q" className="d-input" placeholder="Search, or paste a Spotify, SoundCloud, Apple Music or Bandcamp link" value={q} onChange={(e) => { setQ(e.target.value); setError(null); }} disabled={disabled} maxLength={300} aria-describedby={error ? 'd-add-err' : undefined} />
        <Why why={!disabled && !q.trim() ? 'Type a song first' : null}>
          <button type="submit" className="d-btn" disabled={disabled || !q.trim() || music.busy}>Add</button>
        </Why>
      </form>
      {error && <p id="d-add-err" className="d-add-err" role="alert">{error}</p>}
      {results.length > 0 && (
        <ul className="d-results">
          {results.map((r) => (
            <li key={r.value}>
              <span>{r.label}</span>
              <button type="button" className="d-btn small" disabled={disabled || music.busy} onClick={() => void add(r.value)}>+ Add</button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** The Music section. `voiceStatus`: the "song in voice status" setting (admins only; null hides it). */
export function MusicPage({ music, guildId, voiceStatus }: { music: Music; guildId: string; voiceStatus: { value: boolean; onChange: (v: boolean) => void; disabled: boolean } | null }) {
  const s = music.state;
  const [clearing, setClearing] = useState(false);
  const [stopping, setStopping] = useState(false);
  if (!s) return <Banner kind="info">Loading the music…</Banner>;
  const off = !s.canControl || music.busy;
  const dur = s.now?.durationMs ?? null;
  return (
    <div className="d-stack">
      <Toast music={music} />
      {!s.available && <Banner kind="warn">Music is unavailable right now. Try again in a minute.</Banner>}
      {s.ttsMode && <Banner kind="info">OctBot is in TTS mode in this server. Start music with <code className="cmd">/play</code> in Discord.</Banner>}
      {s.controlNote && <Banner kind="warn">{s.controlNote.startsWith('Join a voice channel') ? 'Join OctBot’s voice channel in Discord to control the music.' : s.controlNote.replace('Join that channel', `Join ${s.channel ? `#${s.channel.name}` : 'that channel'}`)}</Banner>}

      {s.now ? (
        <section className="d-card d-np">
          <Art track={s.now} size="big" />
          <div className="d-np-main">
            <p className="d-kicker mono">{s.paused ? 'PAUSED' : 'NOW PLAYING'}{s.channel ? ` · ${s.channel.name.toUpperCase()}` : ''}</p>
            <h2 className="d-np-title">{s.now.title}</h2>
            <p className="d-muted">{s.now.author}{s.now.addedBy ? ` · added by ${s.now.addedBy}` : ''}</p>
            <div className="d-seek">
              <span className="mono">{clock(music.position)}</span>
              {dur !== null
                ? <CommitSlider value={Math.floor(music.position / 1000)} max={Math.floor(dur / 1000)} label="Position in the song" disabled={off} onCommit={(v) => music.act({ type: 'seek', ms: v * 1000 })} format={(v) => clock(v * 1000)} />
                : <span className="d-bar" aria-hidden="true"><span style={{ width: '100%' }} /></span>}
              <span className="mono">{clock(dur)}</span>
            </div>
            <div className="d-np-row">
              <Controls music={music} big />
              <div className="d-vol">
                <span className="d-muted d-small">Volume {s.volume}%</span>
                <CommitSlider value={s.volume} max={100} label="Volume" disabled={off} onCommit={(v) => music.act({ type: 'volume', value: v })} format={(v) => `${v}%`} />
              </div>
            </div>
          </div>
        </section>
      ) : (
        <Card title="Nothing playing">
          <p className="d-muted">Start the music with <code className="cmd">/play</code> in Discord. Then you can control it here.</p>
        </Card>
      )}

      {s.now && <LyricsPanel music={music} guildId={guildId} />}

      {s.now && <AddSong music={music} guildId={guildId} disabled={!s.canControl} />}

      {s.now && (
        <Card title={s.queueCount ? `Up next · ${s.queueCount} of ${s.maxQueue} · ${clock(s.queueMs)}` : 'Up next'} extra={s.queueCount > 0 && (
          clearing
            ? <span className="d-inline-confirm" role="group" aria-label="Clear the whole queue?"><span>Clear the whole queue?</span><button type="button" className="d-btn small danger" onClick={() => { setClearing(false); void music.act({ type: 'clear' }); }}>Clear</button><button type="button" className="d-btn small ghost" autoFocus onClick={() => setClearing(false)}>Cancel</button></span>
            : <button type="button" className="d-link" disabled={off} onClick={() => setClearing(true)}>Clear queue</button>
        )}>
          {s.queueCount === 0 ? <p className="d-muted">Nothing up next. OctBot leaves 3 minutes after the last song.</p> : (
            <div className="d-table-scroll">
              <table className="d-queue">
                <thead><tr><th scope="col">#</th><th scope="col">Title</th><th scope="col">Added by</th><th scope="col">Time</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
                <tbody>
                  {s.queue.map((t, i) => (
                    <tr key={`${i}-${t.title}`}>
                      <td className="mono">{i + 1}</td>
                      <td><b>{t.title}</b><small>{t.author}</small></td>
                      <td>{t.addedBy ?? ''}</td>
                      <td className="mono">{clock(t.durationMs)}</td>
                      <td className="d-q-actions">
                        <button type="button" className="d-icon-btn sm" aria-label={`Play ${t.title} now`} disabled={off} onClick={() => music.act({ type: 'jump', position: i + 1 })}><Icon d={ICONS.playnow} /></button>
                        <button type="button" className="d-icon-btn sm" aria-label={`Move ${t.title} up`} disabled={off || i === 0} onClick={() => music.act({ type: 'move', from: i + 1, to: i })}><Icon d={ICONS.up} /></button>
                        <button type="button" className="d-icon-btn sm" aria-label={`Move ${t.title} down`} disabled={off || i + 1 >= s.queueCount} onClick={() => music.act({ type: 'move', from: i + 1, to: i + 2 })}><Icon d={ICONS.down} /></button>
                        <button type="button" className="d-icon-btn sm" aria-label={`Remove ${t.title}`} disabled={off} onClick={() => music.act({ type: 'remove', position: i + 1 })}><Icon d={ICONS.x} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {s.queueCount > s.queue.length && <p className="d-muted d-small">…and {s.queueCount - s.queue.length} more.</p>}
            </div>
          )}
        </Card>
      )}

      {s.history.length > 0 && (
        <Card title="Recently played">
          <ul className="d-list">
            {s.history.map((t, i) => (
              <li key={`${i}-${t.title}`}>
                <span><b>{t.title}</b> <small className="d-muted">{t.author}</small></span>
                <button type="button" className="d-btn small ghost" disabled={off || !s.now} onClick={() => music.act({ type: 'requeue', index: i })}>Queue again</button>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Player settings">
        {voiceStatus && (
          <Row label="Song in the voice channel status" desc="Shown under the channel name while playing. Saved with the other settings.">
            <Switch checked={voiceStatus.value} onChange={voiceStatus.onChange} label="Song in the voice channel status" disabled={voiceStatus.disabled} />
          </Row>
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
