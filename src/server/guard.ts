import 'server-only';
import { BotApiError } from './botApi';
import { canEdit, dashboardConfig, type DashboardConfig } from './config';
import { currentSession, sameSecret } from './session';

/** A JSON answer that's never cached. */
export function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

export const validGuildId = (id: string) => /^\d{17,20}$/.test(id);

type Guarded = { ok: true; cfg: DashboardConfig; session: string; userId: string } | { ok: false; res: Response };

/**
 * The checks every dashboard API route makes. Reads need a session; changes (`write`) also need our
 * Origin, a JSON body, the session's CSRF token and (while DASHBOARD_EDIT_USERS is set) the allowlist.
 */
export async function guard(request: Request, write: boolean): Promise<Guarded> {
  const cfg = dashboardConfig();
  if (!cfg) return { ok: false, res: json(404, { error: 'The dashboard is off.' }) };
  if (write) {
    if (request.headers.get('origin') !== new URL(cfg.siteUrl).origin) return { ok: false, res: json(403, { error: 'Forbidden' }) };
    if (!request.headers.get('content-type')?.startsWith('application/json')) return { ok: false, res: json(415, { error: 'Expected JSON.' }) };
  }
  const current = await currentSession(cfg);
  if (current.state === 'down') return { ok: false, res: json(503, { error: 'OctBot is restarting. Try again in a minute.' }) };
  if (current.state === 'none') return { ok: false, res: json(401, { error: 'You were signed out. Sign in again.' }) };
  if (write) {
    const csrf = request.headers.get('x-csrf-token');
    if (!csrf || !sameSecret(csrf, current.session.csrf)) return { ok: false, res: json(403, { error: 'Forbidden' }) };
    if (!canEdit(cfg, current.session.userId)) return { ok: false, res: json(403, { error: 'Editing isn’t open to everyone yet. Use the commands in Discord.' }) };
  }
  return { ok: true, cfg, session: current.id, userId: current.session.userId };
}

/** Reads a small JSON body (8 KB at most), or null. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const raw = await request.text();
  if (raw.length > 8192) return null;
  try {
    const v = JSON.parse(raw);
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}

/** The bot API's errors as answers for the page. */
export function botError(e: unknown): Response {
  if (e instanceof BotApiError) {
    if (e.kind === 'down') return json(503, { error: 'OctBot is restarting. Try again in a minute.' });
    if (e.kind === 'forbidden' || e.kind === 'not-found') return json(403, { error: 'You’re not in this server, or OctBot left it.' });
    if (e.kind === 'unauthorized') return json(401, { error: 'You were signed out. Sign in again.' });
    if (e.kind === 'rate-limited') return json(429, { error: 'Slow down.' });
    if (e.kind === 'bad') return json(400, { error: 'That isn’t valid.' });
  }
  throw e;
}
