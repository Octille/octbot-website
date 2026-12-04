'use client';

import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { KaraokeView } from '@/server/botApi';
import { burst } from '../../fx';
import { Icon as Glyph } from '../../icons';
import { clock } from './controls';
import { LyricsBody, songKey, useLyrics } from './lyrics';
import { Controls, Icon, ICONS, VoiceChannel, type Music } from './music';

/**
 * The karaoke "Big screen" (/dashboard/<id>#karaoke, linked from the karaoke panel in Discord): a
 * stage for a TV or a second screen. The singer's name on top, the lyrics large in the middle, who's
 * next and the scores on the side. Follows the bot's karaoke state on every poll; Esc closes it.
 */
export function KaraokeScreen({ music, guildId, onClose }: { music: Music; guildId: string; onClose: () => void }) {
  const s = music.state!;
  const k = s.karaoke!;
  const dialog = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const now = s.now;
  const singing = k.phase === 'singing' && !!now;
  const { got, retry } = useLyrics(guildId, now ? songKey(now) : 'none');

  // A dialog: focus starts on Close, Tab stays inside, Esc closes, focus goes back where it was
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
        const f = [...dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]')];
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
          e.preventDefault();
          f[0].focus();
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

  // Confetti when the votes open on a performance
  const lastPhase = useRef(k.phase);
  useEffect(() => {
    if (k.phase === 'voting' && lastPhase.current !== 'voting') burst(window.innerWidth / 2, window.innerHeight * 0.4, { count: 36, kind: 'confetti', spread: 280 });
    lastPhase.current = k.phase;
  }, [k.phase]);

  const dur = now?.durationMs ?? null;
  return createPortal(
    <div className="kscreen" role="dialog" aria-modal="true" aria-label="Karaoke big screen" ref={dialog}>
      <div className="kscreen-bg" aria-hidden="true">
        {now?.artworkUrl && <img key={now.artworkUrl} src={now.artworkUrl} alt="" referrerPolicy="no-referrer" />}
        <span className="kspot a" />
        <span className="kspot b" />
      </div>

      <header className="kscreen-top">
        <span className="kscreen-tag"><Glyph name="mic" /> Karaoke{s.channel ? <> · <VoiceChannel name={s.channel.name} /></> : null}</span>
        {k.vocals === 'reduced' && <span className="kscreen-pill">Vocals reduced</span>}
        <button ref={closeBtn} type="button" className="d-icon-btn kscreen-close" aria-label="Close the big screen" title="Close (Esc)" onClick={onClose}><Icon d={ICONS.x} /></button>
      </header>

      <div className="kscreen-body">
        <main className="kscreen-stage">
          {/* Who's on: announced politely when it changes */}
          <div className="kscreen-who" aria-live="polite">
            {k.phase === 'lobby' ? (
              <>
                <p className="kscreen-kicker">The stage is open</p>
                <h2 className="kscreen-name" key="lobby">Who&apos;s first?</h2>
              </>
            ) : (
              <>
                <p className="kscreen-kicker">{k.phase === 'voting' ? 'Votes are open for' : 'Now singing'}</p>
                <h2 className="kscreen-name" key={k.singer ?? 'someone'}>{k.singer ?? 'Someone'}</h2>
                {k.song && <p className="kscreen-song">{k.song.title} <span>· {k.song.author}</span></p>}
              </>
            )}
          </div>

          <div className="kscreen-lyrics">
            {k.phase === 'lobby' ? (
              <div className="kscreen-card">
                <p className="kscreen-card-big">Sign up to sing</p>
                <p>Press <b>Sign up</b> on the karaoke panel in Discord and pick a song. Singers go in the order they signed up.</p>
              </div>
            ) : k.phase === 'voting' ? (
              <div className="kscreen-card vote">
                <p className="kscreen-stars" aria-hidden="true">{[0, 1, 2, 3, 4].map((i) => <Glyph key={i} name="star" />)}</p>
                <p className="kscreen-card-big">How was {k.singer ?? 'that'}?</p>
                <p>Vote in Discord. The scores update when the votes are in.</p>
              </div>
            ) : k.lyricsOff ? (
              <div className="kscreen-card">
                <p className="kscreen-card-big">Sing from memory!</p>
                <p>Lyrics are off for this round.</p>
              </div>
            ) : singing ? (
              <LyricsBody got={got} music={music} retry={retry} big />
            ) : null}
          </div>
        </main>

        <aside className="kscreen-side" aria-label="Line and scores">
          <section>
            <h3>Up next{k.lineCount ? <span>{k.lineCount}</span> : null}</h3>
            {k.next.length ? (
              <ol className="kscreen-line">
                {k.next.map((n, i) => (
                  <li key={`${i}-${n.name}`}>
                    <span className="kscreen-avatar" aria-hidden="true">{n.name.slice(0, 1).toUpperCase()}</span>
                    <span className="kscreen-line-text"><b>{n.name}</b><small>{n.title}</small></span>
                  </li>
                ))}
              </ol>
            ) : <p className="kscreen-empty">Nobody in line yet.</p>}
            {k.lineCount > k.next.length && <p className="kscreen-empty">+{k.lineCount - k.next.length} more in line</p>}
          </section>
          <section>
            <h3>Scoreboard</h3>
            {k.scoreboard.length ? (
              <ol className="kscreen-scores">
                {k.scoreboard.map((x, i) => (
                  <li key={x.name} className={i === 0 ? 'top' : undefined}>
                    <span className={`kscreen-rank${i < 3 ? ` medal m${i + 1}` : ''}`}><span className="sr-only">Place </span>{i + 1}</span>
                    <span className="kscreen-line-text"><b>{x.name}</b><small>{x.songs} {x.songs === 1 ? 'song' : 'songs'}</small></span>
                    <span className="kscreen-points">{x.points}<small> pts</small></span>
                  </li>
                ))}
              </ol>
            ) : <p className="kscreen-empty">Scores show up after the first vote.</p>}
          </section>
        </aside>
      </div>

      <footer className="kscreen-bottom">
        {now && singing && (
          <div className="kscreen-progress">
            <span className="mono">{clock(music.position)}</span>
            <span className="kscreen-bar" aria-hidden="true"><span style={{ transform: `scaleX(${dur ? Math.min(1, music.position / dur) : 1})` }} /></span>
            <span className="mono">{clock(dur)}</span>
          </div>
        )}
        {now && <Controls music={music} />}
      </footer>
    </div>,
    document.body,
  );
}

/** For the music page: open the big screen from #karaoke, and close it (back to #music) when karaoke ends. */
export function useKaraokeScreen(karaoke: KaraokeView | null | undefined, open: boolean, setOpen: (v: boolean) => void) {
  useEffect(() => {
    const read = () => setOpen(window.location.hash === '#karaoke');
    read();
    window.addEventListener('hashchange', read);
    return () => window.removeEventListener('hashchange', read);
  }, [setOpen]);
  useEffect(() => {
    if (open && karaoke === null) setOpen(false);
  }, [open, karaoke, setOpen]);
}
