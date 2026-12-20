export type NavTab =
  | 'discover'
  | 'live'
  | 'movies'
  | 'series'
  | 'kids'
  | 'sports'
  | 'documentary'
  | 'islamic'
  | 'epg'
  | 'multiscreen'
  | 'catchup'
  | 'favorites'
  | 'apps'
  | 'ai'
  | 'sources'
  | 'settings';

export type MediaKind = 'live' | 'movie' | 'episode';

export type AppLanguage = 'ar' | 'en';

export interface PlayableMedia {
  id: string;
  title: string;
  subtitle?: string;
  streamUrl: string;
  backupStreamUrl?: string;
  posterUrl?: string;
  category: string;
  kind: MediaKind;
  channelNumber?: number;
  resolution?: string;
  licenseNote?: string;
  sourceName?: string;
  description?: string;
  catchupAvailable?: boolean;
}

export interface EpgProgram {
  id: string;
  title: string;
  startHour: number; // 0..23
  durationHours: number;
  category: string;
  description: string;
  catchupReady?: boolean;
}

export interface Channel extends PlayableMedia {
  kind: 'live';
  channelNumber: number;
  programNow: string;
  programNext: string;
  sourceId: string;
  region?: string;
  language?: string;
  epgSchedule?: EpgProgram[];
}

export interface MovieItem extends PlayableMedia {
  kind: 'movie';
  year: number;
  duration: string;
  director: string;
  sourceId: string;
  rating?: string;
}

export interface SeriesEpisode {
  id: string;
  season: number;
  episodeNumber: number;
  title: string;
  duration: string;
  streamUrl: string;
  description: string;
}

export interface SeriesItem {
  id: string;
  title: string;
  category: string;
  year: number;
  posterUrl?: string;
  resolution: string;
  creator: string;
  licenseNote: string;
  description: string;
  sourceId: string;
  providerId?: string;
  episodes: SeriesEpisode[];
}

export interface PlaylistSource {
  id: string;
  name: string;
  type: 'builtin' | 'm3u' | 'xtream' | 'stalker';
  url?: string;
  username?: string;
  mac?: string;
  channelCount: number;
  vodCount: number;
  seriesCount?: number;
  addedAt: string;
  lastSyncedAt?: string;
  accountStatus?: string;
  expiresAt?: string; // ISO date or unix seconds string
  activeConnections?: number;
  maxConnections?: number;
  isTrial?: boolean;
  latencyMs?: number;
  enabled?: boolean;
  autoSync?: boolean;
}

export interface WatchProgressEntry {
  mediaId: string;
  title: string;
  kind: MediaKind;
  category: string;
  posterUrl?: string;
  streamUrl: string;
  progressSec: number;
  durationSec: number;
  updatedAt: number;
}

export interface UserProfile {
  id: string;
  name: string;
  role: 'Owner' | 'Family' | 'Kids';
  initials: string;
  pin?: string;
  kidsRestricted: boolean;
  favoriteIds: string[];
  recentIds: string[];
  watchHistory?: WatchProgressEntry[];
}

export interface AppSettings {
  language: AppLanguage;
  autoAiEnabled: boolean;
  tvRemoteHud: boolean;
  overscanSafePadding: boolean;
  autoPlayNext: boolean;
  lowLatencyHls: boolean;
  parentalPin?: string;
  lockedCategories: string[];
  goldAccentLevel: 'champagne' | 'imperial';
}

export interface OfficialServiceLink {
  id:
    | 'netflix'
    | 'hbomax'
    | 'disneyplus'
    | 'prime'
    | 'youtube'
    | 'appletv'
    | 'spotify'
    | 'twitch'
    | 'shahid'
    | 'starzplay'
    | 'osnplus'
    | 'tod'
    | 'crunchyroll';
  name: string;
  subtitle: string;
  category: 'Cinema' | 'Video' | 'Audio' | 'Live';
  webUrl: string;
  androidPackage: string;
  accentHex: string;
}

export interface AiCuratorResult {
  headline: string;
  moodSummary: string;
  subscriptionInsight: string;
  picks: {
    itemId: string;
    reason: string;
    tag: string;
  }[];
  smartTips: string[];
  generatedAt: number;
}
