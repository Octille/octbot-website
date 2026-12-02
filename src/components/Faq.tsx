import { site } from '@/config/site';
import type { Faq as FaqItem } from '@/content/faq';

/** Native <details>, so the answers work (and are findable) without JavaScript. The first one starts open, as in the design. */
export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <section id="faq" className="wrap faq">
      <div className="faq-side">
        <p className="kicker">07 · faq</p>
        <h2 className="h2">Questions, answered.</h2>
        <p>Something else? Join the <a href={site.supportUrl}>support server</a> or email <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
      </div>
      <div className="faq-list">
        {items.map((f, i) => (
          <details key={f.q} open={i === 0}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
