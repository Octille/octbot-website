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

/** Like call(), for answers that aren't JSON (the TTS preview's audio/wav). */
async function callBytes(cfg: DashboardConfig, path: string, payload: unknown): Promise<{ type: string; bytes: ArrayBuffer }> {
  const body = JSON.stringify(payload);
  const timestamp = String(Date.now());
  let res: Response;
  try {
    res = await fetch(`${cfg.apiUrl}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-octbot-timestamp': timestamp, 'x-octbot-signature': sign(cfg.apiSecret, timestamp, 'POST', path, body) },
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new BotApiError('down');
  }
  if (!res.ok) throw new BotApiError(KIND[res.status] ?? (res.status >= 500 ? 'down' : 'bad'), res.status);
  return { type: res.headers.get('content-type') ?? 'audio/wav', bytes: await res.arrayBuffer() };
}

export interface SessionInfo {
  userId: string;
  username: string;
  /** The Discord @handle (null for sessions from before it was kept). */
  handle: string | null;
  avatar: string | null;
  csrf: string;
}

export interface ServerSummary {
  id: string;
  name: string;
  icon: string | null;
  /** The picker's status line: what's playing, else the setup checklist's counts. */
  /** Older bots send either `playing` or the counts; newer ones always the counts and item ids, plus `playing`. */
  status?: { playing?: { title: string; channel: string }; problems?: number; toSetUp?: number; problemIds?: string[]; todoIds?: string[] };
}

/** One line of the setup checklist (bot: services/setupChecks.ts). */
export interface SetupItem {
  id: string;
  label: string;
  state: 'ok' | 'todo' | 'problem';
  detail?: string;
  section: 'levels' | 'events' | 'moderation' | 'music';
}

export interface ServerLists {
  /** Servers you manage that have OctBot (Manage Server checked live). */
  servers: ServerSummary[];
  /** Servers you're in with OctBot but can't manage: the music page only. */
  musicOnly: ServerSummary[];
  /** Servers you manage without OctBot. */
  addable: ServerSummary[];
  /** The session is from before names were kept: sign in again to see "Add OctBot" and music-only servers. */
  staleLogin?: boolean;
}

export interface TrackView {
  title: string;
  author: string;
  durationMs: number | null;
  artworkUrl: string | null;
  addedBy: string | null;
  source: string | null;
}

/** The music page (bot: music/web.ts, musicState). */
export interface MusicState {
  available: boolean;
  ttsMode: boolean;
  playing: boolean;
  channel: { id: string; name: string } | null;
  canControl: boolean;
  controlNote: string | null;
  canStop: boolean;
  now: TrackView | null;
  positionMs: number;
  paused: boolean;
  loop: 'off' | 'track' | 'queue';
  volume: number;
  queue: TrackView[];
  queueCount: number;
  queueMs: number;
  maxQueue: number;
  history: TrackView[];
  /** The bot's clock when this was read (the progress bar ticks on from here). */
  at: number;
  /** The server's autoplay and vote-skip settings. */
  autoplay?: boolean;
  voteSkip?: boolean;
  /** How many songs "Remove duplicates" would remove, over the whole queue (newer bots). */
  duplicates?: number;
  /** A vote to skip the current song, while one is going on. */
  skipVotes?: { votes: number; needed: number } | null;
  /** Karaoke (bot: music/web.ts, karaokeView): null when it isn't on. Names only. */
  karaoke?: KaraokeView | null;
}

export interface KaraokeView {
  phase: 'lobby' | 'singing' | 'voting';
  singer: string | null;
  song: { title: string; author: string } | null;
  next: { name: string; title: string }[];
  lineCount: number;
  vocals: 'reduced' | 'original';
  lyricsOff: boolean;
  scoreboard: { name: string; points: number; songs: number }[];
}

/**
 * Lyrics for what's playing (bot: dashboardApi.ts, lyricsView). synced is preferred, plain the
 * fallback; both null when there's no confident match. Never stored or logged here.
 */
export interface MusicLyrics {
  trackId: string | null;
  synced: { timeMs: number; text: string }[] | null;
  plain: string | null;
  instrumental: boolean;
  source: 'LRCLIB';
  /** LRCLIB couldn't be reached. */
  error?: 'unavailable';
}

export type MusicOutcome = { status: 200; line: string; state: MusicState } | { status: 400 | 403; error: string; state?: MusicState };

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
    /** Private economy tips after /play or /tts say (newer bots; default on). */
    economyHints?: boolean;
    /** autoplay / voteSkip: off until a server turns them on (older bots don't send them). */
    music: { voiceStatus: boolean; autoplay?: boolean; voteSkip?: boolean };
    /** defaultVoice: a voice key from options.ttsVoices, or null for the built-in default (newer bots). */
    /** Newer bots send the rest (bot: services/dashboardApi.ts); each row shows only when its field is there. */
    tts: {
      enabled: boolean;
      channelIds: string[];
      badWordFilter: boolean;
      defaultVoice?: string | null;
      pronunciations?: { word: string; as: string }[];
      /** Empty: everyone can use TTS. */
      allowedRoleIds?: string[];
      announceNames?: 'always' | 'change' | 'never';
      ignorePrefixes?: string[];
      maxChars?: number;
      speed?: 'slow' | 'normal' | 'fast';
      maxQueue?: number;
    };
    levels: {
      announce: 'same' | 'channel' | 'dm' | 'off';
      channelId: string | null;
      voiceXp: boolean;
      weekendDoubleXp: boolean;
      stackRewards: boolean;
      /** `blocked`: why OctBot won't hand this one out (e.g. it has Administrator), else null. */
      rewards: { level: number; roleId: string; blocked?: string | null }[];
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
  /** What's live in the bot (newer bots): tts 'live' once it reads chat automatically (Discord's Message Content approval). */
  features?: { tts: 'soon' | 'live' };
  /** Phase 3: changes since the page loaded make a save fail with 409 (bot: guildSettings.ts). */
  settingsRev: number;
  /** The Overview's setup checklist (the same check as the server picker's status line). */
  checklist: SetupItem[];
  options: {
    channels: { id: string; name: string; kind: 'text' | 'announcement' | 'voice' | 'stage' | 'category' | 'forum'; canPost: boolean }[];
    /** Every role but @everyone and managed ones; `blocked` says why it can't be a reward role for you. */
    roles: { id: string; name: string; color: number; blocked: string | null }[];
    /**
     * The TTS default-voice picker's choices (newer bots). `group` (newer still): "google" (shown as
     * Standard voices; never name the service to users), "robot" or "natural"; labels then start with
     * "Standard · ", "Robot · " or "Natural · " (e.g. "Natural · Spanish (Spain) · Dave (male)").
     */
    ttsVoices?: { key: string; label: string; language: string; group?: 'google' | 'robot' | 'natural' }[];
    /** The built-in default's label, e.g. "Standard · English (US)". */
    ttsBuiltInVoice?: string;
    ttsAnnounceNames?: ('always' | 'change' | 'never')[];
    ttsSpeeds?: ('slow' | 'normal' | 'fast')[];
    limits: { maxRewardRoles: number; maxServerLevel: number; maxNoXpChannels: number; maxDropChannels: number; maxDropsPerHour: number; maxTtsChannels: number; maxPronunciations?: number; maxTtsRoles?: number; maxTtsPrefixes?: number; ttsPrefixChars?: number; ttsMaxChars?: { min: number; max: number }; ttsMaxQueue?: { min: number; max: number } };
  };
  /** The last 50 changes (web and Discord), newest first. */
  recent: { at: string; userName: string; source: 'web' | 'discord'; text: string }[];
}

/** One settings change (bot: services/guildSettings.ts, changeSchema). */
export type SettingsChange =
  | { key: 'gamblingEnabled' | 'economyHints' | 'music.voiceStatus' | 'music.autoplay' | 'music.voteSkip' | 'tts.enabled' | 'tts.badWordFilter' | 'levels.voiceXp' | 'levels.weekendDoubleXp' | 'levels.stackRewards' | 'drops.enabled'; value: boolean }
  | { key: 'tts.channelIds' | 'levels.noXpChannelIds' | 'drops.channelIds'; value: string[] }
  | { key: 'levels.announce'; value: 'same' | 'channel' | 'dm' | 'off' }
  | { key: 'tts.defaultVoice'; value: string | null }
  | { key: 'tts.allowedRoleIds' | 'tts.ignorePrefixes'; value: string[] }
  | { key: 'tts.announceNames'; value: 'always' | 'change' | 'never' }
  | { key: 'tts.speed'; value: 'slow' | 'normal' | 'fast' }
  | { key: 'tts.maxChars' | 'tts.maxQueue'; value: number }
  | { key: 'tts.pronunciations.set'; value: { word: string; as: string } }
  | { key: 'tts.pronunciations.remove'; value: { word: string } }
  | { key: 'levels.channelId' | 'events.channelId' | 'modLogChannelId'; value: string | null }
  | { key: 'levels.rewards.add'; value: { level: number; roleId: string } }
  | { key: 'levels.rewards.remove'; value: { level: number } }
  | { key: 'drops.perHour'; value: number }
  | { key: 'modLogEvents'; value: string[] };

export type ChangeOutcome =
  | { status: 200; message: string; warning: string | null; view: SettingsView }
  /** 400: a rule said no (the message says why); 409: changed meanwhile (with the current view). */
  | { status: 400 | 409; error: string; view?: SettingsView };

/** Like call(), but the listed statuses come back as answers (with the bot's message), not errors. */
async function answerCall<T>(cfg: DashboardConfig, path: string, payload: unknown, answers: number[]): Promise<T> {
  const body = JSON.stringify(payload);
  const timestamp = String(Date.now());
  let res: Response;
  try {
    res = await fetch(`${cfg.apiUrl}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-octbot-timestamp': timestamp, 'x-octbot-signature': sign(cfg.apiSecret, timestamp, 'POST', path, body) },
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new BotApiError('down');
  }
  if (answers.includes(res.status)) return { status: res.status, ...(await res.json()) } as T;
  throw new BotApiError(KIND[res.status] ?? (res.status >= 500 ? 'down' : 'bad'), res.status);
}

export const botApi = {
  createSession: (cfg: DashboardConfig, s: { id: string; userId: string; username: string; handle: string; avatar: string | null; guildIds: string[]; managed: ServerSummary[]; memberGuildIds: string[]; csrf: string }) =>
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
  servers: async (cfg: DashboardConfig, session: string) => (await call<ServerLists>(cfg, '/internal/guilds', { session }))!,
  musicState: async (cfg: DashboardConfig, session: string, guildId: string) => (await call<MusicState>(cfg, '/internal/music/state', { session, guildId }))!,
  musicSearch: async (cfg: DashboardConfig, session: string, guildId: string, q: string) => (await call<{ results: { label: string; value: string }[] }>(cfg, '/internal/music/search', { session, guildId, q }))!.results,
  musicQueue: async (cfg: DashboardConfig, session: string, guildId: string, offset: number, limit: number) => (await call<{ total: number; offset: number; tracks: TrackView[] }>(cfg, '/internal/music/queue', { session, guildId, offset, limit }))!,
  /** A voice's short preview sentence as audio (never user text). */
  ttsPreview: (cfg: DashboardConfig, session: string, voice: string, speed?: string) => callBytes(cfg, '/internal/tts/preview', { session, voice, ...(speed ? { speed } : {}) }),
  musicLyrics: async (cfg: DashboardConfig, session: string, guildId: string) => (await call<MusicLyrics>(cfg, '/internal/music/lyrics', { session, guildId }))!,
  musicAction: (cfg: DashboardConfig, session: string, guildId: string, action: unknown) => answerCall<MusicOutcome>(cfg, '/internal/music/action', { session, guildId, action }, [200, 400, 403]),
  settings: async (cfg: DashboardConfig, session: string, guildId: string) => (await call<SettingsView>(cfg, '/internal/guilds/settings', { session, guildId }))!,
  change: (cfg: DashboardConfig, session: string, guildId: string, rev: number, change: SettingsChange) =>
    answerCall<ChangeOutcome>(cfg, '/internal/guilds/settings/change', { session, guildId, rev, change }, [200, 400, 409]),
};
