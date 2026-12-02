/**
 * Site-wide settings and feature flags. Flipping a flag is a one-line change plus a deploy.
 * Date-based values (the hero badge, /winter) switch on their own: the home page re-renders hourly.
 */

const CLIENT_ID = '741776473613926490';
const INVITE_PERMISSIONS = '845799591636102';

export const site = {
  name: 'OctBot',
  url: 'https://octbot.xyz',
  email: 'support@octbot.xyz',
  /** The support server's invite. */
  supportUrl: 'https://discord.gg/jk96Ws5DAx',
  inviteUrl: `https://discord.com/oauth2/authorize?client_id=${CLIENT_ID}&permissions=${INVITE_PERMISSIONS}&scope=bot+applications.commands`,
  voteUrl: `https://top.gg/bot/${CLIENT_ID}/vote`,
  topggUrl: `https://top.gg/bot/${CLIENT_ID}`,
} as const;

export const features = {
  /** 'soon' until Message Content is approved for the real bot (bot repo, docs/TTS.md); then 'live'. */
  tts: 'soon' as 'soon' | 'live',
  /** The web dashboard (docs/ARCHITECTURE.md §3). */
  dashboard: 'live' as 'soon' | 'live',
  /** Premium stays coming soon; no prices until phase 4. */
  premium: 'soon' as 'soon' | 'live',
};

/** The winter event (bot repo, content/winter.ts). */
export const winter = {
  start: new Date('2026-12-18T00:00:00Z'),
  end: new Date('2027-01-02T00:00:00Z'),
};

/**
 * The sticker above the hero logo. The first entry whose `until` hasn't passed is shown; after the
 * last one, `heroBadgeFallback` (null = no badge).
 */
export const heroBadges: { text: string; until: Date }[] = [
  { text: 'Winter event: Dec 18 – Jan 2', until: winter.end },
];
export const heroBadgeFallback: string | null = features.tts === 'live' ? 'NEW · text-to-speech is here' : null;

export function heroBadge(now: Date): string | null {
  return heroBadges.find((b) => now < b.until)?.text ?? heroBadgeFallback;
}

export const isWinterListed = (now: Date) => now < winter.end;
