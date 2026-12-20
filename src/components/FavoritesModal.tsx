import React from 'react';
import {Heart, Play, Trash2, X} from 'lucide-react';
import {Channel, MovieItem, PlayableMedia} from '../types/iptv';

interface FavoritesModalProps {
  open: boolean;
  profileName: string;
  channels: Channel[];
  movies: MovieItem[];
  favoriteIds: string[];
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
}

export const FavoritesModal: React.FC<FavoritesModalProps> = ({
  open,
  profileName,
  channels,
  movies,
  favoriteIds,
  onPlayMedia,
  onToggleFavorite,
  onClose,
}) => {
  if (!open) return null;

  const favChannels = channels.filter((c) => favoriteIds.includes(c.id));
  const favMovies = movies.filter((m) => favoriteIds.includes(m.id));
  const total = favChannels.length + favMovies.length;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-2xl max-h-[82vh] rounded-2xl bg-[#101015] border border-[#D4AF37]/35 flex flex-col overflow-hidden">
        <div className="p-6 border-b border-white/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Heart className="w-5 h-5 text-[#D4AF37] fill-[#D4AF37]" />
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">
                {profileName} Favorites
              </h2>
              <p className="text-xs text-[#8C8577]">
                {total} saved {total === 1 ? 'title' : 'titles'}
              </p>
            </div>
          </div>

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[#181820] text-[#C7C0B2] hover:text-white"
            aria-label="Close Favorites"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          {total === 0 ? (
            <div className="text-center py-10 space-y-2">
              <p className="text-sm text-[#F5EFE0]">No favorites saved yet.</p>
              <p className="text-xs text-[#8C8577]">
                Tap the heart icon on any Live TV channel or film to pin it to this profile.
              </p>
            </div>
          ) : (
            <>
              {favChannels.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold tracking-wide text-[#D4AF37]">
                    Live Channels
                  </h3>
                  <div className="divide-y divide-white/5 rounded-xl bg-[#15151C] border border-white/10 overflow-hidden">
                    {favChannels.map((ch) => (
                      <div
                        key={ch.id}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#F5EFE0] truncate">
                            <span className="font-mono-tabular text-[#D4AF37] mr-2">
                              {String(ch.channelNumber).padStart(2, '0')}
                            </span>
                            {ch.title}
                          </div>
                          <div className="text-xs text-[#8C8577] truncate">{ch.programNow}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            data-tv-focusable="true"
                            onClick={() => {
                              onClose();
                              onPlayMedia(ch);
                            }}
                            className="min-h-[38px] px-3.5 rounded-lg bg-[#D4AF37] text-[#070709] text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-[#070709]" />
                            <span>Watch</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(ch.id)}
                            aria-label={`Remove ${ch.title}`}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-red-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {favMovies.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold tracking-wide text-[#D4AF37]">
                    Movies
                  </h3>
                  <div className="divide-y divide-white/5 rounded-xl bg-[#15151C] border border-white/10 overflow-hidden">
                    {favMovies.map((m) => (
                      <div
                        key={m.id}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#F5EFE0] truncate">
                            {m.title}
                          </div>
                          <div className="text-xs text-[#8C8577] truncate">
                            {m.year} · {m.category} · {m.duration}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            data-tv-focusable="true"
                            onClick={() => {
                              onClose();
                              onPlayMedia(m);
                            }}
                            className="min-h-[38px] px-3.5 rounded-lg bg-[#D4AF37] text-[#070709] text-xs font-semibold flex items-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-[#070709]" />
                            <span>Play</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(m.id)}
                            aria-label={`Remove ${m.title}`}
                            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#8C8577] hover:text-red-300"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
