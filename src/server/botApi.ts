import 'server-only';
import { createHash, createHmac } from 'node:crypto';
import type { DashboardConfig } from './config';

/**
 * The bot's private dashboard API (only reachable on the VM's Docker network). Every request is
 * signed: HMAC-SHA256 over "<timestamp>\n<METHOD>\n<path>\n<sha256(body)>" with DASHBOARD_API_SECRET,
 * and the bot rejects anything older than 60 seconds. The bot decides who may see what from the
 * session; the website never passes a user ID of its own.
 */

/** Why a call failed, so pages can tell "you can't see this" from "the bot is restarting". */
export class BotApiError extends Error {
  constructor(
    readonly kind: 'down' | 'unauthorized' | 'forbidden' | 'not-found' | 'rate-limited' | 'bad',
    readonly status = 0,
  ) {
    super(`bot API: ${kind}${status ? ` (${status})` : ''}`);
  }
}

const KIND: Record<number, BotApiError['kind']> = { 401: 'unauthorized', 403: 'forbidden', 404: 'not-found', 429: 'rate-limited', 503: 'down' };

export function sign(secret: string, timestamp: string, method: string, path: string, body: string): string {
  const bodyHash = createHash('sha256').update(body).digest('hex');
  return createHmac('sha256', secret).update(`${timestamp}\n${method}\n${path}\n${bodyHash}`).digest('hex');
}

async function call<T>(cfg: DashboardConfig, path: string, payload: unknown): Promise<T | null> {
  const body = JSON.stringify(payload);
  const timestamp = String(Date.now());
  let res: Response;
  try {
    res = await fetch(`${cfg.apiUrl}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-octbot-timestamp': timestamp, 'x-octbot-signature': sign(cfg.apiSecret, timestamp, 'POST', path, body) },
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw new BotApiError('down');
  }
  if (res.status === 204) return null;
  if (!res.ok) throw new BotApiError(KIND[res.status] ?? (res.status >= 500 ? 'down' : 'bad'), res.status);
  return (await res.json()) as T;
}

export interface SessionInfo {
  userId: string;
  username: string;
  avatar: string | null;
  csrf: string;
}

export interface ServerSummary {
  id: string;
  name: string;
  icon: string | null;
}

export interface ModLogCategoryView {
  key: string;
  label: string;
  blurb: string;
  on: boolean;
}

/** One server's settings as the dashboard shows them (bot: services/dashboardApi.ts, settingsView). */
export interface SettingsView {
  guild: ServerSummary;
  canViewAuditLog: boolean | null;
  settings: {
    gamblingEnabled: boolean;
    music: { voiceStatus: boolean };
    tts: { enabled: boolean; channelIds: string[]; badWordFilter: boolean };
    levels: {
      announce: 'same' | 'channel' | 'dm' | 'off';
      channelId: string | null;
      voiceXp: boolean;
      weekendDoubleXp: boolean;
      stackRewards: boolean;
      rewards: { level: number; roleId: string }[];
      noXpChannelIds: string[];
    };
    drops: { enabled: boolean; channelIds: string[]; perHour: number };
    events: { channelId: string | null };
    modLogChannelId: string | null;
    modLogCategories: ModLogCategoryView[];
  };
  /** Names for the channels and roles the settings mention (deleted ones are missing). */
  channels: Record<string, { name: string }>;
  roles: Record<string, { name: string; color: number }>;
  facts: { voiceXpPerMinute: number; dropMinChatters: number };
}

export const botApi = {
  createSession: (cfg: DashboardConfig, s: { id: string; userId: string; username: string; avatar: string | null; guildIds: string[]; csrf: string }) =>
    call<null>(cfg, '/internal/sessions', s),
  /** Null when the session doesn't exist or has expired. */
  async lookupSession(cfg: DashboardConfig, id: string): Promise<SessionInfo | null> {
    try {
      return await call<SessionInfo>(cfg, '/internal/sessions/lookup', { id });
    } catch (e) {
      if (e instanceof BotApiError && (e.kind === 'not-found' || e.kind === 'unauthorized')) return null;
      throw e;
    }
  },
  deleteSession: (cfg: DashboardConfig, id: string, everywhere: boolean) => call<null>(cfg, '/internal/sessions/delete', { id, everywhere }),
  servers: async (cfg: DashboardConfig, session: string) => (await call<{ servers: ServerSummary[] }>(cfg, '/internal/guilds', { session }))!.servers,
  settings: async (cfg: DashboardConfig, session: string, guildId: string) => (await call<SettingsView>(cfg, '/internal/guilds/settings', { session, guildId }))!,
};
