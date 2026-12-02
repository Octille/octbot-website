import { SectionHead } from './SectionHead';

export function Events() {
  return (
    <section className="wrap">
      <SectionHead cmd="/raid" title="Your server never goes quiet.">
        <p className="sub">OctBot drops loot, starts raids and throws parties in your chat on its own.</p>
      </SectionHead>
      <div className="grid12 stag top40">
        <div style={{ transform: 'rotate(-1.5deg)' }}>
          <div className="dc-card pad">
            <div className="dc-embed mint">
              <p className="title"><img src="/icons/drop.brand.png" alt="" width={24} height={24} loading="lazy" />A chest dropped in #general!</p>
              <p className="muted">First one to click it wins.</p>
              <span className="dbtn green" style={{ display: 'inline-block', marginTop: 10 }} aria-hidden="true">Claim</span>
            </div>
          </div>
          <p className="note" style={{ transform: 'rotate(-2deg)' }}>random chests, all day long</p>
        </div>
        <div style={{ marginTop: 60, transform: 'rotate(1deg)' }}>
          <div className="dc-card pad">
            <div className="dc-embed pink">
              <p className="title"><img src="/icons/raid.brand.png" alt="" width={22} height={22} loading="lazy" />The Kraken</p>
              <div className="hp"><div style={{ width: '34%' }} /></div>
              <p className="meta">34% health left · 41 players</p>
            </div>
          </div>
          <p className="note" style={{ transform: 'rotate(1.5deg)' }}>one boss a week, the whole server fights it</p>
        </div>
        <div style={{ marginTop: 20, transform: 'rotate(-.6deg)' }}>
          <div className="dc-card pad">
            <div className="dc-embed gold">
              <p className="title"><img src="/icons/goal.brand.png" alt="" width={24} height={24} loading="lazy" />Vote party! 25 votes</p>
              <p className="muted">Everyone who played here this week gets a Vote Crate.</p>
            </div>
          </div>
          <p className="note" style={{ transform: 'rotate(-1deg)' }}>hit the vote goal together</p>
        </div>
      </div>
    </section>
  );
}
