import { type Entry, shortDate } from '@/content/changelog';
import { SectionHead } from './SectionHead';
import { Icon } from '../icons';

const SHAPES = [
  { radius: '4px 4px 4px 22px', rot: -3, top: 0 },
  { radius: '4px 4px 22px 4px', rot: 2, top: 24 },
  { radius: '4px 22px 4px 4px', rot: -1.5, top: 0 },
];

/** The latest changelog entries (freshEntries: three, no Legacy) as sticky notes (coloured by their first tag), and the veterans' card. */
export function Fresh({ entries }: { entries: Entry[] }) {
  return (
    <section id="news" className="wrap">
      <SectionHead cmd="# changelog" title="Fresh this month.">
        <a className="strong-link" href="/changelog">Read the full changelog <Icon name="arrowRight" /></a>
      </SectionHead>
      <div className="grid12 fresh">
        {entries.map((e, i) => (
          <a
            key={e.slug}
            href={`/changelog#${e.slug}`}
            className={`sticky tag-${e.tags[0].toLowerCase()}`}
            style={{ borderRadius: SHAPES[i].radius, transform: `rotate(${SHAPES[i].rot}deg)`, marginTop: SHAPES[i].top }}
          >
            <p className="sticky-date">{e.note ?? shortDate(e.date)}</p>
            <p className="sticky-title">{e.title}</p>
            <p className="sticky-sum">{e.summary}</p>
          </a>
        ))}
        <div className="welcome">
          <p className="welcome-title">Welcome back</p>
          <p className="muted">Played the original OctBot? Your badge is waiting.</p>
          <div className="welcome-badges">
            <img src="/icons/badge_veteran.fixed.png" alt="Veteran" title="Veteran" width={30} height={30} loading="lazy" />
            <img src="/icons/badge_elite.fixed.png" alt="Elite" title="Elite" width={30} height={30} loading="lazy" />
            <img src="/icons/badge_founder.fixed.png" alt="Founder" title="Founder" width={30} height={30} loading="lazy" />
          </div>
        </div>
      </div>
    </section>
  );
}
