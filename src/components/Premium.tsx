import { features } from '@/config/site';

/**
 * Premium stays "coming soon" with no prices (docs/ARCHITECTURE.md §4). The perks are the ones every
 * option in the bot's PLAN.md §10 includes, so the page doesn't commit to Option A or B.
 */
export function Premium() {
  const ttsLive = features.tts === 'live';
  return (
    <section id="premium" className="wrap">
      <div className="center">
        <p className="kicker">04 · premium</p>
        <h2 className="h2 h2-row" style={{ marginBottom: 10 }}>Support OctBot. <span className="soon">COMING SOON</span></h2>
        <p style={{ margin: '0 auto', color: 'var(--muted)', maxWidth: 600 }}>The whole game stays free.</p>
      </div>

      <div className="plans">
        <div className="plan lift">
          <p className="tier">FREE</p>
          <p className="price">$0</p>
          <Perks
            items={[
              'Every game, job and event',
              ttsLive ? 'Music, TTS and server tools' : 'Music and server tools',
              'Levels, seasons and leaderboards',
              'Vote rewards every 12 hours',
            ]}
          />
        </div>
        <div className="plan featured lift">
          <span className="sticker gold" style={{ transform: 'rotate(4deg)' }}>FOR PLAYERS</span>
          <p className="tier">PLAYER VIP</p>
          <p className="price tbd">Coming soon</p>
          <p className="planned">Planned perks</p>
          <Perks
            items={[
              'VIP badge and name colour on cards and boards',
              'A new exclusive cosmetic every month',
              'Animated card backgrounds',
              'An extra quest reroll and more reminder options',
              'Early access to new features',
            ]}
          />
        </div>
        <div className="plan lift">
          <span className="sticker mint" style={{ transform: 'rotate(-4deg)' }}>FOR SERVERS</span>
          <p className="tier">SERVER VIP</p>
          <p className="price tbd">Coming soon</p>
          <p className="planned">Planned perks</p>
          <Perks
            items={[
              '24/7 music in your voice channel',
              'Saved playlists and audio filters',
              'More level-reward roles',
              'Custom chat-drop chests with your own name and art',
            ]}
          />
        </div>
      </div>

      <p className="promise">
        <b>our promise:</b> Premium never sells coins, crates, better odds or casino chances. Coins have no real-world value,
        and you can&apos;t buy your way up the leaderboards.
      </p>
    </section>
  );
}

function Perks({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((t) => (
        <li key={t}>
          <img loading="lazy" src="/icons/success.brand.png" alt="" />
          {t}
        </li>
      ))}
    </ul>
  );
}
