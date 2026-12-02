import { botApi } from '@/server/botApi';
import { botError, guard, json, readJson, validGuildId } from '@/server/guard';
import { musicActionLimit, musicActionServerLimit, musicReadLimit } from '@/server/rateLimit';

/** What's playing (polled by the page). Anyone in the server can read it; the bot checks membership. */
export async function GET(request: Request, { params }: { params: Promise<{ guildId: string }> }) {
  const { guildId } = await params;
  if (!validGuildId(guildId)) return json(404, { error: 'Unknown server.' });
  const g = await guard(request, false);
  if (!g.ok) return g.res;
  if (!musicReadLimit.allow(g.userId)) return json(429, { error: 'Slow down.' });
  try {
    return json(200, await botApi.musicState(g.cfg, g.session, guildId));
  } catch (e) {
    return botError(e);
  }
}

/**
 * One player action. The bot checks live that you're in its voice channel (the player buttons'
 * rule; Stop follows /leave) and posts it in the music channel.
 */
export async function POST(request: Request, { params }: { params: Promise<{ guildId: string }> }) {
  const { guildId } = await params;
  if (!validGuildId(guildId)) return json(404, { error: 'Unknown server.' });
  const g = await guard(request, true);
  if (!g.ok) return g.res;
  if (!musicActionLimit.allow(g.userId) || !musicActionServerLimit.allow(guildId)) return json(429, { error: 'Too many actions. Wait a minute.' });
  const body = await readJson(request);
  if (!body?.action || typeof body.action !== 'object') return json(400, { error: 'Bad request.' });
  try {
    // The bot validates the action itself (zod)
    const out = await botApi.musicAction(g.cfg, g.session, guildId, body.action);
    return json(out.status, out);
  } catch (e) {
    return botError(e);
  }
}
