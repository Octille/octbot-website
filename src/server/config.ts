import 'server-only';

/**
 * Dashboard settings from the environment (docs/ARCHITECTURE.md §3). Read per request, never at
 * module load, so the same image runs with or without them. Missing any one → the dashboard shows
 * "coming soon" instead of a login button.
 */
export interface DashboardConfig {
  /** Where the site is reached, e.g. https://octbot.xyz (local: http://localhost:3000). Redirect URLs are built from this, never from the Host header. */
  siteUrl: string;
  clientId: string;
  clientSecret: string;
  /** The bot's private API, e.g. http://bot:8094. */
  apiUrl: string;
  apiSecret: string;
}

export function dashboardConfig(): DashboardConfig | null {
  const { SITE_URL, DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, DASHBOARD_API_URL, DASHBOARD_API_SECRET } = process.env;
  if (!SITE_URL || !DISCORD_CLIENT_ID || !DISCORD_CLIENT_SECRET || !DASHBOARD_API_URL || !DASHBOARD_API_SECRET) return null;
  if (DASHBOARD_API_SECRET.length < 32) return null;
  return {
    siteUrl: SITE_URL.replace(/\/+$/, ''),
    clientId: DISCORD_CLIENT_ID,
    clientSecret: DISCORD_CLIENT_SECRET,
    apiUrl: DASHBOARD_API_URL.replace(/\/+$/, ''),
    apiSecret: DASHBOARD_API_SECRET,
  };
}

/** Cookies are `__Host-` (Secure, no Domain, Path=/): they can't be set by a subdomain or sent over http. */
export const SESSION_COOKIE = '__Host-octbot_session';
export const OAUTH_COOKIE = '__Host-octbot_oauth';
export const SESSION_DAYS = 7;
