import React, {useMemo} from 'react';
import {Compass, Film, Heart, Layers, Play, Tv} from 'lucide-react';
import {
  AppLanguage,
  Channel,
  MovieItem,
  PlayableMedia,
  SeriesItem,
} from '../types/iptv';

interface DocumentaryViewProps {
  language: AppLanguage;
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  favoriteIds: string[];
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
}

const DOC_KEYWORDS = [
  'doc',
  'nat geo',
  'national',
  'discovery',
  'science',
  'space',
  'nasa',
  'nature',
  'history',
  'earth',
  'wildlife',
  'ocean',
  'bbc earth',
  'animal',
  'dw',
  'وثائق',
  'علم',
  'فضاء',
  'تاريخ',
  'طبيع',
  'ناشيونال',
  'جيوغرافيك',
  'الجزيرة الوثائقية',
  'حيوان',
  'محيط',
];

function matchesDoc(text: string): boolean {
  const lower = text.toLowerCase();
  return DOC_KEYWORDS.some((kw) => lower.includes(kw));
}

export const DocumentaryView: React.FC<DocumentaryViewProps> = ({
  language,
  channels,
  movies,
  series,
  favoriteIds,
  onPlayMedia,
  onToggleFavorite,
}) => {
  const isAr = language === 'ar';

  const docChannels = useMemo(() => {
    const exact = channels.filter((c) => matchesDoc(`${c.title} ${c.category} ${c.subtitle || ''} ${c.description || ''}`));
    return exact.length > 0 ? exact : channels.slice(0, 4);
  }, [channels]);

  const docMovies = useMemo(() => {
    const exact = movies.filter((m) => matchesDoc(`${m.title} ${m.category} ${m.subtitle || ''} ${m.description || ''}`));
    return exact.length > 0 ? exact : movies.slice(0, 4);
  }, [movies]);

  const docSeries = useMemo(() => {
    const exact = series.filter((s) => matchesDoc(`${s.title} ${s.category} ${s.description}`));
    return exact.length > 0 ? exact : series.slice(0, 2);
  }, [series]);

  return (
    <div className="space-y-10 pb-24 md:pb-16">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#38BDF8]/30 bg-[#0B0F17]/65 backdrop-blur-md">
        <div className="p-6 md:p-10 space-y-3 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#7DD3FC]">
            <Compass className="w-4 h-4" />
            <span>{isAr ? 'العلوم · الطبيعة · الفضاء · التاريخ' : 'Science · Nature · Space · History'}</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'القسم الوثائقي' : 'Documentaries'}
          </h1>
          <p className="text-sm text-[#C3CDD8]">
            {isAr
              ? 'استكشف أعماق المحيطات، الفضاء، والحضارات عبر القنوات والأفلام الوثائقية المربوطة باشتراكك.'
              : 'Explore deep oceans, orbital horizons, and world history across your connected documentary channels.'}
          </p>
        </div>
      </section>

      {/* Channels */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-lg font-semibold text-[#7DD3FC]">
          <Tv className="w-5 h-5" />
          <h2>{isAr ? `قنوات وثائقية (${docChannels.length})` : `Documentary Channels (${docChannels.length})`}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {docChannels.map((ch) => {
            const fav = favoriteIds.includes(ch.id);
            return (
              <div
                key={ch.id}
                className="group rounded-2xl bg-[#0E131D]/75 backdrop-blur-md border border-white/10 hover:border-[#7DD3FC]/70 p-4 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onPlayMedia(ch)}
                    className="text-start flex-1 min-w-0 space-y-1"
                  >
                    <div className="text-[11px] font-mono-tabular text-[#7DD3FC]">
                      CH {String(ch.channelNumber).padStart(2, '0')} · {ch.resolution || 'HD'}
                    </div>
                    <h3 className="text-base font-semibold text-[#F5EFE0] truncate group-hover:text-[#7DD3FC]">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-[#9AA6B8] truncate">{ch.programNow}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ch.id)}
                    aria-label={`Favorite ${ch.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#9AA6B8] hover:text-[#7DD3FC]"
                  >
                    <Heart className={`w-4 h-4 ${fav ? 'fill-[#7DD3FC] text-[#7DD3FC]' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayMedia(ch)}
                  className="w-full min-h-[40px] rounded-xl bg-[#7DD3FC]/15 hover:bg-[#7DD3FC] text-[#7DD3FC] hover:text-[#070709] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'مشاهدة الآن' : 'Watch Now'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Films */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-lg font-semibold text-[#7DD3FC]">
          <Film className="w-5 h-5" />
          <h2>{isAr ? `أفلام وثائقية (${docMovies.length})` : `Documentary Films (${docMovies.length})`}</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {docMovies.map((m) => (
            <button
              key={m.id}
              type="button"
              data-tv-focusable="true"
              onClick={() => onPlayMedia(m)}
              className="group rounded-2xl bg-[#0E131D]/75 backdrop-blur-md border border-white/10 hover:border-[#7DD3FC]/70 overflow-hidden text-start flex flex-col transition-all"
            >
              <div className="aspect-[3/4] relative bg-[#131926] overflow-hidden">
                {m.posterUrl ? (
                  <img
                    src={m.posterUrl}
                    alt={m.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full p-4 flex flex-col justify-between bg-gradient-to-br from-[#14253B] to-[#080D16]">
                    <Compass className="w-6 h-6 text-[#7DD3FC]" />
                    <span className="font-display text-xl text-[#F5EFE0]">{m.title}</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                <span className="absolute bottom-3 end-3 w-8 h-8 rounded-full bg-[#7DD3FC] text-[#070709] flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-[#070709]" />
                </span>
              </div>
              <div className="p-3">
                <div className="text-xs font-semibold text-[#F5EFE0] truncate">{m.title}</div>
                <div className="text-[11px] text-[#9AA6B8] truncate">
                  {m.year} · {m.category}
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Series */}
      {docSeries.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-lg font-semibold text-[#7DD3FC]">
            <Layers className="w-5 h-5" />
            <h2>{isAr ? `سلاسل وثائقية (${docSeries.length})` : `Documentary Series (${docSeries.length})`}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {docSeries.map((s) => (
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
                className="rounded-2xl bg-[#0E131D]/75 backdrop-blur-md border border-white/10 hover:border-[#7DD3FC] p-4 flex items-center justify-between gap-3 text-start transition-all"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[#F5EFE0] truncate">{s.title}</div>
                  <div className="text-xs text-[#9AA6B8]">
                    {s.category} · {s.episodes.length} {isAr ? 'حلقات' : 'episodes'}
                  </div>
                </div>
                <span className="w-9 h-9 rounded-full bg-[#7DD3FC] text-[#070709] flex items-center justify-center shrink-0">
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
