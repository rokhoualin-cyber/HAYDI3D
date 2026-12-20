import React from 'react';
import {
  CalendarClock,
  ChevronRight,
  Compass,
  Film,
  Grid2x2,
  Heart,
  LayoutGrid,
  Play,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Tv,
} from 'lucide-react';
import {motion} from 'motion/react';
import {
  AiCuratorResult,
  AppLanguage,
  Channel,
  MovieItem,
  NavTab,
  OfficialServiceLink,
  PlayableMedia,
  SeriesItem,
  WatchProgressEntry,
} from '../types/iptv';
import {HERO_BACKDROP_URL, OFFICIAL_STREAMING_SERVICES} from '../data/legalCatalog';
import {getTranslations} from '../utils/i18n';
import {
  getPlatformSubscriptionContent,
  getTotalPlatformCount,
  PlatformMappingsMap,
} from '../utils/platformMatcher';
import {PlatformLogo} from './PlatformLogo';

interface DiscoverViewProps {
  language: AppLanguage;
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  favoriteIds: string[];
  watchHistory: WatchProgressEntry[];
  platformMappings: PlatformMappingsMap;
  searchQuery: string;
  curator: AiCuratorResult | null;
  curatorLoading: boolean;
  onRefreshCurator: () => void;
  onSearchChange: (q: string) => void;
  onPlayMedia: (media: PlayableMedia) => void;
  onOpenPlatform: (service: OfficialServiceLink) => void;
  onToggleFavorite: (id: string) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenQrPairing: () => void;
  onOpenFavoritesDrawer: () => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  language,
  channels,
  movies,
  series,
  favoriteIds,
  watchHistory,
  platformMappings,
  searchQuery,
  curator,
  curatorLoading,
  onRefreshCurator,
  onSearchChange,
  onPlayMedia,
  onOpenPlatform,
  onToggleFavorite,
  onNavigate,
  onOpenQrPairing,
  onOpenFavoritesDrawer,
}) => {
  const t = getTranslations(language);
  const isAr = language === 'ar';
  const featuredMovie = movies[0];
  const allPlayables: PlayableMedia[] = [...channels, ...movies];

  const filteredChannels = searchQuery.trim()
    ? channels.filter(
        (c) =>
          c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          c.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : channels.slice(0, 4);

  const filteredMovies = searchQuery.trim()
    ? movies.filter(
        (m) =>
          m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          m.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : movies.slice(0, 6);

  // Roku-style full hub quick tiles for all app sections
  const hubTiles: {tab: NavTab; label: string; Icon: React.ElementType}[] = [
    {tab: 'live', label: t.liveTv, Icon: Tv},
    {tab: 'movies', label: t.movies, Icon: Film},
    {tab: 'series', label: t.series, Icon: Grid2x2},
    {tab: 'kids', label: t.kids, Icon: Sparkles},
    {tab: 'sports', label: t.sports, Icon: Trophy},
    {tab: 'documentary', label: t.documentary, Icon: Compass},
    {tab: 'epg', label: t.epgGuide, Icon: CalendarClock},
    {tab: 'multiscreen', label: t.multiScreen, Icon: LayoutGrid},
    {tab: 'catchup', label: t.catchUp, Icon: RotateCcw},
    {tab: 'favorites', label: t.favorites, Icon: Heart},
  ];

  return (
    <div className="space-y-10 pb-24 md:pb-16">
      {/* New HAYDI3D cinematic cover */}
      <section className="relative isolate -mx-4 sm:mx-0 overflow-hidden rounded-none sm:rounded-[34px] border-y sm:border border-cyan-300/20 bg-[#06101e] shadow-[0_30px_90px_rgba(0,0,0,.5)]">
        <div className="relative min-h-[430px] md:min-h-[560px] flex items-end">
          <img src={HERO_BACKDROP_URL} alt="HAYDI3D cinematic entertainment world" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover object-center scale-[1.02]"/>
          <div className="absolute inset-0 bg-gradient-to-r from-[#030914] via-[#06101e]/85 to-[#06101e]/15"/>
          <div className="absolute inset-0 bg-gradient-to-t from-[#030914] via-[#030914]/25 to-[#06101e]/10"/>
          <div className="absolute -top-24 -right-16 h-80 w-80 rounded-full bg-cyan-400/15 blur-[90px]"/>
          <div className="absolute bottom-0 right-1/4 h-56 w-56 rounded-full bg-blue-600/20 blur-[80px]"/>
          <motion.div initial={{opacity: 0, y: 22}} animate={{opacity: 1, y: 0}} transition={{duration: .55, ease: [0.16, 1, 0.3, 1]}} className="relative z-10 max-w-3xl p-7 md:p-14 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-cyan-300/10 px-4 py-2 text-[10px] md:text-xs font-bold tracking-[.22em] text-cyan-100 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(103,232,249,.9)]"/>
              HAYDI 3D · IMMERSIVE ENTERTAINMENT
            </div>
            <h1 className="text-5xl md:text-7xl font-black tracking-tight text-white leading-[1.02] drop-shadow-2xl">
              {featuredMovie ? featuredMovie.title : 'HAYDI 3D'}
            </h1>
            <p className="max-w-xl text-sm md:text-lg leading-relaxed text-slate-200/90">
              {featuredMovie?.description || (isAr ? 'عالم ترفيه متكامل بتجربة سينمائية غامرة.' : 'Your entertainment universe, reimagined in one immersive destination.')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {featuredMovie && <button type="button" data-tv-focusable="true" onClick={() => onPlayMedia(featuredMovie)} className="min-h-12 rounded-2xl bg-gradient-to-r from-cyan-300 to-blue-500 px-7 py-3 text-sm font-extrabold text-[#04101c] shadow-[0_10px_35px_rgba(34,211,238,.24)] hover:brightness-110 transition-all flex items-center gap-2"><Play className="h-4 w-4 fill-current"/><span>{t.watchNow}</span></button>}
              <button type="button" data-tv-focusable="true" onClick={onOpenQrPairing} className="min-h-12 rounded-2xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-lg hover:bg-white/15 transition-all flex items-center gap-2"><QrCode className="h-4 w-4 text-cyan-200"/><span>{t.qrConnect}</span></button>
            </div>
            <div className="flex items-center gap-2 pt-3 text-[10px] font-semibold tracking-[.18em] text-slate-300/70"><span>LIVE</span><span className="h-px w-10 bg-cyan-300/60"/><span>CINEMA</span><span className="h-px w-10 bg-cyan-300/60"/><span>DISCOVER</span></div>
          </motion.div>
        </div>
      </section>

      {/* Search & Quick Actions */}
      <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-xl">
          <Search className="w-4 h-4 text-[#D4AF37] absolute start-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchPlaceholder}
            className="w-full min-h-[44px] ps-11 pe-4 rounded-xl bg-[#111116] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0] placeholder:text-[#7B756A]"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onOpenFavoritesDrawer}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#111116] border border-[#D4AF37]/30 hover:border-[#D4AF37] text-sm font-medium text-[#F5EFE0] flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Heart className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]/40" />
            <span>{t.favorites}</span>
            <span className="font-mono-tabular text-xs text-[#ECD279]">{favoriteIds.length}</span>
          </button>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onNavigate('sources')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#111116] border border-white/10 hover:border-[#D4AF37]/60 text-sm font-medium text-[#D6CFC2] whitespace-nowrap shrink-0"
          >
            {t.addSubscription}
          </button>
        </div>
      </section>

      {/* Roku-Style All Sections Hub Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">{t.allSections}</h2>
          <button
            type="button"
            onClick={() => onNavigate('apps')}
            className="text-xs font-medium text-[#D4AF37] hover:text-[#ECD279] flex items-center gap-1"
          >
            <span>{t.officialApps}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-3">
          {hubTiles.map(({tab, label, Icon}) => (
            <button
              key={tab}
              type="button"
              data-tv-focusable="true"
              onClick={() => onNavigate(tab)}
              className="group rounded-xl bg-[#101015] border border-white/10 hover:border-[#D4AF37]/70 p-4 flex flex-col items-center justify-center gap-2.5 text-center transition-all"
            >
              <Icon className="w-5 h-5 text-[#D4AF37] group-hover:scale-110 transition-transform" />
              <span className="text-xs font-medium text-[#E5DEC9] truncate w-full">{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Automatic Built-In AI Curator Shelf */}
      <section className="rounded-2xl bg-gradient-to-br from-[#12110E] via-[#0F0F14] to-[#0A0A0E] border border-[#D4AF37]/30 p-5 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#D4AF37]" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#ECD279]">
                {curator?.headline || t.aiAutoTitle}
              </h2>
              {curator?.moodSummary && (
                <p className="text-xs text-[#B5AEA0]">{curator.moodSummary}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshCurator}
              disabled={curatorLoading}
              className="min-h-[36px] px-3 rounded-lg bg-[#181820] border border-white/10 hover:border-[#D4AF37] text-xs text-[#F5EFE0] flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#D4AF37] ${curatorLoading ? 'animate-spin' : ''}`} />
              <span>{isAr ? 'تحديث' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className="min-h-[36px] px-3 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-xs font-medium text-[#ECD279]"
            >
              {isAr ? 'اسأل الذكاء' : 'Open AI'}
            </button>
          </div>
        </div>

        {curatorLoading ? (
          <p className="text-xs text-[#9B9588]">{t.aiAutoRefreshing}</p>
        ) : curator && curator.picks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {curator.picks.slice(0, 4).map((pick) => {
              const media = allPlayables.find((m) => m.id === pick.itemId);
              if (!media) return null;
              return (
                <button
                  key={pick.itemId}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayMedia(media)}
                  className="rounded-xl bg-[#14141C]/90 border border-white/10 hover:border-[#D4AF37] p-4 text-start space-y-1.5 transition-all"
                >
                  <div className="text-[11px] font-medium text-[#D4AF37]">{pick.tag}</div>
                  <div className="text-sm font-semibold text-[#F5EFE0] truncate">{media.title}</div>
                  <div className="text-xs text-[#9B9588] line-clamp-2">{pick.reason}</div>
                </button>
              );
            })}
          </div>
        ) : null}

        {curator?.subscriptionInsight && (
          <div className="text-xs text-[#C7C0B2] pt-2 border-t border-white/5">
            <span className="text-[#D4AF37] font-medium">
              {isAr ? 'فحص الاشتراكات التلقائي: ' : 'Auto Subscription Check: '}
            </span>
            {curator.subscriptionInsight}
          </div>
        )}
      </section>

      {/* Continue Watching */}
      {watchHistory.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">
              {t.continueWatching}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('catchup')}
              className="text-xs text-[#D4AF37] hover:text-[#ECD279]"
            >
              {t.catchUp}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {watchHistory.slice(0, 4).map((w) => (
              <button
                key={w.mediaId}
                type="button"
                data-tv-focusable="true"
                onClick={() =>
                  onPlayMedia({
                    id: w.mediaId,
                    title: w.title,
                    category: w.category,
                    kind: w.kind,
                    streamUrl: w.streamUrl,
                    posterUrl: w.posterUrl,
                  })
                }
                className="rounded-xl bg-[#101015] border border-white/10 hover:border-[#D4AF37] p-4 flex items-center justify-between gap-3 text-start"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#F5EFE0] truncate">{w.title}</div>
                  <div className="text-xs text-[#8C8577] truncate">{w.category}</div>
                </div>
                <Play className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37] shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Official Streaming Partners (Roku Channel Row) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F5EFE0]">
            {t.officialApps}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('apps')}
            className="text-xs font-medium text-[#D4AF37] hover:text-[#ECD279] flex items-center gap-1"
          >
            <span>{isAr ? `الكل (${OFFICIAL_STREAMING_SERVICES.length})` : `All (${OFFICIAL_STREAMING_SERVICES.length})`}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-8 py-4 items-center justify-items-center">
          {OFFICIAL_STREAMING_SERVICES.map((service) => {
            const matched = getPlatformSubscriptionContent(
              service.id,
              channels,
              movies,
              series,
              platformMappings[service.id]
            );
            const count = getTotalPlatformCount(matched);
            return (
              <button
                key={service.id}
                type="button"
                data-tv-focusable="true"
                onClick={() => onOpenPlatform(service)}
                title={`${service.name} (${count})`}
                aria-label={`${service.name} — ${count} ${isAr ? 'قناة وفيلم جاهزة' : 'ready to play'}`}
                className="group p-2 flex items-center justify-center bg-transparent border-0 rounded-xl opacity-90 hover:opacity-100 hover:scale-110 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#D4AF37] focus-visible:outline-offset-4"
              >
                <PlatformLogo
                  serviceId={service.id}
                  name={service.name}
                  size="md"
                  className="drop-shadow-[0_4px_14px_rgba(0,0,0,0.6)] group-hover:drop-shadow-[0_0_20px_rgba(255,255,255,0.22)] transition-all"
                />
              </button>
            );
          })}
        </div>
      </section>

      {/* Live TV Quick Shelf */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F5EFE0]">
            {t.liveNow}
          </h2>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onNavigate('live')}
            className="text-xs font-medium text-[#D4AF37] hover:text-[#ECD279] flex items-center gap-1 whitespace-nowrap"
          >
            <span>{isAr ? `كل القنوات (${channels.length})` : `All ${channels.length} Channels`}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredChannels.map((ch) => {
            const fav = favoriteIds.includes(ch.id);
            return (
              <div
                key={ch.id}
                className="group rounded-xl bg-[#101015] border border-white/10 hover:border-[#D4AF37]/60 p-4 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onPlayMedia(ch)}
                    className="text-start flex-1 min-w-0 space-y-1.5 rounded-lg"
                  >
                    <div className="flex items-center gap-2 text-xs text-[#8C8577]">
                      <span className="font-mono-tabular text-[#D4AF37] font-medium">
                        CH {String(ch.channelNumber).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ch.resolution || 'HD'}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#F5EFE0] truncate group-hover:text-[#ECD279]">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-[#9B9588] truncate">{ch.programNow}</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ch.id)}
                    aria-label={`Favorite ${ch.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-[#D4AF37]"
                  >
                    <Heart className={`w-4 h-4 ${fav ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayMedia(ch)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-[#17171E] hover:bg-[#D4AF37] hover:text-[#070709] text-xs font-medium text-[#E5DEC9] flex items-center justify-center gap-2 transition-colors"
                >
                  <Tv className="w-3.5 h-3.5" />
                  <span>{t.watchNow}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Open Cinema Collection */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#F5EFE0]">
            {t.cinemaVault}
          </h2>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onNavigate('movies')}
            className="text-xs font-medium text-[#D4AF37] hover:text-[#ECD279] flex items-center gap-1 whitespace-nowrap"
          >
            <span>{t.movies} &amp; {t.series}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {filteredMovies.map((movie) => {
            const fav = favoriteIds.includes(movie.id);
            return (
              <div
                key={movie.id}
                className="group rounded-xl bg-[#101015] border border-white/10 hover:border-[#D4AF37]/65 overflow-hidden flex flex-col transition-all"
              >
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayMedia(movie)}
                  className="relative aspect-[3/4] w-full overflow-hidden bg-[#14141B] text-start"
                >
                  {movie.posterUrl ? (
                    <img
                      src={movie.posterUrl}
                      alt={movie.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-[#191922] via-[#101015] to-[#08080B]">
                      <Film className="w-6 h-6 text-[#D4AF37]/70" />
                      <div>
                        <div className="text-[11px] text-[#D4AF37]">{movie.category}</div>
                        <div className="font-display text-xl font-semibold text-[#F5EFE0] leading-tight mt-1">
                          {movie.title}
                        </div>
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                  <div className="absolute bottom-3 start-3 end-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#ECD279]">
                      {movie.year} · {movie.duration}
                    </span>
                    <span className="w-7 h-7 rounded-full bg-[#D4AF37] text-[#070709] flex items-center justify-center opacity-90 group-hover:opacity-100">
                      <Play className="w-3.5 h-3.5 fill-[#070709]" />
                    </span>
                  </div>
                </button>

                <div className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#F5EFE0] truncate">{movie.title}</div>
                    <div className="text-[11px] text-[#8C8577] truncate">{movie.category}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(movie.id)}
                    aria-label={`Favorite ${movie.title}`}
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-[#D4AF37] shrink-0"
                  >
                    <Heart className={`w-3.5 h-3.5 ${fav ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
