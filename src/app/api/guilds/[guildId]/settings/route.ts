import { BotApiError, botApi, type SettingsChange } from '@/server/botApi';
import { canEdit, dashboardConfig } from '@/server/config';
import { saveLimitServer, saveLimitUser } from '@/server/rateLimit';
import { currentSession, sameSecret } from '@/server/session';

/**
 * Save one settings change (docs/ARCHITECTURE.md §9). Only from our own pages: the Origin must be
 * this site, the body JSON, and X-CSRF-Token the session's token. The bot then re-checks Manage
 * Server live, applies the same rules as /settings and refuses a stale `rev` with 409.
 */
export async function POST(request: Request, { params }: { params: Promise<{ guildId: string }> }) {
  const cfg = dashboardConfig();
  if (!cfg) return json(404, { error: 'The dashboard is off.' });
  if (request.headers.get('origin') !== new URL(cfg.siteUrl).origin) return json(403, { error: 'Forbidden' });
  if (!request.headers.get('content-type')?.startsWith('application/json')) return json(415, { error: 'Expected JSON.' });

  const { guildId } = await params;
  if (!/^\d{17,20}$/.test(guildId)) return json(404, { error: 'Unknown server.' });

  const current = await currentSession(cfg);
  if (current.state === 'down') return json(503, { error: 'OctBot is restarting. Try again in a minute.' });
  if (current.state === 'none') return json(401, { error: 'You were signed out. Sign in again.' });
  const csrf = request.headers.get('x-csrf-token');
  if (!csrf || !sameSecret(csrf, current.session.csrf)) return json(403, { error: 'Forbidden' });
  if (!canEdit(cfg, current.session.userId)) return json(403, { error: 'Editing isn’t open to everyone yet. Use /settings in Discord.' });
  if (!saveLimitUser.allow(current.session.userId) || !saveLimitServer.allow(guildId)) return json(429, { error: 'Too many changes. Wait a minute and try again.' });

  const raw = await request.text();
  if (raw.length > 8192) return json(413, { error: 'Too large.' });
  let body: { rev?: unknown; change?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { error: 'Bad request.' });
  }
  if (typeof body.rev !== 'number' || !body.change || typeof body.change !== 'object') return json(400, { error: 'Bad request.' });

  try {
    // The bot validates the change itself (zod); anything it doesn't know is refused there
    const outcome = await botApi.change(cfg, current.id, guildId, body.rev, body.change as SettingsChange);
    return json(outcome.status, outcome);
  } catch (e) {
    if (e instanceof BotApiError) {
      if (e.kind === 'down') return json(503, { error: 'OctBot is restarting. Try again in a minute.' });
      if (e.kind === 'forbidden' || e.kind === 'not-found') return json(403, { error: 'You no longer manage this server, or OctBot left it.' });
      if (e.kind === 'unauthorized') return json(401, { error: 'You were signed out. Sign in again.' });
      if (e.kind === 'bad') return json(400, { error: 'That change isn’t valid.' });
    }
    throw e;
  }
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}
