import React from 'react';
import {Film, Heart, Play, Trash2, Tv} from 'lucide-react';
import {AppLanguage, Channel, MovieItem, PlayableMedia, SeriesItem} from '../types/iptv';

interface FavoritesViewProps {
  language: AppLanguage;
  profileName: string;
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  favoriteIds: string[];
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  language,
  profileName,
  channels,
  movies,
  series,
  favoriteIds,
  onPlayMedia,
  onToggleFavorite,
}) => {
  const isAr = language === 'ar';
  const favChannels = channels.filter((c) => favoriteIds.includes(c.id));
  const favMovies = movies.filter((m) => favoriteIds.includes(m.id));
  const favSeries = series.filter((s) => favoriteIds.includes(s.id));
  const total = favChannels.length + favMovies.length + favSeries.length;

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="border-b border-white/10 pb-6 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
          <Heart className="w-4 h-4 fill-[#D4AF37]" />
          <span>{profileName}</span>
        </div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
          {isAr ? 'قائمة المفضلة' : 'Favorites & My List'}
        </h1>
        <p className="text-sm text-[#9B9588]">
          {total} {isAr ? 'عنصر محفوظ في هذا الملف الشخصي' : 'saved items on this profile'}
        </p>
      </div>

      {total === 0 ? (
        <div className="rounded-2xl bg-[#101015] border border-white/10 p-12 text-center space-y-2">
          <Heart className="w-9 h-9 text-[#D4AF37]/50 mx-auto" />
          <p className="text-base text-[#F5EFE0] font-medium">
            {isAr ? 'قائمة المفضلة فارغة حالياً' : 'Your favorites list is empty'}
          </p>
          <p className="text-sm text-[#8C8577]">
            {isAr
              ? 'اضغط على أيقونة القلب في أي قناة أو فيلم لحفظه هنا للوصول السريع.'
              : 'Tap the heart button on any channel, movie, or series to pin it here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {favChannels.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#ECD279]">
                <Tv className="w-4 h-4" />
                <span>{isAr ? 'القنوات المباشرة المفضلة' : 'Favorite Live Channels'}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favChannels.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded-xl bg-[#101015] border border-white/10 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-mono-tabular text-[#D4AF37]">
                        CH {String(ch.channelNumber).padStart(2, '0')} · {ch.category}
                      </div>
                      <div className="text-sm font-semibold text-[#F5EFE0] truncate">{ch.title}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        data-tv-focusable="true"
                        onClick={() => onPlayMedia(ch)}
                        className="min-h-[38px] px-3 rounded-lg bg-[#D4AF37] text-[#070709] text-xs font-semibold flex items-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5 fill-[#070709]" />
                        <span>{isAr ? 'تشغيل' : 'Watch'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(ch.id)}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {favSeries.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#ECD279]">
                <Film className="w-4 h-4" />
                <span>{isAr ? 'المسلسلات المفضلة' : 'Favorite Series'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {favSeries.map((seriesItem) => {
                  const firstEpisode = seriesItem.episodes[0];
                  const playableEpisode: PlayableMedia | null = firstEpisode
                    ? {
                        id: firstEpisode.id,
                        title: `${seriesItem.title} — ${firstEpisode.title}`,
                        streamUrl: firstEpisode.streamUrl,
                        category: seriesItem.category,
                        kind: 'episode',
                        posterUrl: seriesItem.posterUrl,
                      }
                    : null;
                  return (
                    <div
                      key={seriesItem.id}
                      className="rounded-xl bg-[#101015] border border-white/10 overflow-hidden flex flex-col"
                    >
                      <button
                        type="button"
                        data-tv-focusable="true"
                        disabled={!playableEpisode}
                        onClick={() => playableEpisode && onPlayMedia(playableEpisode)}
                        className="relative aspect-[3/4] bg-[#16161F] text-start disabled:opacity-70"
                      >
                        {seriesItem.posterUrl ? (
                          <img
                            src={seriesItem.posterUrl}
                            alt={seriesItem.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full p-4 flex items-end bg-gradient-to-br from-[#1B1B24] to-[#08080B]">
                            <span className="font-display text-lg text-[#F5EFE0]">{seriesItem.title}</span>
                          </div>
                        )}
                        <span className="absolute bottom-2 start-2 rounded-md bg-black/75 px-2 py-1 text-[10px] text-white">
                          {seriesItem.episodes.length} {isAr ? 'حلقة' : 'episodes'}
                        </span>
                      </button>
                      <div className="p-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#F5EFE0] truncate">{seriesItem.title}</span>
                        <button
                          type="button"
                          aria-label={isAr ? 'إزالة من المفضلة' : 'Remove from favorites'}
                          onClick={() => onToggleFavorite(seriesItem.id)}
                          className="text-[#8C8577] hover:text-red-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {favMovies.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#ECD279]">
                <Film className="w-4 h-4" />
                <span>{isAr ? 'الأفلام المفضلة' : 'Favorite Movies'}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {favMovies.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#101015] border border-white/10 overflow-hidden flex flex-col"
                  >
                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => onPlayMedia(m)}
                      className="relative aspect-[3/4] bg-[#16161F] text-start"
                    >
                      {m.posterUrl ? (
                        <img
                          src={m.posterUrl}
                          alt={m.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full p-4 flex items-end bg-gradient-to-br from-[#1B1B24] to-[#08080B]">
                          <span className="font-display text-lg text-[#F5EFE0]">{m.title}</span>
                        </div>
                      )}
                    </button>
                    <div className="p-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#F5EFE0] truncate">{m.title}</span>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(m.id)}
                        className="text-[#8C8577] hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
          {favSeries.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#ECD279]">
                <Film className="w-4 h-4" />
                <span>{isAr ? 'المسلسلات المفضلة' : 'Favorite Series'}</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {favSeries.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-xl bg-[#101015] border border-white/10 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-[#D4AF37]">
                        {s.category} · {s.episodes.length} {isAr ? 'حلقات' : 'episodes'}
                      </div>
                      <div className="text-sm font-semibold text-[#F5EFE0] truncate">{s.title}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {s.episodes[0] && (
                        <button
                          type="button"
                          data-tv-focusable="true"
                          onClick={() =>
                            onPlayMedia({
                              id: s.episodes[0].id,
                              title: `${s.title} — ${s.episodes[0].title}`,
                              streamUrl: s.episodes[0].streamUrl,
                              category: s.category,
                              kind: 'episode',
                              posterUrl: s.posterUrl,
                            })
                          }
                          className="min-h-[38px] px-3 rounded-lg bg-[#D4AF37] text-[#070709] text-xs font-semibold flex items-center gap-1"
                        >
                          <Play className="w-3.5 h-3.5 fill-[#070709]" />
                          <span>{isAr ? 'تشغيل' : 'Watch'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(s.id)}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
