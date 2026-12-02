import { botApi } from '@/server/botApi';
import { botError, guard, json, validGuildId } from '@/server/guard';
import { musicSearchLimit } from '@/server/rateLimit';

/** "Add a song" suggestions as you type (the same as /play's), at most 4. */
export async function GET(request: Request, { params }: { params: Promise<{ guildId: string }> }) {
  const { guildId } = await params;
  if (!validGuildId(guildId)) return json(404, { error: 'Unknown server.' });
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 200);
  if (q.length < 2) return json(200, { results: [] });
  const g = await guard(request, false);
  if (!g.ok) return g.res;
  if (!musicSearchLimit.allow(g.userId)) return json(429, { error: 'Slow down.' });
  try {
    return json(200, { results: await botApi.musicSearch(g.cfg, g.session, guildId, q) });
  } catch (e) {
    return botError(e);
  }
}
