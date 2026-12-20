import {Channel, MovieItem, SeriesEpisode, SeriesItem} from '../types/iptv';

export interface ParsedM3UResult {
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
}

function extractAttr(line: string, attrName: string): string {
  const pattern = /([A-Za-z0-9_-]+)\s*=\s*("(?:[^"]*)"|'(?:[^']*)'|[^\s,]*)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(line)) !== null) {
    if (match[1].toLowerCase() === attrName.toLowerCase()) {
      return match[2].replace(/^["']|["']$/g, '').trim();
    }
  }
  return '';
}

function splitExtInf(line: string): {meta: string; title: string} {
  let quote = '';
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if ((char === '"' || char === "'") && (!quote || quote === char)) {
      quote = quote ? '' : char;
    } else if (char === ',' && !quote) {
      return {meta: line.slice(0, i), title: line.slice(i + 1).trim()};
    }
  }
  return {meta: line, title: ''};
}

function isVodEntry(url: string, group: string): boolean {
  const lowerUrl = url.toLowerCase();
  const lowerGroup = group.toLowerCase();
  return (
    lowerGroup.includes('movie') ||
    lowerGroup.includes('vod') ||
    lowerGroup.includes('cinema') ||
    lowerGroup.includes('film') ||
    lowerGroup.includes('أفلام') ||
    /\.(mp4|mkv|avi|mov)(?:[?#]|$)/i.test(lowerUrl)
  );
}

function getEpisodeParts(title: string): {seriesTitle: string; season: number; episode: number; episodeTitle: string} | null {
  const match = /(?:\bS(\d{1,2})E(\d{1,2})\b|\b(\d{1,2})x(\d{2})\b)/i.exec(title);
  if (!match) return null;
  const season = Number(match[1] || match[3]);
  const episode = Number(match[2] || match[4]);
  const seriesTitle = title.slice(0, match.index).replace(/[\s._-]+$/, '').trim();
  if (!seriesTitle) return null;
  const episodeTitle = title.slice(match.index + match[0].length).replace(/^[\s._:-]+/, '').trim();
  return {seriesTitle, season, episode, episodeTitle};
}

function* iterateLines(rawText: string): Generator<string> {
  let start = 0;
  while (start <= rawText.length) {
    const end = rawText.indexOf('\n', start);
    const line = end === -1 ? rawText.slice(start) : rawText.slice(start, end);
    yield line.endsWith('\r') ? line.slice(0, -1) : line;
    if (end === -1) break;
    start = end + 1;
  }
}

function resolvePlaylistEntry(rawUrl: string, sourceUrl?: string): string {
  const value = rawUrl.trim();
  if (/^https?:\/\//i.test(value)) return value;
  if (!sourceUrl || !/^https?:\/\//i.test(sourceUrl)) return '';
  try {
    return new URL(value, sourceUrl).toString();
  } catch {
    return '';
  }
}

export function parseM3UPlaylist(
  rawText: string,
  sourceId: string,
  sourceName: string,
  startChannelNum = 100,
  sourceUrl?: string
): ParsedM3UResult {
  const normalizedText = rawText.replace(/^\uFEFF/, '');
  const channels: Channel[] = [];
  const movies: MovieItem[] = [];
  const series: SeriesItem[] = [];
  const seriesByTitle = new Map<string, SeriesItem>();
  let pendingMeta: {
    name: string;
    logo?: string;
    group?: string;
    tvgId?: string;
    catchup?: boolean;
  } | null = null;
  let channelNumber = startChannelNum;

  let firstLine = true;
  for (const rawLine of iterateLines(normalizedText)) {
    const line = (firstLine ? rawLine.replace(/^\uFEFF/, '') : rawLine).trim();
    firstLine = false;
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const {meta, title} = splitExtInf(line.slice(1));
      const tvgName = extractAttr(meta, 'tvg-name');
      const catchupValue = extractAttr(meta, 'catchup');
      const catchupDays = extractAttr(meta, 'catchup-days');
      pendingMeta = {
        name: title || tvgName || `Channel ${channelNumber}`,
        logo: extractAttr(meta, 'tvg-logo') || undefined,
        group: extractAttr(meta, 'group-title') || 'Imported Playlist',
        tvgId: extractAttr(meta, 'tvg-id') || undefined,
        catchup:
          Boolean(catchupValue && catchupValue !== '0' && catchupValue.toLowerCase() !== 'none') ||
          Boolean(catchupDays && catchupDays !== '0'),
      };
      continue;
    }

    if (line.startsWith('#EXTGRP:')) {
      if (pendingMeta && !pendingMeta.group) pendingMeta.group = line.slice(8).trim();
      continue;
    }
    if (line.startsWith('#')) continue;
    const streamUrl = resolvePlaylistEntry(line, sourceUrl);
    if (!streamUrl) {
      pendingMeta = null;
      continue;
    }

    const meta = pendingMeta ?? {
      name: `Stream ${channelNumber}`,
      group: 'Imported Playlist',
    };
    pendingMeta = null;
    const group = meta.group || 'Imported Playlist';

    const episodeParts = getEpisodeParts(meta.name);
    if (episodeParts || /series|tv\s*shows|episodes|مسلسلات/i.test(group)) {
      const parts = episodeParts || {
        seriesTitle: meta.name,
        season: 1,
        episode: 1,
        episodeTitle: meta.name,
      };
      const key = parts.seriesTitle.toLocaleLowerCase();
      let seriesItem = seriesByTitle.get(key);
      if (!seriesItem) {
        seriesItem = {
          id: `${sourceId}-series-${series.length + 1}`,
          title: parts.seriesTitle,
          category: group,
          year: new Date().getFullYear(),
          posterUrl: meta.logo,
          resolution: 'HD',
          creator: sourceName,
          licenseNote: `Imported via ${sourceName}`,
          description: `Imported authorized series from ${sourceName}.`,
          sourceId,
          episodes: [],
        };
        seriesByTitle.set(key, seriesItem);
        series.push(seriesItem);
      }
      const episode: SeriesEpisode = {
        id: `${seriesItem.id}-s${parts.season}-e${parts.episode}-${seriesItem.episodes.length + 1}`,
        season: parts.season,
        episodeNumber: parts.episode,
        title: parts.episodeTitle || `Episode ${parts.episode}`,
        duration: '',
        streamUrl,
        description: `Imported episode from ${sourceName}.`,
      };
      seriesItem.episodes.push(episode);
      continue;
    }

    if (isVodEntry(streamUrl, group)) {
      movies.push({
        id: `${sourceId}-vod-${movies.length + 1}`,
        title: meta.name,
        subtitle: group,
        year: new Date().getFullYear(),
        duration: 'Feature',
        director: sourceName,
        category: group,
        kind: 'movie',
        resolution: streamUrl.toLowerCase().includes('4k') || meta.name.toLowerCase().includes('4k') ? '4K UHD' : 'HD',
        posterUrl: meta.logo,
        streamUrl,
        licenseNote: `Imported via ${sourceName}`,
        sourceName,
        sourceId,
        description: `Imported authorized media stream from ${sourceName}.`,
      });
      continue;
    }

    channels.push({
      id: `${sourceId}-ch-${channelNumber}`,
      title: meta.name,
      subtitle: group,
      streamUrl,
      posterUrl: meta.logo,
      category: group,
      kind: 'live',
      channelNumber,
      resolution:
        streamUrl.toLowerCase().includes('4k') ||
        streamUrl.toLowerCase().includes('2160') ||
        meta.name.toLowerCase().includes('4k')
          ? '4K UHD'
          : 'HD',
      programNow: `${meta.name} — Live Feed`,
      programNext: 'Scheduled Broadcast',
      licenseNote: `Authorized M3U Source · ${sourceName}`,
      sourceName,
      sourceId,
      catchupAvailable: meta.catchup,
      description: `Live IPTV channel loaded from ${sourceName}.`,
    });
    channelNumber += 1;
  }

  return {channels, movies, series};
}

export function generateSampleM3U(channels: Channel[]): string {
  const header = '#EXTM3U\n';
  const rows = channels
    .map((channel) => {
      const title = channel.title.replace(/"/g, '&quot;');
      const group = channel.category.replace(/"/g, '&quot;');
      return `#EXTINF:-1 tvg-id="${channel.id}" tvg-name="${title}" group-title="${group}"${channel.catchupAvailable ? ' catchup="default" catchup-days="7"' : ''},${title}\n${channel.streamUrl}`;
    })
    .join('\n');
  return header + rows + '\n';
}
