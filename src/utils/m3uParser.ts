import {Channel, MovieItem} from '../types/iptv';

export interface ParsedM3UResult {
  channels: Channel[];
  movies: MovieItem[];
}

function extractAttr(line: string, attrName: string): string {
  const regex = new RegExp(`${attrName}="([^"]*)"`, 'i');
  const match = line.match(regex);
  return match ? match[1].trim() : '';
}

export function parseM3UPlaylist(
  rawText: string,
  sourceId: string,
  sourceName: string,
  startChannelNum = 100
): ParsedM3UResult {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const channels: Channel[] = [];
  const movies: MovieItem[] = [];

  let pendingMeta: {
    name: string;
    logo?: string;
    group?: string;
    tvgId?: string;
    catchup?: boolean;
  } | null = null;

  let chCounter = startChannelNum;

  for (const line of lines) {
    if (line.startsWith('#EXTM3U') || line.startsWith('#EXTVLCOPT') || line.startsWith('#EXTGRP')) {
      if (line.startsWith('#EXTGRP:') && pendingMeta && !pendingMeta.group) {
        pendingMeta.group = line.slice(8).trim();
      }
      continue;
    }

    if (line.startsWith('#EXTINF:')) {
      const commaIndex = line.lastIndexOf(',');
      const metaPart = commaIndex >= 0 ? line.slice(0, commaIndex) : line;
      const titlePart = commaIndex >= 0 ? line.slice(commaIndex + 1).trim() : '';

      const tvgName = extractAttr(metaPart, 'tvg-name');
      const logo = extractAttr(metaPart, 'tvg-logo');
      const group = extractAttr(metaPart, 'group-title') || 'Imported Playlist';
      const tvgId = extractAttr(metaPart, 'tvg-id');
      const catchup = Boolean(extractAttr(metaPart, 'catchup') || extractAttr(metaPart, 'catchup-days'));

      pendingMeta = {
        name: titlePart || tvgName || `Channel ${chCounter}`,
        logo: logo || undefined,
        group,
        tvgId: tvgId || undefined,
        catchup,
      };
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    if (/^https?:\/\//i.test(line)) {
      const meta = pendingMeta || {
        name: `Stream ${chCounter}`,
        group: 'Imported Playlist',
      };
      pendingMeta = null;

      const lowerUrl = line.toLowerCase();
      const lowerGroup = (meta.group || '').toLowerCase();
      const isVod =
        lowerGroup.includes('movie') ||
        lowerGroup.includes('vod') ||
        lowerGroup.includes('cinema') ||
        lowerGroup.includes('film') ||
        lowerGroup.includes('أفلام') ||
        /\.(mp4|mkv|avi|mov)(\?|$)/i.test(lowerUrl);

      if (isVod) {
        movies.push({
          id: `${sourceId}-vod-${movies.length + 1}`,
          title: meta.name,
          subtitle: meta.group || 'Imported VOD',
          year: new Date().getFullYear(),
          duration: 'Feature',
          director: sourceName,
          category: meta.group || 'Imported Movies',
          kind: 'movie',
          resolution: lowerUrl.includes('4k') || meta.name.toLowerCase().includes('4k') ? '4K UHD' : 'HD',
          posterUrl: meta.logo,
          streamUrl: line,
          licenseNote: `Imported via ${sourceName}`,
          sourceName,
          sourceId,
          description: `Imported authorized media stream from ${sourceName}.`,
        });
      } else {
        channels.push({
          id: `${sourceId}-ch-${chCounter}`,
          title: meta.name,
          subtitle: meta.group || 'Live Broadcast',
          streamUrl: line,
          posterUrl: meta.logo,
          category: meta.group || 'Imported Live TV',
          kind: 'live',
          channelNumber: chCounter,
          resolution:
            lowerUrl.includes('4k') ||
            lowerUrl.includes('2160') ||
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
        chCounter += 1;
      }
    }
  }

  return {channels, movies};
}

export function generateSampleM3U(channels: Channel[]): string {
  const header = '#EXTM3U\n';
  const rows = channels
    .map(
      (ch) =>
        `#EXTINF:-1 tvg-id="${ch.id}" tvg-name="${ch.title}" group-title="${ch.category}"${
          ch.catchupAvailable ? ' catchup="default" catchup-days="7"' : ''
        },${ch.title}\n${ch.streamUrl}`
    )
    .join('\n');
  return header + rows + '\n';
}
