import React, {useMemo, useState} from 'react';
import {CalendarClock, Play, Tv} from 'lucide-react';
import {AppLanguage, Channel, PlayableMedia} from '../types/iptv';

interface EpgGuideViewProps {
  language: AppLanguage;
  channels: Channel[];
  onPlayMedia: (media: PlayableMedia) => void;
}

export const EpgGuideView: React.FC<EpgGuideViewProps> = ({
  language,
  channels,
  onPlayMedia,
}) => {
  const isAr = language === 'ar';
  const currentHour = new Date().getHours();
  const [selectedCategory, setSelectedCategory] = useState('All');

  const categories = useMemo(() => {
    const s = new Set<string>();
    channels.forEach((c) => s.add(c.category));
    return ['All', ...Array.from(s)];
  }, [channels]);

  const filteredChannels = useMemo(() => {
    if (selectedCategory === 'All') return channels;
    return channels.filter((c) => c.category === selectedCategory);
  }, [channels, selectedCategory]);

  // Display a 6-hour rolling window centered near current hour
  const windowStart = Math.max(0, Math.min(18, currentHour - 1));
  const hours = Array.from({length: 6}, (_, i) => windowStart + i);

  return (
    <div className="space-y-6 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
            <CalendarClock className="w-4 h-4" />
            <span>
              {isAr ? `الوقت الحالي: ${String(currentHour).padStart(2, '0')}:00` : `Live Schedule · ${String(currentHour).padStart(2, '0')}:00`}
            </span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'دليل البرامج التلفزيونية (EPG)' : 'TV Guide (EPG)'}
          </h1>
          <p className="text-sm text-[#9B9588]">
            {isAr
              ? 'استعرض ما يعرض الآن وما يلي على جميع القنوات واضغط مباشرة للتشغيل.'
              : 'Browse what is airing now and next across every channel, with instant tuning.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            data-tv-focusable="true"
            onClick={() => setSelectedCategory(cat)}
            className={`min-h-[38px] px-4 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat
                ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                : 'bg-[#111116] border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* EPG Timeline Table */}
      <div className="rounded-2xl bg-[#101015] border border-white/10 overflow-x-auto">
        <div className="min-w-[820px]">
          {/* Time Header */}
          <div className="grid grid-cols-[220px_repeat(6,1fr)] border-b border-white/10 bg-[#0C0C11]">
            <div className="px-4 py-3 text-xs font-semibold text-[#D4AF37] flex items-center gap-2">
              <Tv className="w-3.5 h-3.5" />
              <span>{isAr ? 'القناة' : 'Channel'}</span>
            </div>
            {hours.map((h) => {
              const isNow = h === currentHour;
              return (
                <div
                  key={h}
                  className={`px-3 py-3 text-xs font-mono-tabular border-s border-white/5 ${
                    isNow ? 'text-[#ECD279] bg-[#D4AF37]/10 font-semibold' : 'text-[#8C8577]'
                  }`}
                >
                  {String(h).padStart(2, '0')}:00 {isNow ? (isAr ? '· الآن' : '· NOW') : ''}
                </div>
              );
            })}
          </div>

          {/* Channel Rows */}
          <div className="divide-y divide-white/5">
            {filteredChannels.map((ch) => {
              const schedule = ch.epgSchedule || [
                {
                  id: `${ch.id}-now`,
                  title: ch.programNow,
                  startHour: windowStart,
                  durationHours: 3,
                  category: ch.category,
                  description: ch.description || '',
                },
                {
                  id: `${ch.id}-next`,
                  title: ch.programNext,
                  startHour: windowStart + 3,
                  durationHours: 3,
                  category: ch.category,
                  description: ch.description || '',
                },
              ];

              const visibleSlots = schedule.filter(
                (slot) =>
                  slot.startHour + slot.durationHours > windowStart &&
                  slot.startHour < windowStart + 6
              );

              return (
                <div
                  key={ch.id}
                  className="grid grid-cols-[220px_1fr] hover:bg-white/[0.02] transition-colors"
                >
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onPlayMedia(ch)}
                    className="px-4 py-4 text-start flex items-center gap-3 border-e border-white/10 group"
                  >
                    <span className="font-mono-tabular text-xs font-semibold text-[#D4AF37] w-7 shrink-0">
                      {String(ch.channelNumber).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#F5EFE0] truncate group-hover:text-[#ECD279]">
                        {ch.title}
                      </div>
                      <div className="text-[11px] text-[#8C8577] truncate">
                        {ch.resolution || 'HD'}
                      </div>
                    </div>
                  </button>

                  <div className="relative flex items-stretch min-h-[76px] p-1.5 gap-1.5">
                    {visibleSlots.map((slot) => {
                      const clampedStart = Math.max(windowStart, slot.startHour);
                      const clampedEnd = Math.min(windowStart + 6, slot.startHour + slot.durationHours);
                      const span = Math.max(0.6, clampedEnd - clampedStart);
                      const isLiveSlot =
                        currentHour >= slot.startHour &&
                        currentHour < slot.startHour + slot.durationHours;

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          data-tv-focusable="true"
                          onClick={() => onPlayMedia(ch)}
                          style={{flexGrow: span, flexBasis: 0}}
                          className={`rounded-xl px-3.5 py-2.5 text-start border transition-all flex flex-col justify-between min-w-0 ${
                            isLiveSlot
                              ? 'bg-[#D4AF37]/15 border-[#D4AF37]/55 hover:border-[#ECD279]'
                              : 'bg-[#15151D] border-white/5 hover:border-[#D4AF37]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#F5EFE0] truncate">
                              {slot.title}
                            </span>
                            {isLiveSlot && <Play className="w-3 h-3 text-[#ECD279] shrink-0 fill-[#ECD279]" />}
                          </div>
                          <div className="text-[11px] text-[#9B9588] truncate">
                            {String(Math.floor(slot.startHour)).padStart(2, '0')}:00
                            {' — '}
                            {String(Math.min(24, Math.ceil(slot.startHour + slot.durationHours))).padStart(2, '0')}:00
                            {isLiveSlot ? (isAr ? ' · يبث الآن' : ' · Live') : ''}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
