import { site } from '@/config/site';

export function VoteVets() {
  return (
    <section className="wrap duo">
      <div className="vote">
        <p className="kicker">05 · vote</p>
        <h2 className="h2-sm"><img loading="lazy" src="/icons/badge_vote.fixed.png" alt="" />Free loot, every 12 hours</h2>
        <p style={{ margin: 0 }}>
          Vote on top.gg for a Vote Crate (two on weekends), keep a streak for a title and card background, and collect a
          badge each month. Voting is a bonus; nothing is locked behind it.
        </p>
        <img loading="lazy" className="float" src="/icons/drop.brand.png" alt="" aria-hidden="true" />
        <a className="btn btn-primary" href={site.voteUrl}>Vote on top.gg</a>
      </div>
      <div className="vets">
        <p className="kicker">06 · veterans</p>
        <h2 className="h2-sm">Welcome back</h2>
        <p style={{ margin: 0 }}>Played the original OctBot? Your exclusive badge is already waiting.</p>
        <div className="badges">
          <span><img loading="lazy" src="/icons/badge_veteran.fixed.png" alt="" />Veteran</span>
          <span><img loading="lazy" src="/icons/badge_elite.fixed.png" alt="" />Elite</span>
          <span><img loading="lazy" src="/icons/badge_founder.fixed.png" alt="" />Founder</span>
        </div>
      </div>
    </section>
  );
}
