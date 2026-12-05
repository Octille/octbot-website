/**
 * Site-wide settings and feature flags. Flipping a flag is a one-line change plus a deploy.
 * Date-based values (the hero badge, the season ticket, /winter, changelog entries) switch on their
 * own: those pages re-render hourly.
 */

const CLIENT_ID = '741776473613926490';
const INVITE_PERMISSIONS = '845799591636102';

export const site = {
  name: 'OctBot',
  url: 'https://octbot.xyz',
  email: 'support@octbot.xyz',
  // Short links on this site (app/invite, app/support, app/vote redirect to `targets` below), so
  // every button uses them and the real URLs live in one place
  supportUrl: '/support',
  inviteUrl: '/invite',
  voteUrl: '/vote',
  topggUrl: `https://top.gg/bot/${CLIENT_ID}`,
} as const;

/** Where the short links go (temporary 302s, so these can change any time). */
export const targets = {
  invite: `https://discord.com/oauth2/authorize?client_id=${CLIENT_ID}&permissions=${INVITE_PERMISSIONS}&scope=bot+applications.commands`,
  support: 'https://discord.gg/jk96Ws5DAx',
  vote: `https://top.gg/bot/${CLIENT_ID}/vote`,
};

export const features = {
  /** 'live' since Discord approved Message Content (bot repo, docs/TTS.md). The dashboard prefers the bot's own features.tts when it sends one. */
  tts: 'live' as 'soon' | 'live',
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

/** Seasons (bot repo, SEASON_1_START on the VM and seasonRules.lengthDays): back to back, 30 days each. */
export const seasons = {
  firstStart: new Date('2026-12-10T00:00:00Z'),
  lengthDays: 30,
};

const DAY = 86_400_000;

/** The season ticket in the hero: the season running now (and days left), or the days until Season 1. */
export function seasonNow(now: Date): { number: number; daysLeft: number } | { startsIn: number } {
  const since = now.getTime() - seasons.firstStart.getTime();
  if (since < 0) return { startsIn: Math.ceil(-since / DAY) };
  const length = seasons.lengthDays * DAY;
  const index = Math.floor(since / length);
  return { number: index + 1, daysLeft: Math.ceil((length - (since % length)) / DAY) };
}

/**
 * The sticker above the hero headline: a countdown to the winter event, then "on until"; after it
 * ends, `heroBadgeFallback` (null = no badge). Links to the changelog.
 */
export const heroBadgeFallback: string | null = features.tts === 'live' ? 'NEW · text-to-speech is here' : null;

export function heroBadge(now: Date): string | null {
  if (now < winter.start) {
    const n = Math.ceil((winter.start.getTime() - now.getTime()) / DAY);
    return `Winter event in ${n} ${n === 1 ? 'day' : 'days'}`;
  }
  if (now < winter.end) return 'The winter event is on until Jan 2';
  return heroBadgeFallback;
}

export const isWinterListed = (now: Date) => now < winter.end;
