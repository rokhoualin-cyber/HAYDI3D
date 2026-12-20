import React from 'react';
import {ExternalLink, Film, Layers, Play, Tv, X} from 'lucide-react';
import {
  AppLanguage,
  Channel,
  MovieItem,
  OfficialServiceLink,
  PlayableMedia,
  SeriesItem,
} from '../types/iptv';
import {
  getPlatformSubscriptionContent,
  PlatformMapping,
} from '../utils/platformMatcher';
import {PlatformLogo} from './PlatformLogo';

interface PlatformHubModalProps {
  service: OfficialServiceLink | null;
  language: AppLanguage;
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  mapping?: PlatformMapping;
  onUpdateMapping: (platformId: string, next: PlatformMapping) => void;
  onPlayMedia: (media: PlayableMedia) => void;
  onOpenSources: () => void;
  onClose: () => void;
}

export const PlatformHubModal: React.FC<PlatformHubModalProps> = ({
  service,
  language,
  channels,
  movies,
  series,
  mapping,
  onPlayMedia,
  onClose,
}) => {
  const isAr = language === 'ar';

  if (!service) return null;

  const matched = getPlatformSubscriptionContent(
    service.id,
    channels,
    movies,
    series,
    mapping
  );

  const firstPlayable: PlayableMedia | null =
    matched.channels[0] ||
    matched.movies[0] ||
    (matched.series[0]?.episodes[0]
      ? {
          id: matched.series[0].episodes[0].id,
          title: `${matched.series[0].title} — ${matched.series[0].episodes[0].title}`,
          streamUrl: matched.series[0].episodes[0].streamUrl,
          category: matched.series[0].category,
          kind: 'episode',
          posterUrl: matched.series[0].posterUrl,
        }
      : null);

  return (
    <div className="fixed inset-0 z-50 bg-[#070709]/95 backdrop-blur-xl flex flex-col overflow-hidden">
      {/* Clean Full-Viewport Platform Header */}
      <div className="px-5 md:px-10 py-4 border-b border-white/10 bg-[#0B0B10] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          <PlatformLogo
            serviceId={service.id}
            name={service.name}
            size="lg"
            className="shrink-0"
          />
          <span className="hidden sm:inline text-xs font-mono-tabular text-[#ECD279]">
            {matched.totalCount}{' '}
            {isAr
              ? matched.hasExactSubscriptionMatch
                ? 'مباشرة من اشتراكك'
                : 'مختارة تلقائياً من باقتك'
              : matched.hasExactSubscriptionMatch
                ? 'direct from subscription'
                : 'auto-matched from your library'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {firstPlayable && (
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                onClose();
                onPlayMedia(firstPlayable);
              }}
              className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] hover:bg-[#ECD279] text-[#070709] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5 fill-[#070709]" />
              <span>{isAr ? 'تشغيل الأول فوراً' : 'Play Now'}</span>
            </button>
          )}

          <a
            href={service.webUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] px-3.5 rounded-xl bg-[#181820] border border-white/15 hover:border-[#D4AF37] text-xs font-medium text-[#F5EFE0] flex items-center gap-1.5 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span className="hidden sm:inline">{isAr ? 'الرسمي' : 'Official'}</span>
          </a>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-[#181820] text-[#C7C0B2] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Auto-Populated Channels, Movies & Series (Zero Setup / Zero Buttons) */}
      <div className="flex-1 overflow-y-auto px-5 md:px-10 py-6 space-y-8 max-w-[1440px] w-full mx-auto">
        {matched.channels.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
              <Tv className="w-4 h-4" />
              <span>
                {isAr
                  ? `قنوات ${service.name} (${matched.channels.length})`
                  : `${service.name} Live Channels (${matched.channels.length})`}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {matched.channels.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    onClose();
                    onPlayMedia(ch);
                  }}
                  className="group rounded-xl bg-[#121218] border border-white/10 hover:border-[#D4AF37] p-4 flex items-center justify-between gap-3 text-start transition-all"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono-tabular text-[#D4AF37]">
                      CH {String(ch.channelNumber).padStart(2, '0')} · {ch.resolution || 'HD'}
                    </div>
                    <div className="text-sm font-semibold text-[#F5EFE0] truncate group-hover:text-[#ECD279]">
                      {ch.title}
                    </div>
                    <div className="text-[11px] text-[#8C8577] truncate">{ch.category}</div>
                  </div>
                  <span className="w-9 h-9 rounded-full bg-[#D4AF37] text-[#070709] flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 fill-[#070709]" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {matched.movies.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
              <Film className="w-4 h-4" />
              <span>
                {isAr
                  ? `أفلام ${service.name} (${matched.movies.length})`
                  : `${service.name} Movies (${matched.movies.length})`}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {matched.movies.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    onClose();
                    onPlayMedia(m);
                  }}
                  className="group rounded-xl bg-[#121218] border border-white/10 hover:border-[#D4AF37] overflow-hidden text-start flex flex-col transition-all"
                >
                  <div className="aspect-[3/4] bg-[#191922] relative overflow-hidden">
                    {m.posterUrl ? (
                      <img
                        src={m.posterUrl}
                        alt={m.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-[#20202C] to-[#0B0B10]">
                        <Film className="w-5 h-5 text-[#D4AF37]" />
                        <span className="font-display text-lg text-[#F5EFE0] leading-tight">
                          {m.title}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-2.5 end-2.5 w-8 h-8 rounded-full bg-[#D4AF37] text-[#070709] flex items-center justify-center">
                      <Play className="w-3.5 h-3.5 fill-[#070709]" />
                    </div>
                  </div>
                  <div className="p-3">
                    <div className="text-xs font-semibold text-[#F5EFE0] truncate">{m.title}</div>
                    <div className="text-[11px] text-[#8C8577] truncate">
                      {m.year} · {m.category}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {matched.series.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#D4AF37]">
              <Layers className="w-4 h-4" />
              <span>
                {isAr
                  ? `مسلسلات ${service.name} (${matched.series.length})`
                  : `${service.name} Series (${matched.series.length})`}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {matched.series.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    const ep = s.episodes[0];
                    if (ep) {
                      onClose();
                      onPlayMedia({
                        id: ep.id,
                        title: `${s.title} — ${ep.title}`,
                        streamUrl: ep.streamUrl,
                        category: s.category,
                        kind: 'episode',
                        posterUrl: s.posterUrl,
                      });
                    }
                  }}
                  className="rounded-xl bg-[#121218] border border-white/10 hover:border-[#D4AF37] p-4 flex items-center justify-between gap-3 text-start transition-all"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#F5EFE0] truncate">{s.title}</div>
                    <div className="text-xs text-[#8C8577]">
                      {s.category} · {s.episodes.length}{' '}
                      {isAr ? 'حلقات' : 'episodes'}
                    </div>
                  </div>
                  <span className="w-8 h-8 rounded-full bg-[#D4AF37] text-[#070709] flex items-center justify-center shrink-0">
                    <Play className="w-3.5 h-3.5 fill-[#070709]" />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
