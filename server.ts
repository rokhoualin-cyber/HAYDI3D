import crypto from 'crypto';
import dns from 'dns/promises';
import express from 'express';
import net from 'net';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';
import {GoogleGenAI} from '@google/genai';
import {normalizeMacAddress, parseSubscriptionText} from './src/utils/subscriptionParser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_FETCH_BYTES = 10 * 1024 * 1024; // 10 MB cap for playlists

// Shared Gemini client (server-side only, key injected via environment)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
});

interface ConnectPayload {
  type: 'm3u' | 'xtream' | 'stalker';
  name: string;
  url: string;
  username?: string;
  password?: string;
  mac?: string;
}

interface PairingSession {
  code: string;
  createdAt: number;
  expiresAt: number;
  payload: ConnectPayload | null;
}

const pairingSessions = new Map<string, PairingSession>();
const PAIRING_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const PAIRING_MAX_SESSIONS = 500;
const PAIRING_IP_WINDOW_MS = 60_000;
const PAIRING_IP_MAX_REQUESTS = 120;
const pairingIpRequests = new Map<string, number[]>();

function pruneExpiredSessions() {
  const now = Date.now();
  for (const [key, session] of pairingSessions.entries()) {
    if (session.expiresAt <= now) {
      pairingSessions.delete(key);
    }
  }
  for (const [ip, stamps] of pairingIpRequests.entries()) {
    const recent = stamps.filter((t) => now - t < PAIRING_IP_WINDOW_MS);
    if (recent.length === 0) pairingIpRequests.delete(ip);
    else pairingIpRequests.set(ip, recent);
  }
}

/** Sliding-window rate limit per client IP for pairing endpoints (anti brute-force). */
function allowPairingRequest(ip: string): boolean {
  const now = Date.now();
  const recent = (pairingIpRequests.get(ip) || []).filter((t) => now - t < PAIRING_IP_WINDOW_MS);
  if (recent.length >= PAIRING_IP_MAX_REQUESTS) {
    pairingIpRequests.set(ip, recent);
    return false;
  }
  recent.push(now);
  pairingIpRequests.set(ip, recent);
  return true;
}

function isPrivateOrBlockedIp(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrBlockedIp(normalized.slice(7));
  }
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::1' || normalized === '::') return true;
    if (normalized.startsWith('fe80:') || normalized.startsWith('fc') || normalized.startsWith('fd')) {
      return true;
    }
    return false;
  }
  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS protocols are permitted.');
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new Error('Local or internal hostnames are not allowed.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrBlockedIp(host)) {
      throw new Error('Private or loopback IP addresses are not allowed.');
    }
    return parsed;
  }

  try {
    const records = await dns.lookup(host, {all: true});
    if (!records.length || records.some((r) => isPrivateOrBlockedIp(r.address))) {
      throw new Error('Target host resolves to a restricted network address.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('restricted')) {
      throw err;
    }
    throw new Error('Unable to resolve target hostname.');
  }

  return parsed;
}

async function safeFetchText(
  targetUrl: string,
  options: {headers?: Record<string, string>; maxRedirects?: number; timeoutMs?: number} = {}
): Promise<{status: number; text: string; contentType: string; latencyMs: number}> {
  const maxRedirects = options.maxRedirects ?? 4;
  const timeoutMs = options.timeoutMs ?? 15000;
  let currentUrl = targetUrl;
  const start = Date.now();

  for (let i = 0; i <= maxRedirects; i++) {
    const validUrl = await assertSafeExternalUrl(currentUrl);
    const response = await fetch(validUrl.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': 'Haydi3D-IPTV/2.0 (Android TV; Smart Launcher)',
        Accept: '*/*',
        ...(options.headers || {}),
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error('Redirect response missing Location header.');
      }
      currentUrl = new URL(location, validUrl).toString();
      continue;
    }

    const contentLengthHeader = response.headers.get('content-length');
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_FETCH_BYTES) {
      throw new Error('Remote response exceeds the 10 MB safety limit.');
    }

    const reader = response.body?.getReader();
    if (!reader) {
      return {
        status: response.status,
        text: '',
        contentType: response.headers.get('content-type') || '',
        latencyMs: Date.now() - start,
      };
    }

    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > MAX_FETCH_BYTES) {
          await reader.cancel();
          throw new Error('Playlist exceeds the 10 MB maximum size limit.');
        }
        chunks.push(value);
      }
    }

    const merged = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const decoded = new TextDecoder('utf-8').decode(merged).replace(/^\uFEFF/, '');
    return {
      status: response.status,
      text: decoded,
      contentType: response.headers.get('content-type') || '',
      latencyMs: Date.now() - start,
    };
  }

  throw new Error('Too many redirects while contacting remote server.');
}

async function safeProbeUrl(
  targetUrl: string
): Promise<{ok: boolean; status: number; latencyMs: number; contentType: string; error?: string}> {
  const start = Date.now();
  try {
    const validUrl = await assertSafeExternalUrl(targetUrl);
    const res = await fetch(validUrl.toString(), {
      method: 'GET',
      headers: {
        'User-Agent': 'Haydi3D-IPTV/2.0',
        Range: 'bytes=0-1024',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(7000),
    });
    try {
      await res.body?.cancel();
    } catch {
      // Ignore cancel errors
    }
    return {
      ok: res.status >= 200 && res.status < 400,
      status: res.status,
      latencyMs: Date.now() - start,
      contentType: res.headers.get('content-type') || '',
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      latencyMs: Date.now() - start,
      contentType: '',
      error: err instanceof Error ? err.message : 'Probe failed.',
    };
  }
}

function buildXtreamEndpoint(baseUrl: URL, filePath = 'player_api.php'): URL {
  const cleanPath = baseUrl.pathname.replace(/\/+(player_api\.php|get\.php|xmltv\.php)?$/i, '');
  const fullPath = `${cleanPath}/${filePath}`.replace(/\/+/g, '/');
  return new URL(fullPath, `${baseUrl.protocol}//${baseUrl.host}`);
}

function getGeminiErrorResponse(err: unknown): {status: number; error: string} {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      error: 'Gemini API key is missing or invalid. Please check Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      error: 'AI quota temporarily reached. Please try again shortly.',
    };
  }
  return {
    status: 502,
    error: raw || 'AI service encountered an unexpected error.',
  };
}

function safeParseJson<T>(text: string | undefined, fallback: T): T {
  if (!text) return fallback;
  const trimmed = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '');
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    return fallback;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({limit: '2mb'}));

  // Health & Speed probe endpoint
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      app: 'haydi 3d',
      version: '2.0',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  // Bandwidth/latency test payload (128 KB benign zeroed buffer)
  app.get('/api/network/ping', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ts: Date.now()});
  });

  app.get('/api/network/speed', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'application/octet-stream');
    const size = 256 * 1024;
    res.send(Buffer.alloc(size, 65));
  });

  // Secure stream/subscription health probe
  app.post('/api/iptv/check-stream', async (req, res) => {
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!url) {
      return res.status(400).json({error: 'Stream or server URL is required.'});
    }
    const probe = await safeProbeUrl(url);
    return res.json(probe);
  });

  // Safe allowlisted free legal public playlists from iptv-org (zero API keys, 30-min cache)
  const freeChannelCache = new Map<string, {at: number; data: unknown[]}>();
  const ALLOWED_FREE_PACKS: Record<string, {url: string; group: string; region: string; lang: string}> = {
    dz: {url: 'https://iptv-org.github.io/iptv/countries/dz.m3u', group: 'Algeria', region: 'Algeria', lang: 'ar'},
    ma: {url: 'https://iptv-org.github.io/iptv/countries/ma.m3u', group: 'Maghreb', region: 'Morocco', lang: 'ar'},
    tn: {url: 'https://iptv-org.github.io/iptv/countries/tn.m3u', group: 'Maghreb', region: 'Tunisia', lang: 'ar'},
    eg: {url: 'https://iptv-org.github.io/iptv/countries/eg.m3u', group: 'Arabic', region: 'Egypt', lang: 'ar'},
    sa: {url: 'https://iptv-org.github.io/iptv/countries/sa.m3u', group: 'Arabic', region: 'Saudi Arabia', lang: 'ar'},
    arab: {url: 'https://iptv-org.github.io/iptv/languages/ara.m3u', group: 'Arabic', region: 'MENA', lang: 'ar'},
    africa: {url: 'https://iptv-org.github.io/iptv/regions/afr.m3u', group: 'African', region: 'Africa', lang: 'fr'},
    europe: {url: 'https://iptv-org.github.io/iptv/regions/eur.m3u', group: 'European', region: 'Europe', lang: 'en'},
    fr: {url: 'https://iptv-org.github.io/iptv/countries/fr.m3u', group: 'French', region: 'France', lang: 'fr'},
    gb: {url: 'https://iptv-org.github.io/iptv/countries/gb.m3u', group: 'English', region: 'UK', lang: 'en'},
    news: {url: 'https://iptv-org.github.io/iptv/categories/news.m3u', group: 'News', region: 'Global', lang: 'en'},
    sports: {url: 'https://iptv-org.github.io/iptv/categories/sports.m3u', group: 'Sports', region: 'Global', lang: 'en'},
    kids: {url: 'https://iptv-org.github.io/iptv/categories/kids.m3u', group: 'Kids', region: 'Global', lang: 'en'},
    documentary: {url: 'https://iptv-org.github.io/iptv/categories/documentary.m3u', group: 'Documentary', region: 'Global', lang: 'en'},
    education: {url: 'https://iptv-org.github.io/iptv/categories/education.m3u', group: 'Culture & Edu', region: 'Global', lang: 'en'},
    religious: {url: 'https://iptv-org.github.io/iptv/categories/religious.m3u', group: 'Religious', region: 'Global', lang: 'ar'},
    cooking: {url: 'https://iptv-org.github.io/iptv/categories/cooking.m3u', group: 'Cooking', region: 'Global', lang: 'en'},
    music: {url: 'https://iptv-org.github.io/iptv/categories/music.m3u', group: 'Music', region: 'Global', lang: 'en'},
    entertainment: {url: 'https://iptv-org.github.io/iptv/categories/entertainment.m3u', group: 'Entertainment', region: 'Global', lang: 'en'},
  };

  function parseOpenM3U(
    text: string,
    packKey: string,
    meta: {group: string; region: string; lang: string}
  ) {
    const lines = text.split(/\r?\n/);
    const out: {
      id: string;
      title: string;
      streamUrl: string;
      posterUrl?: string;
      category: string;
      region: string;
      language: string;
    }[] = [];
    let currentTitle = '';
    let currentLogo = '';
    let currentGroup = meta.group;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('#EXTINF')) {
        const logoMatch = line.match(/tvg-logo="([^"]+)"/i);
        const groupMatch = line.match(/group-title="([^"]+)"/i);
        const commaIdx = line.lastIndexOf(',');
        currentLogo = logoMatch?.[1] || '';
        currentGroup = groupMatch?.[1] || meta.group;
        currentTitle = commaIdx !== -1 ? line.slice(commaIdx + 1).trim() : '';
      } else if (/^https:\/\//i.test(line) && currentTitle) {
        if (!/nsfw|xxx|adult|18\+/i.test(`${currentTitle} ${currentGroup} ${line}`)) {
          out.push({
            id: `free-${packKey}-${out.length + 1}`,
            title: currentTitle.replace(/\s*\(\d+p\)/gi, '').replace(/\[.*?\]/g, '').trim(),
            streamUrl: line,
            posterUrl: currentLogo && currentLogo.startsWith('https://') ? currentLogo : undefined,
            category: currentGroup || meta.group,
            region: meta.region,
            language: meta.lang,
          });
        }
        currentTitle = '';
        currentLogo = '';
        if (out.length >= 48) break;
      }
    }
    return out;
  }

  app.get('/api/iptv/free-channels', async (req, res) => {
    const packKey = String(req.query.pack || 'dz').toLowerCase();
    const force = req.query.refresh === '1';
    const meta = ALLOWED_FREE_PACKS[packKey];
    if (!meta) {
      return res.status(400).json({error: 'Unknown channel pack.'});
    }
    const cached = freeChannelCache.get(packKey);
    if (!force && cached && Date.now() - cached.at < 30 * 60 * 1000) {
      return res.json({pack: packKey, channels: cached.data, cached: true});
    }
    try {
      const result = await safeFetchText(meta.url, {timeoutMs: 12000});
      if (result.status < 200 || result.status >= 300) {
        return res.status(502).json({error: `Remote playlist returned HTTP ${result.status}.`});
      }
      const channels = parseOpenM3U(result.text, packKey, meta);
      freeChannelCache.set(packKey, {at: Date.now(), data: channels});
      return res.json({pack: packKey, channels, cached: false});
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to load free channel directory.',
      });
    }
  });

  // Secure M3U / M3U8 playlist proxy (fixed BOM + flexible validation + latency report)
  app.post('/api/iptv/fetch-m3u', async (req, res) => {
    try {
      const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (!url) {
        return res.status(400).json({error: 'Playlist URL is required.'});
      }

      const result = await safeFetchText(url);
      if (result.status < 200 || result.status >= 400) {
        return res.status(502).json({
          error: `Remote server returned HTTP ${result.status}. Check that your subscription URL is active.`,
        });
      }

      const text = result.text.trim();
      const looksLikeM3u =
        text.includes('#EXTM3U') ||
        text.includes('#EXTINF') ||
        /^https?:\/\/.+\.(m3u8?|ts|mp4)/im.test(text);

      if (!looksLikeM3u) {
        return res.status(422).json({
          error: 'The fetched resource does not appear to be a valid M3U/M3U8 playlist.',
        });
      }

      // If someone pasted a single stream .m3u8 master playlist (#EXT-X-STREAM-INF), wrap it gracefully
      const isSingleHls = text.includes('#EXT-X-STREAM-INF') && !text.includes('#EXTINF:-1');
      return res.json({
        content: isSingleHls ? `#EXTM3U\n#EXTINF:-1 group-title="Imported Stream",Live Stream\n${url}\n` : text,
        latencyMs: result.latencyMs,
        bytes: Buffer.byteLength(text, 'utf-8'),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch playlist.';
      return res.status(400).json({error: message});
    }
  });

  // Enhanced Xtream Codes API proxy (preserves subpath, supports Series, Categories, EPG, full user_info)
  const ALLOWED_XTREAM_ACTIONS = new Set([
    '',
    'get_live_categories',
    'get_live_streams',
    'get_vod_categories',
    'get_vod_streams',
    'get_series_categories',
    'get_series',
    'get_series_info',
    'get_short_epg',
  ]);

  app.post('/api/iptv/xtream', async (req, res) => {
    try {
      const serverUrl = typeof req.body?.serverUrl === 'string' ? req.body.serverUrl.trim() : '';
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      const action = typeof req.body?.action === 'string' ? req.body.action.trim() : '';
      const extraId = typeof req.body?.streamId === 'string' || typeof req.body?.streamId === 'number'
        ? String(req.body.streamId).trim()
        : '';

      if (!serverUrl || !username || !password) {
        return res.status(400).json({error: 'Server URL, username, and password are required.'});
      }
      if (!ALLOWED_XTREAM_ACTIONS.has(action)) {
        return res.status(400).json({error: 'Unsupported Xtream API action.'});
      }

      const base = await assertSafeExternalUrl(serverUrl);
      const endpoint = buildXtreamEndpoint(base, 'player_api.php');
      endpoint.searchParams.set('username', username);
      endpoint.searchParams.set('password', password);
      if (action) {
        endpoint.searchParams.set('action', action);
      }
      if (action === 'get_series_info' && extraId) {
        endpoint.searchParams.set('series_id', extraId);
      }
      if (action === 'get_short_epg' && extraId) {
        endpoint.searchParams.set('stream_id', extraId);
        endpoint.searchParams.set('limit', '6');
      }

      const result = await safeFetchText(endpoint.toString());
      if (result.status < 200 || result.status >= 400) {
        return res.status(502).json({
          error: `Xtream server returned HTTP ${result.status}. Verify server URL and port.`,
        });
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(result.text);
      } catch {
        return res.status(502).json({
          error: 'Xtream server did not return valid JSON. Confirm it supports player_api.php.',
        });
      }

      return res.json({data: parsed, latencyMs: result.latencyMs});
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Xtream connection failed.';
      return res.status(400).json({error: message});
    }
  });

  // Enhanced Stalker / Ministra Portal proxy (handshake + get_profile expiry + get_all_channels)
  app.post('/api/iptv/stalker', async (req, res) => {
    try {
      const portalUrl = typeof req.body?.portalUrl === 'string' ? req.body.portalUrl.trim() : '';
      const mac = typeof req.body?.mac === 'string' ? req.body.mac.trim().toUpperCase() : '';

      if (!portalUrl || !/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac)) {
        return res.status(400).json({
          error: 'Valid Portal URL and MAC address (e.g. 00:1A:79:XX:XX:XX) are required.',
        });
      }

      const base = await assertSafeExternalUrl(portalUrl);
      const cleanBasePath = base.pathname
        .replace(/\/+$/, '')
        .replace(/\/c$/i, '');

      const candidatePaths = base.pathname.endsWith('.php')
        ? [base.pathname]
        : [
            `${cleanBasePath}/portal.php`,
            `${cleanBasePath}/server/load.php`,
            '/portal.php',
          ];

      const cookieHeader = `mac=${encodeURIComponent(mac)}; stb_lang=en; timezone=UTC`;
      const baseHeaders = {
        Cookie: cookieHeader,
        'X-User-Agent': 'Model: MAG250; Link: Ethernet',
        Referer: base.toString(),
      };

      let token = '';
      let activePortalPath = candidatePaths[0];
      let latencyMs = 0;

      for (const pathCandidate of candidatePaths) {
        try {
          const handshakeUrl = new URL(pathCandidate.replace(/\/+/g, '/'), `${base.protocol}//${base.host}`);
          handshakeUrl.searchParams.set('type', 'stb');
          handshakeUrl.searchParams.set('action', 'handshake');
          handshakeUrl.searchParams.set('JsHttpRequest', '1-xml');
          const hsRes = await safeFetchText(handshakeUrl.toString(), {headers: baseHeaders, timeoutMs: 9000});
          latencyMs = hsRes.latencyMs;
          const hsJson = safeParseJson<{js?: {token?: string}}>(hsRes.text, {});
          if (hsJson?.js?.token) {
            token = hsJson.js.token;
            activePortalPath = pathCandidate.replace(/\/+/g, '/');
            break;
          }
        } catch {
          // Try next endpoint candidate
        }
      }

      if (!token) {
        return res.status(401).json({
          error: 'Portal handshake failed. Ensure the portal URL is reachable and this MAC address is authorized.',
        });
      }

      const authHeaders = {
        ...baseHeaders,
        Authorization: `Bearer ${token}`,
      };

      // Fetch STB account profile / expiry date when available
      let accountInfo: {expireDate?: string; status?: string} = {};
      try {
        const profileUrl = new URL(activePortalPath, `${base.protocol}//${base.host}`);
        profileUrl.searchParams.set('type', 'stb');
        profileUrl.searchParams.set('action', 'get_profile');
        profileUrl.searchParams.set('JsHttpRequest', '1-xml');
        const prRes = await safeFetchText(profileUrl.toString(), {headers: authHeaders, timeoutMs: 7000});
        const prJson = safeParseJson<{js?: {phone?: string; blocked?: string; tariff_plan_name?: string; expire_billing_date?: string}}>(
          prRes.text,
          {}
        );
        if (prJson?.js) {
          accountInfo = {
            expireDate: prJson.js.expire_billing_date || undefined,
            status: prJson.js.blocked === '1' ? 'Blocked' : prJson.js.tariff_plan_name || 'Active',
          };
        }
      } catch {
        // Optional metadata
      }

      const channelsUrl = new URL(activePortalPath, `${base.protocol}//${base.host}`);
      channelsUrl.searchParams.set('type', 'itv');
      channelsUrl.searchParams.set('action', 'get_all_channels');
      channelsUrl.searchParams.set('JsHttpRequest', '1-xml');

      const chRes = await safeFetchText(channelsUrl.toString(), {headers: authHeaders});
      const chJson = safeParseJson<{js?: {data?: unknown[]}}>(chRes.text, {});
      const rawChannels = Array.isArray(chJson?.js?.data) ? chJson.js.data : [];

      return res.json({
        channels: rawChannels,
        tokenPresent: true,
        accountInfo,
        latencyMs,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Stalker portal connection failed.';
      return res.status(400).json({error: message});
    }
  });

  // --- AUTOMATIC GEMINI AI ENDPOINTS (server-side only via @google/genai Interactions API) ---

  // 1. Automatic Home Curator & Subscription Optimizer
  app.post('/api/ai/curate', async (req, res) => {
    try {
      const language = req.body?.language === 'en' ? 'en' : 'ar';
      const profileName = String(req.body?.profileName || 'Guest').slice(0, 60);
      const profileRole = String(req.body?.profileRole || 'Owner').slice(0, 20);
      const timeOfDay = String(req.body?.timeOfDay || 'evening').slice(0, 30);
      const catalog = Array.isArray(req.body?.catalog) ? req.body.catalog.slice(0, 35) : [];
      const favorites = Array.isArray(req.body?.favorites) ? req.body.favorites.slice(0, 20) : [];
      const subscriptions = Array.isArray(req.body?.subscriptions)
        ? req.body.subscriptions.slice(0, 12)
        : [];

      const langLabel = language === 'ar' ? 'Arabic (modern, concise, luxury tone)' : 'English (concise, luxury tone)';
      const prompt = `You are the automatic built-in AI brain of the "haydi 3d" luxury IPTV & cinema launcher.
Language for all text outputs: ${langLabel}.
Profile: ${profileName} (${profileRole})
Time of day: ${timeOfDay}
Favorites IDs: ${JSON.stringify(favorites)}
Subscriptions summary: ${JSON.stringify(subscriptions)}
Available catalog items: ${JSON.stringify(catalog)}

Analyze the user's catalog, favorites, time of day, and subscriptions automatically.
Return ONLY valid JSON matching the requested schema. Every itemId in picks must exist in the provided catalog array.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You curate TV channels, movies, and series automatically for a luxury media launcher and provide brief subscription health insights. Always respond strictly in valid JSON following the schema.',
        generation_config: {thinking_level: 'low'},
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: {type: 'string'},
              moodSummary: {type: 'string'},
              subscriptionInsight: {type: 'string'},
              picks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    itemId: {type: 'string'},
                    reason: {type: 'string'},
                    tag: {type: 'string'},
                  },
                  required: ['itemId', 'reason', 'tag'],
                },
              },
              smartTips: {
                type: 'array',
                items: {type: 'string'},
              },
            },
            required: ['headline', 'moodSummary', 'subscriptionInsight', 'picks', 'smartTips'],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, {
        headline: language === 'ar' ? 'اختياراتك الذكية الليلة' : 'Your Smart Tonight Lineup',
        moodSummary: '',
        subscriptionInsight: '',
        picks: [],
        smartTips: [],
      });

      return res.json(parsed);
    } catch (err) {
      const {status, error} = getGeminiErrorResponse(err);
      return res.status(status).json({error});
    }
  });

  // 2. Smart TV Concierge Chat / Finder (returns grounded playable item IDs + answer)
  app.post('/api/ai/assistant', async (req, res) => {
    try {
      const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 600) : '';
      if (!message) {
        return res.status(400).json({error: 'Message is required.'});
      }
      const language = req.body?.language === 'en' ? 'en' : 'ar';
      const catalog = Array.isArray(req.body?.catalog) ? req.body.catalog.slice(0, 50) : [];
      const subscriptions = Array.isArray(req.body?.subscriptions)
        ? req.body.subscriptions.slice(0, 12)
        : [];
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

      const langLabel = language === 'ar' ? 'Arabic' : 'English';
      const prompt = `User question: ${message}
Respond in: ${langLabel}.
Recent chat history: ${JSON.stringify(history)}
User subscriptions: ${JSON.stringify(subscriptions)}
Authorized catalog items (ONLY recommend IDs from this exact list): ${JSON.stringify(catalog)}

Give a helpful, short, luxury concierge response. If the user asks to watch something, recommend up to 4 matching itemIds from the catalog. If they ask about IPTV subscriptions (M3U, Xtream Codes, Stalker Portal, expiry, buffering), give accurate troubleshooting advice.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction:
          'You are the haydi 3d Smart TV AI Concierge. You help users find legally authorized channels/movies/series from their catalog, fix M3U/Xtream/Stalker subscription issues, and optimize TV playback. Respond concisely in valid JSON.',
        generation_config: {thinking_level: 'low'},
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {type: 'string'},
              recommendedIds: {
                type: 'array',
                items: {type: 'string'},
              },
              suggestedAction: {
                type: 'string',
                description: 'Optional tab hint: none | live | movies | series | epg | multiscreen | sources | settings',
              },
            },
            required: ['reply', 'recommendedIds', 'suggestedAction'],
          },
        },
      });

      const parsed = safeParseJson(interaction.output_text, {
        reply: '',
        recommendedIds: [],
        suggestedAction: 'none',
      });

      return res.json(parsed);
    } catch (err) {
      const {status, error} = getGeminiErrorResponse(err);
      return res.status(status).json({error});
    }
  });

  // 3. Automatic AI Playlist Categorizer & Cleaner
  app.post('/api/ai/classify-playlist', async (req, res) => {
    try {
      const language = req.body?.language === 'en' ? 'en' : 'ar';
      const items = Array.isArray(req.body?.items) ? req.body.items.slice(0, 60) : [];
      if (items.length === 0) {
        return res.json({categories: [], summary: ''});
      }

      const prompt = `Classify these IPTV channels into clean standard categories from:
["Sports", "News & World", "Cinema & Movies", "Series & Drama", "Documentary", "Science & Space", "Kids & Family", "Music", "Entertainment", "4K UHD"]
Respond with summary in ${language === 'ar' ? 'Arabic' : 'English'}.
Channels: ${JSON.stringify(items)}`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: 'Classify IPTV channel titles cleanly and summarize the playlist quality in valid JSON.',
        generation_config: {thinking_level: 'minimal'},
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: {type: 'string'},
              categories: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    id: {type: 'string'},
                    category: {type: 'string'},
                  },
                  required: ['id', 'category'],
                },
              },
            },
            required: ['summary', 'categories'],
          },
        },
      });

      return res.json(safeParseJson(interaction.output_text, {summary: '', categories: []}));
    } catch (err) {
      const {status, error} = getGeminiErrorResponse(err);
      return res.status(status).json({error});
    }
  });

  // QR Code Easy Connection: Create pairing session
  app.post('/api/connect/session', (req, res) => {
    pruneExpiredSessions();
    if (!allowPairingRequest(req.ip || 'unknown')) {
      return res.status(429).json({error: 'Too many pairing requests. Please retry shortly.'});
    }
    // Bound memory: evict the oldest session when the cap is reached.
    while (pairingSessions.size >= PAIRING_MAX_SESSIONS) {
      const oldest = [...pairingSessions.values()].sort((a, b) => a.createdAt - b.createdAt)[0];
      if (!oldest) break;
      pairingSessions.delete(oldest.code);
    }
    let code = '';
    for (let attempt = 0; attempt < 8 && !code; attempt++) {
      const bytes = crypto.randomBytes(6);
      let candidate = '';
      for (let i = 0; i < 6; i++) {
        candidate += PAIRING_ALPHABET[bytes[i] % PAIRING_ALPHABET.length];
      }
      if (!pairingSessions.has(candidate)) code = candidate;
    }
    if (!code) {
      return res.status(503).json({error: 'Unable to allocate pairing code. Please retry.'});
    }
    const now = Date.now();
    const session: PairingSession = {
      code,
      createdAt: now,
      expiresAt: now + 15 * 60 * 1000,
      payload: null,
    };
    pairingSessions.set(code, session);
    res.json({code, expiresAt: session.expiresAt});
  });

  // Poll pairing session from TV / desktop
  app.get('/api/connect/session/:code', (req, res) => {
    pruneExpiredSessions();
    if (!allowPairingRequest(req.ip || 'unknown')) {
      return res.status(429).json({error: 'Too many pairing requests. Please retry shortly.'});
    }
    const code = (req.params.code || '').toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      return res.status(400).json({error: 'Invalid pairing code.'});
    }
    const session = pairingSessions.get(code);
    if (!session) {
      return res.status(404).json({error: 'Pairing session expired or not found.'});
    }
    res.json({
      code: session.code,
      expiresAt: session.expiresAt,
      status: session.payload ? 'received' : 'waiting',
      payload: session.payload,
    });
  });

  // Submit playlist configuration from phone companion page
  app.post('/api/connect/session/:code', (req, res) => {
    pruneExpiredSessions();
    if (!allowPairingRequest(req.ip || 'unknown')) {
      return res.status(429).json({error: 'Too many pairing requests. Please retry shortly.'});
    }
    const code = (req.params.code || '').toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) {
      return res.status(400).json({error: 'Invalid pairing code.'});
    }
    const session = pairingSessions.get(code);
    if (!session) {
      return res.status(404).json({error: 'Pairing session expired or not found.'});
    }
    // Single-use: the first valid submission owns the session; duplicates are refused.
    if (session.payload) {
      return res.status(409).json({error: 'This pairing QR has already been used. Generate a new QR on the TV.'});
    }

    let type: 'm3u' | 'xtream' | 'stalker' | string = req.body?.type;
    let name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 80) : '';
    let url = typeof req.body?.url === 'string' ? req.body.url.trim().slice(0, 1024) : '';
    let username = typeof req.body?.username === 'string' ? req.body.username.trim().slice(0, 120) : undefined;
    let password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 120) : undefined;
    let mac = typeof req.body?.mac === 'string' ? req.body.mac.trim().toUpperCase().slice(0, 24) : undefined;
    if (type !== 'm3u' && type !== 'xtream' && type !== 'stalker') {
      return res.status(400).json({error: 'Invalid source type.'});
    }

    // Accept any pasted provider message or cross-app QR payload.
    const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText : '';
    const combined = rawText.trim() || [url, username, password, mac].filter(Boolean).join('\n');
    const isHttp = (value: string): boolean => /^https?:\/\/.+/i.test(value);
    const complete = (): boolean => {
      if (type === 'xtream') return isHttp(url) && !!username && !!password;
      if (type === 'stalker') return isHttp(url) && !!mac && /^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(mac);
      return isHttp(url);
    };
    if (combined.trim() && (!complete() || rawText.trim())) {
      const parsed = parseSubscriptionText(combined, true);
      if (parsed) {
        if (parsed.type === 'xtream' && parsed.server && parsed.username && parsed.password) {
          type = 'xtream';
          url = parsed.server.slice(0, 1024);
          username = parsed.username.slice(0, 120);
          password = parsed.password.slice(0, 120);
          mac = undefined;
        } else if (parsed.type === 'stalker' && parsed.server && parsed.mac) {
          type = 'stalker';
          url = parsed.server.slice(0, 1024);
          mac = normalizeMacAddress(parsed.mac);
          username = undefined;
          password = undefined;
        } else if ((parsed.type === 'm3u' || parsed.type === 'm3u8') && (parsed.playlistUrl || parsed.server)) {
          type = 'm3u';
          url = (parsed.playlistUrl || parsed.server).slice(0, 1024);
          username = undefined;
          password = undefined;
          mac = undefined;
        }
        if (!name && parsed.name) name = parsed.name.slice(0, 80);
      }
    }
    if (!url) {
      return res.status(400).json({error: 'Source URL is required.'});
    }

    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        return res.status(400).json({error: 'URL must use http or https.'});
      }
    } catch {
      return res.status(400).json({error: 'Invalid URL format.'});
    }

    session.payload = {
      type: type as 'm3u' | 'xtream' | 'stalker',
      name: name || `${type.toUpperCase()} Source`,
      url,
      username,
      password,
      mac,
    };

    res.json({ok: true});
  });

  if (process.env.NODE_ENV !== 'production') {
    const disableClientWsPlugin = {
      name: 'disable-vite-client-ws',
      enforce: 'post' as const,
      transform(code: string, id: string) {
        if (id.includes('vite/dist/client/client.mjs')) {
          return {
            code: code
              .replace(
                'transport.connect(createHMRHandler(handleMessage));',
                '/* HMR WebSocket disabled */'
              )
              .replace(
                'else throw new SendBeforeConnectError("send was called before connect");',
                'else return;'
              )
              .replace(
                'else throw new SendBeforeConnectError("invoke was called before connect");',
                'else return;'
              ),
            map: null,
          };
        }
        return null;
      },
    };
    const vite = await createViteServer({
      plugins: [disableClientWsPlugin],
      server: {middlewareMode: true, hmr: false, ws: false},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`haydi 3d server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
