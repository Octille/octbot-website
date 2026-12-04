import type { Metadata } from 'next';
import { changelog, type Entry, longDate, tagClass } from '@/content/changelog';

export const metadata: Metadata = {
  title: 'Changelog',
  description: 'What’s new in OctBot: new features, improvements, fixes and events.',
  alternates: { types: { 'application/rss+xml': [{ url: '/changelog.xml', title: 'OctBot changelog' }] } },
};

// Entries dated in the future appear on their day (the page re-renders hourly)
export const revalidate = 3600;

export default function Changelog() {
  const entries = changelog(new Date());
  return (
    <div className="cl">
      <div className="read-progress" aria-hidden="true" />
      <header className="cl-head">
        <span className="cmd-chip"># changelog</span>
        <h1>What’s new in OctBot.</h1>
        <p>
          New features, improvements, fixes and events, newest first, back to the original OctBot. Follow along in the{' '}
          <a href="/changelog.xml">RSS feed</a>.
        </p>
      </header>
      {years(entries).map(([year, list]) => (
        <section key={year} className="cl-year" aria-labelledby={`y${year}`}>
          <h2 className="cl-year-h" id={`y${year}`}>{year}</h2>
          <ol className="cl-list">
            {list.map((e) => (
              <li key={e.slug} id={e.slug} className="cl-entry">
                <div className="cl-meta">
                  <time dateTime={e.date.toISOString().slice(0, e.approximate ? 7 : 10)}>{longDate(e)}</time>
                  <ul className="tags" aria-label="Tags">
                    {e.tags.map((t) => <li key={t} className={tagClass(t)}>{t}</li>)}
                  </ul>
                </div>
                <article className="cl-card">
                  <h3>
                    <a href={`#${e.slug}`} className="cl-anchor">
                      {e.title}
                      <span aria-hidden="true">#</span>
                    </a>
                  </h3>
                  {e.image && <img className="cl-img" src={e.image.src} alt={e.image.alt} width={e.image.width} height={e.image.height} loading="lazy" />}
                  <div className="cl-body" dangerouslySetInnerHTML={{ __html: e.html }} />
                </article>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** Entries grouped by year, newest year first (entries are already newest first). */
function years(entries: Entry[]): [number, Entry[]][] {
  const out = new Map<number, Entry[]>();
  for (const e of entries) {
    const y = e.date.getUTCFullYear();
    out.set(y, [...(out.get(y) ?? []), e]);
  }
  return [...out];
}
