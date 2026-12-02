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
  /** DASHBOARD_ALLOWED_USERS (comma-separated Discord user IDs): while set, only these users can sign in. Null = everyone. */
  allowedUsers: ReadonlySet<string> | null;
  /** DASHBOARD_EDIT_USERS: while set, only these users can change settings; everyone else gets the read-only view. Null = every admin. */
  editUsers: ReadonlySet<string> | null;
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
    allowedUsers: parseAllowlist(process.env.DASHBOARD_ALLOWED_USERS),
    editUsers: parseAllowlist(process.env.DASHBOARD_EDIT_USERS),
  };
}

function parseAllowlist(raw: string | undefined): ReadonlySet<string> | null {
  const ids = (raw ?? '').split(',').map((s) => s.trim()).filter((s) => /^\d{17,20}$/.test(s));
  return raw?.trim() ? new Set(ids) : null;
}

export const isAllowed = (cfg: DashboardConfig, userId: string) => !cfg.allowedUsers || cfg.allowedUsers.has(userId);
export const canEdit = (cfg: DashboardConfig, userId: string) => !cfg.editUsers || cfg.editUsers.has(userId);

/** Cookies are `__Host-` (Secure, no Domain, Path=/): they can't be set by a subdomain or sent over http. */
export const SESSION_COOKIE = '__Host-octbot_session';
export const OAUTH_COOKIE = '__Host-octbot_oauth';
export const SESSION_DAYS = 7;
