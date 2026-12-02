import { features } from '@/config/site';
import { SectionHead } from './SectionHead';

/**
 * Premium stays "coming soon" with no prices (docs/ARCHITECTURE.md §4). Music playback is never a
 * paid perk, so 24/7 music isn't on the list.
 */
export function Premium() {
  const ttsLive = features.tts === 'live';
  return (
    <section id="premium" className="wrap">
      <SectionHead cmd="# premium" title="Support OctBot.">
        <p className="sub">The whole game stays free. Premium is coming soon, with cosmetics and convenience only.</p>
      </SectionHead>
      <div className="grid12 plans">
        <div className="plan" style={{ transform: 'rotate(-1.5deg)' }}>
          <p className="tier">Free</p>
          <p className="price">$0</p>
          <p className="muted">Every game, job and event. {ttsLive ? 'Music, TTS, server tools' : 'Music, server tools'}, levels, seasons and leaderboards.</p>
        </div>
        <div className="plan featured">
          <span className="stk gold" style={{ top: -16, right: 22, transform: 'rotate(5deg)' }}>coming soon</span>
          <p className="tier">Player VIP</p>
          <p className="note gold">for you</p>
          <Perks items={['VIP badge and name colour', 'A new cosmetic every month', 'Animated card backgrounds']} />
        </div>
        <div className="plan" style={{ transform: 'rotate(1.5deg)' }}>
          <span className="stk mint" style={{ top: -16, right: 22, transform: 'rotate(-4deg)' }}>coming soon</span>
          <p className="tier">Server VIP</p>
          <p className="note mint">for your whole server</p>
          <Perks items={['Saved playlists and audio filters', 'More level-reward roles', 'Your own chat-drop chests']} />
        </div>
      </div>
      <p className="promise">
        <span className="note gold">our promise:</span>Premium never sells coins, crates or better odds. Coins have no real-world value.
      </p>
    </section>
  );
}

function Perks({ items }: { items: string[] }) {
  return (
    <ul>
      {items.map((t) => (
        <li key={t}>
          <img src="/icons/success.brand.png" alt="" width={20} height={20} loading="lazy" />
          {t}
        </li>
      ))}
    </ul>
  );
}
