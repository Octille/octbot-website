import { botApi } from '@/server/botApi';
import { botError, guard, json, validGuildId } from '@/server/guard';
import { musicQueueLimit } from '@/server/rateLimit';

/**
 * More of a long queue (the polled state lists the first 100): ?offset=100&limit=100. Positions are
 * absolute (offset 100 → #101). Anyone in the server can read it; the bot checks membership.
 */
export async function GET(request: Request, { params }: { params: Promise<{ guildId: string }> }) {
  const { guildId } = await params;
  if (!validGuildId(guildId)) return json(404, { error: 'Unknown server.' });
  const q = new URL(request.url).searchParams;
  const offset = Number(q.get('offset') ?? 0);
  const limit = Number(q.get('limit') ?? 100);
  if (!Number.isInteger(offset) || offset < 0 || offset > 10000 || !Number.isInteger(limit) || limit < 1 || limit > 100) return json(400, { error: 'Bad request.' });
  const g = await guard(request, false);
  if (!g.ok) return g.res;
  if (!musicQueueLimit.allow(g.userId)) return json(429, { error: 'Slow down.' });
  try {
    return json(200, await botApi.musicQueue(g.cfg, g.session, guildId, offset, limit));
  } catch (e) {
    return botError(e);
  }
}
