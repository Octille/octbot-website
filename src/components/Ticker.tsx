import { Fragment } from 'react';
import { tickerExamples } from '@/content/ticker';

/** The scrolling band under the hero. Made-up examples, labelled as such: nothing here is live. */
export function Ticker() {
  const items = [...tickerExamples, ...tickerExamples];
  return (
    <div className="ticker">
      <span className="ticker-label">EXAMPLE ACTIVITY</span>
      <p className="sr-only">Examples of what happens in OctBot servers (not live): {tickerExamples.join('; ')}.</p>
      <div className="ticker-track" aria-hidden="true">
        {items.map((t, i) => (
          <Fragment key={i}>
            <span>{t}</span>
            <span>✦</span>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
