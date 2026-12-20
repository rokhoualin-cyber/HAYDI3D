import {Capacitor, CapacitorHttp} from '@capacitor/core';

type JsonRecord = Record<string, unknown>;

function responseJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {'Content-Type': 'application/json'},
  });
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
  if (portal.protocol !== 'http:' && portal.protocol !== 'https:') {
    throw new Error('Portal URL must use HTTP or HTTPS.');
  }
  const path = portal.pathname.replace(/\\/+$/, '').replace(/\\/c$/i, '');
  const candidates = /\\.php$/i.test(portal.pathname)
    ? [portal.pathname]
    : [`${path}/portal.php`, `${path}/server/load.php`, '/portal.php'];
  return {origin: portal.origin, candidates: [...new Set(candidates)]};
}

async function nativeGetText(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 30000
): Promise<{status: number; text: string; latencyMs: number}> {
  const started = Date.now();
  const result = await CapacitorHttp.get({
    url,
    headers: {'Accept': '*/*', 'User-Agent': 'Haydi3D-IPTV/3.0 (Android)', ...headers},
    connectTimeout: Math.min(timeoutMs, 20000),
    readTimeout: timeoutMs,
    responseType: 'text',
  });
  return {status: result.status, text: asText(result.data), latencyMs: Date.now() - started};
}

async function nativeGetJson<T>(
  url: string,
  headers: Record<string, string> = {},
  timeoutMs = 20000
): Promise<{status: number; data: T; latencyMs: number}> {
  const result = await nativeGetText(url, headers, timeoutMs);
  let data: T;
  try {
    data = parseJson<T>(result.text);
  } catch {
    throw new Error(
      result.status >= 400
        ? `Server refused the request (HTTP ${result.status}).`
        : 'The server did not return valid JSON. Check the subscription URL and protocol.'
    );
  }
  if (result.status < 200 || result.status >= 400) {
    const record = data as JsonRecord | null;
    const message = typeof record?.['error'] === 'string' ? String(record['error']) : `Server returned HTTP ${result.status}.`;
    throw new Error(message);
  }
  return {...result, data};
}

function xtreamApiUrl(serverUrl: string, username: string, password: string, action?: string): string {
  const base = new URL(serverUrl.trim());
  if (base.protocol !== 'http:' && base.protocol !== 'https:') {
    throw new Error('Xtream server URL must use HTTP or HTTPS.');
  }
  base.pathname = base.pathname.replace(/\\/(player_api\\.php|get\\.php|xmltv\\.php)$/i, '').replace(/\\/+$/, '');
  const endpoint = new URL(`${base.pathname}/player_api.php`, base.origin);
  endpoint.searchParams.set('username', username);
  endpoint.searchParams.set('password', password);
  if (action) endpoint.searchParams.set('action', action);
  return endpoint.toString();
}

async function nativeM3u(url: string): Promise<Response> {
  try {
    const result = await nativeGetText(url, {}, 60000);
    if (result.status < 200 || result.status >= 400) {
      return responseJson({error: `Playlist server returned HTTP ${result.status}.`}, result.status || 502);
    }
    const content = result.text.replace(/^\\uFEFF/, '');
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
    if (!serverUrl || !username || !password) {
      return responseJson({error: 'Server URL, username and password are required.'}, 400);
    }
    const action = typeof body.action === 'string' ? body.action : '';
    const url = new URL(xtreamApiUrl(serverUrl, username, password, action));
    if (action === 'get_series_info' && body.streamId != null) {
      url.searchParams.set('series_id', String(body.streamId));
    }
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
    if (!portalUrl || !/^([0-9A-F]{2}:){5}[0-9A-F]{2}$/.test(mac)) {
      return responseJson({error: 'Enter a valid portal URL and registered MAC address.'}, 400);
    }
    const {origin, candidates} = normalizePortalPath(portalUrl);
    const cookie = `mac=${encodeURIComponent(mac)}; stb_lang=en; timezone=UTC`;
    const baseHeaders = {
      Cookie: cookie,
      'X-User-Agent': 'Model: MAG250; Link: Ethernet',
      Referer: portalUrl,
    };
    let token = '';
    let activePath = '';
    let latencyMs = 0;
    for (const candidate of candidates) {
      const url = new URL(candidate, origin);
      url.searchParams.set('type', 'stb');
      url.searchParams.set('action', 'handshake');
      url.searchParams.set('JsHttpRequest', '1-xml');
      try {
        const result = await nativeGetJson<JsonRecord>(url.toString(), baseHeaders, 12000);
        latencyMs = result.latencyMs;
        const root = result.data as JsonRecord;
        const js = (root.js && typeof root.js === 'object' ? root.js : root) as JsonRecord;
        token = String(js.token || (js.data as JsonRecord | undefined)?.token || '');
        if (token) {
          activePath = candidate;
          break;
        }
      } catch {
        // Try the next documented portal endpoint.
      }
    }
    if (!token) {
      return responseJson({error: 'Stalker handshake failed. Verify the portal URL and that this MAC address is registered by the provider.'}, 401);
    }
    const authHeaders = {...baseHeaders, Authorization: `Bearer ${token}`};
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
        status: js.blocked === '1' ? 'Blocked' : (typeof js.tariff_plan_name === 'string' ? js.tariff_plan_name : 'Active'),
      };
    } catch {
      // Expiry/profile information is optional and must not block playlist import.
    }
    const channelsUrl = new URL(activePath, origin);
    channelsUrl.searchParams.set('type', 'itv');
    channelsUrl.searchParams.set('action', 'get_all_channels');
    channelsUrl.searchParams.set('JsHttpRequest', '1-xml');
    const channelResult = await nativeGetJson<JsonRecord>(channelsUrl.toString(), authHeaders, 60000);
    const root = channelResult.data as JsonRecord;
    const js = (root.js && typeof root.js === 'object' ? root.js : root) as JsonRecord;
    const nested = js.data as JsonRecord | unknown[] | undefined;
    const channels = Array.isArray(nested)
      ? nested
      : (nested && typeof nested === 'object' && Array.isArray((nested as JsonRecord).data)
          ? (nested as JsonRecord).data as unknown[]
          : []);
    return responseJson({channels, tokenPresent: true, accountInfo, latencyMs: channelResult.latencyMs || latencyMs});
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
    return responseJson({
      ok: result.status >= 200 && result.status < 400,
      status: result.status,
      latencyMs: Date.now() - started,
      error: result.status >= 400 ? `HTTP ${result.status}` : undefined,
    });
  } catch (error) {
    return responseJson({
      ok: false,
      status: 0,
      latencyMs: Date.now() - started,
      error: error instanceof Error ? error.message : 'Network request failed.',
    });
  }
}

/**
 * Uses the Express proxy in the web/PWA build, but makes direct native HTTP
 * requests in the packaged Android/iOS app. The APK does not ship server.ts,
 * so relative /api/iptv/* calls cannot reach the development Express server.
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
