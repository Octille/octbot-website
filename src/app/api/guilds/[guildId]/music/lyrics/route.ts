import { BotApiError, botApi } from '@/server/botApi';
import { botError, guard, json, validGuildId } from '@/server/guard';
import { musicLyricsLimit } from '@/server/rateLimit';

/**
 * Lyrics for the song playing now. The page asks once per song (not on every poll). Anyone in the
 * server can read them; the bot checks membership. Never cached: `json` sends no-store.
 */
export async function GET(request: Request, { params }: { params: Promise<{ guildId: string }> }) {
  const { guildId } = await params;
  if (!validGuildId(guildId)) return json(404, { error: 'Unknown server.' });
  const g = await guard(request, false);
  if (!g.ok) return g.res;
  if (!musicLyricsLimit.allow(g.userId)) return json(429, { error: 'Slow down.' });
  try {
    return json(200, await botApi.musicLyrics(g.cfg, g.session, guildId));
  } catch (e) {
    // 404 from the bot: lyrics are turned off (or OctBot left), so the page hides the panel
    if (e instanceof BotApiError && e.kind === 'not-found') return json(404, { off: true });
    return botError(e);
  }
}
