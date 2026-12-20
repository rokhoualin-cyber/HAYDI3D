import React, {useEffect, useMemo, useState} from 'react';
import {Film, Heart, Layers, Play, Search, X} from 'lucide-react';
import {AppLanguage, MovieItem, PlayableMedia, SeriesItem} from '../types/iptv';

interface CinemaViewProps {
  language?: AppLanguage;
  movies: MovieItem[];
  series: SeriesItem[];
  favoriteIds: string[];
  initialSection?: 'movies' | 'series';
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
  onLoadSeriesEpisodes?: (item: SeriesItem) => Promise<import('../types/iptv').SeriesEpisode[]>;
}

interface GenreChip {
  id: string;
  labelAr: string;
  labelEn: string;
  keywords: string[];
}

const SMART_GENRES: GenreChip[] = [
  {id: 'all', labelAr: 'الكل', labelEn: 'All', keywords: []},
  {id: 'favorites', labelAr: 'المفضلة', labelEn: 'Favorites', keywords: []},
  {id: 'new', labelAr: 'الإصدارات الجديدة', labelEn: 'New Releases', keywords: []},
  {id: 'top', labelAr: 'الأكثر مشاهدة', labelEn: 'Most Watched', keywords: []},
  {id: 'arabic', labelAr: 'الأفلام العربية', labelEn: 'Arabic', keywords: ['arab', 'عرب', 'egypt', 'مصر']},
  {id: 'maghreb', labelAr: 'جزائرية ومغاربية', labelEn: 'Algerian & Maghreb', keywords: ['alger', 'dz', 'maghreb', 'moroc', 'tunis', 'جزائر', 'مغرب', 'تونس']},
  {id: 'foreign', labelAr: 'أجنبية وعالمية', labelEn: 'Foreign', keywords: ['english', 'french', 'foreign', 'open', 'blender']},
  {id: 'indian', labelAr: 'هندية', labelEn: 'Indian', keywords: ['india', 'bollywood', 'hindi', 'هند']},
  {id: 'animation', labelAr: 'رسوم متحركة', labelEn: 'Animation', keywords: ['animat', 'cartoon', 'blender', 'رسوم', 'كرتون']},
  {id: 'anime', labelAr: 'أنمي', labelEn: 'Anime', keywords: ['anime', 'manga', 'أنمي', 'انمي']},
  {id: 'documentary', labelAr: 'وثائقيات', labelEn: 'Documentary', keywords: ['doc', 'travel', 'alpine', 'nature', 'وثائق']},
  {id: 'comedy', labelAr: 'كوميديا', labelEn: 'Comedy', keywords: ['comedy', 'funny', 'كوميد']},
  {id: 'action', labelAr: 'أكشن ومغامرات', labelEn: 'Action & Adventure', keywords: ['action', 'advent', 'kinetic', 'sport', 'أكشن', 'مغامر']},
  {id: 'drama', labelAr: 'دراما', labelEn: 'Drama', keywords: ['drama', 'surreal', 'درام']},
  {id: 'scifi', labelAr: 'خيال علمي', labelEn: 'Sci-Fi', keywords: ['sci-fi', 'fantasy', 'neo', 'future', 'خيال']},
  {id: 'family', labelAr: 'العائلات والأطفال', labelEn: 'Family & Kids', keywords: ['family', 'kids', 'bunny', 'أطفال', 'عائل']},
];

function matchesChip(haystack: string, year: number, rating: number, chip: GenreChip): boolean {
  if (chip.id === 'all') return true;
  if (chip.id === 'new') return year >= 2015;
  if (chip.id === 'top') return rating >= 7.9;
  const lower = haystack.toLowerCase();
  return chip.keywords.some((kw) => lower.includes(kw));
}

export const CinemaView: React.FC<CinemaViewProps> = ({
  language = 'ar',
  movies,
  series,
  favoriteIds,
  initialSection = 'movies',
  onPlayMedia,
  onToggleFavorite,
  onLoadSeriesEpisodes,
}) => {
  const isAr = language === 'ar';
  const [section, setSection] = useState<'movies' | 'series'>(initialSection);
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [activeSeries, setActiveSeries] = useState<SeriesItem | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);
  const [seriesLoadingId, setSeriesLoadingId] = useState<string | null>(null);
  const [seriesLoadError, setSeriesLoadError] = useState<string | null>(null);

  useEffect(() => {
    setSection(initialSection);
    setSelectedGenre('all');
  }, [initialSection]);

  const activeChip = useMemo(
    () => SMART_GENRES.find((g) => g.id === selectedGenre) || SMART_GENRES[0],
    [selectedGenre]
  );

  // Include dynamic categories from user-imported playlists as extra chips
  const dynamicCategories = useMemo(() => {
    const list = section === 'movies' ? movies : series;
    const set = new Set<string>();
    list.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set);
  }, [section, movies, series]);

  const filteredMovies = useMemo(() => {
    return movies.filter((m) => {
      if (selectedGenre === 'favorites' && !favoriteIds.includes(m.id)) return false;
      if (selectedGenre.startsWith('cat:')) {
        if (m.category !== selectedGenre.slice(4)) return false;
      } else if (selectedGenre !== 'favorites') {
        const hay = `${m.title} ${m.category} ${m.subtitle || ''} ${m.director} ${m.description || ''}`;
        if (!matchesChip(hay, m.year, Number(m.rating || 0), activeChip)) return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          m.title.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.director.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [movies, favoriteIds, selectedGenre, activeChip, query]);

  const filteredSeries = useMemo(() => {
    return series.filter((s) => {
      if (selectedGenre === 'favorites' && !favoriteIds.includes(s.id)) return false;
      if (selectedGenre.startsWith('cat:')) {
        if (s.category !== selectedGenre.slice(4)) return false;
      } else if (selectedGenre !== 'favorites') {
        const hay = `${s.title} ${s.category} ${s.creator} ${s.description || ''}`;
        if (!matchesChip(hay, s.year, 8.0, activeChip)) return false;
      }
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          s.title.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q) ||
          s.creator.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [series, favoriteIds, selectedGenre, activeChip, query]);

  const openSeriesDetail = async (item: SeriesItem) => {
    setActiveSeries(item);
    setSeriesLoadError(null);
    const firstSeason = item.episodes[0]?.season || 1;
    setSelectedSeason(firstSeason);
    if (item.episodes.length > 0 || !onLoadSeriesEpisodes) return;
    setSeriesLoadingId(item.id);
    try {
      const episodes = await onLoadSeriesEpisodes(item);
      if (episodes.length === 0) {
        setSeriesLoadError(isAr ? 'لم يرجع السيرفر أي حلقات لهذا المسلسل.' : 'The provider returned no episodes for this series.');
        return;
      }
      setActiveSeries({...item, episodes});
      setSelectedSeason(episodes[0]?.season || 1);
    } catch (error) {
      setSeriesLoadError(error instanceof Error ? error.message : (isAr ? 'تعذر تحميل الحلقات.' : 'Unable to load series episodes.'));
    } finally {
      setSeriesLoadingId(null);
    }
  };

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
            <Film className="w-4 h-4" />
            <span>HAYDI3D CINEMA</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'الأفلام والمسلسلات' : 'Movies & Series'}
          </h1>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#111116] border border-white/10">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setSection('movies');
                setSelectedGenre('all');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                section === 'movies'
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'text-[#A39C8E] hover:text-[#F5EFE0]'
              }`}
            >
              {isAr ? `الأفلام (${movies.length})` : `Movies (${movies.length})`}
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setSection('series');
                setSelectedGenre('all');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                section === 'series'
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'text-[#A39C8E] hover:text-[#F5EFE0]'
              }`}
            >
              {isAr ? `المسلسلات (${series.length})` : `Series (${series.length})`}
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
              isAr
                ? `ابحث في ${section === 'movies' ? 'الأفلام' : 'المسلسلات'}...`
                : `Search ${section}...`
            }
            aria-label="Search movies and series"
            className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-[#111116] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0] placeholder:text-[#7B756A]"
          />
        </div>
      </div>

      {/* Smart Genre & Region Filter Row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {SMART_GENRES.map((genre) => {
          const active = selectedGenre === genre.id;
          return (
            <button
              key={genre.id}
              type="button"
              data-tv-focusable="true"
              onClick={() => setSelectedGenre(genre.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#D4AF37]/20 border border-[#D4AF37] text-[#ECD279]'
                  : 'bg-[#111116] border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/40'
              }`}
            >
              {isAr ? genre.labelAr : genre.labelEn}
            </button>
          );
        })}
        {dynamicCategories.map((cat) => {
          const key = `cat:${cat}`;
          const active = selectedGenre === key;
          return (
            <button
              key={key}
              type="button"
              data-tv-focusable="true"
              onClick={() => setSelectedGenre(key)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'bg-[#16161F] border border-white/10 text-[#D6CFC2] hover:border-[#D4AF37]/50'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Movies Grid */}
      {section === 'movies' &&
        (filteredMovies.length === 0 ? (
          <div className="rounded-2xl bg-[#101015] border border-white/10 p-10 text-center space-y-2">
            <Film className="w-8 h-8 text-[#D4AF37]/60 mx-auto" />
            <p className="text-sm text-[#E5DEC9]">
              {isAr
                ? 'لا توجد أفلام متاحة حالياً ضمن هذا التصنيف — أضف قائمة اشتراكك المرخصة أو غيّر التصنيف.'
                : 'No movies match this genre yet — add your authorized playlist or pick another filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMovies.map((movie) => {
              const fav = favoriteIds.includes(movie.id);
              return (
                <div
                  key={movie.id}
                  className="group rounded-2xl bg-[#101015] border border-white/10 hover:border-[#D4AF37]/60 overflow-hidden flex flex-col transition-all"
                >
                  <div className="relative aspect-[16/10] bg-[#14141C] overflow-hidden">
                    {movie.posterUrl ? (
                      <img
                        src={movie.posterUrl}
                        alt={movie.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full p-6 flex flex-col justify-between bg-gradient-to-br from-[#1B1B24] via-[#111117] to-[#08080B]">
                        <Film className="w-7 h-7 text-[#D4AF37]" />
                        <div className="font-display text-2xl font-semibold text-[#F5EFE0]">
                          {movie.title}
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#101015] via-black/25 to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs text-[#ECD279]">
                      <span>
                        {movie.year} · {movie.duration} · {movie.resolution || 'HD'}
                      </span>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">
                          {movie.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(movie.id)}
                          aria-label={`Favorite ${movie.title}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-[#D4AF37]"
                        >
                          <Heart className={`w-4 h-4 ${fav ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                        </button>
                      </div>
                      <div className="text-xs text-[#9B9588]">
                        {movie.category} · {movie.director}
                      </div>
                      <p className="text-xs text-[#B5AEA0] leading-relaxed line-clamp-2 pt-1">
                        {movie.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => onPlayMedia(movie)}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#ECD279] text-[#070709] text-sm font-semibold flex items-center justify-center gap-2 hover:brightness-105 transition-all"
                    >
                      <Play className="w-4 h-4 fill-[#070709]" />
                      <span>{isAr ? 'تشغيل الفيلم' : 'Play Feature'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* Series Grid */}
      {section === 'series' &&
        (filteredSeries.length === 0 ? (
          <div className="rounded-2xl bg-[#101015] border border-white/10 p-10 text-center space-y-2">
            <Layers className="w-8 h-8 text-[#D4AF37]/60 mx-auto" />
            <p className="text-sm text-[#E5DEC9]">
              {isAr
                ? 'لا توجد مسلسلات مطابقة حالياً ضمن هذا التصنيف.'
                : 'No series match this filter yet.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredSeries.map((item) => {
              const fav = favoriteIds.includes(item.id);
              const seasonsCount = new Set(item.episodes.map((e) => e.season)).size;
              return (
                <div
                  key={item.id}
                  className="group rounded-2xl bg-[#101015] border border-white/10 hover:border-[#D4AF37]/60 overflow-hidden flex flex-col sm:flex-row transition-all"
                >
                  <div className="sm:w-48 aspect-[3/4] sm:aspect-auto bg-[#14141C] shrink-0 overflow-hidden">
                    {item.posterUrl ? (
                      <img
                        src={item.posterUrl}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full p-5 flex flex-col justify-between bg-gradient-to-br from-[#1B1B24] to-[#08080B]">
                        <Layers className="w-6 h-6 text-[#D4AF37]" />
                        <span className="font-display text-xl text-[#F5EFE0]">{item.title}</span>
                      </div>
                    )}
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">
                          {item.title}
                        </h2>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(item.id)}
                          aria-label={`Favorite ${item.title}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-[#D4AF37]"
                        >
                          <Heart className={`w-4 h-4 ${fav ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                        </button>
                      </div>
                      <div className="text-xs text-[#D4AF37]">
                        {item.year} · {seasonsCount}{' '}
                        {isAr ? (seasonsCount === 1 ? 'موسم' : 'مواسم') : seasonsCount === 1 ? 'Season' : 'Seasons'}{' '}
                        · {item.episodes.length} {isAr ? 'حلقات' : 'Episodes'} · {item.resolution}
                      </div>
                      <p className="text-xs text-[#B5AEA0] leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => openSeriesDetail(item)}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#181820] hover:bg-[#D4AF37] text-[#F5EFE0] hover:text-[#070709] border border-[#D4AF37]/30 text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Layers className="w-4 h-4" />
                      <span>{isAr ? 'استعراض الحلقات' : 'Browse Episodes'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ))}

      {/* Series Episodes Modal */}
      {activeSeries && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-2xl max-h-[85vh] rounded-2xl bg-[#101015] border border-[#D4AF37]/35 flex flex-col overflow-hidden">
            <div className="p-6 border-b border-white/10 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#D4AF37]">
                  {activeSeries.category} · {activeSeries.creator} · {activeSeries.licenseNote}
                </div>
                <h2 className="font-display text-3xl font-semibold text-[#F5EFE0] mt-1">
                  {activeSeries.title}
                </h2>
              </div>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => setActiveSeries(null)}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#181820] text-[#C7C0B2] hover:text-white"
                aria-label="Close Series Details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-6 pt-4 flex items-center gap-2">
              {Array.from(new Set(activeSeries.episodes.map((e) => e.season))).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSelectedSeason(s)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium ${
                    selectedSeason === s
                      ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                      : 'bg-[#181820] text-[#A39C8E] hover:text-white'
                  }`}
                >
                  {isAr ? `الموسم ${s}` : `Season ${s}`}
                </button>
              ))}
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              {seriesLoadingId === activeSeries.id && (
                <p className="text-sm text-[#D4AF37]">{isAr ? 'جارٍ تحميل مواسم وحلقات المسلسل…' : 'Loading seasons and episodes…'}</p>
              )}
              {seriesLoadError && (
                <p role="alert" className="text-sm text-red-300">{seriesLoadError}</p>
              )}
              {activeSeries.episodes.length === 0 && seriesLoadingId !== activeSeries.id && !seriesLoadError && (
                <p className="text-sm text-[#B5AEA0]">{isAr ? 'لا توجد حلقات محمّلة بعد.' : 'No episodes are loaded yet.'}</p>
              )}
              {activeSeries.episodes
                .filter((ep) => ep.season === selectedSeason)
                .map((ep) => (
                  <div
                    key={ep.id}
                    className="rounded-xl bg-[#16161E] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs text-[#D4AF37] font-mono-tabular">
                        S{String(ep.season).padStart(2, '0')}E
                        {String(ep.episodeNumber).padStart(2, '0')} · {ep.duration}
                      </div>
                      <h3 className="text-sm font-semibold text-[#F5EFE0]">{ep.title}</h3>
                      <p className="text-xs text-[#9B9588]">{ep.description}</p>
                    </div>

                    <button
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => {
                        setActiveSeries(null);
                        onPlayMedia({
                          id: ep.id,
                          title: `${activeSeries.title} — ${ep.title}`,
                          streamUrl: ep.streamUrl,
                          category: activeSeries.category,
                          kind: 'episode',
                          resolution: activeSeries.resolution,
                          licenseNote: activeSeries.licenseNote,
                          posterUrl: activeSeries.posterUrl,
                          description: ep.description,
                        });
                      }}
                      className="min-h-[42px] px-4 py-2 rounded-lg bg-[#D4AF37] text-[#070709] text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 hover:bg-[#ECD279]"
                    >
                      <Play className="w-3.5 h-3.5 fill-[#070709]" />
                      <span>{isAr ? 'تشغيل الحلقة' : 'Play Episode'}</span>
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
