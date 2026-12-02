import { seasonNow, site } from '@/config/site';
import { HeroDemo } from './HeroDemo';

const float = (name: string, style: React.CSSProperties) => (
  <img className="float bob hide-sm" src={`/icons/${name}.brand.png`} alt="" aria-hidden="true" width={52} height={52} style={style} />
);

export function Hero({ badge, now }: { badge: string | null; now: Date }) {
  return (
    <section id="top" className="wrap h-hero">
      {float('currency', { top: 40, right: '6%', width: 52, height: 52 })}
      {float('legendary', { top: 170, right: '22%', width: 44, height: 44, animationDelay: '-1.4s' })}
      {float('fish', { top: 120, right: '1%', width: 42, height: 42, animationDelay: '-.8s' })}

      {badge && <a className="h-badge" href="/changelog">{badge}</a>}
      <HeroDemo
        intro={
          <div className="h-intro">
            <p>An economy game that lives in your Discord server, with a music player on the side. Free to play.</p>
            <div className="h-ctas">
              <a className="btn btn-primary" href={site.inviteUrl}>Add OctBot to Discord</a>
              <a className="btn btn-ghost" href={site.voteUrl}>
                <img src="/icons/badge_vote.fixed.png" alt="" width={22} height={22} />
                Vote on top.gg
              </a>
            </div>
          </div>
        }
        side={<HeroSide now={now} />}
      />
    </section>
  );
}

/** The season ticket, a chest drop and the vote crate, next to the chat. */
function HeroSide({ now }: { now: Date }) {
  const s = seasonNow(now);
  return (
    <div className="h-side">
      <div className="ticket">
        <div className="ticket-main">
          <p className="note">{'startsIn' in s ? 'coming up' : 'the current season'}</p>
          <p className="ticket-title">{'startsIn' in s ? 'Season 1' : `Season ${s.number}`}</p>
          <p className="ticket-sub">Top players win rewards. <span className="mono">/season</span></p>
        </div>
        <div className="ticket-stub">
          <p className="n">{'startsIn' in s ? s.startsIn : s.daysLeft}</p>
          <p>{'startsIn' in s ? (s.startsIn === 1 ? 'day to go' : 'days to go') : s.daysLeft === 1 ? 'day left' : 'days left'}</p>
        </div>
        <img className="bob hide-sm" src="/icons/season.brand.png" alt="" aria-hidden="true" width={40} height={40} style={{ position: 'absolute', top: -24, right: 90, animationDelay: '-1s' }} />
      </div>
      <div className="dc-card pad" style={{ transform: 'rotate(-1.2deg)' }}>
        <div className="dc-embed mint row">
          <img className="bob fast" src="/icons/drop.brand.png" alt="" width={34} height={34} />
          <div className="grow">
            <p className="strong">A chest dropped!</p>
            <p className="small">First to click it wins.</p>
          </div>
          <span className="dbtn green" aria-hidden="true">Claim</span>
        </div>
      </div>
      <div className="dc-card pad" style={{ transform: 'rotate(.8deg)' }}>
        <div className="dc-embed gold row">
          <img src="/icons/legendary.brand.png" alt="" width={34} height={34} />
          <div className="grow">
            <p className="strong">Vote crate ready</p>
            <p className="small">A Vote Crate every 12 hours, two on weekends.</p>
          </div>
          <a className="dbtn blurple tap" href={site.voteUrl}>Vote</a>
        </div>
      </div>
    </div>
  );
}
