import {Channel, MovieItem} from '../types/iptv';

export interface ParsedM3UResult {
  channels: Channel[];
  movies: MovieItem[];
}

function extractAttr(line: string, attrName: string): string {
  const escaped = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(String.raw`(?:^|\\s)${escaped}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s,]*))`, 'i');\n  const match = line.match(pattern);
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim();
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

export function parseM3UPlaylist(
  rawText: string,
  sourceId: string,
  sourceName: string,
  startChannelNum = 100
): ParsedM3UResult {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n');

  const channels: Channel[] = [];
  const movies: MovieItem[] = [];
  let pendingMeta: {
    name: string;
    logo?: string;
    group?: string;
    tvgId?: string;
    catchup?: boolean;
  } | null = null;
  let channelNumber = startChannelNum;

  for (const rawLine of lines) {
    const line = rawLine.trim();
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
        catchup: Boolean(catchupValue && catchupValue !== '0' && catchupValue.toLowerCase() !== 'none') || Boolean(catchupDays && catchupDays !== '0'),
      };
      continue;
    }

    if (line.startsWith('#EXTGRP:')) {
      if (pendingMeta && !pendingMeta.group) pendingMeta.group = line.slice(8).trim();
      continue;
    }

    // Ignore playlist directives and HLS metadata; only a real HTTP(S) URI is an item.
    if (line.startsWith('#')) continue;
    if (!/^https?:\/\//i.test(line)) {
      pendingMeta = null;
      continue;
    }

    const meta = pendingMeta ?? {
      name: `Stream ${channelNumber}`,
      group: 'Imported Playlist',
    };
    pendingMeta = null;
    const group = meta.group || 'Imported Playlist';

    if (isVodEntry(line, group)) {
      movies.push({
        id: `${sourceId}-vod-${movies.length + 1}`,
        title: meta.name,
        subtitle: group,
        year: new Date().getFullYear(),
        duration: 'Feature',
        director: sourceName,
        category: group,
        kind: 'movie',
        resolution: line.toLowerCase().includes('4k') || meta.name.toLowerCase().includes('4k') ? '4K UHD' : 'HD',
        posterUrl: meta.logo,
        streamUrl: line,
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
      streamUrl: line,
      posterUrl: meta.logo,
      category: group,
      kind: 'live',
      channelNumber,
      resolution:
        line.toLowerCase().includes('4k') ||
        line.toLowerCase().includes('2160') ||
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

  return {channels, movies};
}

export function generateSampleM3U(channels: Channel[]): string {
  const header = '#EXTM3U\\n';
  const rows = channels
    .map((channel) => {
      const title = channel.title.replace(/"/g, '&quot;');
      const group = channel.category.replace(/"/g, '&quot;');
      return `#EXTINF:-1 tvg-id="${channel.id}" tvg-name="${title}" group-title="${group}"${channel.catchupAvailable ? ' catchup="default" catchup-days="7"' : ''},${title}\\n${channel.streamUrl}`;
    })
    .join('\\n');
  return header + rows + '\\n';
}
