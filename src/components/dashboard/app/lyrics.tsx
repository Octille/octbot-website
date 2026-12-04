'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { MusicLyrics, TrackView } from '@/server/botApi';
import { clock } from './controls';
import { Icon as Glyph } from '../../icons';
import { Art, Controls, Icon, ICONS, type Music } from './music';

/**
 * Live lyrics on the Music page (from LRCLIB, through the bot). Fetched once per song, kept only in
 * memory. Synced lyrics follow the page's own clock for the song (re-synced by every poll, so seeks,
 * skips and pauses catch up); clicking a line seeks there when you can control the music.
 */

export type Got = { key: string } & ({ kind: 'loading' } | { kind: 'off' } | { kind: 'error' } | { kind: 'ok'; lyrics: MusicLyrics });

/** A song is the same song while its title, artist and length are. */
export const songKey = (t: TrackView) => `${t.title}\n${t.author}\n${t.durationMs ?? ''}`;

export function useLyrics(guildId: string, key: string) {
  const [got, setGot] = useState<Got>({ key, kind: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setGot({ key, kind: 'loading' });
    void (async () => {
      const res = await fetch(`/api/guilds/${guildId}/music/lyrics`, { cache: 'no-store' }).catch(() => null);
      if (!live) return;
      if (res?.status === 404) return setGot({ key, kind: 'off' });
      if (!res?.ok) return setGot({ key, kind: 'error' });
      const lyrics = (await res.json()) as MusicLyrics;
      if (live) setGot(lyrics.error ? { key, kind: 'error' } : { key, kind: 'ok', lyrics });
    })();
    return () => { live = false; };
  }, [guildId, key, attempt]);
  // Until the effect catches up with a new song, the old song's lyrics never show
  return { got: got.key === key ? got : ({ key, kind: 'loading' } as Got), retry: () => setAttempt((n) => n + 1) };
}

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Highlight a line a moment early, as players do, so it lights up as it's sung. */
const LEAD_MS = 150;

/** The last line whose time has come (-1 before the first). */
function lineAt(lines: { timeMs: number }[], ms: number): number {
  let lo = 0;
  let hi = lines.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].timeMs <= ms) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  return found;
}

function SyncedLines({ lines, music, big }: { lines: { timeMs: number; text: string }[]; music: Music; big?: boolean }) {
  const { positionAt, playing } = music;
  const canSeek = !!music.state?.canControl && !music.busy;
  const [idx, setIdx] = useState(() => lineAt(lines, positionAt(Date.now()) + LEAD_MS));
  const [focusIdx, setFocusIdx] = useState(Math.max(0, idx));
  const box = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  /** After you scroll the lyrics yourself, they stop following the song for a few seconds. */
  const userScrollUntil = useRef(0);
  const first = useRef(true);

  // Follow the song: every poll re-syncs positionAt; a fast local tick moves the highlight between polls
  useEffect(() => {
    const update = () => setIdx(lineAt(lines, positionAt(Date.now()) + LEAD_MS));
    update();
    if (!playing) return;
    const t = setInterval(update, 200);
    return () => clearInterval(t);
  }, [lines, positionAt, playing]);

  // Keep the current line in the middle
  useEffect(() => {
    const el = box.current;
    if (!el || Date.now() < userScrollUntil.current) return;
    const line = idx >= 0 ? items.current[idx] : null;
    const top = line ? line.offsetTop - el.clientHeight / 2 + line.clientHeight / 2 : 0;
    el.scrollTo({ top, behavior: first.current || reducedMotion() ? 'auto' : 'smooth' });
    first.current = false;
    // Tab lands on the current line unless you're already moving through the lines
    if (!el.contains(document.activeElement)) setFocusIdx(Math.max(0, idx));
  }, [idx]);

  const userScrolled = () => { userScrollUntil.current = Date.now() + 4000; };
  const seek = (i: number) => {
    userScrollUntil.current = 0;
    void music.act({ type: 'seek', ms: Math.max(0, Math.round(lines[i].timeMs)) });
  };
  // Arrow keys move between lines (one tab stop for the whole list); Enter or Space seeks
  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const next = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? lines.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const n = Math.min(lines.length - 1, Math.max(0, next));
    userScrolled();
    setFocusIdx(n);
    items.current[n]?.focus();
  };

  return (
    <div className={`d-ly-lines${big ? ' big' : ''}`} ref={box} onWheel={userScrolled} onTouchMove={userScrolled}>
      <ol aria-label="Lyrics">
        {lines.map((l, i) => {
          const cls = `d-ly-line${i === idx ? ' now' : i < idx ? ' past' : ''}`;
          const text = l.text || <Glyph name="music" />;
          return (
            <li key={i} aria-current={i === idx ? 'true' : undefined}>
              {canSeek ? (
                <button
                  type="button"
                  ref={(el) => { items.current[i] = el; }}
                  className={cls}
                  tabIndex={i === focusIdx ? 0 : -1}
                  aria-label={`${l.text || 'Instrumental break'}. Play from ${clock(l.timeMs)}`}
                  onClick={() => seek(i)}
                  onKeyDown={(e) => onKeyDown(e, i)}
                >
                  {text}
                </button>
              ) : (
                <p ref={(el) => { items.current[i] = el; }} className={cls}>{text}</p>
              )}
            </li>
          );
        })}
      </ol>
      {/* Full screen only: the current line, read out politely (the list itself isn't a live region) */}
      {big && <p className="sr-only" aria-live="polite">{idx >= 0 ? lines[idx].text : ''}</p>}
    </div>
  );
}

export function LyricsBody({ got, music, retry, big }: { got: Got; music: Music; retry: () => void; big?: boolean }) {
  if (got.kind === 'loading') {
    return (
      <div className="d-ly-skel" aria-busy="true">
        <span className="sr-only">Finding the lyrics…</span>
        {[62, 48, 70, 40, 55].map((w, i) => <span key={i} className="skel" style={{ width: `${w}%` }} />)}
      </div>
    );
  }
  if (got.kind === 'off') return null;
  if (got.kind === 'error') {
    return (
      <p className="d-ly-msg">
        Lyrics are unavailable right now. <button type="button" className="d-link" onClick={retry}>Try again</button>
      </p>
    );
  }
  const l = got.lyrics;
  // Keyed by song: each song starts with fresh scroll and focus state
  if (l.synced?.length) return <SyncedLines key={got.key} lines={l.synced} music={music} big={big} />;
  if (l.instrumental) return <p className="d-ly-msg big">Instrumental</p>;
  if (l.plain) {
    return (
      <>
        <p className="d-ly-note">Not synced for this song</p>
        <div className={`d-ly-plain${big ? ' big' : ''}`} tabIndex={0} aria-label="Lyrics">{l.plain}</div>
      </>
    );
  }
  return <p className="d-ly-msg">No lyrics found for this song</p>;
}

const Credit = () => (
  <p className="d-ly-credit">
    Lyrics from <a href="https://lrclib.net" target="_blank" rel="noopener noreferrer">LRCLIB<span className="sr-only"> (opens in a new tab)</span></a>
  </p>
);

/** The large view over the blurred artwork. Escape or the close button returns focus where it was. */
function FullLyrics({ got, music, retry, onClose }: { got: Got; music: Music; retry: () => void; onClose: () => void }) {
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const s = music.state!;
  const now = s.now;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab' && dialog.current) {
        // Keep Tab inside the dialog
        const f = [...dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]')];
        if (!f.length) return;
        const firstEl = f[0];
        const lastEl = f[f.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) {
          e.preventDefault();
          lastEl.focus();
        } else if (!e.shiftKey && document.activeElement === lastEl) {
          e.preventDefault();
          firstEl.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      before?.focus();
    };
  }, [onClose]);

  return createPortal(
    <div className="d-lyfull" role="dialog" aria-modal="true" aria-label={now ? `Lyrics: ${now.title} by ${now.author}` : 'Lyrics'} ref={dialog}>
      <div className="d-lyfull-bg" aria-hidden="true">
        {now?.artworkUrl && <img src={now.artworkUrl} alt="" referrerPolicy="no-referrer" />}
      </div>
      <div className="d-lyfull-top">
        <Art track={now} size="small" />
        <div className="d-lyfull-song">
          <b>{now?.title ?? 'Nothing playing'}</b>
          {now && <small>{now.author}</small>}
        </div>
        <button ref={closeBtn} type="button" className="d-icon-btn" aria-label="Close lyrics" title="Close (Esc)" onClick={onClose}><Icon d={ICONS.x} /></button>
      </div>
      <div className="d-lyfull-main">
        {now ? <LyricsBody got={got} music={music} retry={retry} big /> : <p className="d-ly-msg big">Nothing playing</p>}
      </div>
      <div className="d-lyfull-bottom">
        <span className="mono">{clock(music.position)} / {clock(now?.durationMs ?? null)}</span>
        {now && <Controls music={music} />}
        <Credit />
      </div>
    </div>,
    document.body,
  );
}

/** The Lyrics card under Now playing. Hidden when the bot has lyrics turned off. */
export function LyricsPanel({ music, guildId }: { music: Music; guildId: string }) {
  const now = music.state!.now!;
  const { got, retry } = useLyrics(guildId, songKey(now));
  const [full, setFull] = useState(false);
  const close = useCallback(() => setFull(false), []);
  if (got.kind === 'off') return null;
  return (
    <section className="d-card d-ly" id="d-lyrics" tabIndex={-1} aria-labelledby="d-ly-h">
      <div className="d-card-head">
        <h3 id="d-ly-h">Lyrics</h3>
        <button type="button" className="d-btn small ghost" onClick={() => setFull(true)}>
          <Icon d={ICONS.expand} />Full screen
        </button>
      </div>
      <LyricsBody got={got} music={music} retry={retry} />
      <Credit />
      {full && <FullLyrics got={got} music={music} retry={retry} onClose={close} />}
    </section>
  );
}
