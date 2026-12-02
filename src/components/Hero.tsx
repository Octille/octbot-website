import { preload } from 'react-dom';
import { site } from '@/config/site';
import { DemoChat } from './DemoChat';

export function Hero({ badge }: { badge: string | null }) {
  // The logo is the largest thing on a phone's first screen (the LCP image): fetch it before anything else.
  // Browsers without AVIF skip this preload (type check) and load the WebP from <picture> instead.
  preload('/img/octbot-logo-388.avif', { as: 'image', type: 'image/avif', fetchPriority: 'high' });
  return (
    <section id="top" className="hero">
      <img loading="lazy" className="hero-float bob" src="/icons/currency.brand.png" alt="" aria-hidden="true" style={{ top: 90, left: '2%', width: 46 }} />
      <img loading="lazy" className="hero-float bob" src="/icons/drop.brand.png" alt="" aria-hidden="true" style={{ top: 150, right: '3%', width: 44, animationDelay: '-1.4s' }} />
      <img loading="lazy" className="hero-float bob" src="/icons/fish.brand.png" alt="" aria-hidden="true" style={{ top: 560, left: '-1%', width: 38, animationDelay: '-2.6s' }} />
      <img loading="lazy" className="hero-float bob" src="/icons/casino.brand.png" alt="" aria-hidden="true" style={{ top: 640, right: 0, width: 40, animationDelay: '-.8s' }} />

      {badge && <span className="hero-badge">{badge}</span>}
      <picture>
        <source srcSet="/img/octbot-logo-388.avif" type="image/avif" />
        <img className="hero-logo" src="/img/octbot-logo-388.webp" alt="OctBot" width={194} height={120} fetchPriority="high" />
      </picture>
      <h1>
        <span className="slash">/</span>rob your friends. <span className="slash">/</span>beat the boss.
        <br />
        <span className="slash">/</span>queue a song.<span className="caret" aria-hidden="true" />
      </h1>
      <p className="hero-sub">
        OctBot is a whole economy game living in your Discord, with a music player on the side. Jobs, heists, a casino,
        weekly raids and a Fishdex to fill.
      </p>
      <div className="hero-ctas">
        <a className="btn btn-primary" href={site.inviteUrl}>Add OctBot, it&apos;s free</a>
        <a className="btn btn-ghost" href={site.voteUrl}>
          <img loading="lazy" src="/icons/badge_vote.fixed.png" alt="" width={22} height={22} />
          Vote
        </a>
      </div>

      <div className="hint" aria-hidden="true">
        <p>pick a command at the bottom</p>
        <svg width="70" height="54" viewBox="0 0 70 54">
          <path d="M4 6 C 30 2, 52 14, 56 44" fill="none" stroke="#B9BCEB" strokeWidth="3" strokeLinecap="round" />
          <path d="M46 38 L56 46 L62 34" fill="none" stroke="#B9BCEB" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
      <DemoChat />
    </section>
  );
}
