/**
 * Universal subscription link parser shared by the web/WebView apps.
 * Accepts any copy-pasted provider text: Xtream links (get.php, player_api.php,
 * panel_api.php, live/movie/series stream URLs, xtream://user:pass@host),
 * M3U / M3U8 playlists, Stalker/MAG portals (+ MAC), JSON payloads, deep links
 * (lili8k://subscribe?payload=...), and free text with labelled credentials.
 */

export type ParsedSubscriptionKind = 'xtream' | 'm3u' | 'm3u8' | 'stalker' | 'unknown';

export interface ParsedSubscription {
  type: ParsedSubscriptionKind;
  name: string;
  /** Xtream base URL / Stalker portal URL / playlist URL / generic URL */
  server: string;
  username: string;
  password: string;
  mac: string;
  /** Full playlist URL for M3U/M3U8 sources (same as server) */
  playlistUrl: string;
  host: string;
  rawUrl: string;
}

const XTREAM_SCHEMES = new Set(['xtream', 'xc', 'xciptv', 'xtreamcodes', 'xtreamcode', 'xcode']);
const STALKER_SCHEMES = new Set(['stb', 'stalker', 'mag', 'portal']);
const PLAYLIST_SCHEMES = new Set(['m3u', 'm3u8', 'playlist']);
const XTREAM_PHP = new Set(['get.php', 'player_api.php', 'panel_api.php']);
const INVISIBLE_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00A0]/g;
const URL_RE = /(?:https?|xtream|xc|xciptv|xtreamcodes|xtreamcode|xcode|stb|stalker|mag|portal|m3u8|m3u|playlist):\/\/[^\s<>"'`]+/i;
const BARE_HOST_RE = /^(?:(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}|(?:\d{1,3}\.){3}\d{1,3})(?::\d{1,5})?(?:[/?#]\S*)?$/i;
const MAC_RE = /(?:^|[^0-9a-f])([0-9a-f]{2})([:\-]?)([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})\2([0-9a-f]{2})(?=$|[^0-9a-f])/i;

export function cleanSubText(raw: string): string {
  return String(raw ?? '').replace(INVISIBLE_RE, ' ').replace(/\r\n?/g, '\n').trim();
}

/** Removes invisible characters from a single credential without touching spaces. */
export function cleanSubCredential(raw: string): string {
  return String(raw ?? '').replace(INVISIBLE_RE, '').replace(/[\r\n\t]+/g, ' ').trim();
}

function safeDecode(value: string): string {
  const plusSafe = value.replace(/\+/g, '%2B');
  try {
    return decodeURIComponent(plusSafe);
  } catch {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
}

export function normalizeMacAddress(raw: string): string {
  const value = cleanSubCredential(raw);
  const hex = value.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
  if (hex.length === 12) return hex.match(/.{2}/g)!.join(':');
  return value.replace(/-/g, ':').toUpperCase();
}

interface UrlParts {
  scheme: string;
  userinfo: string;
  host: string;
  path: string;
  query: URLSearchParams;
  full: string;
}

function splitUrl(rawUrl: string): UrlParts | null {
  let value = cleanSubCredential(rawUrl).replace(/&amp;/gi, '&');
  value = value.replace(/^[("'<\[]+/, '').replace(/[)"'>,.;!?]+$/, '');
  if (!value) return null;
  let hint = '';
  const schemeMatch = /^([a-z][a-z0-9+.-]*):\/\/(.*)$/i.exec(value);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    let rest = schemeMatch[2];
    if (XTREAM_SCHEMES.has(scheme)) {
      hint = 'xtream';
      value = 'http://' + rest;
    } else if (STALKER_SCHEMES.has(scheme)) {
      hint = 'stalker';
      value = 'http://' + rest;
    } else if (PLAYLIST_SCHEMES.has(scheme)) {
      hint = scheme === 'm3u8' ? 'm3u8' : 'm3u';
      value = 'http://' + rest;
    } else if (scheme === 'http' || scheme === 'https') {
      value = scheme + '://' + rest;
    } else {
      return null;
    }
  } else {
    value = value.replace(/^\/\//, '');
    if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) return null;
    if (!BARE_HOST_RE.test(value)) return null;
    value = 'http://' + value;
  }

  const m = /^(https?):\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i.exec(value);
  if (!m) return null;
  const scheme = m[1].toLowerCase();
  let authority = m[2] || '';
  let userinfo = '';
  const at = authority.lastIndexOf('@');
  if (at >= 0) {
    userinfo = authority.slice(0, at);
    authority = authority.slice(at + 1);
  }
  if (!authority) return null;
  const path = m[3] || '';
  const query = new URLSearchParams((m[4] || '').replace(/^\?/, ''));
  const fullNoHash = `${scheme}://${authority}${path}${m[4] || ''}`;
  const full = fullNoHash;
  // Stash hint on a non-enumerable-free way via closure-free convention.
  (query as URLSearchParams & { __hint?: string }).__hint = hint;
  return { scheme, userinfo, host: authority, path, query, full };
}

function hintOf(parts: UrlParts): string {
  return ((parts.query as URLSearchParams & { __hint?: string }).__hint || '').toLowerCase();
}

function qValue(query: URLSearchParams, keys: string[]): string {
  const map = new Map<string, string>();
  query.forEach((v, k) => {
    const lk = k.toLowerCase();
    if (!map.has(lk)) map.set(lk, v);
  });
  for (const key of keys) {
    const found = map.get(key);
    if (found !== undefined && found.trim() !== '') return cleanSubCredential(found);
  }
  return '';
}

function decodeSegments(path: string): string[] {
  return path.split('/').filter((s) => s.length > 0).map(safeDecode);
}

function buildBase(parts: UrlParts, baseSegments: string[]): string {
  const suffix = baseSegments.length ? '/' + baseSegments.map(encodeURIComponent).join('/') : '';
  return `${parts.scheme}://${parts.host}${suffix}`;
}

function parseParts(parts: UrlParts, text: string): ParsedSubscription | null {
  const hint = hintOf(parts);
  const segs = decodeSegments(parts.path);
  const rawSegs = parts.path.split('/').filter((s) => s.length > 0);
  const fileLower = (segs[segs.length - 1] || '').toLowerCase();
  const decodedPath = '/' + segs.join('/');
  const query = parts.query;

  const qUser = qValue(query, ['username', 'user', 'login']);
  const qPass = qValue(query, ['password', 'pass', 'pwd']);
  let uiUser = '';
  let uiPass = '';
  if (parts.userinfo) {
    const idx = parts.userinfo.indexOf(':');
    uiUser = cleanSubCredential(safeDecode(idx >= 0 ? parts.userinfo.slice(0, idx) : parts.userinfo));
    uiPass = idx >= 0 ? cleanSubCredential(safeDecode(parts.userinfo.slice(idx + 1))) : '';
  }
  // Stream URL markers: /live/user/pass/id.ts, /movie/user/pass/id.mp4, /series/user/pass/id.mkv
  let markerIdx = -1;
  for (let i = 0; i < rawSegs.length; i++) {
    const s = segs[i].toLowerCase();
    if (s === 'live' || s === 'movie' || s === 'series') {
      if (rawSegs.length > i + 2 && segs[i + 1] && segs[i + 2]) {
        // Make sure this is not just a category named "live" before a playlist file.
        markerIdx = i;
      }
      break;
    }
  }
  const markerUser = markerIdx >= 0 ? cleanSubCredential(segs[markerIdx + 1]) : '';
  const markerPass = markerIdx >= 0 ? cleanSubCredential(segs[markerIdx + 2]) : '';

  const isXtreamFile = XTREAM_PHP.has(fileLower);
  const looksStalker =
    hint === 'stalker' ||
    /\/stalker_portal(?:\/|$)/i.test(decodedPath) ||
    /\/portal\.php$/i.test(decodedPath) ||
    /\/server\/load\.php$/i.test(decodedPath) ||
    (/^\/c\/?$/i.test(parts.path) && !qUser && !qPass && !uiUser);

  // Credentials present anywhere in the link => Xtream.
  if (!looksStalker && (uiUser || (qUser && qPass) || (qUser && fileLower === 'get.php') || (qPass && fileLower === 'get.php') || markerUser)) {
    let baseSegs: string[];
    let username = '';
    let password = '';
    if (uiUser) {
      username = uiUser;
      password = uiPass;
      baseSegs = fileLower.endsWith('.php') ? rawSegs.slice(0, -1) : rawSegs;
    } else if (qUser || qPass) {
      username = qUser;
      password = qPass;
      baseSegs = fileLower.endsWith('.php') ? rawSegs.slice(0, -1) : rawSegs;
    } else {
      username = markerUser;
      password = markerPass;
      baseSegs = rawSegs.slice(0, markerIdx);
    }
    return makeParsed('xtream', buildBase(parts, baseSegs), username, password, '', '', parts.host, parts.full, text);
  }

  if (looksStalker) {
    const portal = parts.full.split('#')[0].split('?')[0].replace(/\/+$/, '');
    return makeParsed('stalker', portal, '', '', extractMac(text), '', parts.host, parts.full, text);
  }

  if (hint === 'xtream' || isXtreamFile) {
    // xtream.get.php / player_api.php without any username or password
    const baseSegs = isXtreamFile ? rawSegs.slice(0, -1) : rawSegs;
    const labelled = extractLabelledCredentials(text);
    return makeParsed(
      'xtream',
      buildBase(parts, baseSegs),
      labelled.username,
      labelled.password,
      '',
      '',
      parts.host,
      parts.full,
      text,
    );
  }

  const playlistType = hint === 'm3u8' || /\.m3u8$/i.test(fileLower) ? 'm3u8' : /\.m3u$/i.test(fileLower) || hint === 'm3u' ? 'm3u' : '';
  if (playlistType) {
    return makeParsed(playlistType, parts.full, '', '', '', parts.full, parts.host, parts.full, text);
  }

  const qType = qValue(query, ['type', 'output', 'format']).toLowerCase();
  const hasPlaylistTokens = /(^|_)(m3u8?|m3u_plus)($|_)/.test(qType) || qType === 'm3u8' || qType === 'm3u';
  const fileIsOtherPhp = fileLower.endsWith('.php') && !XTREAM_PHP.has(fileLower);
  const playlistPath = /\/(?:getlist|playlist|playlists|list|lists|download|x)/i.test(decodedPath);
  const queryKeys = new Set<string>();
  query.forEach((_, k) => queryKeys.add(k.toLowerCase()));
  const tokenQuery = ['token', 'api_key', 'apikey', 'key', 'code', 'hash', 'auth'].some((k) => queryKeys.has(k));

  if (hasPlaylistTokens) {
    return makeParsed('m3u', parts.full, '', '', '', parts.full, parts.host, parts.full, text);
  }

  const labelled = extractLabelledCredentials(text);
  if (labelled.username && labelled.password) {
    const baseSegs = fileLower.endsWith('.php') ? rawSegs.slice(0, -1) : rawSegs;
    return makeParsed('xtream', buildBase(parts, baseSegs), labelled.username, labelled.password, '', '', parts.host, parts.full, text);
  }

  if (fileLower === 'getlist' || fileIsOtherPhp || playlistPath || (tokenQuery && (parts.path.length > 1 || parts.query.toString().length > 0) && !['index.php', ''].includes(fileLower))) {
    return makeParsed('m3u', parts.full, '', '', '', parts.full, parts.host, parts.full, text);
  }

  // Last resort: bare URL without any playlist/xtream marker.
  return makeParsed('unknown', parts.full, '', '', '', '', parts.host, parts.full, text);
}

function extractMac(text: string): string {
  const macLabel = /(?:mac(?:\s*address)?|mac_address|adresse\s*mac|sn)\s*[:=]\s*([0-9a-f:\- ]{12,23})/i.exec(text);
  if (macLabel) {
    const value = normalizeMacAddress(macLabel[1]);
    if (/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(value)) return value;
  }
  const m = MAC_RE.exec(text);
  if (m) {
    const value = normalizeMacAddress(m[0].replace(/^[^0-9a-f]/i, ''));
    if (/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(value)) return value;
  }
  return '';
}

function extractLabelled(text: string): { host: string; username: string; password: string; name: string } {
  const host =
    /(?:^|\n)\s*(?:host|hôte|server|serveur|url|link|lien|address|adresse|السيرفر|السرفر|الرابط|الخادم|العنوان)\s*[:=]\s*(\S+)/i.exec(text)?.[1]?.trim() || '';
  const username =
    /(?:^|\n)\s*(?:username|user\s*name|user|login|identifiant|utilisateur|المستخدم|اسم\s*المستخدم|اليوزر|اليوزرنيم|المستعمل)\s*[:=]\s*(\S+)/i.exec(text)?.[1]?.trim() || '';
  const password =
    /(?:^|\n)\s*(?:password|pass|pwd|mot\s*de\s*passe?|كلمة\s*(?:ال)?(?:مرور|السر|السر)|الباسورد|باسورد|كلمة\s*المرور)\s*[:=]\s*(\S+)/i.exec(text)?.[1]?.trim() || '';
  const name =
    /(?:^|\n)\s*(?:name|nom|label|title|titre|الاسم|اسم)\s*[:=]\s*(.+)/i.exec(text)?.[1]?.trim() || '';
  return { host, username: cleanSubCredential(username), password: cleanSubCredential(password), name };
}

function extractLabelledCredentials(text: string): { username: string; password: string } {
  const labelled = extractLabelled(text);
  return { username: cleanSubCredential(labelled.username), password: cleanSubCredential(labelled.password) };
}

function makeParsed(
  type: ParsedSubscriptionKind,
  server: string,
  username: string,
  password: string,
  mac: string,
  playlistUrl: string,
  host: string,
  rawUrl: string,
  text: string,
): ParsedSubscription {
  const labelled = extractLabelled(text);
  return {
    type,
    name: cleanSubCredential(labelled.name),
    server,
    username: cleanSubCredential(username),
    password: cleanSubCredential(password),
    mac: mac || '',
    playlistUrl,
    host: stripPort(host),
    rawUrl,
  };
}

function stripPort(host: string): string {
  return host.replace(/^[^@]*@/, '').replace(/:\d+$/, '').toLowerCase();
}

function parseObject(obj: Record<string, unknown>, depth = 0): ParsedSubscription | null {
  if (!obj || typeof obj !== 'object' || depth > 2) return null;
  const entries = new Map<string, unknown>();
  for (const [k, v] of Object.entries(obj)) entries.set(k.toLowerCase().replace(/[\s_-]/g, ''), v);
  const str = (keys: string[]): string => {
    for (const k of keys) {
      const v = entries.get(k.toLowerCase().replace(/[\s_-]/g, ''));
      if (typeof v === 'string' && v.trim()) return cleanSubCredential(v);
      if (typeof v === 'number') return String(v);
    }
    return '';
  };
  // Nested payload containers
  for (const k of ['subscription', 'data', 'payload', 'abonnement']) {
    const nested = entries.get(k);
    if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
      const inner = parseObject(nested as Record<string, unknown>, depth + 1);
      if (inner) return inner;
    }
  }
  const typeHint = str(['type', 'protocol', 'kind', 'format', 'sourceType', 'source_type']).toLowerCase();
  const firstUrl = str(['url', 'link', 'm3uUrl', 'm3u_url', 'playlistUrl', 'playlist_url', 'playlist', 'm3u', 'm3u8']);
  const serverValue = str(['serverUrl', 'server_url', 'server', 'host', 'address', 'portal', 'portalUrl', 'portal_url', 'baseUrl', 'base_url', 'dns', 'url']);
  const username = str(['username', 'user', 'login', 'userName', 'user_name']);
  const password = str(['password', 'pass', 'pwd']);
  const mac = str(['mac', 'macAddress', 'mac_address', 'macAddr', 'mac_addr', 'sn']);
  const name = str(['name', 'label', 'title', 'nom']);

  let result: ParsedSubscription | null = null;
  const candidateUrl = firstUrl || serverValue;
  if (typeHint === 'stalker' || typeHint === 'mag' || typeHint === 'portal' || typeHint === 'stb' || (!typeHint && mac && !username)) {
    let portal = serverValue || firstUrl;
    if (portal && !/^[a-z][a-z0-9+.-]*:\/\//i.test(portal)) portal = 'http://' + portal;
    portal = portal.replace(/&amp;/gi, '&').split('#')[0].split('?')[0].replace(/\/+$/, '');
    result = makeParsed('stalker', portal, '', '', mac ? normalizeMacAddress(mac) : '', '', '', portal, '');
  } else if (candidateUrl) {
    const parsed = parseSubscriptionText(candidateUrl, false);
    if (parsed) {
      result = { ...parsed };
      if (typeHint === 'xtream' || typeHint === 'xc' || typeHint === 'xciptv' || typeHint === 'xtreamcodes') {
        result.type = 'xtream';
        if (serverValue && result.type === 'xtream') result.server = xtreamBaseFromInput(serverValue);
      } else if (typeHint === 'm3u8') {
        result.type = 'm3u8';
        result.server = firstUrl || result.server;
        result.playlistUrl = result.server;
      } else if (typeHint === 'm3u') {
        result.type = 'm3u';
        result.server = firstUrl || result.server;
        result.playlistUrl = result.server;
      } else if ((username && password) && result.type !== 'xtream' && result.type !== 'stalker') {
        result.type = 'xtream';
        result.server = xtreamBaseFromInput(serverValue || result.server);
        result.playlistUrl = '';
      }
    } else if (serverValue) {
      const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(serverValue) ? serverValue : 'http://' + serverValue;
      if (username && password) {
        result = makeParsed('xtream', xtreamBaseFromInput(withScheme), username, password, '', '', '', withScheme, '');
      } else if (mac) {
        result = makeParsed('stalker', withScheme.replace(/\/+$/, ''), '', '', normalizeMacAddress(mac), '', '', withScheme, '');
      }
    }
  } else if (serverValue && username && password) {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(serverValue) ? serverValue : 'http://' + serverValue;
    result = makeParsed('xtream', xtreamBaseFromInput(withScheme), username, password, '', '', '', withScheme, '');
  } else if (serverValue && mac) {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(serverValue) ? serverValue : 'http://' + serverValue;
    result = makeParsed('stalker', withScheme.replace(/\/+$/, ''), '', '', normalizeMacAddress(mac), '', '', withScheme, '');
  }

  if (!result) return null;
  if (username && result.type === 'xtream') result.username = username;
  if (password && result.type === 'xtream') result.password = password;
  if (mac && result.type === 'stalker' && /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(normalizeMacAddress(mac))) {
    result.mac = normalizeMacAddress(mac);
  }
  if (name) result.name = name;
  return result;
}

function xtreamBaseFromInput(raw: string): string {
  const value = cleanSubCredential(raw).replace(/&amp;/gi, '&');
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(value) ? value : 'http://' + value;
  const m = /^(https?):\/\/([^/?#]+)([^?#]*)/i.exec(withScheme);
  if (!m) return withScheme.replace(/\/+$/, '');
  const segs = m[3].split('/').filter(Boolean);
  if (segs.length && XTREAM_PHP.has(segs[segs.length - 1].toLowerCase())) segs.pop();
  return `${m[1].toLowerCase()}://${m[2]}${segs.length ? '/' + segs.join('/') : ''}`;
}

function tryJson(text: string): ParsedSubscription | null {
  const trimmed = text.trim();
  if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null;
  try {
    const data = JSON.parse(trimmed);
    if (Array.isArray(data)) {
      for (const item of data) {
        if (item && typeof item === 'object') {
          const parsed = parseObject(item as Record<string, unknown>);
          if (parsed) return parsed;
        }
      }
      return null;
    }
    if (data && typeof data === 'object') return parseObject(data as Record<string, unknown>);
  } catch {
    return null;
  }
  return null;
}

function tryDeepLink(text: string): ParsedSubscription | null {
  const m = /^([a-z][a-z0-9+.-]*):\/\/[^?#]*\?([^#]+)$/i.exec(text.trim());
  if (!m) return null;
  const scheme = m[1].toLowerCase();
  if (scheme === 'http' || scheme === 'https') return null;
  const params = new URLSearchParams(m[2]);
  for (const key of ['payload', 'data', 'subscription', 'sub', 'json']) {
    const payload = params.get(key);
    if (payload) {
      const decoded = safeDecode(payload);
      const parsed = tryJson(decoded);
      if (parsed) return parsed;
    }
  }
  return null;
}

/**
 * Parses any subscription text. Returns null when nothing usable is found.
 * Pass allowFreeText=false when the text is known to be a single URL/JSON value.
 */
export function parseSubscriptionText(rawInput: string, allowFreeText = true): ParsedSubscription | null {
  const raw = cleanSubText(rawInput);
  if (!raw) return null;
  // Raw playlist file content (#EXTM3U...) is not a link; apps handle it in their raw-playlist fields.
  if (/^#EXTM3U/i.test(raw)) return null;

  const json = tryJson(raw);
  if (json) return json;

  const deep = tryDeepLink(raw);
  if (deep) return deep;

  const urlMatch = URL_RE.exec(raw.replace(/&amp;/gi, '&'));
  if (urlMatch) {
    const trimmedUrl = urlMatch[0].replace(/[)"'>,.;!?]+$/, '');
    const parts = splitUrl(trimmedUrl);
    if (parts) {
      const parsed = parseParts(parts, raw);
      if (parsed && parsed.type === 'unknown') {
        const mac = extractMac(raw);
        if (mac) return { ...parsed, type: 'stalker', mac, server: parsed.server.replace(/\/+$/, '') };
        const labelled = extractLabelledCredentials(raw);
        if (labelled.username && labelled.password) {
          return { ...parsed, type: 'xtream', server: xtreamBaseFromInput(parsed.server), username: labelled.username, password: labelled.password };
        }
      }
      return parsed;
    }
  }

  // Try tokens without a scheme (host.tld:port/path?...)
  const tokens = raw.replace(/&amp;/gi, '&').split(/\s+/).map((t) => t.replace(/^[("'<\[]+/, '').replace(/[)"'>,.;!?]+$/, ''));
  for (const token of tokens) {
    if (token.includes('://')) continue;
    if (BARE_HOST_RE.test(token) && /[./]/.test(token)) {
      const parts = splitUrl(token);
      if (parts) return parseParts(parts, raw);
    }
  }

  if (!allowFreeText) return null;

  // Free text: labels + credentials, possibly without any URL.
  const labelled = extractLabelled(raw);
  const mac = extractMac(raw);
  if (labelled.username && labelled.password) {
    let server = '';
    let full = '';
    if (labelled.host) {
      const hostToken = labelled.host.replace(/[)"'>,.;!?]+$/, '');
      const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(hostToken) ? hostToken : 'http://' + hostToken;
      const parts = splitUrl(withScheme);
      if (parts) {
        server = xtreamBaseFromInput(withScheme);
        full = parts.full;
      }
    }
    return makeParsed('xtream', server, labelled.username, labelled.password, '', '', '', full, raw);
  }
  if (mac) {
    let portal = '';
    let full = '';
    if (labelled.host) {
      const hostToken = labelled.host.replace(/[)"'>,.;!?]+$/, '');
      portal = (/^[a-z][a-z0-9+.-]*:\/\//i.test(hostToken) ? hostToken : 'http://' + hostToken).replace(/\/+$/, '');
      full = portal;
    }
    return makeParsed('stalker', portal, '', '', mac, '', '', full, raw);
  }
  return null;
}
