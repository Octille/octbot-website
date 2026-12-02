import { botApi } from '@/server/botApi';
import { SESSION_COOKIE, dashboardConfig } from '@/server/config';
import { cookieHeader, seeOther } from '@/server/http';
import { authLimit, clientIp } from '@/server/rateLimit';
import { currentSession, sameSecret } from '@/server/session';

/**
 * Log out (this browser, or everywhere). A form POST with the session's CSRF token, and only from
 * our own pages: the Origin header must be this site.
 */
export async function POST(request: Request) {
  const cfg = dashboardConfig();
  if (!cfg) return seeOther('/dashboard');
  if (!authLimit.allow(await clientIp())) return new Response('Too many attempts. Try again in a minute.', { status: 429 });
  if (request.headers.get('origin') !== new URL(cfg.siteUrl).origin) return new Response('Forbidden', { status: 403 });

  const current = await currentSession(cfg);
  if (current.state === 'down') return seeOther('/dashboard?error=restarting');
  const clear = { 'set-cookie': cookieHeader(SESSION_COOKIE, '', 0) };
  if (current.state === 'none') return seeOther('/dashboard', clear);

  const form = await request.formData().catch(() => null);
  const csrf = form?.get('csrf');
  if (typeof csrf !== 'string' || !sameSecret(csrf, current.session.csrf)) return new Response('Forbidden', { status: 403 });

  try {
    await botApi.deleteSession(cfg, current.id, form?.get('everywhere') === '1');
  } catch {
    return seeOther('/dashboard?error=restarting');
  }
  return seeOther('/dashboard', clear);
}
