import React, {useCallback, useEffect, useRef, useState} from 'react';
import Hls from 'hls.js';
import {
  AlertTriangle,
  ArrowLeft,
  Cast,
  ChevronDown,
  ChevronUp,
  Heart,
  List,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RefreshCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {Channel, PlayableMedia} from '../types/iptv';

interface VideoPlayerModalProps {
  media: PlayableMedia | null;
  channels: Channel[];
  isFavorite: boolean;
  lowLatencyHls: boolean;
  onToggleFavorite: (id: string) => void;
  onSelectMedia: (media: PlayableMedia) => void;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({
  media,
  channels,
  isFavorite,
  lowLatencyHls,
  onToggleFavorite,
  onSelectMedia,
  onClose,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showChannelDrawer, setShowChannelDrawer] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);
  const [isBuffering, setIsBuffering] = useState(true);
  const [qualityLevels, setQualityLevels] = useState<{index: number; label: string}[]>([]);
  const [activeQuality, setActiveQuality] = useState<number>(-1);
  const [activeUrl, setActiveUrl] = useState<string>('');
  const [aspectMode, setAspectMode] = useState<'contain' | 'cover' | 'fill'>('contain');
  const [castSupported, setCastSupported] = useState(false);

  const revealControls = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current);
    }
    hideTimerRef.current = window.setTimeout(() => {
      if (!showChannelDrawer) {
        setShowControls(false);
      }
    }, 4000);
  }, [showChannelDrawer]);

  useEffect(() => {
    if (media) {
      setActiveUrl(media.streamUrl);
      setStreamError(null);
      setIsBuffering(true);
      revealControls();
    }
  }, [media, revealControls]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !media || !activeUrl) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    setQualityLevels([]);
    setActiveQuality(-1);
    setStreamError(null);
    setIsBuffering(true);

    const isHls =
      activeUrl.toLowerCase().includes('.m3u8') ||
      (media.kind === 'live' && !/\.(mp4|webm|mkv)(\?|$)/i.test(activeUrl));

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: lowLatencyHls,
        backBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.loadSource(activeUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        const levels = data.levels.map((lvl, idx) => ({
          index: idx,
          label: lvl.height ? `${lvl.height}p` : `Stream ${idx + 1}`,
        }));
        setQualityLevels(levels);
        video.play().catch(() => {
          setIsPlaying(false);
        });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          if (media.backupStreamUrl && activeUrl !== media.backupStreamUrl) {
            setActiveUrl(media.backupStreamUrl);
            setIsBuffering(true);
            return;
          }
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setStreamError(
              'Unable to reach this live broadcast from the browser (CORS or temporary broadcaster outage).'
            );
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            setStreamError('Playback interrupted on this stream format.');
          }
          setIsBuffering(false);
        }
      });
    } else {
      video.src = activeUrl;
      video.play().catch(() => {
        setIsPlaying(false);
      });
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [media, activeUrl, lowLatencyHls]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
    revealControls();
  }, [revealControls]);

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
    revealControls();
  };

  const handleVolumeChange = (val: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = val;
    video.muted = val === 0;
    setVolume(val);
    setIsMuted(val === 0);
  };

  const switchChannel = useCallback(
    (delta: number) => {
      if (!media || channels.length === 0) return;
      const idx = channels.findIndex((c) => c.id === media.id);
      const nextIdx =
        idx === -1 ? 0 : (idx + delta + channels.length) % channels.length;
      onSelectMedia(channels[nextIdx]);
    },
    [media, channels, onSelectMedia]
  );

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const handlePiP = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // Ignore if unsupported
    }
  };

  const handleQualitySelect = (levelIdx: number) => {
    setActiveQuality(levelIdx);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIdx;
    }
  };

  useEffect(() => {
    const v = videoRef.current as (HTMLVideoElement & {remote?: {prompt?: () => Promise<void>}}) | null;
    setCastSupported(Boolean(v?.remote?.prompt));
  }, [media]);

  const handleCast = async () => {
    const v = videoRef.current as (HTMLVideoElement & {remote?: {prompt?: () => Promise<void>}}) | null;
    if (!v?.remote?.prompt) return;
    try {
      await v.remote.prompt();
    } catch {
      // User dismissed or device unavailable
    }
  };

  const cycleAspectMode = () => {
    setAspectMode((prev) => (prev === 'contain' ? 'cover' : prev === 'cover' ? 'fill' : 'contain'));
  };

  useEffect(() => {
    if (!media) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showChannelDrawer) {
          setShowChannelDrawer(false);
        } else {
          onClose();
        }
      } else if (e.key === ' ' || e.key === 'MediaPlayPause') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'PageUp' || e.key === 'ChannelUp') {
        e.preventDefault();
        switchChannel(1);
      } else if (e.key === 'PageDown' || e.key === 'ChannelDown') {
        e.preventDefault();
        switchChannel(-1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [media, showChannelDrawer, onClose, togglePlay, switchChannel]);

  if (!media) return null;

  const formatTime = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={revealControls}
      onTouchStart={revealControls}
      className="fixed inset-0 z-50 bg-black flex flex-col justify-between select-none"
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        playsInline
        className={`w-full h-full bg-black ${
          aspectMode === 'cover'
            ? 'object-cover'
            : aspectMode === 'fill'
              ? 'object-fill'
              : 'object-contain'
        }`}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onError={() => {
          if (media.backupStreamUrl && activeUrl !== media.backupStreamUrl) {
            setActiveUrl(media.backupStreamUrl);
            setIsBuffering(true);
            return;
          }
          setIsBuffering(false);
          setStreamError('Unable to play stream URL directly in this browser.');
        }}
      />

      {/* Buffering Indicator */}
      {isBuffering && !streamError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex items-center gap-3 px-5 py-3 rounded-xl bg-[#070709]/85 border border-[#D4AF37]/30 backdrop-blur-md">
            <RefreshCw className="w-4 h-4 text-[#D4AF37] animate-spin" />
            <span className="text-sm text-[#F5EFE0] font-medium">Tuning stream</span>
          </div>
        </div>
      )}

      {/* Error Recovery Overlay */}
      {streamError && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#070709]/90 p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#111116] border border-[#D4AF37]/35 p-6 text-center space-y-4">
            <AlertTriangle className="w-9 h-9 text-[#D4AF37] mx-auto" />
            <h3 className="font-display text-2xl text-[#F5EFE0]">{media.title}</h3>
            <p className="text-sm text-[#A39C8E] leading-relaxed">{streamError}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {media.backupStreamUrl && activeUrl !== media.backupStreamUrl && (
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    setStreamError(null);
                    setActiveUrl(media.backupStreamUrl!);
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#D4AF37] text-[#070709] text-sm font-semibold hover:bg-[#ECD279] transition-colors"
                >
                  Use Backup Stream
                </button>
              )}
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => {
                  setStreamError(null);
                  setActiveUrl('');
                  window.setTimeout(() => setActiveUrl(media.streamUrl), 50);
                }}
                className="px-4 py-2.5 rounded-lg border border-[#D4AF37]/35 text-sm text-[#F5EFE0] hover:bg-[#1A1A22]"
              >
                Retry
              </button>
              <button
                type="button"
                data-tv-focusable="true"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-white/15 text-sm text-[#A39C8E] hover:text-white"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top OSD Bar */}
      <div
        className={`absolute top-0 left-0 right-0 z-30 flex items-center justify-between gap-4 px-5 md:px-8 py-4 bg-gradient-to-b from-black/90 via-black/55 to-transparent transition-opacity duration-200 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-4 min-w-0">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#111116]/85 border border-[#D4AF37]/30 text-[#F5EFE0] hover:border-[#D4AF37]"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-xl md:text-2xl font-semibold text-[#F5EFE0] truncate">
              {media.channelNumber ? (
                <span className="font-mono-tabular text-[#D4AF37] mr-2.5">
                  {String(media.channelNumber).padStart(2, '0')}
                </span>
              ) : null}
              {media.title}
            </h2>
            <p className="text-xs text-[#A39C8E] truncate">
              {media.category}
              {media.resolution ? ` · ${media.resolution}` : ''}
              {media.licenseNote ? ` · ${media.licenseNote}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => onToggleFavorite(media.id)}
            className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border transition-colors ${
              isFavorite
                ? 'bg-[#D4AF37]/20 border-[#D4AF37] text-[#ECD279]'
                : 'bg-[#111116]/80 border-white/15 text-[#F5EFE0] hover:border-[#D4AF37]/50'
            }`}
            aria-label="Toggle Favorite"
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#D4AF37]' : ''}`} />
          </button>

          {channels.length > 0 && (
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setShowChannelDrawer((prev) => !prev)}
              className="min-h-[44px] px-3.5 flex items-center gap-2 rounded-xl bg-[#111116]/85 border border-[#D4AF37]/30 text-xs font-medium text-[#F5EFE0] hover:border-[#D4AF37] whitespace-nowrap"
            >
              <List className="w-4 h-4 text-[#D4AF37]" />
              <span className="hidden sm:inline">Channels</span>
            </button>
          )}
        </div>
      </div>

      {/* Side Channel Zap Drawer */}
      {showChannelDrawer && (
        <aside className="absolute top-20 right-4 bottom-24 z-40 w-72 md:w-80 rounded-2xl bg-[#0D0D12]/95 border border-[#D4AF37]/30 backdrop-blur-xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-[#ECD279]">
              Quick Channel Zap
            </span>
            <button
              type="button"
              onClick={() => setShowChannelDrawer(false)}
              className="text-xs text-[#9B9588] hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-white/5">
            {channels.map((ch) => {
              const active = ch.id === media.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    onSelectMedia(ch);
                    setShowChannelDrawer(false);
                  }}
                  className={`w-full px-4 py-3 text-left flex items-center gap-3 transition-colors ${
                    active ? 'bg-[#D4AF37]/15 text-[#ECD279]' : 'hover:bg-white/5 text-[#F5EFE0]'
                  }`}
                >
                  <span className="font-mono-tabular text-xs text-[#D4AF37] w-7 shrink-0">
                    {String(ch.channelNumber).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{ch.title}</div>
                    <div className="text-[11px] text-[#8C8577] truncate">{ch.programNow}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Bottom OSD Controls */}
      <div
        className={`absolute bottom-0 left-0 right-0 z-30 px-5 md:px-8 pb-6 pt-12 bg-gradient-to-t from-black/95 via-black/70 to-transparent transition-opacity duration-200 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Seek bar for VOD/Episodes */}
        {media.kind !== 'live' && duration > 0 && (
          <div className="mb-4 flex items-center gap-3">
            <span className="font-mono-tabular text-xs text-[#A39C8E] w-11">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={duration}
              value={currentTime}
              onChange={(e) => {
                const next = Number(e.target.value);
                if (videoRef.current) {
                  videoRef.current.currentTime = next;
                }
                setCurrentTime(next);
              }}
              aria-label="Seek timeline"
              className="flex-1 accent-[#D4AF37] h-1.5 bg-white/20 rounded-full cursor-pointer"
            />
            <span className="font-mono-tabular text-xs text-[#A39C8E] w-11 text-right">
              {formatTime(duration)}
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={togglePlay}
              className="min-h-[44px] min-w-[44px] px-4 flex items-center justify-center gap-2 rounded-xl bg-[#D4AF37] text-[#070709] font-semibold text-sm hover:bg-[#ECD279] transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>

            {media.kind === 'live' && channels.length > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => switchChannel(-1)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#14141B] border border-white/15 text-[#F5EFE0] hover:border-[#D4AF37]/60"
                  aria-label="Previous Channel"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => switchChannel(1)}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#14141B] border border-white/15 text-[#F5EFE0] hover:border-[#D4AF37]/60"
                  aria-label="Next Channel"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="hidden sm:flex items-center gap-2 ml-2">
              <button
                type="button"
                onClick={toggleMute}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#F5EFE0] hover:bg-white/10"
                aria-label="Mute"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-[#D4AF37]" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                aria-label="Volume"
                className="w-20 accent-[#D4AF37] h-1 bg-white/20 rounded-full cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {qualityLevels.length > 0 && (
              <select
                value={activeQuality}
                onChange={(e) => handleQualitySelect(Number(e.target.value))}
                aria-label="Stream Quality"
                className="min-h-[40px] px-3 rounded-xl bg-[#14141B] border border-[#D4AF37]/30 text-xs text-[#F5EFE0]"
              >
                <option value={-1}>Auto Quality</option>
                {qualityLevels.map((lvl) => (
                  <option key={lvl.index} value={lvl.index}>
                    {lvl.label}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={cycleAspectMode}
              className="min-h-[40px] px-2.5 rounded-xl bg-[#14141B] border border-white/15 text-[11px] font-medium text-[#F5EFE0] hover:border-[#D4AF37]/60 whitespace-nowrap"
              title="Aspect Ratio"
            >
              {aspectMode === 'contain' ? 'Fit' : aspectMode === 'cover' ? 'Zoom' : 'Stretch'}
            </button>

            {castSupported && (
              <button
                type="button"
                onClick={handleCast}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#14141B] border border-white/15 text-[#F5EFE0] hover:border-[#D4AF37]/60"
                aria-label="Cast to TV"
                title="Cast / Remote Playback"
              >
                <Cast className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handlePiP}
              className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-[#14141B] border border-white/15 text-[#F5EFE0] hover:border-[#D4AF37]/60"
              aria-label="Picture in Picture"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              data-tv-focusable="true"
              onClick={handleFullscreen}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#14141B] border border-white/15 text-[#F5EFE0] hover:border-[#D4AF37]/60"
              aria-label="Toggle Fullscreen"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
