import { Fragment } from 'react';
import { tickerExamples } from '@/content/ticker';

/** The tilted band under the hero. Made-up examples, labelled as such, and hidden from screen readers. */
export function Ticker() {
  const items = [...tickerExamples, ...tickerExamples];
  return (
    <div className="ticker-wrap" aria-hidden="true">
      <div className="ticker">
        <span className="ticker-label">EXAMPLES</span>
        <div className="ticker-track">
          {items.map((t, i) => (
            <Fragment key={i}>
              <span>{t}</span>
              <span>✦</span>
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
