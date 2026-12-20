import {Capacitor, CapacitorHttp} from '@capacitor/core';

type JsonRecord = Record<string, unknown>;

function responseJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json'}});
}
function asText(data: unknown): string {
  if (typeof data === 'string') return data;
  if (data == null) return '';
  return JSON.stringify(data);
}
function parseJson<T>(raw: unknown): T {
  if (typeof raw === 'string') return JSON.parse(raw) as T;
  return raw as T;
}
function normalizePortalPath(rawUrl: string): {origin: string; candidates: string[]} {
  const portal = new URL(rawUrl.trim());
  if (portal.protocol !== 'http:' && portal.protocol !== 'https:') throw new Error('Portal URL must use HTTP or HTTPS.');
  const path = portal.pathname.replace(/\/+$/, '').replace(/\/c$/i, '');
  const candidates = /\.php$/i.test(portal.pathname)
    ? [portal.pathname]
    : [path + '/portal.php', path + '/server/load.php', '/portal.php'];
  return {origin: portal.origin, candidates: [...new Set(candidates)]};
}
async function wait(ms: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function networkMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  const lower = raw.toLowerCase();
  if (lower.includes('unknownhost') || lower.includes('enotfound') || lower.includes('dns')) {
    return 'DNS/server name could not be resolved. Check the portal hostname and internet connection.';
  }
  if (lower.includes('timeout') || lower.includes('timed out')) {
    return 'The IPTV server did not respond before the timeout. The subscription was not marked expired.';
  }
  if (lower.includes('ssl') || lower.includes('tls') || lower.includes('certificate')) {
    return 'TLS/SSL negotiation failed. Check the server HTTPS certificate or use its correct supported URL.';
  }
  return raw || 'Network request failed.';
}

function safeHttpError(status: number, body: string): string {
  const sample = body.trim().slice(0, 1200);
  const lower = sample.toLowerCase();
  if ((status === 403 || status === 406) &&
      (lower.includes('<html') || lower.includes('cloudflare') || lower.includes('cf-ray'))) {
    return `Access filtered by the provider WAF/proxy (HTTP ${status}); this alone does not prove the subscription expired.`;
  }
  if (status === 401 || status === 403) return `Authentication rejected or access denied (HTTP ${status}).`;
  if (status === 402) return 'Provider requires payment or has restricted this account (HTTP 402).';
  if (status === 404) return 'The requested IPTV endpoint or playlist was not found (HTTP 404).';
  if (status === 429) return 'The provider is rate-limiting requests (HTTP 429). Try again later.';
  if (status >= 500) return `The IPTV provider returned a temporary server error (HTTP ${status}).`;
  return `Server returned HTTP ${status}.`;
}

async function nativeGetText(url: string, headers: Record<string, string> = {}, timeoutMs = 30000): Promise<{status: number; text: string; latencyMs: number}> {
  const started = Date.now();
  const agents = [
    'Haydi3D-IPTV/3.0 (Android)',
    'VLC/3.0.20 LibVLC/3.0.20',
    'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36',
  ];
  let lastError: unknown;
  for (let uaIndex = 0; uaIndex < agents.length; uaIndex += 1) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const result = await CapacitorHttp.get({
          url,
          headers: {'Accept': 'application/json, */*', 'User-Agent': agents[uaIndex], ...headers},
          connectTimeout: Math.min(timeoutMs, 20000),
          readTimeout: timeoutMs,
          responseType: 'text',
        });
        const text = asText(result.data);
        const retryWithAgent = (result.status === 403 || result.status === 406) && uaIndex < agents.length - 1;
        if (retryWithAgent) break;
        if ((result.status === 429 || result.status >= 500) && attempt < 2) {
          await wait(Math.min(800 * (attempt + 1), 2400));
          continue;
        }
        return {status: result.status, text, latencyMs: Date.now() - started};
      } catch (error) {
        lastError = error;
        const message = networkMessage(error).toLowerCase();
        // A different User-Agent cannot repair DNS resolution failures.
        if (message.includes('dns') || message.includes('hostname')) throw new Error(networkMessage(error));
        if (attempt < 2) {
          await wait(500 * (attempt + 1));
          continue;
        }
      }
    }
  }
  if (lastError) throw new Error(networkMessage(lastError));
  return {status: 0, text: '', latencyMs: Date.now() - started};
}
async function nativeGetJson<T>(url: string, headers: Record<string, string> = {}, timeoutMs = 20000): Promise<{status: number; data: T; latencyMs: number}> {
  const result = await nativeGetText(url, headers, timeoutMs);
  let data: T;
  try {
    data = parseJson<T>(result.text);
  } catch {
    throw new Error(result.status >= 400 ? safeHttpError(result.status, result.text) : 'The server did not return valid JSON. Check the subscription URL, endpoint and protocol.');
  }
  if (result.status < 200 || result.status >= 400) {
    const record = data as JsonRecord | null;
    const message = typeof record?.['error'] === 'string' ? String(record['error']) : safeHttpError(result.status, result.text);
    throw new Error(message);
  }
  return {...result, data};
}
function xtreamApiUrl(serverUrl: string, username: string, password: string, action?: string): string {
  const base = new URL(serverUrl.trim());
  if (base.protocol !== 'http:' && base.protocol !== 'https:') throw new Error('Xtream server URL must use HTTP or HTTPS.');
  base.pathname = base.pathname.replace(/\/(player_api\.php|get\.php|xmltv\.php)$/i, '').replace(/\/+$/, '');
  const endpoint = new URL(base.pathname + '/player_api.php', base.origin);
  endpoint.searchParams.set('username', username);
  endpoint.searchParams.set('password', password);
  if (action) endpoint.searchParams.set('action', action);
  return endpoint.toString();
}
async function nativeM3u(url: string): Promise<Response> {
  try {
    if (!url.trim()) return responseJson({error: 'Playlist URL is required.'}, 400);
    const result = await nativeGetText(url, {}, 60000);
    if (result.status < 200 || result.status >= 400) return responseJson({error: safeHttpError(result.status, result.text)}, result.status >= 400 ? result.status : 502);
    const content = result.text.replace(/^\uFEFF/, '');
    if (!content.trim()) return responseJson({error: 'The playlist response is empty.'}, 422);
    return responseJson({content, latencyMs: result.latencyMs});
  } catch (error) {
    return responseJson({error: error instanceof Error ? error.message : 'Unable to download the M3U playlist.'}, 502);
  }
}
async function nativeXtream(body: JsonRecord): Promise<Response> {
  try {
    const serverUrl = String(body.serverUrl || '').trim();
    const username = String(body.username || '').trim();
    const password = String(body.password ?? '');
    if (!serverUrl || !username || !password) return responseJson({error: 'Server URL, username and password are required.'}, 400);
    const action = typeof body.action === 'string' ? body.action : '';
    const url = new URL(xtreamApiUrl(serverUrl, username, password, action));
    if (action === 'get_series_info' && body.streamId != null) url.searchParams.set('series_id', String(body.streamId));
    if (action === 'get_short_epg' && body.streamId != null) {
      url.searchParams.set('stream_id', String(body.streamId));
      url.searchParams.set('limit', '6');
    }
    const result = await nativeGetJson<unknown>(url.toString());
    return responseJson({data: result.data, latencyMs: result.latencyMs});
  } catch (error) {
    return responseJson({error: error instanceof Error ? error.message : 'Xtream connection failed.'}, 502);
  }
}
async function nativeStalker(body: JsonRecord): Promise<Response> {
  try {
    const portalUrl = String(body.portalUrl || '').trim();
    const mac = String(body.mac || '').trim().toUpperCase();
    if (!portalUrl || !/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac)) return responseJson({error: 'Enter a valid portal URL and registered MAC address.'}, 400);
    const normalized = normalizePortalPath(portalUrl);
    const origin = normalized.origin;
    const baseHeaders = {
      Cookie: 'mac=' + encodeURIComponent(mac) + '; stb_lang=en; timezone=UTC',
      'X-User-Agent': 'Model: MAG250; Link: Ethernet',
      Referer: portalUrl,
    };
    let token = '';
    let activePath = '';
    let latencyMs = 0;
    let lastHandshakeError = '';
    for (const candidate of normalized.candidates) {
      const url = new URL(candidate, origin);
      url.searchParams.set('type', 'stb');
      url.searchParams.set('action', 'handshake');
      url.searchParams.set('JsHttpRequest', '1-xml');
      try {
        const result = await nativeGetJson<JsonRecord>(url.toString(), baseHeaders, 12000);
        latencyMs = result.latencyMs;
        const root = result.data as JsonRecord;
        const js = (root.js && typeof root.js === 'object' ? root.js : root) as JsonRecord;
        const nested = js.data && typeof js.data === 'object' ? js.data as JsonRecord : {};
        token = String(js.token || nested.token || '');
        if (token) { activePath = candidate; break; }
      } catch (error) {
        lastHandshakeError = error instanceof Error ? error.message : String(error);
        const lower = lastHandshakeError.toLowerCase();
        if (lower.includes('dns') || lower.includes('hostname') || lower.includes('tls/ssl')) {
          return responseJson({error: lastHandshakeError}, 502);
        }
        // Try the next documented portal endpoint, but preserve the real failure if all fail.
      }
    }
    if (!token) {
      const message = lastHandshakeError || 'Stalker handshake returned no token. Verify the portal path and the registered MAC address.';
      const isCredentialRejection = message.toLowerCase().includes('authentication rejected');
      return responseJson({error: message}, isCredentialRejection ? 401 : 502);
    }
    const authHeaders = {...baseHeaders, Authorization: 'Bearer ' + token};
    let accountInfo: {expireDate?: string; status?: string} = {};
    try {
      const profileUrl = new URL(activePath, origin);
      profileUrl.searchParams.set('type', 'stb');
      profileUrl.searchParams.set('action', 'get_profile');
      profileUrl.searchParams.set('JsHttpRequest', '1-xml');
      const profile = await nativeGetJson<JsonRecord>(profileUrl.toString(), authHeaders, 12000);
      const root = profile.data as JsonRecord;
      const js = (root.js && typeof root.js === 'object' ? root.js : root) as JsonRecord;
      accountInfo = {
        expireDate: typeof js.expire_billing_date === 'string' ? js.expire_billing_date : undefined,
        status: Number(js.blocked) === 1 ||
          ['blocked', 'disabled'].includes(String(js.status || '').toLowerCase())
          ? 'Blocked'
          : (typeof js.tariff_plan_name === 'string' ? js.tariff_plan_name : 'Active'),
      };
    } catch {
      // Expiry/profile information is optional and must not block playlist import.
    }
    if (accountInfo.status === 'Blocked') {
      return responseJson({error: 'The provider explicitly reports that this Stalker account/MAC is blocked.'}, 403);
    }

    const extractRows = (payload: unknown): unknown[] => {
      if (!payload || typeof payload !== 'object') return [];
      const root = payload as JsonRecord;
      const js = (root.js && typeof root.js === 'object' ? root.js : root) as JsonRecord;
      if (Array.isArray(js.data)) return js.data;
      if (js.data && typeof js.data === 'object' && Array.isArray((js.data as JsonRecord).data)) {
        return (js.data as JsonRecord).data as unknown[];
      }
      if (Array.isArray(root.data)) return root.data;
      return [];
    };

    const channelsUrl = new URL(activePath, origin);
    channelsUrl.searchParams.set('type', 'itv');
    channelsUrl.searchParams.set('action', 'get_all_channels');
    channelsUrl.searchParams.set('JsHttpRequest', '1-xml');
    let channels: unknown[] = [];
    let catalogueLatency = latencyMs;
    try {
      const channelResult = await nativeGetJson<JsonRecord>(channelsUrl.toString(), authHeaders, 90000);
      channels = extractRows(channelResult.data);
      catalogueLatency = channelResult.latencyMs || catalogueLatency;
    } catch {
      // Older Ministra portals do not implement get_all_channels; use ordered-list pagination below.
    }

    if (channels.length === 0) {
      const seenPages = new Set<string>();
      const seenIds = new Set<string>();
      const paged: unknown[] = [];
      for (let page = 1; ; page += 1) {
        const pageUrl = new URL(activePath, origin);
        pageUrl.searchParams.set('type', 'itv');
        pageUrl.searchParams.set('action', 'get_ordered_list');
        pageUrl.searchParams.set('p', String(page));
        pageUrl.searchParams.set('JsHttpRequest', '1-xml');
        const result = await nativeGetJson<JsonRecord>(pageUrl.toString(), authHeaders, 90000);
        catalogueLatency = result.latencyMs || catalogueLatency;
        const rows = extractRows(result.data);
        if (rows.length === 0) break;
        const fingerprint = rows.map((row) => {
          const item = row && typeof row === 'object' ? row as JsonRecord : {};
          return String(item.id || item.name || '');
        }).join('|');
        if (!fingerprint || seenPages.has(fingerprint)) break;
        seenPages.add(fingerprint);
        let added = 0;
        for (const row of rows) {
          const item = row && typeof row === 'object' ? row as JsonRecord : {};
          const id = String(item.id || item.ch_id || item.name || '');
          if (!id || seenIds.has(id)) continue;
          seenIds.add(id);
          paged.push(row);
          added += 1;
        }
        if (added === 0) break;
      }
      channels = paged;
    }

    if (channels.length === 0) {
      return responseJson({error: 'Stalker authenticated successfully, but the provider returned an empty Live TV catalogue.'}, 422);
    }
    return responseJson({channels, tokenPresent: true, accountInfo, latencyMs: catalogueLatency});
  } catch (error) {
    return responseJson({error: error instanceof Error ? error.message : 'Stalker portal connection failed.'}, 502);
  }
}
async function nativeCheckStream(url: string): Promise<Response> {
  const started = Date.now();
  try {
    const result = await CapacitorHttp.get({
      url,
      headers: {'User-Agent': 'Haydi3D-IPTV/3.0 (Android)', Range: 'bytes=0-1024'},
      connectTimeout: 10000,
      readTimeout: 10000,
      responseType: 'text',
    });
    return responseJson({ok: result.status >= 200 && result.status < 400, status: result.status, latencyMs: Date.now() - started, error: result.status >= 400 ? 'HTTP ' + result.status : undefined});
  } catch (error) {
    return responseJson({ok: false, status: 0, latencyMs: Date.now() - started, error: error instanceof Error ? error.message : 'Network request failed.'});
  }
}
/**
 * Web/PWA uses the Express proxy. Packaged Android apps use native HTTP:
 * server.ts is not included in the APK, so relative /api/iptv/* calls cannot
 * reach the development Express server from the installed application.
 */
export async function fetchIptvApi(path: string, init: RequestInit = {}): Promise<Response> {
  if (!Capacitor.isNativePlatform()) return fetch(path, init);
  let body: JsonRecord = {};
  try {
    body = init.body ? JSON.parse(String(init.body)) as JsonRecord : {};
  } catch {
    return responseJson({error: 'Invalid IPTV request data.'}, 400);
  }
  if (path === '/api/iptv/fetch-m3u') return nativeM3u(String(body.url || ''));
  if (path === '/api/iptv/xtream') return nativeXtream(body);
  if (path === '/api/iptv/stalker') return nativeStalker(body);
  if (path === '/api/iptv/check-stream') return nativeCheckStream(String(body.url || ''));
  return responseJson({error: 'This API route is available only in the online web service.'}, 501);
}
