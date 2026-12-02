import { SectionHead } from './SectionHead';

const STYLES = [
  { icon: 'work', title: 'The 9-to-5', text: 'Work jobs with quick minigames, then mine, fish, hunt and dig.', cmds: '/work /fish /mine', color: 'lilac', pos: { left: 0, top: 44, rot: -7 } },
  { icon: 'crime', title: 'The heist crew', text: 'Commit crimes, rob your friends and team up to crack the vault.', cmds: '/rob /heist /crime', color: 'pink', pos: { left: '24%', top: 8, rot: -2 } },
  { icon: 'prestige', title: 'The tycoon', text: 'Run businesses with workers and managers, raise pets and climb to prestige.', cmds: '/business /pet /prestige', color: 'mint', pos: { left: '49%', top: 22, rot: 3 } },
  { icon: 'casino', title: 'The high roller', text: 'Blackjack, slots, roulette and crash. Game coins only, and admins can close it.', cmds: '/blackjack /slots /crash', color: 'gold', pos: { right: 0, top: 56, rot: 8 } },
] as const;

/** A fanned-out hand of cards on wide screens; a swipeable row below 980px. */
export function Playstyles() {
  return (
    <section id="play" className="wrap">
      <SectionHead cmd="/work" title="Pick how you play." id="play-title">
        <p className="sub">Honest work or shady work. It all feeds the same levels, leaderboards and seasons.</p>
      </SectionHead>
      {/* Focusable so keyboard users can scroll it when it's a row */}
      <div className="fan" role="region" aria-labelledby="play-title" tabIndex={0}>
        {STYLES.map((s, i) => {
          const { rot, ...at } = s.pos;
          return (
            <div key={s.title} className={`fan-card ${s.color}`} style={{ ...at, zIndex: i + 1, transform: `rotate(${rot}deg)` }}>
              <div className="fan-art"><img src={`/icons/${s.icon}.brand.png`} alt="" width={60} height={60} loading="lazy" /></div>
              <div className="fan-text">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <p className="fan-cmds">{s.cmds}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
