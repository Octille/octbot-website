import { site } from '@/config/site';
import { Icon } from '../icons';

/** The closing card, styled as OctBot's join message. */
export function Cta() {
  // Rarity gems come in their own colours (.fixed), like in the bot
  const float = (name: string, size: number, style: React.CSSProperties) => (
    <img className="bob hide-sm" src={`/icons/${name}.png`} alt="" aria-hidden="true" width={size} height={size} loading="lazy" style={{ position: 'absolute', ...style }} />
  );
  return (
    <section className="wrap cta-wrap">
      <div className="cta">
        <img className="ghost" src="/img/octbot-logo.svg" alt="" aria-hidden="true" width={560} height={346} loading="lazy" />
        {float('currency.brand', 44, { top: 40, right: '30%' })}
        {float('legendary.fixed', 50, { bottom: 46, right: '8%', animationDelay: '-1.5s' })}
        {float('epic.fixed', 36, { top: 60, right: '12%', animationDelay: '-2.5s' })}
        {float('fish.brand', 38, { bottom: 40, right: '36%', animationDelay: '-3.2s' })}
        <p className="joined">
          <span className="arrow" aria-hidden="true"><Icon name="arrowRight" /></span>
          <img src="/img/octbot-avatar-168.webp" alt="" width={26} height={26} loading="lazy" />
          <span><b>OctBot</b> just joined your server.</span>
        </p>
        <h2>Ready to play?</h2>
        <p className="cta-sub">Add OctBot and type <code className="cmd">/menu</code> to start.</p>
        <a className="btn btn-primary" href={site.inviteUrl}>Add OctBot to your server</a>
      </div>
    </section>
  );
}
