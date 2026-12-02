import { OAUTH_COOKIE, dashboardConfig } from '@/server/config';
import { newOAuthRequest } from '@/server/discord';
import { cookieHeader, seeOther } from '@/server/http';
import { authLimit, clientIp } from '@/server/rateLimit';

/** "Sign in with Discord": a plain link here, answered with a redirect to Discord (a form POST would be blocked by the CSP's form-action). */
export async function GET() {
  const cfg = dashboardConfig();
  if (!cfg) return seeOther('/dashboard');
  if (!authLimit.allow(await clientIp())) return new Response('Too many attempts. Try again in a minute.', { status: 429 });

  const { url, state, verifier } = newOAuthRequest(cfg);
  return new Response(null, {
    status: 302,
    headers: {
      location: url,
      'cache-control': 'no-store',
      // Lax, not Strict: the browser must send it back on the redirect from discord.com. Ten minutes to log in.
      'set-cookie': cookieHeader(OAUTH_COOKIE, `${state}.${verifier}`, 600),
    },
  });
}
