import { HoloCard } from './HoloCard';
import { SectionHead } from './SectionHead';

export function ShowOff() {
  return (
    <section className="wrap">
      <SectionHead cmd="/rank" title="Show it off.">
        <p className="sub">Level up in every server, then dress up your rank card. Some of the 50 achievements are secret.</p>
      </SectionHead>
      <div className="grid12 top36">
        <div className="rank-tile">
          <HoloCard>
            <img className="rank-img" src="/img/rank-card-934.webp" srcSet="/img/rank-card-934.webp 934w, /img/rank-card-1400.webp 1400w, /img/rank-card-2802.webp 2802w" sizes="(max-width: 980px) 92vw, 720px" width={934} height={282} loading="lazy" alt="OctBot rank card showing server rank, server level, XP bar and adventurer level" />
          </HoloCard>
          <span className="stk gold hide-sm" style={{ top: -14, left: 30, transform: 'rotate(-6deg)' }} aria-hidden="true">Veteran</span>
          <span className="stk mint hide-sm" style={{ top: '40%', right: -14, transform: 'rotate(7deg)' }} aria-hidden="true">Founder</span>
          <span className="stk pink hide-sm" style={{ bottom: -14, left: '18%', transform: 'rotate(4deg)' }} aria-hidden="true">Prestige II</span>
          <img className="bob hide-sm" src="/icons/achievements.brand.png" alt="" aria-hidden="true" width={50} height={50} loading="lazy" style={{ position: 'absolute', bottom: -22, right: '14%', animationDelay: '-2s' }} />
        </div>
        <div className="music-tile vcard">
          <span className="cmd-chip">/play</span>
          <div className="vinyl" aria-hidden="true">
            <div className="vw">
              <div className="disc">
                <div className="grooves"><div className="label" /></div>
                <div className="shine" />
              </div>
              <div className="sleeve"><img src="/img/octbot-logo.svg" alt="" width={78} height={48} loading="lazy" /></div>
            </div>
          </div>
          <h3>Music for the voice channel</h3>
          <p>Search as you type, or paste a Spotify, Apple Music, SoundCloud or Bandcamp link. The song shows in your voice channel&apos;s status.</p>
        </div>
      </div>
    </section>
  );
}
