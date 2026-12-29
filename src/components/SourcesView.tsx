import React, {useCallback, useEffect, useState} from 'react';
import {QRCodeSVG} from 'qrcode.react';
import {
  Activity,
  CheckCircle2,
  Download,
  FileUp,
  KeyRound,
  Link2,
  Pause,
  Play,
  QrCode,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {AppLanguage, Channel, MovieItem, PlaylistSource, SeriesItem} from '../types/iptv';
import {generateSampleM3U, parseM3UPlaylist} from '../utils/m3uParser';
import {parseSubscriptionText, type ParsedSubscription} from '../utils/subscriptionParser';
import {getTranslations} from '../utils/i18n';

interface SourcesViewProps {
  language: AppLanguage;
  autoAiEnabled: boolean;
  sources: PlaylistSource[];
  channels: Channel[];
  initialTab?: 'manage' | 'm3u' | 'xtream' | 'stalker' | 'qr';
  onAddParsedSource: (
    source: PlaylistSource,
    newChannels: Channel[],
    newMovies: MovieItem[],
    newSeries?: SeriesItem[]
  ) => void;
  onUpdateSource: (sourceId: string, patch: Partial<PlaylistSource>) => void;
  onReplaceSourceContent: (
    source: PlaylistSource,
    newChannels: Channel[],
    newMovies: MovieItem[],
    newSeries?: SeriesItem[]
  ) => void;
  onApplyAiCategories: (updates: {id: string; category: string}[]) => void;
  onRemoveSource: (sourceId: string) => void;
}

function getExpiryMeta(expiresAt: string | undefined, lang: AppLanguage): {
  label: string;
  tone: 'ok' | 'warn' | 'expired';
} {
  if (!expiresAt) {
    return {label: lang === 'ar' ? 'مفتوح / غير محدد' : 'Unlimited / Open', tone: 'ok'};
  }
  const asNum = Number(expiresAt);
  const date =
    Number.isFinite(asNum) && asNum > 1000000000
      ? new Date(asNum > 100000000000 ? asNum : asNum * 1000)
      : new Date(expiresAt);

  if (Number.isNaN(date.getTime())) {
    return {label: expiresAt, tone: 'ok'};
  }
  const days = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (days < 0) {
    return {label: lang === 'ar' ? 'منتهي الصلاحية' : 'Expired', tone: 'expired'};
  }
  if (days <= 7) {
    return {
      label: lang === 'ar' ? `ينتهي خلال ${days} أيام` : `Expires in ${days}d`,
      tone: 'warn',
    };
  }
  return {
    label: lang === 'ar' ? `${days} يوم متبقي (${date.toLocaleDateString()})` : `${days}d left (${date.toLocaleDateString()})`,
    tone: 'ok',
  };
}

function normalizeHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `http://${trimmed}`;
}

async function safeParseApiJson<T>(res: Response): Promise<T & {error?: string}> {
  const text = await res.text();
  try {
    return JSON.parse(text) as T & {error?: string};
  } catch {
    return {
      error: res.ok
        ? 'Unexpected response format from server.'
        : `Server returned HTTP ${res.status}.`,
    } as T & {error?: string};
  }
}

export const SourcesView: React.FC<SourcesViewProps> = ({
  language,
  autoAiEnabled,
  sources,
  channels,
  initialTab = 'manage',
  onAddParsedSource,
  onUpdateSource,
  onReplaceSourceContent,
  onApplyAiCategories,
  onRemoveSource,
}) => {
  const t = getTranslations(language);
  const isAr = language === 'ar';

  const [activeTab, setActiveTab] = useState<'manage' | 'm3u' | 'xtream' | 'stalker' | 'qr'>(
    initialTab
  );
  const [busy, setBusy] = useState(false);
  const [probingId, setProbingId] = useState<string | null>(null);
  const [aiClassifyingId, setAiClassifyingId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{kind: 'ok' | 'err'; text: string} | null>(null);

  // M3U state
  const [m3uName, setM3uName] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [m3uRawText, setM3uRawText] = useState('');
  const [m3uExpiry, setM3uExpiry] = useState('');

  // Xtream state
  const [xtName, setXtName] = useState('');
  const [xtServer, setXtServer] = useState('');
  const [xtUser, setXtUser] = useState('');
  const [xtPass, setXtPass] = useState('');

  // Stalker state
  const [stName, setStName] = useState('');
  const [stUrl, setStUrl] = useState('');
  const [stMac, setStMac] = useState('00:1A:79:4B:82:1F');

  // QR pairing state
  const [pairCode, setPairCode] = useState<string>('');
  const [pairStatus, setPairStatus] = useState<'idle' | 'waiting' | 'received'>('idle');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const runAiClassify = useCallback(
    async (sourceId: string, sourceChannels: Channel[]) => {
      if (sourceChannels.length === 0) return;
      setAiClassifyingId(sourceId);
      try {
        const res = await fetch('/api/ai/classify-playlist', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            language,
            items: sourceChannels.slice(0, 60).map((c) => ({id: c.id, title: c.title, current: c.category})),
          }),
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          summary?: string;
          categories?: {id: string; category: string}[];
        };
        if (Array.isArray(json.categories) && json.categories.length > 0) {
          onApplyAiCategories(json.categories);
          setStatusMsg({
            kind: 'ok',
            text:
              json.summary ||
              (isAr
                ? `قام الذكاء التلقائي بتصنيف ${json.categories.length} قناة بنجاح.`
                : `AI automatically organized ${json.categories.length} channels.`),
          });
        }
      } catch {
        // Silent optional enhancement
      } finally {
        setAiClassifyingId(null);
      }
    },
    [language, isAr, onApplyAiCategories]
  );

  const applySmartSubscription = useCallback((parsed: ParsedSubscription) => {
    if (parsed.type === 'stalker') {
      if (parsed.name) setStName(parsed.name);
      if (parsed.server) setStUrl(parsed.server);
      if (parsed.mac) setStMac(parsed.mac);
      setActiveTab('stalker');
      return true;
    }
    if (parsed.type === 'xtream') {
      if (parsed.name) setXtName(parsed.name);
      if (parsed.server) setXtServer(parsed.server);
      if (parsed.username) setXtUser(parsed.username);
      if (parsed.password) setXtPass(parsed.password);
      setActiveTab('xtream');
      return true;
    }
    const url = parsed.playlistUrl || parsed.server;
    if (!url) return false;
    if (parsed.name) setM3uName(parsed.name);
    setM3uUrl(url);
    setActiveTab('m3u');
    return true;
  }, []);

  const importM3UText = useCallback(
    (
      rawText: string,
      name: string,
      meta?: {url?: string; latencyMs?: number; expiresAt?: string; replaceSourceId?: string}
    ): boolean => {
      const sourceId = meta?.replaceSourceId || `m3u-${Date.now()}`;
      const cleanName = name.trim() || (isAr ? 'اشتراك M3U مصرح' : 'Authorized M3U Playlist');
      const parsed = parseM3UPlaylist(rawText, sourceId, cleanName, 100 + channels.length);

      if (parsed.channels.length === 0 && parsed.movies.length === 0) {
        setStatusMsg({
          kind: 'err',
          text: isAr
            ? 'لم يتم العثور على روابط بث صالحة (HTTP/HTTPS) داخل القائمة.'
            : 'No playable HTTP/HTTPS stream URLs were found in this M3U playlist.',
        });
        return false;
      }

      const sourceRecord: PlaylistSource = {
        id: sourceId,
        name: cleanName,
        type: 'm3u',
        url: meta?.url,
        channelCount: parsed.channels.length,
        vodCount: parsed.movies.length,
        seriesCount: 0,
        addedAt: new Date().toLocaleDateString(),
        lastSyncedAt: new Date().toLocaleTimeString(),
        accountStatus: 'Active',
        expiresAt: meta?.expiresAt || undefined,
        latencyMs: meta?.latencyMs,
        enabled: true,
        autoSync: true,
      };

      if (meta?.replaceSourceId) {
        onReplaceSourceContent(sourceRecord, parsed.channels, parsed.movies);
      } else {
        onAddParsedSource(sourceRecord, parsed.channels, parsed.movies);
      }

      setStatusMsg({
        kind: 'ok',
        text: isAr
          ? `تم استيراد ${parsed.channels.length} قناة و ${parsed.movies.length} فيلم من "${cleanName}".`
          : `Imported ${parsed.channels.length} channels and ${parsed.movies.length} VOD titles from "${cleanName}".`,
      });

      if (autoAiEnabled && parsed.channels.length > 0) {
        runAiClassify(sourceId, parsed.channels);
      }
      return true;
    },
    [channels.length, isAr, autoAiEnabled, onAddParsedSource, onReplaceSourceContent, runAiClassify]
  );

  const handleM3uUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeHttpUrl(m3uUrl);
    if (!normalized) {
      setStatusMsg({
        kind: 'err',
        text: isAr ? 'أدخل رابط M3U صحيح أولاً.' : 'Please enter a valid M3U URL first.',
      });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/iptv/fetch-m3u', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: normalized}),
      });
      const json = await safeParseApiJson<{content?: string; latencyMs?: number}>(res);
      if (!res.ok || !json.content) {
        throw new Error(json.error || (isAr ? 'تعذر جلب القائمة.' : 'Failed to fetch playlist.'));
      }
      const ok = importM3UText(json.content, m3uName || 'Remote M3U Subscription', {
        url: normalized,
        latencyMs: json.latencyMs,
        expiresAt: m3uExpiry || undefined,
      });
      if (ok) {
        setM3uUrl('');
        setM3uName('');
        setM3uExpiry('');
        setActiveTab('manage');
      }
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to load playlist URL.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRefreshSource = async (src: PlaylistSource) => {
    if (src.type === 'm3u' && src.url) {
      setProbingId(src.id);
      setStatusMsg(null);
      try {
        const res = await fetch('/api/iptv/fetch-m3u', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({url: src.url}),
        });
        const json = await safeParseApiJson<{content?: string; latencyMs?: number}>(res);
        if (!res.ok || !json.content) {
          throw new Error(json.error || 'Sync failed.');
        }
        importM3UText(json.content, src.name, {
          url: src.url,
          latencyMs: json.latencyMs,
          expiresAt: src.expiresAt,
          replaceSourceId: src.id,
        });
      } catch (err) {
        onUpdateSource(src.id, {accountStatus: 'Sync Error'});
        setStatusMsg({
          kind: 'err',
          text: err instanceof Error ? err.message : 'Unable to refresh subscription.',
        });
      } finally {
        setProbingId(null);
      }
      return;
    }

    // Health check probe for any source with a URL
    const probeTarget = src.url || channels.find((c) => c.sourceId === src.id)?.streamUrl;
    if (!probeTarget) return;
    setProbingId(src.id);
    try {
      const res = await fetch('/api/iptv/check-stream', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: probeTarget}),
      });
      const probe = await safeParseApiJson<{ok?: boolean; status?: number; latencyMs?: number}>(res);
      onUpdateSource(src.id, {
        latencyMs: probe.latencyMs,
        accountStatus: probe.ok ? 'Active' : probe.error || `HTTP ${probe.status || 'ERR'}`,
        lastSyncedAt: new Date().toLocaleTimeString(),
      });
      setStatusMsg({
        kind: probe.ok ? 'ok' : 'err',
        text: probe.ok
          ? isAr
            ? `الاشتراك "${src.name}" متصل ويعمل بسرعة استجابة ${probe.latencyMs}ms.`
            : `"${src.name}" is online (${probe.latencyMs}ms response).`
          : isAr
            ? `تعذر الوصول إلى "${src.name}": ${probe.error || `HTTP ${probe.status}`}`
            : `Cannot reach "${src.name}": ${probe.error || `HTTP ${probe.status}`}`,
      });
    } catch {
      setStatusMsg({kind: 'err', text: isAr ? 'فشل فحص الاتصال.' : 'Health check failed.'});
    } finally {
      setProbingId(null);
    }
  };

  const handleM3uFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const ok = importM3UText(text, m3uName || file.name.replace(/\.(m3u8?|txt)$/i, ''), {
        expiresAt: m3uExpiry || undefined,
      });
      if (ok) {
        setActiveTab('manage');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleXtreamSubmit = async (
    e: React.FormEvent | null,
    override?: {name: string; url: string; username: string; password: string}
  ) => {
    e?.preventDefault();
    const serverUrl = normalizeHttpUrl(override?.url ?? xtServer);
    const username = (override?.username ?? xtUser).trim();
    const password = override?.password ?? xtPass;
    const label = (override?.name ?? xtName).trim() || 'Xtream Codes Server';

    if (!serverUrl || !username || !password) {
      setStatusMsg({
        kind: 'err',
        text: isAr
          ? 'يرجى إدخال رابط السيرفر واسم المستخدم وكلمة المرور.'
          : 'Please enter server URL, username, and password.',
      });
      return;
    }
    setBusy(true);
    setStatusMsg(null);

    try {
      const authRes = await fetch('/api/iptv/xtream', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({serverUrl, username, password}),
      });
      const authJson = await safeParseApiJson<{
        data?: {
          user_info?: {
            auth?: number;
            status?: string;
            exp_date?: string | null;
            active_cons?: string | number;
            max_connections?: string | number;
            is_trial?: string | number;
          };
        };
        latencyMs?: number;
      }>(authRes);
      if (!authRes.ok || !authJson.data) {
        throw new Error(authJson.error || 'Xtream authentication failed.');
      }
      const userInfo = authJson.data.user_info;
      if (userInfo?.auth === 0) {
        throw new Error(
          isAr
            ? 'رفض السيرفر اسم المستخدم أو كلمة المرور.'
            : 'Xtream server rejected username or password.'
        );
      }

      const [liveCatRes, vodCatRes, liveRes, vodRes, seriesRes] = await Promise.all([
        fetch('/api/iptv/xtream', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({serverUrl, username, password, action: 'get_live_categories'}),
        }),
        fetch('/api/iptv/xtream', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({serverUrl, username, password, action: 'get_vod_categories'}),
        }),
        fetch('/api/iptv/xtream', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({serverUrl, username, password, action: 'get_live_streams'}),
        }),
        fetch('/api/iptv/xtream', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({serverUrl, username, password, action: 'get_vod_streams'}),
        }),
        fetch('/api/iptv/xtream', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({serverUrl, username, password, action: 'get_series'}),
        }),
      ]);

      const liveCatJson = await safeParseApiJson<{data?: Array<{category_id?: string; category_name?: string}>}>(liveCatRes);
      const vodCatJson = await safeParseApiJson<{data?: Array<{category_id?: string; category_name?: string}>}>(vodCatRes);
      const liveJson = await safeParseApiJson<{data?: Array<Record<string, unknown>>}>(liveRes);
      const vodJson = await safeParseApiJson<{data?: Array<Record<string, unknown>>}>(vodRes);
      const seriesJson = await safeParseApiJson<{data?: Array<Record<string, unknown>>}>(seriesRes);

      const liveCatMap = new Map<string, string>();
      if (Array.isArray(liveCatJson.data)) {
        liveCatJson.data.forEach((c) => {
          if (c.category_id && c.category_name) {
            liveCatMap.set(String(c.category_id), String(c.category_name));
          }
        });
      }
      const vodCatMap = new Map<string, string>();
      if (Array.isArray(vodCatJson.data)) {
        vodCatJson.data.forEach((c) => {
          if (c.category_id && c.category_name) {
            vodCatMap.set(String(c.category_id), String(c.category_name));
          }
        });
      }

      const sourceId = `xt-${Date.now()}`;
      const cleanBase = serverUrl.replace(/\/+$/, '');

      const liveList = Array.isArray(liveJson.data) ? liveJson.data : [];
      const importedChannels: Channel[] = liveList.slice(0, 400).map((item, idx) => {
        const streamId = String(item.stream_id || idx + 1);
        const name = String(item.name || `Channel ${idx + 1}`);
        const icon = typeof item.stream_icon === 'string' ? item.stream_icon : undefined;
        const catId = item.category_id !== undefined ? String(item.category_id) : '';
        const realCategory = liveCatMap.get(catId) || 'Xtream Live TV';
        return {
          id: `${sourceId}-live-${streamId}`,
          title: name,
          subtitle: label,
          streamUrl: `${cleanBase}/live/${encodeURIComponent(username)}/${encodeURIComponent(password)}/${streamId}.m3u8`,
          backupStreamUrl: `${cleanBase}/${encodeURIComponent(username)}/${encodeURIComponent(password)}/${streamId}`,
          posterUrl: icon,
          category: realCategory,
          kind: 'live',
          channelNumber: 200 + channels.length + idx,
          resolution: name.toLowerCase().includes('4k') ? '4K UHD' : 'HD',
          programNow: `${name} · Live`,
          programNext: 'Scheduled Guide',
          licenseNote: `Xtream Authorized · ${label}`,
          sourceName: label,
          sourceId,
          catchupAvailable: Number(item.tv_archive || 0) === 1,
        };
      });

      const vodList = Array.isArray(vodJson.data) ? vodJson.data : [];
      const importedMovies: MovieItem[] = vodList.slice(0, 200).map((item, idx) => {
        const streamId = String(item.stream_id || idx + 1);
        const ext = String(item.container_extension || 'mp4');
        const name = String(item.name || `Film ${idx + 1}`);
        const icon = typeof item.stream_icon === 'string' ? item.stream_icon : undefined;
        const catId = item.category_id !== undefined ? String(item.category_id) : '';
        const realCategory = vodCatMap.get(catId) || 'Xtream Cinema';
        return {
          id: `${sourceId}-vod-${streamId}`,
          title: name,
          subtitle: label,
          year: new Date().getFullYear(),
          duration: 'Feature',
          director: label,
          category: realCategory,
          kind: 'movie',
          resolution: 'HD',
          posterUrl: icon,
          streamUrl: `${cleanBase}/movie/${encodeURIComponent(username)}/${encodeURIComponent(password)}/${streamId}.${ext}`,
          licenseNote: `Xtream Authorized · ${label}`,
          sourceName: label,
          sourceId,
          description: `Authorized VOD stream from ${label}.`,
        };
      });

      const seriesList = Array.isArray(seriesJson.data) ? seriesJson.data : [];
      const importedSeries: SeriesItem[] = seriesList.slice(0, 60).map((item, idx) => ({
        id: `${sourceId}-ser-${String(item.series_id || idx + 1)}`,
        title: String(item.name || `Series ${idx + 1}`),
        category: 'Xtream Series',
        year: Number(item.releaseDate?.toString().slice(0, 4)) || new Date().getFullYear(),
        posterUrl: typeof item.cover === 'string' ? item.cover : undefined,
        resolution: 'HD',
        creator: label,
        licenseNote: `Xtream Authorized · ${label}`,
        description: String(item.plot || `Series imported from ${label}.`),
        sourceId,
        episodes: [],
      }));

      const srcRecord: PlaylistSource = {
        id: sourceId,
        name: label,
        type: 'xtream',
        url: cleanBase,
        username,
        channelCount: importedChannels.length,
        vodCount: importedMovies.length,
        seriesCount: importedSeries.length,
        addedAt: new Date().toLocaleDateString(),
        lastSyncedAt: new Date().toLocaleTimeString(),
        accountStatus: userInfo?.status || 'Active',
        expiresAt: userInfo?.exp_date || undefined,
        activeConnections: userInfo?.active_cons !== undefined ? Number(userInfo.active_cons) : undefined,
        maxConnections: userInfo?.max_connections !== undefined ? Number(userInfo.max_connections) : undefined,
        isTrial: Number(userInfo?.is_trial || 0) === 1,
        latencyMs: authJson.latencyMs,
        enabled: true,
        autoSync: true,
      };

      onAddParsedSource(srcRecord, importedChannels, importedMovies, importedSeries);
      setStatusMsg({
        kind: 'ok',
        text: isAr
          ? `تم تفعيل اشتراك "${label}": ${importedChannels.length} قناة، ${importedMovies.length} فيلم، و ${importedSeries.length} مسلسل.`
          : `Connected to ${label}: ${importedChannels.length} live, ${importedMovies.length} movies, and ${importedSeries.length} series loaded.`,
      });
      setActiveTab('manage');

      if (autoAiEnabled && importedChannels.length > 0) {
        runAiClassify(sourceId, importedChannels);
      }
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to connect to Xtream Codes server.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleStalkerSubmit = async (
    e: React.FormEvent | null,
    override?: {name: string; url: string; mac: string}
  ) => {
    e?.preventDefault();
    const portalUrl = normalizeHttpUrl(override?.url ?? stUrl);
    const mac = (override?.mac ?? stMac).trim().toUpperCase();
    const label = (override?.name ?? stName).trim() || 'Stalker Portal';

    if (!portalUrl || !mac) return;
    setBusy(true);
    setStatusMsg(null);

    try {
      const res = await fetch('/api/iptv/stalker', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({portalUrl, mac}),
      });
      const json = await safeParseApiJson<{
        channels?: Array<Record<string, unknown>>;
        accountInfo?: {expireDate?: string; status?: string};
        latencyMs?: number;
      }>(res);

      if (!res.ok) {
        throw new Error(json.error || 'Stalker Portal handshake failed.');
      }

      const raw = Array.isArray(json.channels) ? json.channels : [];
      const sourceId = `st-${Date.now()}`;
      const imported: Channel[] = raw
        .filter((ch) => typeof ch.cmd === 'string')
        .slice(0, 400)
        .map((ch, idx) => {
          const cmd = String(ch.cmd).replace(/^ffmpeg\s+/i, '').trim();
          const name = String(ch.name || `Portal CH ${idx + 1}`);
          return {
            id: `${sourceId}-ch-${idx + 1}`,
            title: name,
            subtitle: label,
            streamUrl: cmd,
            category: 'Stalker Portal',
            kind: 'live',
            channelNumber: 400 + channels.length + idx,
            resolution: 'HD',
            programNow: `${name} · Live`,
            programNext: 'Portal EPG',
            licenseNote: `Stalker Authorized · ${mac}`,
            sourceName: label,
            sourceId,
          };
        });

      onAddParsedSource(
        {
          id: sourceId,
          name: label,
          type: 'stalker',
          url: portalUrl,
          mac,
          channelCount: imported.length,
          vodCount: 0,
          seriesCount: 0,
          addedAt: new Date().toLocaleDateString(),
          lastSyncedAt: new Date().toLocaleTimeString(),
          accountStatus: json.accountInfo?.status || 'Active',
          expiresAt: json.accountInfo?.expireDate,
          latencyMs: json.latencyMs,
          enabled: true,
        },
        imported,
        []
      );

      setStatusMsg({
        kind: 'ok',
        text: isAr
          ? `تم ربط بوابة Stalker "${label}" بنجاح (${imported.length} قناة).`
          : `Stalker Portal "${label}" connected with ${imported.length} channels.`,
      });
      setActiveTab('manage');
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to handshake with Stalker Portal.',
      });
    } finally {
      setBusy(false);
    }
  };

  const generateRandomMac = () => {
    const hex = () =>
      Math.floor(Math.random() * 256)
        .toString(16)
        .padStart(2, '0')
        .toUpperCase();
    setStMac(`00:1A:79:${hex()}:${hex()}:${hex()}`);
  };

  const createQrSession = useCallback(async () => {
    try {
      const res = await fetch('/api/connect/session', {method: 'POST'});
      const data = await safeParseApiJson<{code?: string}>(res);
      if (res.ok && data.code) {
        setPairCode(data.code);
        setPairStatus('waiting');
      } else {
        setStatusMsg({
          kind: 'err',
          text: isAr
            ? 'تعذر إنشاء رمز QR حالياً — يرجى إعادة المحاولة.'
            : data.error || 'Unable to initialize QR pairing session.',
        });
      }
    } catch {
      setStatusMsg({
        kind: 'err',
        text: isAr ? 'تعذر إنشاء رمز QR حالياً.' : 'Unable to initialize QR pairing session.',
      });
    }
  }, [isAr]);

  useEffect(() => {
    if (activeTab === 'qr' && !pairCode) {
      createQrSession();
    }
  }, [activeTab, pairCode, createQrSession]);

  useEffect(() => {
    if (activeTab !== 'qr' || !pairCode || pairStatus !== 'waiting') return;
    const timer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/connect/session/${pairCode}`);
        if (!res.ok) return;
        const data = (await res.json()) as {
          status: 'waiting' | 'received';
          payload?: {
            type: 'm3u' | 'xtream' | 'stalker';
            name: string;
            url: string;
            username?: string;
            password?: string;
            mac?: string;
          };
        };

        if (data.status === 'received' && data.payload) {
          setPairStatus('received');
          const p = data.payload;
          if (p.type === 'm3u') {
            const m3uRes = await fetch('/api/iptv/fetch-m3u', {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({url: p.url}),
            });
            const m3uJson = (await m3uRes.json()) as {content?: string; latencyMs?: number; error?: string};
            if (m3uRes.ok && m3uJson.content) {
              importM3UText(m3uJson.content, p.name, {url: p.url, latencyMs: m3uJson.latencyMs});
              setActiveTab('manage');
            } else {
              setStatusMsg({
                kind: 'err',
                text: m3uJson.error || 'Received URL from phone, but playlist fetch failed.',
              });
            }
          } else if (p.type === 'xtream' && p.username && p.password) {
            await handleXtreamSubmit(null, {
              name: p.name,
              url: p.url,
              username: p.username,
              password: p.password,
            });
          } else if (p.type === 'stalker' && p.mac) {
            await handleStalkerSubmit(null, {name: p.name, url: p.url, mac: p.mac});
          }
        }
      } catch {
        // Ignore transient poll error
      }
    }, 2500);

    return () => window.clearInterval(timer);
  }, [activeTab, pairCode, pairStatus, importM3UText]);

  const companionUrl =
    typeof window !== 'undefined' && pairCode
      ? `${window.location.origin}/?connect=${pairCode}`
      : '';

  const downloadSamplePlaylist = () => {
    const m3u = generateSampleM3U(channels.slice(0, 8));
    const blob = new Blob([m3u], {type: 'audio/x-mpegurl'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'haydi3d-authorized-sample.m3u';
    a.click();
    URL.revokeObjectURL(url);
  };

  const activeCount = sources.filter((s) => s.enabled !== false).length;
  const totalLive = sources.reduce((acc, s) => acc + (s.enabled !== false ? s.channelCount : 0), 0);
  const totalVod = sources.reduce((acc, s) => acc + (s.enabled !== false ? s.vodCount : 0), 0);

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F8EEDB]">
            {isAr ? 'إدارة الاشتراكات والمصادر' : 'Subscriptions & Sources'}
          </h1>
          <p className="text-sm text-[#A99C82]">
            {isAr
              ? 'إدارة اشتراكات M3U و Xtream Codes و Stalker Portal مع فحص الصلاحية والاتصال والتصنيف الذكي التلقائي.'
              : 'Manage M3U, Xtream Codes, and Stalker Portal subscriptions with expiry tracking, health probes, and automatic AI sorting.'}
          </p>
        </div>

        <button
          type="button"
          data-tv-focusable="true"
          onClick={downloadSamplePlaylist}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#0E2C2D] border border-[#E3A736]/30 hover:border-[#E3A736] text-xs font-medium text-[#F8CB6B] flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{isAr ? 'تحميل ملف M3U تجريبي قانوني' : 'Download Sample M3U'}</span>
        </button>
      </div>

      {/* Subscription Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {label: isAr ? 'الاشتراكات النشطة' : 'Active Subscriptions', value: `${activeCount} / ${sources.length}`},
          {label: isAr ? 'القنوات المتاحة' : 'Live Channels', value: String(totalLive)},
          {label: isAr ? 'الأفلام والمكتبة' : 'VOD & Library', value: String(totalVod)},
          {
            label: isAr ? 'الذكاء التلقائي' : 'Auto AI Sorting',
            value: autoAiEnabled ? (isAr ? 'مفعل' : 'Enabled') : isAr ? 'يدوي' : 'Manual',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl bg-[#0E2C2D] border border-white/10 p-4 space-y-1"
          >
            <div className="text-xs text-[#948A72]">{stat.label}</div>
            <div className="font-mono-tabular text-2xl font-semibold text-[#F8CB6B]">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Connector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-1.5 rounded-2xl bg-[#0E2C2D] border border-white/10">
        {[
          {id: 'manage' as const, label: isAr ? 'اشتراكاتي' : 'My Plans', Icon: Activity},
          {id: 'm3u' as const, label: 'M3U Playlist', Icon: Link2},
          {id: 'xtream' as const, label: 'Xtream Codes', Icon: KeyRound},
          {id: 'stalker' as const, label: 'Stalker Portal', Icon: Server},
          {id: 'qr' as const, label: t.qrConnect, Icon: QrCode},
        ].map(({id, label, Icon}) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setActiveTab(id);
                setStatusMsg(null);
              }}
              className={`min-h-[44px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-[#E3A736] to-[#F8CB6B] text-[#071A1B] font-semibold'
                  : 'text-[#B7A98B] hover:text-[#F8EEDB] hover:bg-white/5'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl p-4 text-sm border ${
            statusMsg.kind === 'ok'
              ? 'bg-[#E3A736]/10 border-[#E3A736]/40 text-[#F8CB6B]'
              : 'bg-red-950/40 border-red-500/40 text-red-200'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {(activeTab === 'm3u' || activeTab === 'xtream' || activeTab === 'stalker') && (
        <SubscriptionSmartPaste isAr={isAr} onDetected={applySmartSubscription} />
      )}

      {/* Manage Subscriptions Tab */}
      {activeTab === 'manage' && (
        <div className="space-y-4">
          {sources.map((src) => {
            const enabled = src.enabled !== false;
            const expiry = getExpiryMeta(src.expiresAt, language);
            const srcChannels = channels.filter((c) => c.sourceId === src.id);
            return (
              <div
                key={src.id}
                className={`rounded-2xl border p-5 md:p-6 transition-all space-y-4 ${
                  enabled
                    ? 'bg-[#0E2C2D] border-[#E3A736]/25'
                    : 'bg-[#0C0C10] border-white/10 opacity-75'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="font-display text-2xl font-semibold text-[#F8EEDB] truncate">
                        {src.name}
                      </h2>
                      <span className="text-xs font-mono-tabular text-[#E3A736]">
                        · {src.type.toUpperCase()}
                      </span>
                      <span className="text-xs text-[#D9CDB4]">
                        · {enabled ? t.active : t.disabled}
                      </span>
                      {src.isTrial && (
                        <span className="text-xs text-amber-300">
                          · {isAr ? 'تجريبي' : 'Trial'}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A99C82] font-mono-tabular">
                      <span>{src.channelCount} Live</span>
                      <span aria-hidden="true">·</span>
                      <span>{src.vodCount} VOD</span>
                      {src.seriesCount ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{src.seriesCount} Series</span>
                        </>
                      ) : null}
                      {src.maxConnections ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {t.connections}: {src.activeConnections ?? 0}/{src.maxConnections}
                          </span>
                        </>
                      ) : null}
                      {src.latencyMs !== undefined && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{src.latencyMs}ms</span>
                        </>
                      )}
                      {src.lastSyncedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{isAr ? 'آخر تحديث' : 'Synced'}: {src.lastSyncedAt}</span>
                        </>
                      )}
                    </div>

                    <div className="text-xs">
                      <span
                        className={
                          expiry.tone === 'expired'
                            ? 'text-red-300 font-medium'
                            : expiry.tone === 'warn'
                              ? 'text-amber-300 font-medium'
                              : 'text-[#F8CB6B]'
                        }
                      >
                        {isAr ? 'الصلاحية: ' : 'Expiry: '}
                        {expiry.label}
                      </span>
                      {src.accountStatus && (
                        <span className="text-[#948A72]"> · {src.accountStatus}</span>
                      )}
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => handleRefreshSource(src)}
                      disabled={probingId === src.id}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#123536] border border-[#E3A736]/30 hover:border-[#E3A736] text-xs font-medium text-[#F8EEDB] flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 text-[#E3A736] ${probingId === src.id ? 'animate-spin' : ''}`} />
                      <span>{src.type === 'm3u' && src.url ? t.refreshAll : t.checkStatus}</span>
                    </button>

                    {srcChannels.length > 0 && (
                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => runAiClassify(src.id, srcChannels)}
                        disabled={aiClassifyingId === src.id}
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#123536] border border-white/15 hover:border-[#E3A736] text-xs font-medium text-[#F8CB6B] flex items-center gap-1.5"
                      >
                        <Sparkles className={`w-3.5 h-3.5 ${aiClassifyingId === src.id ? 'animate-pulse' : ''}`} />
                        <span>{aiClassifyingId === src.id ? (isAr ? 'جاري الفرز...' : 'Sorting...') : isAr ? 'فرز بالذكاء' : 'AI Sort'}</span>
                      </button>
                    )}

                    {src.type !== 'builtin' && (
                      <>
                        <button
                          type="button"
                          onClick={() => onUpdateSource(src.id, {enabled: !enabled})}
                          className="min-h-[40px] px-3 rounded-xl border border-white/15 text-xs text-[#D9CDB4] hover:text-white flex items-center gap-1.5"
                        >
                          {enabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>{enabled ? (isAr ? 'إيقاف' : 'Pause') : isAr ? 'تفعيل' : 'Enable'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveSource(src.id)}
                          className="min-h-[40px] px-3 rounded-xl border border-red-500/30 text-xs text-red-300 hover:bg-red-950/40 flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isAr ? 'حذف' : 'Remove'}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* M3U Tab */}
      {activeTab === 'm3u' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleM3uUrlSubmit}
            className="rounded-2xl bg-[#0E2C2D] border border-white/10 p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-semibold text-[#F8EEDB]">
              {isAr ? 'استيراد اشتراك M3U / M3U8 عبر رابط' : 'Import via M3U / M3U8 URL'}
            </h2>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'اسم الاشتراك' : 'Subscription Name'}
              </label>
              <input
                type="text"
                value={m3uName}
                onChange={(e) => setM3uName(e.target.value)}
                placeholder={isAr ? 'مثال: باقة القنوات المفتوحة' : 'e.g. Authorized Sports & News'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'رابط القائمة (HTTP/HTTPS)' : 'Playlist URL (HTTP/HTTPS)'}
              </label>
              <input
                type="text"
                inputMode="url"
                dir="ltr"
                required
                value={m3uUrl}
                onChange={(e) => setM3uUrl(e.target.value)}
                placeholder="https://example.org/authorized-playlist.m3u8"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'تاريخ انتهاء الاشتراك (اختياري للتذكير)' : 'Expiry Date (optional reminder)'}
              </label>
              <input
                type="date"
                value={m3uExpiry}
                onChange={(e) => setM3uExpiry(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
            <button
              type="submit"
              data-tv-focusable="true"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[#E3A736] hover:bg-[#F8CB6B] disabled:opacity-50 text-[#071A1B] text-sm font-semibold transition-colors"
            >
              {busy
                ? isAr
                  ? 'جاري التحميل والفحص...'
                  : 'Fetching & Verifying...'
                : isAr
                  ? 'تفعيل اشتراك M3U'
                  : 'Load M3U Subscription'}
            </button>
          </form>

          <div className="rounded-2xl bg-[#0E2C2D] border border-white/10 p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#F8EEDB]">
              {isAr ? 'رفع ملف أو لصق نص M3U' : 'Local File or Raw M3U Text'}
            </h2>
            <label className="flex items-center justify-center gap-2.5 min-h-[48px] px-4 rounded-xl border border-dashed border-[#E3A736]/40 bg-[#0B2526] hover:border-[#E3A736] text-sm text-[#F8CB6B] cursor-pointer transition-colors">
              <FileUp className="w-4 h-4" />
              <span>{isAr ? 'اختيار ملف .m3u / .m3u8' : 'Choose .m3u / .m3u8 File'}</span>
              <input
                type="file"
                accept=".m3u,.m3u8,.txt"
                onChange={handleM3uFileUpload}
                className="hidden"
              />
            </label>

            <textarea
              rows={5}
              value={m3uRawText}
              onChange={(e) => setM3uRawText(e.target.value)}
              placeholder={'#EXTM3U\n#EXTINF:-1 group-title="News",Channel Name\nhttps://stream.example.com/live.m3u8'}
              className="w-full p-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-xs font-mono-tabular text-[#EFE2C8]"
            />
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                const ok = importM3UText(m3uRawText, m3uName || 'Pasted M3U Playlist', {
                  expiresAt: m3uExpiry || undefined,
                });
                if (ok) {
                  setM3uRawText('');
                  setActiveTab('manage');
                }
              }}
              disabled={!m3uRawText.trim()}
              className="w-full min-h-[44px] rounded-xl bg-[#123536] hover:bg-[#E3A736] hover:text-[#071A1B] border border-[#E3A736]/30 disabled:opacity-40 text-sm font-medium text-[#F8EEDB] transition-colors"
            >
              {isAr ? 'تحليل وإضافة القائمة' : 'Parse Pasted Playlist'}
            </button>
          </div>
        </div>
      )}

      {/* Xtream Codes Tab */}
      {activeTab === 'xtream' && (
        <form
          onSubmit={(e) => handleXtreamSubmit(e)}
          className="max-w-2xl rounded-2xl bg-[#0E2C2D] border border-white/10 p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#F8EEDB]">
            {isAr ? 'تسجيل دخول Xtream Codes' : 'Xtream Codes API Login'}
          </h2>
          <p className="text-xs text-[#A99C82]">
            {isAr
              ? 'يجلب تلقائياً القنوات المباشرة، الأفلام، المسلسلات، تاريخ انتهاء الاشتراك، وعدد الأجهزة المسموحة.'
              : 'Automatically imports Live TV, Movies, Series, expiry date, and active/max connections via player_api.php.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'اسم الاشتراك' : 'Profile Label'}
              </label>
              <input
                type="text"
                value={xtName}
                onChange={(e) => setXtName(e.target.value)}
                placeholder={isAr ? 'مثال: اشتراك المنزل' : 'e.g. Home Server'}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'رابط السيرفر (http/https)' : 'Server URL (http/https)'}
              </label>
              <input
                type="text"
                inputMode="url"
                dir="ltr"
                required
                value={xtServer}
                onChange={(e) => setXtServer(e.target.value)}
                placeholder="http://portal.example.com:8080"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'اسم المستخدم' : 'Username'}
              </label>
              <input
                type="text"
                required
                value={xtUser}
                onChange={(e) => setXtUser(e.target.value)}
                placeholder="Username"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'كلمة المرور' : 'Password'}
              </label>
              <input
                type="password"
                required
                value={xtPass}
                onChange={(e) => setXtPass(e.target.value)}
                placeholder="Password"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
          </div>
          <button
            type="submit"
            data-tv-focusable="true"
            disabled={busy}
            className="w-full min-h-[44px] rounded-xl bg-[#E3A736] hover:bg-[#F8CB6B] disabled:opacity-50 text-[#071A1B] text-sm font-semibold transition-colors"
          >
            {busy
              ? isAr
                ? 'جاري التحقق وجلب القنوات...'
                : 'Authenticating & Syncing...'
              : isAr
                ? 'ربط اشتراك Xtream'
                : 'Connect Xtream Subscription'}
          </button>
        </form>
      )}

      {/* Stalker Portal Tab */}
      {activeTab === 'stalker' && (
        <form
          onSubmit={(e) => handleStalkerSubmit(e)}
          className="max-w-2xl rounded-2xl bg-[#0E2C2D] border border-white/10 p-6 space-y-4"
        >
          <h2 className="font-display text-2xl font-semibold text-[#F8EEDB]">
            Stalker / Ministra Portal
          </h2>
          <p className="text-xs text-[#A99C82]">
            {isAr
              ? 'يدعم المصافحة التلقائية مع portal.php و load.php وجلب حالة الحساب وتاريخ الانتهاء.'
              : 'Supports automatic handshake across portal.php and server/load.php, plus account expiry lookup.'}
          </p>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'اسم البوابة' : 'Portal Name'}
              </label>
              <input
                type="text"
                value={stName}
                onChange={(e) => setStName(e.target.value)}
                placeholder="Living Room STB"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-[#B7A98B]">
                {isAr ? 'رابط البوابة' : 'Portal URL'}
              </label>
              <input
                type="text"
                inputMode="url"
                dir="ltr"
                required
                value={stUrl}
                onChange={(e) => setStUrl(e.target.value)}
                placeholder="http://portal.example.com/stalker_portal/c/"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm text-[#F8EEDB]"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#B7A98B]">MAC Address</label>
                <button
                  type="button"
                  onClick={generateRandomMac}
                  className="text-xs text-[#E3A736] hover:text-[#F8CB6B]"
                >
                  {isAr ? 'توليد MAC عشوائي' : 'Generate MAC'}
                </button>
              </div>
              <input
                type="text"
                required
                value={stMac}
                onChange={(e) => setStMac(e.target.value.toUpperCase())}
                placeholder="00:1A:79:XX:XX:XX"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-sm font-mono-tabular text-[#F8EEDB]"
              />
            </div>
          </div>
          <button
            type="submit"
            data-tv-focusable="true"
            disabled={busy}
            className="w-full min-h-[44px] rounded-xl bg-[#E3A736] hover:bg-[#F8CB6B] disabled:opacity-50 text-[#071A1B] text-sm font-semibold transition-colors"
          >
            {busy
              ? isAr
                ? 'جاري الاتصال بالبوابة...'
                : 'Handshaking...'
              : isAr
                ? 'اتصال بـ Stalker Portal'
                : 'Connect Stalker Portal'}
          </button>
        </form>
      )}

      {/* QR Code Easy Connection Tab */}
      {activeTab === 'qr' && (
        <div className="rounded-2xl bg-[#0E2C2D] border border-[#E3A736]/30 p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
          <div className="flex flex-col items-center justify-center p-6 rounded-2xl bg-[#F8EEDB] text-[#071A1B] w-fit mx-auto">
            {companionUrl ? (
              <QRCodeSVG
                value={companionUrl}
                size={210}
                bgColor="#F8EEDB"
                fgColor="#071A1B"
                level="M"
              />
            ) : (
              <div className="w-[210px] h-[210px] flex items-center justify-center text-sm">
                ...
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="text-xs font-medium text-[#E3A736]">
              {isAr ? 'إقران الهاتف بالتلفاز فوراً' : 'TV-to-Phone Instant Pairing'}
            </div>
            <h2 className="font-display text-3xl font-semibold text-[#F8EEDB]">
              {isAr ? 'امسح الرمز لإرسال الاشتراك من هاتفك' : 'Scan to Send Subscription from Phone'}
            </h2>
            <p className="text-sm text-[#B7A98B] leading-relaxed">
              {isAr
                ? 'بدلاً من كتابة الروابط الطويلة بالريموت، امسح الرمز بهاتفك لإرسال رابط M3U أو حساب Xtream أو Stalker مباشرة إلى هذه الشاشة.'
                : 'Avoid typing long URLs with a TV remote. Scan this QR code with your phone to send an M3U, Xtream, or Stalker login directly to this screen.'}
            </p>

            <div className="rounded-xl bg-[#0B2526] border border-white/10 p-4 flex items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-[#948A72]">
                  {isAr ? 'رمز الاقتران' : 'Pairing Code'}
                </div>
                <div className="font-mono-tabular text-2xl font-semibold tracking-widest text-[#F8CB6B]">
                  {pairCode || '------'}
                </div>
              </div>
              <div className="text-xs font-medium text-[#F8EEDB] flex items-center gap-1.5">
                {pairStatus === 'received' ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#E3A736]" />
                    <span>{isAr ? 'تم الاستلام' : 'Received'}</span>
                  </>
                ) : (
                  <span>{isAr ? 'في انتظار الهاتف...' : 'Waiting for phone...'}</span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                data-tv-focusable="true"
                onClick={createQrSession}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#123536] border border-white/15 hover:border-[#E3A736] text-xs font-medium text-[#F8EEDB] flex items-center gap-2"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#E3A736]" />
                <span>{isAr ? 'رمز جديد' : 'New Code'}</span>
              </button>

              {companionUrl && (
                <a
                  href={companionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E3A736]/30 text-xs font-medium text-[#F8CB6B] hover:bg-[#E3A736]/10 flex items-center gap-2"
                >
                  <span>{isAr ? 'فتح رابط الهاتف' : 'Open Phone Link'}</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Legal Notice */}
      <div className="rounded-xl bg-[#0E2C2D] border border-[#E3A736]/20 p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#E3A736] shrink-0 mt-0.5" />
        <p className="text-xs text-[#C9BCA2] leading-relaxed">
          {isAr
            ? 'haydi 3d مشغل وسائط مخصص فقط للاشتراكات والقنوات القانونية المصرح بها أو البث العام المفتوح، ولا يستضيف أو يوفر أي محتوى غير مرخص.'
            : 'haydi 3d is a media launcher strictly for legally authorized IPTV subscriptions, personal media servers, and open-access public broadcasts.'}
        </p>
      </div>
    </div>
  );
};

function SubscriptionSmartPaste({
  isAr,
  onDetected,
}: {
  isAr: boolean;
  onDetected: (parsed: ParsedSubscription) => boolean;
}) {
  const [text, setText] = useState('');
  const [message, setMessage] = useState<{kind: 'ok' | 'err'; text: string} | null>(null);

  const apply = (value: string, silentFailure: boolean) => {
    const parsed = parseSubscriptionText(value);
    if (!parsed) {
      if (!silentFailure) {
        setMessage({
          kind: 'err',
          text: isAr
            ? 'تعذّر التعرّف على اشتراك في هذا النص. تأكّد من الرابط أو البيانات.'
            : 'No subscription recognized in this text. Check the link or details.',
        });
      }
      return false;
    }
    const incompleteStalker = parsed.type === 'stalker' && (!parsed.server || !parsed.mac);
    if (incompleteStalker) {
      if (parsed.server) {
        onDetected(parsed);
      }
      setMessage({
        kind: 'err',
        text: isAr
          ? 'هذا الرابط يشبه بوابة Stalker؛ أضف عنوان MAC الموجود في رسالة المزوّد.'
          : 'This looks like a Stalker portal; add the MAC address from your provider message.',
      });
      return false;
    }
    const ok = onDetected(parsed);
    if (!ok) {
      setMessage({
        kind: 'err',
        text: isAr ? 'تعذّر التعرّف على الاشتراك.' : 'Subscription could not be recognized.',
      });
      return false;
    }
    setMessage({
      kind: 'ok',
      text:
        parsed.type === 'stalker'
          ? isAr
            ? 'تم اكتشاف بوابة Stalker وملء العنوان و MAC.'
            : 'Stalker portal detected — address and MAC filled.'
          : parsed.type === 'xtream'
            ? isAr
              ? 'تم اكتشاف اشتراك Xtream وملء الخانات.'
              : 'Xtream subscription detected — fields filled.'
            : isAr
              ? 'تم اكتشاف رابط قائمة M3U وملء الخانات.'
              : 'M3U playlist link detected — fields filled.',
    });
    return true;
  };

  return (
    <div
      className="rounded-2xl bg-[#0E2C2D] border border-[#E3A736]/35 p-4 space-y-2"
      data-tv-focusable="true"
    >
      <div className="text-sm font-semibold text-[#F8CB6B]">
        {isAr ? 'لصق اشتراك جاهز (اكتشاف تلقائي)' : 'Paste a subscription (auto-detect)'}
      </div>
      <p className="text-[11px] leading-relaxed text-[#B7A98B]">
        {isAr
          ? 'الصق أي رابط أو رسالة اشتراك (M3U، Xtream، Stalker، أو نص مع المستخدم وكلمة المرور و MAC) وسنكتشف النوع ونملأ الخانات تلقائياً.'
          : 'Paste any subscription link or message (M3U, Xtream, Stalker, or text with username, password and MAC). The type is detected and the fields are filled automatically.'}
      </p>
      <textarea
        rows={2}
        dir="ltr"
        value={text}
        data-tv-focusable="true"
        onChange={(e) => {
          const value = e.target.value;
          setText(value);
          setMessage(null);
          if (value.trim().length >= 8) apply(value, true);
        }}
        placeholder={
          isAr
            ? 'مثال: http://host:8080/get.php?username=...&password=... أو رسالة المزوّد كاملة'
            : 'e.g. http://host:8080/get.php?username=...&password=... or the full provider message'
        }
        className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B2526] border border-white/10 focus:border-[#E3A736] focus:outline-none text-xs text-[#F8EEDB] font-mono"
      />
      <button
        type="button"
        data-tv-focusable="true"
        onClick={() => apply(text, false)}
        className="min-h-[40px] px-4 py-2 rounded-xl bg-[#E3A736]/15 border border-[#E3A736]/45 text-xs font-semibold text-[#F8CB6B] hover:bg-[#E3A736]/25"
      >
        {isAr ? 'تحليل ولصق تلقائي' : 'Detect and fill'}
      </button>
      {message && (
        <p className={message.kind === 'ok' ? 'text-[11px] text-[#8FE3C8]' : 'text-[11px] text-red-300'}>
          {message.text}
        </p>
      )}
    </div>
  );
}
