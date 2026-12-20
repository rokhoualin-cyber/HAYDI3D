import {Channel, MovieItem, OfficialServiceLink, SeriesItem} from '../types/iptv';

export interface PlatformMapping {
  categories: string[];
  channelIds: string[];
  movieIds: string[];
}

export type PlatformMappingsMap = Record<string, PlatformMapping>;

const EXACT_KEYWORDS: Record<OfficialServiceLink['id'], string[]> = {
  netflix: ['netflix', 'ntflx', 'nflx', 'نتفليكس', 'نتفلكس', 'ناتفليكس'],
  hbomax: ['hbo', 'max', 'warner', 'إتش بي أو', 'اتش بي او', 'هبو', 'ماكس'],
  disneyplus: ['disney', 'pixar', 'marvel', 'star wars', 'ديزني', 'دزني', 'مارفل', 'بيكسار'],
  prime: ['prime', 'amazon', 'امازون', 'أمازون', 'برايم'],
  youtube: ['youtube', 'yt', 'يوتيوب'],
  appletv: ['apple tv', 'appletv', 'apple+', 'ابل تي في', 'آبل'],
  spotify: ['spotify', 'radio', 'fm', 'سبوتيفاي', 'راديو'],
  twitch: ['twitch', 'esports', 'تويتش'],
};

const SMART_CATEGORY_KEYWORDS: Record<OfficialServiceLink['id'], string[]> = {
  netflix: ['cinema', 'movie', 'vod', 'drama', 'series', 'film', 'أفلام', 'مسلسلات', 'دراما', 'سينما', 'fantasy'],
  hbomax: ['drama', 'documentary', 'cinema', 'series', 'وثائقي', 'دراما', 'سينما', 'مسلسلات', 'news'],
  disneyplus: ['kids', 'family', 'animation', 'fantasy', 'junior', 'أطفال', 'عائلة', 'أنمي', 'رسوم', 'كرتون', 'blender'],
  prime: ['action', 'sci-fi', 'adventure', 'movie', 'series', 'أكشن', 'خيال', 'مغامرة', 'أفلام', 'cinema'],
  youtube: ['news', 'science', 'space', 'documentary', 'world', 'أخبار', 'علوم', 'فضاء', 'وثائقي', 'nasa', 'dw', 'france'],
  appletv: ['4k', 'uhd', 'master', 'hdr', 'sci-fi', 'cinema', 'arts', 'سينما', 'فن', 'reference'],
  spotify: ['music', 'culture', 'arts', 'sound', 'audio', 'موسيقى', 'أغاني', 'ثقافة', 'طرب'],
  twitch: ['sports', 'sport', 'adventure', 'gaming', 'rally', 'red bull', 'رياضة', 'ألعاب', 'مغامرة'],
};

export interface PlatformMatchedContent {
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  hasExactSubscriptionMatch: boolean;
  totalCount: number;
}

function matchesAny(text: string, keywords: string[]): boolean {
  const lower = text.toLowerCase();
  return keywords.some((kw) => lower.includes(kw));
}

export function getPlatformSubscriptionContent(
  platformId: OfficialServiceLink['id'],
  channels: Channel[],
  movies: MovieItem[],
  series: SeriesItem[],
  _mapping?: PlatformMapping
): PlatformMatchedContent {
  const exact = EXACT_KEYWORDS[platformId] || [];
  const smart = SMART_CATEGORY_KEYWORDS[platformId] || [];

  const exactChannels: Channel[] = [];
  const smartChannels: Channel[] = [];
  for (const ch of channels) {
    const haystack = `${ch.title} ${ch.category} ${ch.subtitle || ''} ${ch.sourceName || ''}`;
    if (matchesAny(haystack, exact)) {
      exactChannels.push(ch);
    } else if (matchesAny(haystack, smart)) {
      smartChannels.push(ch);
    }
  }

  const exactMovies: MovieItem[] = [];
  const smartMovies: MovieItem[] = [];
  for (const mov of movies) {
    const haystack = `${mov.title} ${mov.category} ${mov.subtitle || ''} ${mov.sourceName || ''}`;
    if (matchesAny(haystack, exact)) {
      exactMovies.push(mov);
    } else if (matchesAny(haystack, smart)) {
      smartMovies.push(mov);
    }
  }

  const exactSeries: SeriesItem[] = [];
  const smartSeries: SeriesItem[] = [];
  for (const ser of series) {
    const haystack = `${ser.title} ${ser.category} ${ser.description || ''} ${ser.creator || ''}`;
    if (matchesAny(haystack, exact)) {
      exactSeries.push(ser);
    } else if (matchesAny(haystack, smart)) {
      smartSeries.push(ser);
    }
  }

  const hasExactSubscriptionMatch =
    exactChannels.length > 0 || exactMovies.length > 0 || exactSeries.length > 0;

  // Automatically combine exact subscription matches first, then smart matching items
  const finalChannels = hasExactSubscriptionMatch
    ? exactChannels
    : smartChannels.length > 0
      ? smartChannels
      : channels.slice(0, 6);

  const finalMovies = hasExactSubscriptionMatch
    ? exactMovies
    : smartMovies.length > 0
      ? smartMovies
      : movies.slice(0, 6);

  const finalSeries = hasExactSubscriptionMatch ? exactSeries : smartSeries;

  return {
    channels: finalChannels,
    movies: finalMovies,
    series: finalSeries,
    hasExactSubscriptionMatch,
    totalCount: finalChannels.length + finalMovies.length + finalSeries.length,
  };
}

export function getTotalPlatformCount(matched: PlatformMatchedContent): number {
  return matched.totalCount;
}
