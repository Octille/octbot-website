import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { BotApiError, botApi, type SessionInfo } from './botApi';
import { SESSION_COOKIE, isAllowed, type DashboardConfig } from './config';

/**
 * Dashboard sessions. The cookie holds a random 32-byte token; the bot stores only its SHA-256 hash
 * (as the session's id), so a database leak doesn't hand out working sessions.
 */

export const newToken = () => randomBytes(32).toString('base64url');
export const sessionId = (token: string) => createHash('sha256').update(token).digest('hex');

export function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export type SessionState =
  | { state: 'ok'; id: string; session: SessionInfo }
  | { state: 'none' }
  /** The bot didn't answer (usually a restart): keep the cookie and say so, don't log anyone out. */
  | { state: 'down' };

export async function currentSession(cfg: DashboardConfig): Promise<SessionState> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return { state: 'none' };
  const id = sessionId(token);
  try {
    const session = await botApi.lookupSession(cfg, id);
    // Taken off the allowlist since signing in: treated as signed out
    return session && isAllowed(cfg, session.userId) ? { state: 'ok', id, session } : { state: 'none' };
  } catch (e) {
    if (e instanceof BotApiError && e.kind !== 'down') return { state: 'none' };
    return { state: 'down' };
  }
}
