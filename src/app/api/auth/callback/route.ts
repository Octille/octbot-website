import { cookies } from 'next/headers';
import { BotApiError, botApi } from '@/server/botApi';
import { OAUTH_COOKIE, SESSION_COOKIE, SESSION_DAYS, dashboardConfig, isAllowed } from '@/server/config';
import { completeLogin } from '@/server/discord';
import { cookieHeader, seeOther } from '@/server/http';
import { authLimit, clientIp } from '@/server/rateLimit';
import { newToken, sameSecret, sessionId } from '@/server/session';

/** Discord sends the browser back here after "Authorize" (or "Cancel"). */
export async function GET(request: Request) {
  const cfg = dashboardConfig();
  if (!cfg) return seeOther('/dashboard');
  if (!authLimit.allow(await clientIp())) return new Response('Too many attempts. Try again in a minute.', { status: 429 });

  // The login cookie is single-use: cleared whatever happens next
  const clear = { 'set-cookie': cookieHeader(OAUTH_COOKIE, '', 0) };
  const fail = (reason: string) => seeOther(`/dashboard?error=${reason}`, clear);

  const params = new URL(request.url).searchParams;
  if (params.get('error')) return fail('cancelled');
  const code = params.get('code');
  const state = params.get('state');
  const [expectedState, verifier] = ((await cookies()).get(OAUTH_COOKIE)?.value ?? '').split('.');
  // A missing or different state means this callback didn't come from a login started in this browser
  if (!code || !state || !expectedState || !verifier || !sameSecret(state, expectedState)) return fail('expired');

  let login;
  try {
    login = await completeLogin(cfg, code, verifier);
  } catch {
    return fail('discord');
  }
  // While the allowlist is on, nobody else gets a session
  if (!isAllowed(cfg, login.userId)) return fail('notyet');

  const token = newToken();
  try {
    await botApi.createSession(cfg, {
      id: sessionId(token),
      userId: login.userId,
      username: login.username,
      handle: login.handle,
      avatar: login.avatar,
      guildIds: login.managedGuildIds,
      managed: login.managed,
      memberGuildIds: login.memberGuildIds,
      csrf: newToken(),
    });
  } catch (e) {
    return fail(e instanceof BotApiError && e.kind === 'down' ? 'restarting' : 'failed');
  }

  const headers = new Headers({ location: '/dashboard', 'cache-control': 'no-store' });
  headers.append('set-cookie', clear['set-cookie']);
  headers.append('set-cookie', cookieHeader(SESSION_COOKIE, token, SESSION_DAYS * 86_400));
  return new Response(null, { status: 303, headers });
}
