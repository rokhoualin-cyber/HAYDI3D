import React, {useEffect, useRef, useState} from 'react';
import Hls from 'hls.js';
import {LayoutGrid, Maximize2, Volume2, VolumeX} from 'lucide-react';
import {AppLanguage, Channel, PlayableMedia} from '../types/iptv';

interface MultiScreenViewProps {
  language: AppLanguage;
  channels: Channel[];
  onExpandMedia: (media: PlayableMedia) => void;
}

interface TilePlayerProps {
  channel: Channel | undefined;
  isAudioActive: boolean;
  onFocusAudio: () => void;
  onExpand: () => void;
  channels: Channel[];
  onPickChannel: (id: string) => void;
  isAr: boolean;
}

const MultiScreenTile: React.FC<TilePlayerProps> = ({
  channel,
  isAudioActive,
  onFocusAudio,
  onExpand,
  channels,
  onPickChannel,
  isAr,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !channel) return;
    setError(false);

    let hls: Hls | null = null;
    const isHls = channel.streamUrl.toLowerCase().includes('.m3u8');

    if (isHls && Hls.isSupported()) {
      hls = new Hls({enableWorker: true, lowLatencyMode: true});
      hls.loadSource(channel.streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        video.play().catch(() => {});
      });
      hls.on(Hls.Events.ERROR, (_e, data) => {
        if (data.fatal) setError(true);
      });
    } else {
      video.src = channel.streamUrl;
      video.play().catch(() => {});
    }

    return () => {
      hls?.destroy();
    };
  }, [channel]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = !isAudioActive;
    }
  }, [isAudioActive]);

  return (
    <div
      className={`relative aspect-video rounded-2xl overflow-hidden bg-[#0A0A0E] border transition-all ${
        isAudioActive ? 'border-[#D4AF37]' : 'border-white/15'
      }`}
    >
      {channel ? (
        <video
          ref={videoRef}
          playsInline
          autoPlay
          muted={!isAudioActive}
          onError={() => setError(true)}
          className="w-full h-full object-cover bg-black"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-xs text-[#8C8577]">
          {isAr ? 'اختر قناة' : 'Select a channel'}
        </div>
      )}

      {error && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center p-4 text-center text-xs text-[#D6CFC2]">
          {isAr ? 'تعذر عرض البث المباشر هنا. جرب قناة أخرى.' : 'Stream unavailable in split view. Try another channel.'}
        </div>
      )}

      {/* Top Overlay Selector */}
      <div className="absolute top-0 left-0 right-0 p-2.5 bg-gradient-to-b from-black/85 to-transparent flex items-center justify-between gap-2">
        <select
          value={channel?.id || ''}
          onChange={(e) => onPickChannel(e.target.value)}
          aria-label="Choose tile channel"
          className="max-w-[68%] px-2.5 py-1.5 rounded-lg bg-[#111116]/90 border border-[#D4AF37]/30 text-xs text-[#F5EFE0] truncate"
        >
          {channels.map((ch) => (
            <option key={ch.id} value={ch.id}>
              {String(ch.channelNumber).padStart(2, '0')} · {ch.title}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onFocusAudio}
            aria-label="Focus Audio"
            className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-colors ${
              isAudioActive
                ? 'bg-[#D4AF37] border-[#D4AF37] text-[#070709]'
                : 'bg-[#111116]/85 border-white/15 text-[#F5EFE0]'
            }`}
          >
            {isAudioActive ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>

          {channel && (
            <button
              type="button"
              onClick={onExpand}
              aria-label="Expand Fullscreen"
              className="w-8 h-8 rounded-lg bg-[#111116]/85 border border-white/15 text-[#F5EFE0] hover:border-[#D4AF37] flex items-center justify-center"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const MultiScreenView: React.FC<MultiScreenViewProps> = ({
  language,
  channels,
  onExpandMedia,
}) => {
  const isAr = language === 'ar';
  const [layout, setLayout] = useState<2 | 4>(4);
  const [audioSlot, setAudioSlot] = useState(0);
  const [slots, setSlots] = useState<string[]>(() =>
    [0, 1, 2, 3].map((i) => channels[i]?.id || channels[0]?.id || '')
  );

  const visibleCount = layout;

  return (
    <div className="space-y-6 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
            <LayoutGrid className="w-4 h-4" />
            <span>{isAr ? 'مشاهدة متزامنة' : 'Synchronized Mosaic'}</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'شاشات متعددة (Multi-Screen)' : 'Multi-Screen'}
          </h1>
          <p className="text-sm text-[#9B9588]">
            {isAr
              ? 'شاهد قناتين أو 4 قنوات مباشرة في وقت واحد وتحكم في الصوت لكل شاشة.'
              : 'Watch 2 or 4 live streams simultaneously with independent audio focus.'}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#111116] border border-white/10 self-start">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => setLayout(2)}
            className={`px-4 py-2 rounded-lg text-xs font-medium ${
              layout === 2 ? 'bg-[#D4AF37] text-[#070709] font-semibold' : 'text-[#A39C8E]'
            }`}
          >
            {isAr ? 'شاشتان (2)' : '2 Screens'}
          </button>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => setLayout(4)}
            className={`px-4 py-2 rounded-lg text-xs font-medium ${
              layout === 4 ? 'bg-[#D4AF37] text-[#070709] font-semibold' : 'text-[#A39C8E]'
            }`}
          >
            {isAr ? '4 شاشات (2×2)' : '4 Screens (2×2)'}
          </button>
        </div>
      </div>

      <div className={`grid gap-4 ${layout === 2 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 md:grid-cols-2'}`}>
        {Array.from({length: visibleCount}, (_, idx) => {
          const ch = channels.find((c) => c.id === slots[idx]) || channels[idx];
          return (
            <MultiScreenTile
              key={idx}
              channel={ch}
              isAudioActive={audioSlot === idx}
              onFocusAudio={() => setAudioSlot(idx)}
              onExpand={() => ch && onExpandMedia(ch)}
              channels={channels}
              onPickChannel={(newId) =>
                setSlots((prev) => prev.map((val, i) => (i === idx ? newId : val)))
              }
              isAr={isAr}
            />
          );
        })}
      </div>
    </div>
  );
};
