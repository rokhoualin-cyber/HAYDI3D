import React, {useMemo} from 'react';
import {Film, Heart, Layers, Play, Sparkles, Tv} from 'lucide-react';
import {
  AppLanguage,
  Channel,
  MovieItem,
  PlayableMedia,
  SeriesItem,
} from '../types/iptv';

interface KidsViewProps {
  language: AppLanguage;
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  favoriteIds: string[];
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
}

const KIDS_KEYWORDS = [
  'kid',
  'child',
  'cartoon',
  'anime',
  'anim',
  'family',
  'junior',
  'disney',
  'nick',
  'spacetoon',
  'mbc3',
  'cn',
  'boomerang',
  'pixar',
  'bunny',
  'اطفال',
  'أطفال',
  'كرتون',
  'سبيستون',
  'انمي',
  'أنمي',
  'عائل',
  'ديزني',
  'طيور',
  'ماجد',
  'براعم',
];

function matchesKids(text: string): boolean {
  const lower = text.toLowerCase();
  return KIDS_KEYWORDS.some((kw) => lower.includes(kw));
}

export const KidsView: React.FC<KidsViewProps> = ({
  language,
  channels,
  movies,
  series,
  favoriteIds,
  onPlayMedia,
  onToggleFavorite,
}) => {
  const isAr = language === 'ar';

  const kidsChannels = useMemo(() => {
    const exact = channels.filter((c) => matchesKids(`${c.title} ${c.category} ${c.subtitle || ''}`));
    return exact.length > 0 ? exact : channels.slice(0, 4);
  }, [channels]);

  const kidsMovies = useMemo(() => {
    const exact = movies.filter((m) => matchesKids(`${m.title} ${m.category} ${m.subtitle || ''} ${m.description || ''}`));
    return exact.length > 0 ? exact : movies.slice(0, 4);
  }, [movies]);

  const kidsSeries = useMemo(() => {
    const exact = series.filter((s) => matchesKids(`${s.title} ${s.category} ${s.description}`));
    return exact.length > 0 ? exact : series.slice(0, 2);
  }, [series]);

  return (
    <div className="space-y-10 pb-24 md:pb-16">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#F5C563]/35 bg-[#0D0D14]/65 backdrop-blur-md">
        <div className="p-6 md:p-10 space-y-3 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#FFD97D]">
            <Sparkles className="w-4 h-4" />
            <span>{isAr ? 'مساحة آمنة للعائلة والأطفال' : 'Safe Family & Kids Zone'}</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#FFF8E7]">
            {isAr ? 'عالم الأطفال والكرتون' : 'Kids & Animation World'}
          </h1>
          <p className="text-sm text-[#D6CEBC]">
            {isAr
              ? 'قنوات كرتون، أفلام أنيميشن، ومحتوى عائلي مختار تلقائياً من اشتراكك ومكتبتك.'
              : 'Cartoons, animated films, and family-friendly channels automatically gathered from your subscription.'}
          </p>
        </div>
      </section>

      {/* Kids Channels */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-lg font-semibold text-[#FFD97D]">
          <Tv className="w-5 h-5" />
          <h2>{isAr ? `قنوات الأطفال (${kidsChannels.length})` : `Kids Channels (${kidsChannels.length})`}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kidsChannels.map((ch) => {
            const fav = favoriteIds.includes(ch.id);
            return (
              <div
                key={ch.id}
                className="group rounded-2xl bg-[#111118]/75 backdrop-blur-md border border-white/10 hover:border-[#FFD97D]/70 p-4 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onPlayMedia(ch)}
                    className="text-start flex-1 min-w-0 space-y-1"
                  >
                    <div className="text-[11px] font-mono-tabular text-[#FFD97D]">
                      CH {String(ch.channelNumber).padStart(2, '0')} · {ch.resolution || 'HD'}
                    </div>
                    <h3 className="text-base font-semibold text-[#FFF8E7] truncate group-hover:text-[#FFD97D]">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-[#B5AEA0] truncate">{ch.programNow}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ch.id)}
                    aria-label={`Favorite ${ch.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#9B9588] hover:text-[#FFD97D]"
                  >
                    <Heart className={`w-4 h-4 ${fav ? 'fill-[#FFD97D] text-[#FFD97D]' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayMedia(ch)}
                  className="w-full min-h-[40px] rounded-xl bg-[#FFD97D]/15 hover:bg-[#FFD97D] text-[#FFD97D] hover:text-[#070709] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'مشاهدة الآن' : 'Watch Now'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Kids Movies */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-lg font-semibold text-[#FFD97D]">
          <Film className="w-5 h-5" />
          <h2>{isAr ? `أفلام الأنيميشن والعائلة (${kidsMovies.length})` : `Family & Animation Movies (${kidsMovies.length})`}</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {kidsMovies.map((m) => (
            <button
              key={m.id}
              type="button"
              data-tv-focusable="true"
              onClick={() => onPlayMedia(m)}
              className="group rounded-2xl bg-[#111118]/75 backdrop-blur-md border border-white/10 hover:border-[#FFD97D]/70 overflow-hidden text-start flex flex-col transition-all"
            >
              <div className="aspect-[3/4] relative bg-[#151520] overflow-hidden">
                {m.posterUrl ? (
                  <img
                    src={m.posterUrl}
                    alt={m.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-[#231F36] to-[#0B0B14]">
                    <Sparkles className="w-6 h-6 text-[#FFD97D]" />
                    <span className="font-display text-xl text-[#FFF8E7]">{m.title}</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <span className="absolute bottom-3 end-3 w-8 h-8 rounded-full bg-[#FFD97D] text-[#070709] flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-[#070709]" />
                </span>
              </div>
              <div className="p-3">
                <div className="text-xs font-semibold text-[#FFF8E7] truncate">{m.title}</div>
                <div className="text-[11px] text-[#B5AEA0] truncate">
                  {m.year} · {m.category}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Kids Series */}
      {kidsSeries.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-lg font-semibold text-[#FFD97D]">
            <Layers className="w-5 h-5" />
            <h2>{isAr ? `مسلسلات الكرتون (${kidsSeries.length})` : `Animated Series (${kidsSeries.length})`}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {kidsSeries.map((s) => (
              <button
                key={s.id}
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  const ep = s.episodes[0];
                  if (ep) {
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
                className="rounded-2xl bg-[#111118]/75 backdrop-blur-md border border-white/10 hover:border-[#FFD97D] p-4 flex items-center justify-between gap-3 text-start transition-all"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#FFF8E7] truncate">{s.title}</div>
                  <div className="text-xs text-[#B5AEA0]">
                    {s.category} · {s.episodes.length} {isAr ? 'حلقات' : 'episodes'}
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full bg-[#FFD97D] text-[#070709] flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-[#070709]" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
