import { targets } from '@/config/site';
import { redirect302 } from '@/server/redirect';

/**
 * /invite: the bot invite. With ?guild_id=<server ID> (the server list's "Add OctBot" cards), Discord
 * opens straight on that server. Only a valid server ID is passed on; nothing else is.
 */
export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  const guild = new URL(request.url).searchParams.get('guild_id');
  return redirect302(guild && /^\d{17,20}$/.test(guild) ? `${targets.invite}&guild_id=${guild}&disable_guild_select=true` : targets.invite);
}
