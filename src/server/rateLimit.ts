import 'server-only';
import { headers } from 'next/headers';

/**
 * Fixed-window rate limits, in memory (one website container). Keys are IPs or user IDs; nothing is
 * stored anywhere else, and the maps are cleared every minute.
 */
class RateLimiter {
  private readonly hits = new Map<string, number>();
  private windowStart = 0;
  constructor(private readonly perMinute: number) {}
  allow(key: string, now = Date.now()): boolean {
    if (now - this.windowStart >= 60_000) {
      this.hits.clear();
      this.windowStart = now;
    }
    const n = (this.hits.get(key) ?? 0) + 1;
    this.hits.set(key, n);
    return n <= this.perMinute;
  }
}

/** Login, callback and logout, per IP. */
export const authLimit = new RateLimiter(10);
/** Dashboard pages, per signed-in user. */
export const readLimit = new RateLimiter(60);
/** Settings saves, per user and per server (docs/ARCHITECTURE.md §9). */
export const saveLimitUser = new RateLimiter(20);
export const saveLimitServer = new RateLimiter(60);
/** The music page polls every 3 s while playing; actions and search are per click or keystroke. */
export const musicReadLimit = new RateLimiter(60);
export const musicActionLimit = new RateLimiter(30);
export const musicActionServerLimit = new RateLimiter(90);
export const musicSearchLimit = new RateLimiter(40);
/** Lyrics are fetched once per song, so this is generous. */
export const musicLyricsLimit = new RateLimiter(30);
/** The rest of a long queue, 100 songs a page, when someone scrolls to it. */
export const musicQueueLimit = new RateLimiter(60);
/** TTS voice previews (the bot allows 20 a minute per user too). */
export const ttsPreviewLimit = new RateLimiter(20);

/** The visitor's IP. Only Caddy reaches the site, and Caddy replaces X-Forwarded-For with the real address. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || '?';
}
