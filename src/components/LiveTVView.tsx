import React, {useMemo, useState} from 'react';
import {Heart, Play, Search, Tv} from 'lucide-react';
import {Channel, PlayableMedia} from '../types/iptv';

interface LiveTVViewProps {
  channels: Channel[];
  favoriteIds: string[];
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
}

export const LiveTVView: React.FC<LiveTVViewProps> = ({
  channels,
  favoriteIds,
  onPlayMedia,
  onToggleFavorite,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [query, setQuery] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    channels.forEach((c) => set.add(c.category));
    return ['All', 'Favorites', ...Array.from(set)];
  }, [channels]);

  const visibleChannels = useMemo(() => {
    return channels.filter((ch) => {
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
          ch.programNow.toLowerCase().includes(q) ||
          String(ch.channelNumber).includes(q)
        );
      }
      return true;
    });
  }, [channels, favoriteIds, selectedCategory, query]);

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            Live Television
          </h1>
          <p className="text-sm text-[#9B9588]">
            {channels.length} authorized channels · Press Page Up/Down or arrow keys for remote zapping
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#D4AF37] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter channels or programs..."
            aria-label="Filter live channels"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#111116] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0] placeholder:text-[#7B756A]"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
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
              {cat}
            </button>
          );
        })}
      </div>

      {/* Channel Guide Grid */}
      {visibleChannels.length === 0 ? (
        <div className="rounded-2xl bg-[#101015] border border-white/10 p-10 text-center space-y-2">
          <Tv className="w-8 h-8 text-[#D4AF37]/60 mx-auto" />
          <p className="text-base text-[#F5EFE0] font-medium">No matching channels found</p>
          <p className="text-sm text-[#8C8577]">
            Try clearing your search filter or adding a custom authorized M3U playlist in Sources.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleChannels.map((ch) => {
            const isFav = favoriteIds.includes(ch.id);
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
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <span className="font-mono-tabular text-sm font-semibold text-[#D4AF37]">
                          {String(ch.channelNumber).padStart(2, '0')}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-xs text-[#8C8577]">
                        <span className="font-mono-tabular text-[#D4AF37]">
                          CH {String(ch.channelNumber).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{ch.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ch.resolution || 'HD'}</span>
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

                <div className="space-y-1 text-xs border-t border-white/5 pt-3">
                  <div className="text-[#E5DEC9] truncate">
                    <span className="text-[#8C8577] mr-1.5">Now:</span>
                    {ch.programNow}
                  </div>
                  <div className="text-[#8C8577] truncate">
                    <span className="mr-1.5">Next:</span>
                    {ch.programNext}
                  </div>
                </div>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayMedia(ch)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#181820] hover:bg-[#D4AF37] text-[#F5EFE0] hover:text-[#070709] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-4 h-4" />
                  <span>Watch Live</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
