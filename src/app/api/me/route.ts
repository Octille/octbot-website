import { dashboardConfig } from '@/server/config';
import { avatarUrl } from '@/server/discord';
import { json } from '@/server/guard';
import { currentSession } from '@/server/session';

/**
 * Who's signed in, for the nav on every page. The pages themselves stay the same for everyone
 * (cacheable); this answer is per person and never cached. The CSRF token is for the log-out forms.
 */
export async function GET() {
  const cfg = dashboardConfig();
  if (!cfg) return json(200, { signedIn: false });
  const current = await currentSession(cfg);
  if (current.state !== 'ok') return json(200, { signedIn: false });
  const s = current.session;
  return json(200, { signedIn: true, name: s.username, handle: s.handle, avatar: avatarUrl(s.userId, s.avatar), csrf: s.csrf });
}
