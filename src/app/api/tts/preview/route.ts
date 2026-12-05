import { botApi } from '@/server/botApi';
import { botError, guard, json } from '@/server/guard';
import { ttsPreviewLimit } from '@/server/rateLimit';

/**
 * A TTS voice's preview sentence: GET ?voice=<key>&speed=slow|normal|fast, answered with the bot's
 * audio (so an <audio> can play it straight from here). Signed-in visitors only; it's never user text.
 */
export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const voice = q.get('voice') ?? '';
  const speed = q.get('speed');
  if (!/^[a-z0-9-]{1,40}$/.test(voice) || (speed && !['slow', 'normal', 'fast'].includes(speed))) return json(400, { error: 'Bad request.' });
  const g = await guard(request, false);
  if (!g.ok) return g.res;
  if (!ttsPreviewLimit.allow(g.userId)) return json(429, { error: 'Too many previews. Wait a minute.' });
  try {
    const audio = await botApi.ttsPreview(g.cfg, g.session, voice, speed ?? undefined);
    // The same voice and speed always sound the same: the browser may keep it for a while
    return new Response(audio.bytes, { headers: { 'content-type': audio.type, 'cache-control': 'private, max-age=3600' } });
  } catch (e) {
    return botError(e);
  }
}
