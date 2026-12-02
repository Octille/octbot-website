import { site } from '@/config/site';
import type { Faq as FaqItem } from '@/content/faq';

/** Native <details>, so the answers work (and are findable) without JavaScript. The first one starts open. */
export function Faq({ items }: { items: FaqItem[] }) {
  return (
    <section id="faq" className="wrap">
      <div className="grid12 faq">
        <div className="faq-side">
          <span className="cmd-chip"># support</span>
          <h2 className="h2">Questions, answered.</h2>
          <p>Something else? Ask in the <a href={site.supportUrl}>support server</a> or email <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
        </div>
        <div className="faq-list">
          {items.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
