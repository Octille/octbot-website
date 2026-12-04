import { SectionHead } from './SectionHead';
import { Icon } from '../icons';

/** Each card opens its part of the Commands page. `rot`/`y`: the card's place in the fan (an even arc). */
const STYLES = [
  { icon: 'work', title: 'The 9-to-5', text: 'Work jobs with quick minigames, then mine, fish, hunt and dig.', cmds: ['/work', '/fish', '/mine'], color: 'lilac', href: '/commands#economy', rot: -3.5, y: 20 },
  { icon: 'crime', title: 'The heist crew', text: 'Commit crimes, rob your friends and team up to crack the vault.', cmds: ['/rob', '/heist', '/crime'], color: 'pink', href: '/commands#social', rot: -1.2, y: 4 },
  { icon: 'prestige', title: 'The tycoon', text: 'Run businesses with workers and managers, raise pets and climb to prestige.', cmds: ['/business', '/pet', '/prestige'], color: 'mint', href: '/commands#economy', rot: 1.2, y: 4 },
  { icon: 'casino', title: 'The high roller', text: 'Blackjack, slots, roulette and crash. Game coins only, and admins can close it.', cmds: ['/blackjack', '/slots', '/crash'], color: 'gold', href: '/commands#casino', rot: 3.5, y: 20 },
] as const;

/**
 * A hand of cards on wide screens: hovering (or focusing) one lifts and straightens it while its
 * neighbours slide aside. A swipeable row below 980px.
 */
export function Playstyles() {
  return (
    <section id="play" className="wrap">
      <SectionHead cmd="/work" title="Pick how you play." id="play-title">
        <p className="sub">Honest work or shady work. It all feeds the same levels, leaderboards and seasons.</p>
      </SectionHead>
      {/* Focusable so keyboard users can scroll it when it's a row */}
      <div className="fan" role="region" aria-labelledby="play-title" tabIndex={0}>
        {STYLES.map((s) => (
          <a key={s.title} href={s.href} className={`fan-card ${s.color}`} style={{ '--rot': `${s.rot}deg`, '--y': `${s.y}px` } as React.CSSProperties}>
            <span className="fan-art">
              <span className="fan-badge"><img src={`/icons/${s.icon}.brand.png`} alt="" width={44} height={44} loading="lazy" /></span>
              <span className="fan-go" aria-hidden="true"><Icon name="arrowRight" /></span>
            </span>
            <span className="fan-text">
              <h3 className="fan-title">{s.title}</h3>
              <span className="fan-desc">{s.text}</span>
              <span className="fan-cmds">{s.cmds.map((c) => <span key={c} className="fan-chip">{c}</span>)}</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
