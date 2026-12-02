import { features } from '@/config/site';

export function Game() {
  const ttsLive = features.tts === 'live';
  return (
    <section id="play" className="wrap">
      <div className="section-head">
        <div>
          <p className="kicker">01 · the game</p>
          <h2 className="h2">Pick how you play.</h2>
        </div>
        <p className="lede">Honest work or shady work. Everything feeds the same levels, leaderboards and monthly seasons.</p>
      </div>

      <div className="bento">
        <div className="tile rank span2 tilt" style={{ transform: 'rotate(-.8deg)' }}>
          <span className="sticker lilac" style={{ right: 26, transform: 'rotate(4deg)' }}>/RANK</span>
          <div className="head">
            <h3>Show it off</h3>
            <p>Rank cards with titles, themes and backgrounds</p>
          </div>
          <img loading="lazy" className="card-img" src="/img/rank-card.webp" width={934} height={282} alt="OctBot rank card showing server rank, server level, XP bar and account level" />
        </div>

        <Tile icon="work" glow="rgba(143,148,214,.22)" rotate={1} title="The 9-to-5">
          Work jobs with quick minigames, then mine, fish, hunt and dig, and fill your Fishdex.
        </Tile>
        <Tile icon="heist" glow="rgba(240,122,134,.2)" rotate={-1} title="The heist crew">
          Commit crimes, rob your friends and team up for heists. Padlocks and guard dogs protect your wallet.
        </Tile>
        <Tile icon="business" glow="rgba(111,211,165,.18)" rotate={0.8} title="The tycoon">
          Run businesses with workers and managers, raise pets with perks, and climb to prestige.
        </Tile>
        <Tile icon="casino" glow="rgba(242,196,109,.2)" rotate={-0.8} title="The high roller">
          Blackjack, slots, roulette, coinflip, high-low and crash. Game coins only; admins can close the casino.
        </Tile>

        <div className="tile events tilt" style={{ background: 'radial-gradient(circle at 90% 0%,rgba(240,122,134,.2),transparent 50%),var(--card)', transform: 'rotate(1deg)' }}>
          <span className="sticker pink" style={{ transform: 'rotate(-5deg)' }}>EVERY WEEK</span>
          <h3>Server events</h3>
          <p>Chest drops in chat, a weekly boss raid and community goals.</p>
          <div className="chest" aria-hidden="true">
            <img loading="lazy" src="/icons/drop.brand.png" alt="" />
            <p>A chest dropped!</p>
            <span>Claim</span>
          </div>
        </div>

        <div className="tile music span2 tilt vcard" style={{ transform: 'rotate(.6deg)' }}>
          <div className="vinyl" aria-hidden="true">
            <div className="vw">
              <div className="disc">
                <div className="grooves"><div className="label" /></div>
                <div className="shine" />
              </div>
              <div className="sleeve"><img loading="lazy" src="/img/octbot-logo-128.webp" alt="" /></div>
            </div>
          </div>
          <div style={{ flex: '1 1 280px', minWidth: 0 }}>
            <h3>Music for your voice channel</h3>
            <p>
              Search as you type, or paste a Spotify, Apple Music, SoundCloud or Bandcamp link, playlists included. The song
              shows in your voice channel&apos;s status.
            </p>
          </div>
        </div>

        <div className="tile tilt" style={{ transform: 'rotate(-1deg)' }}>
          <span className={`sticker ${ttsLive ? 'gold' : 'lilac'}`} style={{ transform: 'rotate(5deg)' }}>
            {ttsLive ? 'NEW' : 'COMING SOON'}
          </span>
          <img loading="lazy" className="ic" src="/icons/tts.brand.png" alt="" />
          <h3>Text-to-speech</h3>
          <p>
            {ttsLive
              ? 'OctBot reads messages out in the call, so friends without a mic can still join in.'
              : 'OctBot will read messages out in the call, so friends without a mic can still join in.'}
          </p>
        </div>
        <div className="tile tilt" style={{ transform: 'rotate(.8deg)' }}>
          <img loading="lazy" className="ic" src="/icons/moderation.brand.png" alt="" />
          <h3>Server tools</h3>
          <p>Moderation with a full mod log, role panels and one /settings dashboard.</p>
        </div>
      </div>
    </section>
  );
}

function Tile({ icon, glow, rotate, title, children }: { icon: string; glow: string; rotate: number; title: string; children: React.ReactNode }) {
  return (
    <div className="tile tilt" style={{ background: `radial-gradient(circle at 100% 0%,${glow},transparent 55%),var(--card)`, transform: `rotate(${rotate}deg)` }}>
      <img loading="lazy" className="ic" src={`/icons/${icon}.brand.png`} alt="" />
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}
