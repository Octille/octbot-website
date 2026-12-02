import { site } from '@/config/site';

export function Cta() {
  return (
    <section className="wrap cta-wrap">
      <div className="cta">
        <img className="ghost" src="/img/octbot-logo-706.webp" loading="lazy" alt="" aria-hidden="true" />
        <img loading="lazy" className="bob" src="/icons/currency.brand.png" alt="" aria-hidden="true" style={{ position: 'absolute', top: 40, left: '9%', width: 44 }} />
        <img loading="lazy" className="bob" src="/icons/drop.brand.png" alt="" aria-hidden="true" style={{ position: 'absolute', bottom: 46, right: '10%', width: 46, animationDelay: '-1.5s' }} />
        <img loading="lazy" className="bob" src="/icons/fish.brand.png" alt="" aria-hidden="true" style={{ position: 'absolute', top: 56, right: '16%', width: 34, animationDelay: '-2.5s' }} />
        <img loading="lazy" className="avatar" src="/img/octbot-avatar-168.webp" alt="" width={84} height={84} />
        <h2>Ready to play?</h2>
        <p>Add OctBot and type <code className="cmd">/menu</code> to start.</p>
        <a className="btn btn-primary" href={site.inviteUrl}>Add OctBot to your server</a>
      </div>
    </section>
  );
}
