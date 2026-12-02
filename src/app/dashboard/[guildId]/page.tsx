import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { DashboardApp } from '@/components/dashboard/app/DashboardApp';
import { Notice, Shell } from '@/components/dashboard/Shell';
import { features } from '@/config/site';
import { BotApiError, botApi, type MusicState, type ServerLists, type SettingsView } from '@/server/botApi';
import { canEdit, dashboardConfig } from '@/server/config';
import { readLimit } from '@/server/rateLimit';
import { currentSession } from '@/server/session';

export const metadata: Metadata = { title: 'Server dashboard', robots: { index: false } };
export const dynamic = 'force-dynamic';

/**
 * One server. With Manage Server (checked live by the bot): every section. Without it but as a
 * member: Music only. The bot answers 403 for settings to anyone without Manage Server.
 */
export default async function ServerDashboard({ params }: { params: Promise<{ guildId: string }> }) {
  const cfg = dashboardConfig();
  if (!cfg) redirect('/dashboard');
  const { guildId } = await params;
  if (!/^\d{17,20}$/.test(guildId)) redirect('/dashboard');

  const current = await currentSession(cfg);
  if (current.state !== 'ok') redirect('/dashboard');
  const { session } = current;
  if (!readLimit.allow(session.userId)) return <Shell session={session}><Notice title="Slow down"><p>Too many requests. Try again in a minute.</p></Notice></Shell>;

  const forbidden = (
    <Shell session={session}>
      <Notice title="You can’t see this server">
        <p>You need to be a member of it, and OctBot has to be there too.</p>
        <p><a href="/dashboard">Back to your servers</a></p>
      </Notice>
    </Shell>
  );

  let view: SettingsView | null = null;
  let music: MusicState | null = null;
  let lists: ServerLists;
  try {
    [view, music, lists] = await Promise.all([
      botApi.settings(cfg, current.id, guildId).catch((e) => {
        // No Manage Server: the music page only
        if (e instanceof BotApiError && e.kind === 'forbidden') return null;
        throw e;
      }),
      botApi.musicState(cfg, current.id, guildId).catch((e) => {
        if (e instanceof BotApiError && (e.kind === 'forbidden' || e.kind === 'not-found' || e.kind === 'rate-limited')) return null;
        throw e;
      }),
      botApi.servers(cfg, current.id),
    ]);
  } catch (e) {
    if (e instanceof BotApiError && e.kind === 'not-found') return forbidden;
    if (e instanceof BotApiError && e.kind === 'down') redirect('/dashboard');
    throw e;
  }
  if (!view && !music) return forbidden;
  const guild = view?.guild ?? [...lists.servers, ...lists.musicOnly].find((g) => g.id === guildId) ?? { id: guildId, name: 'This server', icon: null };

  return (
    <Shell session={session} wide editing={canEdit(cfg, session.userId)}>
      <DashboardApp guild={guild} initialView={view} initialMusic={music} lists={lists} csrf={session.csrf} editable={canEdit(cfg, session.userId)} ttsLive={features.tts === 'live'} />
    </Shell>
  );
}
