import { seasonNow, site } from '@/config/site';
import { ClaimChest } from './ClaimChest';
import { Icon } from '../icons';
import { HeroDemo } from './HeroDemo';

const float = (name: string, style: React.CSSProperties) => (
  <img className="float bob hide-sm" src={`/icons/${name}.brand.png`} alt="" aria-hidden="true" width={52} height={52} style={style} />
);

export function Hero({ badge, now }: { badge: string | null; now: Date }) {
  return (
    <section id="top" className="wrap h-hero">
      {/* Two small game icons as a pair in the top corner, clear of the headline */}
      {float('currency', { top: 36, right: '3%', width: 46, height: 46, opacity: 0.85 })}
      {float('fish', { top: 112, right: '9%', width: 40, height: 40, opacity: 0.85, animationDelay: '-1.6s' })}

      {badge && <a className="h-badge" href="/changelog">{/winter/i.test(badge) && <Icon name="snowflake" />}{badge}</a>}
      <HeroDemo
        intro={
          <div className="h-intro">
            <p>A whole economy game and a full music player, together in your Discord server. Free to play.</p>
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
      <ClaimChest />
      <div className="dc-card pad" style={{ transform: 'rotate(.8deg)' }}>
        <div className="dc-embed gold row">
          <img className="px untilt-08" src="/items/crate_vote.png" alt="" width={64} height={64} />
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
