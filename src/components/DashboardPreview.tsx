'use client';

import { useState } from 'react';
import { features } from '@/config/site';

interface Toggle {
  key: string;
  label: string;
  desc: string;
  /** Shown but can't be switched (a feature that isn't out yet). */
  locked?: boolean;
}

const ttsLive = features.tts === 'live';

const PANELS: { id: string; label: string; icon: string; title: string; sub: string; items: Toggle[] }[] = [
  {
    id: 'economy', label: 'Economy', icon: 'currency', title: 'Economy', sub: 'Choose which parts of the game run in this server.',
    items: [
      { key: 'gambling', label: 'Casino games', desc: 'Blackjack, slots, roulette and the rest' },
    ],
  },
  {
    id: 'events', label: 'Events', icon: 'drop', title: 'Events', sub: 'Things that happen in your chat on their own.',
    items: [
      { key: 'drops', label: 'Chat drops', desc: 'Random chests, first to click wins' },
      { key: 'raids', label: 'Raid and goal posts', desc: 'Announce the weekly boss and community goals' },
    ],
  },
  {
    id: 'levels', label: 'Levels', icon: 'rank', title: 'Levels', sub: 'XP, level-up messages and reward roles.',
    items: [
      { key: 'levelup', label: 'Level-up messages', desc: 'Announce when someone levels up' },
      { key: 'doublexp', label: 'Weekend double XP', desc: 'Twice the XP on weekends' },
      { key: 'voicexp', label: 'Voice XP', desc: 'Earn XP while talking in voice channels' },
    ],
  },
  {
    id: 'music', label: 'Music', icon: 'music', title: ttsLive ? 'Music and TTS' : 'Music', sub: 'How OctBot behaves in voice channels.',
    items: [
      { key: 'voicestatus', label: 'Song in the channel status', desc: 'Show the song in the voice channel’s status' },
      ttsLive
        ? { key: 'tts', label: 'Text-to-speech', desc: 'Read messages aloud in the call' }
        : { key: 'tts', label: 'Text-to-speech', desc: 'Coming soon', locked: true },
    ],
  },
  {
    id: 'mod', label: 'Moderation', icon: 'moderation', title: 'Moderation', sub: 'The mod log and what goes in it.',
    items: [
      { key: 'modlog', label: 'Mod log', desc: 'Post moderation actions to a channel' },
      { key: 'audit', label: 'Audit log events', desc: 'Include changes from Discord’s audit log' },
    ],
  },
];

const START: Record<string, boolean> = { gambling: true, drops: true, raids: true, levelup: true, doublexp: false, voicexp: true, voicestatus: true, tts: ttsLive, modlog: true, audit: true };

/** A look at the coming web dashboard. Only local state: nothing is saved anywhere. */
export function DashboardPreview() {
  const [panelId, setPanelId] = useState(PANELS[0].id);
  const [sw, setSw] = useState(START);
  const panel = PANELS.find((p) => p.id === panelId) ?? PANELS[0];

  return (
    <section id="dashboard" className="wrap">
      <div className="section-head">
        <div>
          <p className="kicker">03 · dashboard</p>
          <h2 className="h2 h2-row">A dashboard for admins. <span className="soon">{features.dashboard === 'soon' ? 'COMING SOON' : 'READ-ONLY FOR NOW'}</span></h2>
        </div>
        <p className="lede">
          Everything in <code className="cmd">/settings</code>, on a proper web dashboard. Sign in with Discord and set things up from your browser.
        </p>
      </div>

      <div className="browser tilt">
        <div className="browser-top">
          <span className="dots" aria-hidden="true"><span /><span /><span /></span>
          <span className="addr">octbot.xyz/dashboard/your-server</span>
        </div>
        <div className="dash">
          <div className="dash-nav">
            <div className="dash-server">
              <img loading="lazy" src="/img/oct-avatar-64.webp" alt="" />
              <div style={{ minWidth: 0 }}>
                <p className="n">Your Server</p>
                <p className="s">Switch server ▾</p>
              </div>
            </div>
            <nav aria-label="Dashboard preview sections">
              {PANELS.map((p) => (
                <button key={p.id} type="button" aria-current={p.id === panel.id} onClick={() => setPanelId(p.id)}>
                  <img loading="lazy" src={`/icons/${p.icon}.brand.png`} alt="" />
                  {p.label}
                </button>
              ))}
            </nav>
          </div>
          <div className="dash-panel">
            <h3>{panel.title}</h3>
            <p className="sub">{panel.sub}</p>
            <div className="toggles">
              {panel.items.map((g) => (
                <div className="toggle" key={g.key}>
                  <div style={{ minWidth: 0 }}>
                    <p className="l">{g.label}</p>
                    <p className="d">{g.desc}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    className="switch"
                    aria-checked={!!sw[g.key]}
                    aria-label={g.label}
                    disabled={g.locked}
                    onClick={() => setSw({ ...sw, [g.key]: !sw[g.key] })}
                  >
                    <span />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="preview-note">preview only · try the switches</p>
      {features.dashboard === 'live' && (
        <p className="center" style={{ marginTop: 18 }}>
          <a className="btn btn-primary" href="/dashboard">Open the dashboard</a>
        </p>
      )}
    </section>
  );
}
