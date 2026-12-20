import React, {useEffect, useMemo, useState} from 'react';
import {Film, Heart, Layers, Play, Search, X} from 'lucide-react';
import {MovieItem, PlayableMedia, SeriesItem} from '../types/iptv';

interface CinemaViewProps {
  movies: MovieItem[];
  series: SeriesItem[];
  favoriteIds: string[];
  initialSection?: 'movies' | 'series';
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
}

export const CinemaView: React.FC<CinemaViewProps> = ({
  movies,
  series,
  favoriteIds,
  initialSection = 'movies',
  onPlayMedia,
  onToggleFavorite,
}) => {
  const [section, setSection] = useState<'movies' | 'series'>(initialSection);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [activeSeries, setActiveSeries] = useState<SeriesItem | null>(null);
  const [selectedSeason, setSelectedSeason] = useState<number>(1);

  useEffect(() => {
    setSection(initialSection);
    setSelectedCategory('All');
  }, [initialSection]);

  const categories = useMemo(() => {
    const list = section === 'movies' ? movies : series;
    const set = new Set<string>();
    list.forEach((item) => set.add(item.category));
    return ['All', 'Favorites', ...Array.from(set)];
  }, [section, movies, series]);

  const filteredMovies = useMemo(() => {
    return movies.filter((m) => {
      if (selectedCategory === 'Favorites' && !favoriteIds.includes(m.id)) return false;
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Favorites' &&
        m.category !== selectedCategory
      ) {
        return false;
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
  }, [movies, favoriteIds, selectedCategory, query]);

  const filteredSeries = useMemo(() => {
    return series.filter((s) => {
      if (selectedCategory === 'Favorites' && !favoriteIds.includes(s.id)) return false;
      if (
        selectedCategory !== 'All' &&
        selectedCategory !== 'Favorites' &&
        s.category !== selectedCategory
      ) {
        return false;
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
  }, [series, favoriteIds, selectedCategory, query]);

  const openSeriesDetail = (item: SeriesItem) => {
    setActiveSeries(item);
    const firstSeason = item.episodes[0]?.season || 1;
    setSelectedSeason(firstSeason);
  };

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-2">
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            Movies &amp; Series
          </h1>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#111116] border border-white/10">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setSection('movies');
                setSelectedCategory('All');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                section === 'movies'
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'text-[#A39C8E] hover:text-[#F5EFE0]'
              }`}
            >
              Movies ({movies.length})
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => {
                setSection('series');
                setSelectedCategory('All');
              }}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                section === 'series'
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'text-[#A39C8E] hover:text-[#F5EFE0]'
              }`}
            >
              Series ({series.length})
            </button>
          </div>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${section}...`}
            aria-label="Search movies and series"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#111116] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0] placeholder:text-[#7B756A]"
          />
        </div>
      </div>

      {/* Category Filter Row */}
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
                  ? 'bg-[#D4AF37]/20 border border-[#D4AF37] text-[#ECD279]'
                  : 'bg-[#111116] border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/40'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Movies Grid */}
      {section === 'movies' && (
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
                    <span>Play Feature</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Series Grid */}
      {section === 'series' && (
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
                      {item.year} · {seasonsCount} {seasonsCount === 1 ? 'Season' : 'Seasons'} ·{' '}
                      {item.episodes.length} Episodes · {item.resolution}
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
                    <span>Browse Episodes</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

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
                  Season {s}
                </button>
              ))}
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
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
                      <span>Play Episode</span>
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
