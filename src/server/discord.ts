import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import type { DashboardConfig } from './config';

/**
 * Discord OAuth2: authorization code flow with PKCE and `state`, scopes `identify guilds` (no email).
 * The access token is used once, at the callback, to read who you are and which servers you manage,
 * and then revoked: the website never keeps a Discord token.
 */

const API = 'https://discord.com/api/v10';
const SCOPES = 'identify guilds';
const ADMINISTRATOR = 0x8n;
const MANAGE_GUILD = 0x20n;
/** Discord returns at most 200 servers per call, which is also our cap. */
const MAX_SERVERS = 200;

export const redirectUri = (cfg: DashboardConfig) => `${cfg.siteUrl}/api/auth/callback`;

export function newOAuthRequest(cfg: DashboardConfig) {
  const state = randomBytes(16).toString('base64url');
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const url = new URL('https://discord.com/oauth2/authorize');
  url.search = new URLSearchParams({
    response_type: 'code',
    client_id: cfg.clientId,
    scope: SCOPES,
    redirect_uri: redirectUri(cfg),
    state,
    code_challenge: challenge,
    code_challenge_method: 'S256',
    prompt: 'none',
  }).toString();
  return { url: url.toString(), state, verifier };
}

const basicAuth = (cfg: DashboardConfig) => `Basic ${Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString('base64')}`;

export interface DiscordLogin {
  userId: string;
  username: string;
  /** The @handle. */
  handle: string;
  avatar: string | null;
  /** Servers where you're the owner or have Administrator or Manage Server (by Discord's word at login; the bot re-checks live). */
  managedGuildIds: string[];
  /** Their names and icons (for "Add OctBot" cards on the ones without it). */
  managed: { id: string; name: string; icon: string | null }[];
  /** Every server you're in: the bot keeps only the ones it's also in (music-only servers). */
  memberGuildIds: string[];
}

export async function completeLogin(cfg: DashboardConfig, code: string, verifier: string): Promise<DiscordLogin> {
  const tokenRes = await fetch(`${API}/oauth2/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: basicAuth(cfg) },
    body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri(cfg), code_verifier: verifier }),
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!tokenRes.ok) throw new Error(`token exchange failed (${tokenRes.status})`);
  const token = (await tokenRes.json()) as { access_token: string; scope: string };
  try {
    if (!token.scope.split(' ').includes('guilds')) throw new Error('the guilds scope was not granted');
    const auth = { authorization: `Bearer ${token.access_token}` };
    const [userRes, guildsRes] = await Promise.all([
      fetch(`${API}/users/@me`, { headers: auth, cache: 'no-store', signal: AbortSignal.timeout(10_000) }),
      fetch(`${API}/users/@me/guilds?limit=${MAX_SERVERS}`, { headers: auth, cache: 'no-store', signal: AbortSignal.timeout(10_000) }),
    ]);
    if (!userRes.ok || !guildsRes.ok) throw new Error(`Discord lookup failed (${userRes.status}/${guildsRes.status})`);
    const user = (await userRes.json()) as { id: string; username: string; global_name: string | null; avatar: string | null };
    const guilds = (await guildsRes.json()) as { id: string; name: string; icon: string | null; owner: boolean; permissions: string }[];
    const managed = guilds.filter((g) => g.owner || (BigInt(g.permissions) & (ADMINISTRATOR | MANAGE_GUILD)) !== 0n).slice(0, MAX_SERVERS);
    return {
      userId: user.id,
      username: user.global_name || user.username,
      handle: user.username,
      avatar: user.avatar,
      managedGuildIds: managed.map((g) => g.id),
      managed: managed.map((g) => ({ id: g.id, name: g.name.slice(0, 100), icon: g.icon })),
      memberGuildIds: guilds.map((g) => g.id).slice(0, MAX_SERVERS),
    };
  } finally {
    // We're done with the token: revoke it so it can't be used again, even if it leaked
    await fetch(`${API}/oauth2/token/revoke`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', authorization: basicAuth(cfg) },
      body: new URLSearchParams({ token: token.access_token, token_type_hint: 'access_token' }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    }).catch(() => {});
  }
}

export const avatarUrl = (userId: string, avatar: string | null) =>
  avatar ? `https://cdn.discordapp.com/avatars/${userId}/${avatar}.png?size=64` : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(userId) >> 22n) % 6n)}.png`;
export const serverIconUrl = (id: string, icon: string | null) => (icon ? `https://cdn.discordapp.com/icons/${id}/${icon}.png?size=96` : null);
