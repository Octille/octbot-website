'use client';

import { useEffect, useState } from 'react';
import { burst, centreOf, floatText } from '../fx';
import { Icon } from '../icons';

/** The hero's chest drop: Claim really claims (a coin burst), then a new chest drops a few seconds later. */
export function ClaimChest() {
  const [claimed, setClaimed] = useState(false);
  useEffect(() => {
    if (!claimed) return;
    const t = setTimeout(() => setClaimed(false), 5000);
    return () => clearTimeout(t);
  }, [claimed]);
  return (
    <div className="dc-card pad" style={{ transform: 'rotate(-1.2deg)' }}>
      <div className="dc-embed mint row">
        <img className={claimed ? undefined : 'bob fast'} src="/icons/drop.brand.png" alt="" width={34} height={34} style={claimed ? { opacity: 0.4 } : undefined} />
        <div className="grow" aria-live="polite">
          <p className="strong">{claimed ? 'You claimed it!' : 'A chest dropped!'}</p>
          <p className="small">{claimed ? '+250 coins. Another one drops soon.' : 'First to click it wins.'}</p>
        </div>
        <button
          type="button"
          className="dbtn green tap play"
          disabled={claimed}
          onClick={(e) => {
            const c = centreOf(e.currentTarget);
            burst(c.x, c.y);
            floatText(c.x, c.y - 12, '+250 coins');
            setClaimed(true);
          }}
        >
          {claimed ? <>Claimed <Icon name="check" /></> : 'Claim'}
        </button>
      </div>
    </div>
  );
}
