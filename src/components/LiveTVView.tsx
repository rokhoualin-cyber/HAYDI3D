import React, {useCallback, useMemo, useState} from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Globe,
  Heart,
  Play,
  RefreshCw,
  Search,
  Tv,
  XCircle,
} from 'lucide-react';
import {AppLanguage, Channel, PlayableMedia, WatchProgressEntry} from '../types/iptv';

interface LiveTVViewProps {
  language?: AppLanguage;
  channels: Channel[];
  favoriteIds: string[];
  watchHistory?: WatchProgressEntry[];
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
}

interface FreePackDef {
  id: string;
  labelAr: string;
  labelEn: string;
}

const FREE_PACKS: FreePackDef[] = [
  {id: 'dz', labelAr: 'الجزائر', labelEn: 'Algeria'},
  {id: 'arab', labelAr: 'العربية', labelEn: 'Arabic'},
  {id: 'ma', labelAr: 'المغرب', labelEn: 'Morocco'},
  {id: 'tn', labelAr: 'تونس', labelEn: 'Tunisia'},
  {id: 'africa', labelAr: 'إفريقيا', labelEn: 'Africa'},
  {id: 'europe', labelAr: 'أوروبا', labelEn: 'Europe'},
  {id: 'fr', labelAr: 'فرنسا', labelEn: 'French'},
  {id: 'gb', labelAr: 'إنجليزية', labelEn: 'English'},
  {id: 'eg', labelAr: 'مصر', labelEn: 'Egypt'},
  {id: 'sa', labelAr: 'السعودية', labelEn: 'Saudi'},
  {id: 'news', labelAr: 'الأخبار', labelEn: 'News'},
  {id: 'sports', labelAr: 'رياضة مجانية', labelEn: 'Free Sports'},
  {id: 'kids', labelAr: 'الأطفال', labelEn: 'Kids'},
  {id: 'documentary', labelAr: 'الوثائقيات', labelEn: 'Documentary'},
  {id: 'education', labelAr: 'ثقافة وتعليم', labelEn: 'Culture & Edu'},
  {id: 'religious', labelAr: 'دينية وإسلامية', labelEn: 'Religious'},
  {id: 'cooking', labelAr: 'الطبخ والبرامج', labelEn: 'Cooking'},
  {id: 'music', labelAr: 'الموسيقى', labelEn: 'Music'},
  {id: 'entertainment', labelAr: 'الترفيه', labelEn: 'Entertainment'},
];

interface FreeChannelDto {
  id: string;
  title: string;
  streamUrl: string;
  posterUrl?: string;
  category: string;
  region: string;
  language: string;
}

type HealthState = 'checking' | 'ok' | 'down';

export const LiveTVView: React.FC<LiveTVViewProps> = ({
  language = 'ar',
  channels,
  favoriteIds,
  watchHistory = [],
  onPlayMedia,
  onToggleFavorite,
}) => {
  const isAr = language === 'ar';
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'library' | 'free'>('library');
  const [activePack, setActivePack] = useState<string>('dz');
  const [freeChannels, setFreeChannels] = useState<Channel[]>([]);
  const [loadingFree, setLoadingFree] = useState(false);
  const [freeError, setFreeError] = useState<string | null>(null);
  const [healthMap, setHealthMap] = useState<Record<string, HealthState>>({});

const DIRECT_FREE_URLS: Record<string, {url: string; group: string; region: string; lang: string}> = {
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

function parseDirectM3U(text: string, packKey: string, meta: {group: string; region: string; lang: string}): FreeChannelDto[] {
  const lines = text.split(/\r?\n/);
  const out: FreeChannelDto[] = [];
  let title = '';
  let logo = '';
  let group = meta.group;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#EXTINF')) {
      logo = line.match(/tvg-logo="([^"]+)"/i)?.[1] || '';
      group = line.match(/group-title="([^"]+)"/i)?.[1] || meta.group;
      const comma = line.lastIndexOf(',');
      title = comma !== -1 ? line.slice(comma + 1).trim() : '';
    } else if (/^https:\/\//i.test(line) && title) {
      if (!/nsfw|xxx|adult|18\+/i.test(`${title} ${group} ${line}`)) {
        out.push({
          id: `free-${packKey}-${out.length + 1}`,
          title: title.replace(/\s*\(\d+p\)/gi, '').replace(/\[.*?\]/g, '').trim(),
          streamUrl: line,
          posterUrl: logo && logo.startsWith('https://') ? logo : undefined,
          category: group || meta.group,
          region: meta.region,
          language: meta.lang,
        });
      }
      title = '';
      logo = '';
      if (out.length >= 48) break;
    }
  }
  return out;
}

  const loadFreePack = useCallback(
    async (packId: string, forceRefresh = false) => {
      setLoadingFree(true);
      setFreeError(null);
      setActivePack(packId);
      try {
        let rows: FreeChannelDto[] = [];
        try {
          const res = await fetch(
            `/api/iptv/free-channels?pack=${encodeURIComponent(packId)}${forceRefresh ? '&refresh=1' : ''}`
          );
          if (res.ok) {
            const ct = res.headers.get('content-type') || '';
            if (ct.includes('application/json')) {
              const data = (await res.json()) as {channels?: FreeChannelDto[]};
              rows = data.channels || [];
            }
          }
        } catch {
          // Will fall back to direct public fetch (for standalone Android APK)
        }

        if (rows.length === 0) {
          const meta = DIRECT_FREE_URLS[packId];
          if (meta) {
            const directRes = await fetch(meta.url);
            if (!directRes.ok) throw new Error(`HTTP ${directRes.status}`);
            rows = parseDirectM3U(await directRes.text(), packId, meta);
          }
        }

        const mapped: Channel[] = rows.map((c, idx) => ({
          id: c.id,
          title: c.title,
          subtitle: `${c.region} · ${c.language.toUpperCase()}`,
          streamUrl: c.streamUrl,
          posterUrl: c.posterUrl,
          category: c.category,
          kind: 'live',
          channelNumber: 100 + idx + 1,
          resolution: 'Auto HLS',
          programNow: isAr ? 'بث مفتوح قانوني' : 'Open-access live stream',
          programNext: c.region,
          sourceName: 'Public Free Directory',
          sourceId: `free-${packId}`,
          region: c.region,
          language: c.language,
          licenseNote: 'Public Free-to-Air Directory (iptv-org)',
        }));
        setFreeChannels(mapped);
        if (mapped.length === 0) {
          setFreeError(
            isAr
              ? 'لا توجد قنوات HTTPS متوافقة مع المتصفح متاحة حالياً في هذه الباقة.'
              : 'No browser-compatible HTTPS streams are currently available in this pack.'
          );
        }
      } catch (err) {
        setFreeChannels([]);
        setFreeError(
          err instanceof Error
            ? err.message
            : isAr
              ? 'تعذر جلب القنوات المجانية حالياً.'
              : 'Unable to load free channel directory.'
        );
      } finally {
        setLoadingFree(false);
      }
    },
    [isAr]
  );

  const checkStreamHealth = async (ch: Channel) => {
    setHealthMap((prev) => ({...prev, [ch.id]: 'checking'}));
    try {
      const res = await fetch('/api/iptv/check-stream', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({url: ch.streamUrl}),
      });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const json = (await res.json()) as {ok?: boolean};
        setHealthMap((prev) => ({...prev, [ch.id]: json.ok ? 'ok' : 'down'}));
        return;
      }
      throw new Error('No proxy');
    } catch {
      // Standalone APK fallback check
      try {
        await fetch(ch.streamUrl, {method: 'HEAD', mode: 'no-cors'});
        setHealthMap((prev) => ({...prev, [ch.id]: 'ok'}));
      } catch {
        setHealthMap((prev) => ({...prev, [ch.id]: 'down'}));
      }
    }
  };

  const activePool = viewMode === 'library' ? channels : freeChannels;

  const categories = useMemo(() => {
    const set = new Set<string>();
    activePool.forEach((c) => set.add(c.category));
    return ['All', 'Favorites', ...Array.from(set)];
  }, [activePool]);

  const recentLive = useMemo(
    () => watchHistory.filter((w) => w.kind === 'live').slice(0, 6),
    [watchHistory]
  );

  const visibleChannels = useMemo(() => {
    return activePool.filter((ch) => {
      if (selectedCategory === 'Favorites' && !favoriteIds.includes(ch.id)) {
        return false;
      }
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Favorites' &&
        ch.category !== selectedCategory
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          ch.title.toLowerCase().includes(q) ||
          ch.category.toLowerCase().includes(q) ||
          (ch.region || '').toLowerCase().includes(q) ||
          ch.programNow.toLowerCase().includes(q) ||
          String(ch.channelNumber).includes(q)
        );
      }
      return true;
    });
  }, [activePool, favoriteIds, selectedCategory, query]);

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
            <Tv className="w-4 h-4" />
            <span>HAYDI3D LIVE</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'البث التلفزيوني المباشر' : 'Live Television'}
          </h1>
          <p className="text-sm text-[#9B9588]">
            {isAr
              ? `${activePool.length} قناة متاحة · دعم M3U/M3U8/HLS وفحص حالة البث وتحديث القوائم تلقائياً`
              : `${activePool.length} channels available · M3U/M3U8/HLS, live stream probe & instant directory refresh`}
          </p>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#111116] border border-white/10 pt-1">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setViewMode('library');
                setSelectedCategory('All');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                viewMode === 'library'
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'text-[#A39C8E] hover:text-[#F5EFE0]'
              }`}
            >
              {isAr ? `قنواتي واشتراكاتي (${channels.length})` : `My Library (${channels.length})`}
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setViewMode('free');
                setSelectedCategory('All');
                if (freeChannels.length === 0 && !loadingFree) {
                  loadFreePack(activePack);
                }
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                viewMode === 'free'
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'text-[#A39C8E] hover:text-[#F5EFE0]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isAr ? 'القنوات المجانية المفتوحة' : 'Free Legal Channels'}</span>
            </button>
          </div>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#D4AF37] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr ? 'ابحث باسم القناة أو الدولة أو الفئة...' : 'Filter channels, region, or category...'
            }
            aria-label={isAr ? 'البحث في القنوات' : 'Filter live channels'}
            className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-[#111116] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0] placeholder:text-[#7B756A]"
          />
        </div>
      </div>

      {/* Recently Watched Channels */}
      {recentLive.length > 0 && viewMode === 'library' && (
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#ECD279]">
            <Clock className="w-3.5 h-3.5" />
            <span>{isAr ? 'شوهدت مؤخراً' : 'Recently Watched'}</span>
          </div>
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {recentLive.map((item) => (
              <button
                key={item.mediaId}
                type="button"
                data-tv-focusable="true"
                onClick={() =>
                  onPlayMedia({
                    id: item.mediaId,
                    title: item.title,
                    category: item.category,
                    kind: 'live',
                    streamUrl: item.streamUrl,
                    posterUrl: item.posterUrl,
                  })
                }
                className="min-h-[42px] px-3.5 rounded-xl bg-[#111116] border border-white/10 hover:border-[#D4AF37] flex items-center gap-2 text-xs text-[#F5EFE0] whitespace-nowrap shrink-0"
              >
                <Play className="w-3 h-3 text-[#D4AF37] fill-[#D4AF37]" />
                <span>{item.title}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Free Open-Source Country / Language / Genre Pack Selector */}
      {viewMode === 'free' && (
        <section className="space-y-3 rounded-2xl bg-[#101016]/85 border border-[#D4AF37]/25 p-4 md:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#C7C0B2]">
              {isAr
                ? 'دليل القنوات المفتوحة المجانية (iptv-org) — الروابط غير المتوافقة مع المتصفح أو غير المتاحة قد لا تعمل حسب بلدك أو مصدر البث.'
                : 'Public open-access directory (iptv-org). Availability varies by broadcaster and region.'}
            </div>
            <button
              type="button"
              disabled={loadingFree}
              onClick={() => loadFreePack(activePack, true)}
              className="min-h-[36px] px-3 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-xs font-medium text-[#ECD279] flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingFree ? 'animate-spin' : ''}`} />
              <span>{isAr ? 'تحديث القائمة' : 'Refresh List'}</span>
            </button>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {FREE_PACKS.map((pack) => {
              const active = activePack === pack.id;
              return (
                <button
                  key={pack.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => loadFreePack(pack.id)}
                  className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                      : 'bg-[#17171F] border border-white/10 text-[#D6CFC2] hover:border-[#D4AF37]/50'
                  }`}
                >
                  {isAr ? pack.labelAr : pack.labelEn}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Filter Tabs */}
      {categories.length > 2 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                data-tv-focusable="true"
                onClick={() => setSelectedCategory(cat)}
                className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                    : 'bg-[#111116] border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/40'
                }`}
              >
                {cat === 'All'
                  ? isAr
                    ? 'الكل'
                    : 'All'
                  : cat === 'Favorites'
                    ? isAr
                      ? 'المفضلة'
                      : 'Favorites'
                    : cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Loading / Error / Empty States */}
      {viewMode === 'free' && loadingFree ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-44 rounded-xl bg-[#111118]/70 border border-white/10 animate-pulse"
            />
          ))}
        </div>
      ) : viewMode === 'free' && freeError && freeChannels.length === 0 ? (
        <div className="rounded-2xl bg-[#101015] border border-[#D4AF37]/25 p-8 text-center space-y-3">
          <Globe className="w-8 h-8 text-[#D4AF37]/70 mx-auto" />
          <p className="text-sm text-[#E5DEC9]">{freeError}</p>
          <button
            type="button"
            onClick={() => loadFreePack(activePack, true)}
            className="min-h-[40px] px-5 rounded-xl bg-[#D4AF37] text-[#070709] text-xs font-semibold"
          >
            {isAr ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      ) : visibleChannels.length === 0 ? (
        <div className="rounded-2xl bg-[#101015] border border-white/10 p-10 text-center space-y-2">
          <Tv className="w-8 h-8 text-[#D4AF37]/60 mx-auto" />
          <p className="text-base text-[#F5EFE0] font-medium">
            {isAr ? 'لا توجد قنوات مطابقة' : 'No matching channels found'}
          </p>
          <p className="text-sm text-[#8C8577]">
            {isAr
              ? 'جرّب مسح البحث أو إضافة قائمة M3U مرخصة من قسم الاشتراكات.'
              : 'Try clearing your search filter or adding a custom authorized M3U playlist in Sources.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleChannels.map((ch) => {
            const isFav = favoriteIds.includes(ch.id);
            const health = healthMap[ch.id];
            return (
              <div
                key={ch.id}
                className="group rounded-xl bg-[#101015] border border-white/10 hover:border-[#D4AF37]/65 p-5 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-[#17171F] border border-[#D4AF37]/25 flex items-center justify-center shrink-0 overflow-hidden">
                      {ch.posterUrl ? (
                        <img
                          src={ch.posterUrl}
                          alt={ch.title}
                          referrerPolicy="no-referrer"
                          loading="lazy"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <span className="font-mono-tabular text-sm font-semibold text-[#D4AF37]">
                          {String(ch.channelNumber).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#8C8577] flex-wrap">
                        <span className="font-mono-tabular text-[#D4AF37]">
                          CH {String(ch.channelNumber).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{ch.category}</span>
                        {ch.region && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{ch.region}</span>
                          </>
                        )}
                      </div>
                      <h2 className="text-base font-semibold text-[#F5EFE0] truncate">
                        {ch.title}
                      </h2>
                    </div>
                  </div>

                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onToggleFavorite(ch.id)}
                    aria-label={`Favorite ${ch.title}`}
                    className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-[#D4AF37] shrink-0"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs border-t border-white/5 pt-3">
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[#E5DEC9] truncate">
                      <span className="text-[#8C8577] me-1.5">{isAr ? 'الآن:' : 'Now:'}</span>
                      {ch.programNow}
                    </div>
                    <div className="text-[#8C8577] truncate">
                      <span className="me-1.5">{isAr ? 'التالي:' : 'Next:'}</span>
                      {ch.programNext}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => checkStreamHealth(ch)}
                    title={isAr ? 'فحص حالة البث' : 'Check stream status'}
                    className="min-h-[32px] px-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] flex items-center gap-1 shrink-0"
                  >
                    {health === 'checking' ? (
                      <RefreshCw className="w-3.5 h-3.5 text-[#D4AF37] animate-spin" />
                    ) : health === 'ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    ) : health === 'down' ? (
                      <XCircle className="w-3.5 h-3.5 text-rose-400" />
                    ) : (
                      <Activity className="w-3.5 h-3.5 text-[#A39C8E]" />
                    )}
                    <span
                      className={
                        health === 'ok'
                          ? 'text-emerald-400'
                          : health === 'down'
                            ? 'text-rose-400'
                            : 'text-[#A39C8E]'
                      }
                    >
                      {health === 'ok'
                        ? isAr
                          ? 'يعمل'
                          : 'Online'
                        : health === 'down'
                          ? isAr
                            ? 'متوقف'
                            : 'Offline'
                          : isAr
                            ? 'فحص'
                            : 'Probe'}
                    </span>
                  </button>
                </div>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayMedia(ch)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#181820] hover:bg-[#D4AF37] text-[#F5EFE0] hover:text-[#070709] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  <span>{isAr ? 'مشاهدة مباشرة' : 'Watch Live'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
