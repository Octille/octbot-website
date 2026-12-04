'use client';

import { useState } from 'react';
import { SectionHead } from './SectionHead';
import { Icon } from '../icons';

// The real dashboard's setup checklist and change types (bot repo, setupChecks.ts and CHANGE_LABELS)
const SETUP = [
  { key: 'modlog', label: 'Mod log' },
  { key: 'rewards', label: 'Reward roles' },
  { key: 'drops', label: 'Chat drops' },
  { key: 'events', label: 'Weekly events' },
  { key: 'voicestatus', label: 'Song in the voice status' },
];
const QUICK = [
  { key: 'gambling', label: 'Gambling' },
  { key: 'drops', label: 'Drops' },
  { key: 'doublexp', label: 'Weekend double XP' },
  { key: 'voicestatus', label: 'Song in the voice status' },
];

/** A look at the web dashboard. Only local state: nothing is saved anywhere. */
export function DashboardPreview({ signInLine }: { signInLine: string }) {
  const [done, setDone] = useState<Record<string, boolean>>({ voicestatus: true });
  const [sw, setSw] = useState<Record<string, boolean>>({ gambling: true, drops: false, doublexp: false, voicestatus: true });
  const count = SETUP.filter((s) => done[s.key]).length;

  return (
    <section id="dashboard" className="wrap">
      <SectionHead cmd="/dashboard" title="Your server, in the browser.">
        <div className="head-side">
          <p className="sub">{signInLine}</p>
          <a className="btn btn-primary sm" href="/dashboard">Open the dashboard</a>
        </div>
      </SectionHead>
      <div className="dp">
        <span className="stk gold hide-sm" style={{ top: -16, left: 40, transform: 'rotate(-5deg)' }} aria-hidden="true">a checklist for every server</span>
        <span className="stk mint hide-sm" style={{ top: -16, right: 60, transform: 'rotate(4deg)' }} aria-hidden="true">see who changed what</span>
        <div className="browser">
          <div className="browser-top">
            <span className="dots" aria-hidden="true"><span /><span /><span /></span>
            <span className="addr">octbot.xyz/dashboard/your-server</span>
          </div>
          <div className="dp-cols">
            <div className="dp-card grow-more">
              <div className="dp-card-head">
                <h3>Setup</h3>
                <span>{count} of {SETUP.length} done</span>
              </div>
              <ul className="dp-list">
                {SETUP.map((s) => (
                  <li key={s.key}>
                    {done[s.key] ? <span className="chk on" role="img" aria-label="Done"><Icon name="check" /></span> : <span className="chk" role="img" aria-label="To do" />}
                    <span className="grow">{s.label}</span>
                    {!done[s.key] && (
                      <button type="button" className="dp-setup" onClick={() => setDone({ ...done, [s.key]: true })}>
                        Set up<span className="sr-only"> {s.label}</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
            <div className="dp-card">
              <h3>Quick switches</h3>
              {QUICK.map((g) => (
                <div className="dp-switch-row" key={g.key}>
                  <span>{g.label}</span>
                  <button type="button" role="switch" className="mini-switch" aria-checked={!!sw[g.key]} aria-label={g.label} onClick={() => setSw({ ...sw, [g.key]: !sw[g.key] })}>
                    <span />
                  </button>
                </div>
              ))}
            </div>
            <div className="dp-card">
              <h3>Recent changes</h3>
              <ul className="dp-list plain">
                <li><span><b>oct</b> turned on Gambling</span></li>
                <li><span><b>oct</b> set the level-up channel</span></li>
                <li><span><b>oct</b> set the mod-log channel</span></li>
              </ul>
            </div>
          </div>
        </div>
      </div>
      <p className="note center">preview only · try the switches</p>
    </section>
  );
}
