import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  AiCuratorResult,
  AppSettings,
  Channel,
  MovieItem,
  NavTab,
  OfficialServiceLink,
  PlayableMedia,
  PlaylistSource,
  SeriesEpisode,
  SeriesItem,
  UserProfile,
} from './types/iptv';
import {
  BUILTIN_CHANNELS,
  BUILTIN_MOVIES,
  BUILTIN_SERIES,
  DEFAULT_PROFILES,
} from './data/legalCatalog';
import {getNavLabel} from './utils/i18n';
import {useRemoteNavigation} from './hooks/useRemoteNavigation';
import {useAutoUpdate} from './hooks/useAutoUpdate';
import {TopNav} from './components/TopNav';
import {DiscoverView} from './components/DiscoverView';
import {LiveTVView} from './components/LiveTVView';
import {CinemaView} from './components/CinemaView';
import {EpgGuideView} from './components/EpgGuideView';
import {MultiScreenView} from './components/MultiScreenView';
import {CatchUpView} from './components/CatchUpView';
import {AppsStoreView} from './components/AppsStoreView';
import {FavoritesView} from './components/FavoritesView';
import {AiAssistantView} from './components/AiAssistantView';
import {SourcesView} from './components/SourcesView';
import {SettingsProfilesView} from './components/SettingsProfilesView';
import {VideoPlayerModal} from './components/VideoPlayerModal';
import {FavoritesModal} from './components/FavoritesModal';
import {RemoteControlHud} from './components/RemoteControlHud';
import {CompanionConnectView} from './components/CompanionConnectView';
import {PlatformHubModal} from './components/PlatformHubModal';
import {AutoUpdateToast} from './components/AppInstallAndUpdate';
import {Dynamic3DBackground} from './components/Dynamic3DBackground';
import {ScreensaverOverlay} from './components/ScreensaverOverlay';
import {KidsView} from './components/KidsView';
import {SportsView} from './components/SportsView';
import {DocumentaryView} from './components/DocumentaryView';
import {IslamicView} from './components/IslamicView';
import {SplashIntro} from './components/SplashIntro';
import {ALL_60_BACKGROUNDS, SECTION_3D_BACKGROUNDS} from './data/backgrounds3d';
import {PlatformMapping, PlatformMappingsMap} from './utils/platformMatcher';
import {fetchIptvApi} from './utils/iptvApi';

const STORAGE_KEYS = {
  sources: 'haydi3d_sources_v2',
  customChannels: 'haydi3d_custom_channels_v2',
  customMovies: 'haydi3d_custom_movies_v2',
  customSeries: 'haydi3d_custom_series_v2',
  profiles: 'haydi3d_profiles_v2',
  activeProfileId: 'haydi3d_active_profile_v2',
  settings: 'haydi3d_settings_v2',
  platformMappings: 'haydi3d_platform_mappings_v1',
};

const DEFAULT_SETTINGS: AppSettings = {
  language: 'ar',
  autoAiEnabled: true,
  tvRemoteHud: false,
  overscanSafePadding: false,
  autoPlayNext: true,
  lowLatencyHls: true,
  lockedCategories: [],
  goldAccentLevel: 'champagne',
};

const BUILTIN_SOURCE: PlaylistSource = {
  id: 'builtin-legal',
  name: 'haydi 3d Authorized Vault',
  type: 'builtin',
  channelCount: BUILTIN_CHANNELS.length,
  vodCount: BUILTIN_MOVIES.length,
  seriesCount: BUILTIN_SERIES.length,
  addedAt: 'Preloaded',
  accountStatus: 'Open-Access Legal Streams',
  enabled: true,
};

const ALL_SECTION_TABS: NavTab[] = [
  'discover',
  'live',
  'movies',
  'series',
  'kids',
  'sports',
  'documentary',
  'islamic',
  'epg',
  'multiscreen',
  'catchup',
  'favorites',
  'apps',
  'ai',
  'sources',
  'settings',
];

const SCREENSAVER_IDLE_MS = 2 * 60 * 1000; // 2 minutes
const BG_ROTATE_MS = 60 * 1000; // 60 seconds

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [companionCode, setCompanionCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('connect');
    return param && /^[A-Z0-9]{6}$/i.test(param) ? param.toUpperCase() : null;
  });

  const autoUpdate = useAutoUpdate();
  const [activeTab, setActiveTab] = useState<NavTab>('discover');
  const [sourcesTab, setSourcesTab] = useState<'manage' | 'm3u' | 'xtream' | 'stalker' | 'qr'>('manage');
  const [searchQuery, setSearchQuery] = useState('');

  const [sources, setSources] = useState<PlaylistSource[]>(() => {
    const saved = loadJson<PlaylistSource[]>(STORAGE_KEYS.sources, []);
    const withoutBuiltin = saved.filter((s) => s.id !== 'builtin-legal');
    return [BUILTIN_SOURCE, ...withoutBuiltin];
  });

  const [customChannels, setCustomChannels] = useState<Channel[]>(() =>
    loadJson<Channel[]>(STORAGE_KEYS.customChannels, [])
  );
  const [customMovies, setCustomMovies] = useState<MovieItem[]>(() =>
    loadJson<MovieItem[]>(STORAGE_KEYS.customMovies, [])
  );
  const [customSeries, setCustomSeries] = useState<SeriesItem[]>(() =>
    loadJson<SeriesItem[]>(STORAGE_KEYS.customSeries, [])
  );

  const [profiles, setProfiles] = useState<UserProfile[]>(() =>
    loadJson<UserProfile[]>(STORAGE_KEYS.profiles, DEFAULT_PROFILES)
  );
  const [activeProfileId, setActiveProfileId] = useState<string>(() =>
    localStorage.getItem(STORAGE_KEYS.activeProfileId) || DEFAULT_PROFILES[0].id
  );
  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [xtreamCredentials, setXtreamCredentials] = useState<Record<string, {serverUrl: string; username: string; password: string}>>({});
  const [playingMedia, setPlayingMedia] = useState<PlayableMedia | null>(null);
  const [activePlatform, setActivePlatform] = useState<OfficialServiceLink | null>(null);
  const [platformMappings, setPlatformMappings] = useState<PlatformMappingsMap>(() =>
    loadJson<PlatformMappingsMap>(STORAGE_KEYS.platformMappings, {})
  );
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [channelDigits, setChannelDigits] = useState<string>('');
  const digitTimerRef = useRef<number | null>(null);

  // Automatic AI Curator State
  const [curator, setCurator] = useState<AiCuratorResult | null>(null);
  const [curatorLoading, setCuratorLoading] = useState(false);
  const [curatorError, setCuratorError] = useState<string | null>(null);
  const lastCuratorKeyRef = useRef<string>('');

  // 60 rotating global 3D backgrounds (every 60s) + 5 animated 3D backgrounds per section
  const [globalBgIndex, setGlobalBgIndex] = useState(0);
  const [sectionBgStep, setSectionBgStep] = useState(0);
  const [bgMode, setBgMode] = useState<'global60' | 'section5'>('global60');
  const [screensaverActive, setScreensaverActive] = useState(false);
  const [showSplashIntro, setShowSplashIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    const param = new URLSearchParams(window.location.search).get('connect');
    return !param;
  });

  // Rotate backgrounds every 60 seconds automatically
  useEffect(() => {
    const timer = window.setInterval(() => {
      setGlobalBgIndex((prev) => (prev + 1) % ALL_60_BACKGROUNDS.length);
      setSectionBgStep((prev) => (prev + 1) % 5);
    }, BG_ROTATE_MS);
    return () => window.clearInterval(timer);
  }, []);

  // Automatically enter screensaver after 2 minutes of inactivity (never interrupts video playback or splash intro)
  useEffect(() => {
    if (companionCode || playingMedia || showSplashIntro) {
      return;
    }

    let idleTimer: number | null = null;
    const resetIdleTimer = () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(() => {
        setScreensaverActive(true);
      }, SCREENSAVER_IDLE_MS);
    };

    const events: (keyof WindowEventMap)[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
      'wheel',
      'scroll',
    ];
    events.forEach((evt) => window.addEventListener(evt, resetIdleTimer, {passive: true}));
    resetIdleTimer();

    return () => {
      if (idleTimer !== null) window.clearTimeout(idleTimer);
      events.forEach((evt) => window.removeEventListener(evt, resetIdleTimer));
    };
  }, [companionCode, playingMedia, showSplashIntro]);

  const activeSectionBackgrounds = SECTION_3D_BACKGROUNDS[activeTab] || SECTION_3D_BACKGROUNDS.discover;
  const currentBackground =
    bgMode === 'section5'
      ? activeSectionBackgrounds[sectionBgStep % activeSectionBackgrounds.length]
      : ALL_60_BACKGROUNDS[globalBgIndex % ALL_60_BACKGROUNDS.length];

  // Sync HTML dir & lang automatically
  useEffect(() => {
    document.documentElement.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = settings.language;
  }, [settings.language]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.sources, JSON.stringify(sources));
  }, [sources]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customChannels, JSON.stringify(customChannels));
  }, [customChannels]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customMovies, JSON.stringify(customMovies));
  }, [customMovies]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customSeries, JSON.stringify(customSeries));
  }, [customSeries]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(profiles));
  }, [profiles]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.activeProfileId, activeProfileId);
  }, [activeProfileId]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.platformMappings, JSON.stringify(platformMappings));
  }, [platformMappings]);

  const handleUpdatePlatformMapping = useCallback(
    (platformId: string, next: PlatformMapping) => {
      setPlatformMappings((prev) => ({...prev, [platformId]: next}));
    },
    []
  );

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) || profiles[0],
    [profiles, activeProfileId]
  );

  const enabledSourceIds = useMemo(() => {
    const s = new Set<string>();
    sources.forEach((src) => {
      if (src.enabled !== false) s.add(src.id);
    });
    return s;
  }, [sources]);

  const allChannels = useMemo(
    () =>
      [...BUILTIN_CHANNELS, ...customChannels].filter((c) => enabledSourceIds.has(c.sourceId)),
    [customChannels, enabledSourceIds]
  );

  const allMovies = useMemo(() => {
    const combined = [...BUILTIN_MOVIES, ...customMovies].filter((m) =>
      enabledSourceIds.has(m.sourceId)
    );
    if (activeProfile.kidsRestricted) {
      return combined.filter(
        (m) =>
          m.category === 'Family' || m.category === 'Animation' || m.id === 'mov-big-buck-bunny'
      );
    }
    return combined;
  }, [customMovies, activeProfile.kidsRestricted, enabledSourceIds]);

  const allSeries = useMemo<SeriesItem[]>(
    () => [...BUILTIN_SERIES, ...customSeries].filter((s) => enabledSourceIds.has(s.sourceId)),
    [customSeries, enabledSourceIds]
  );

  // Automatic Gemini AI curation trigger
  const runAutoCurator = useCallback(
    async (force = false) => {
      if (!settings.autoAiEnabled && !force) return;
      const key = `${settings.language}-${activeProfile.id}-${sources.length}-${allChannels.length}`;
      if (!force && lastCuratorKeyRef.current === key) return;
      lastCuratorKeyRef.current = key;

      setCuratorLoading(true);
      setCuratorError(null);
      try {
        const hour = new Date().getHours();
        const timeOfDay =
          hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : hour < 21 ? 'evening' : 'late night';
        const catalogSample = [...allChannels.slice(0, 12), ...allMovies.slice(0, 12)].map((item) => ({
          id: item.id,
          title: item.title,
          category: item.category,
          kind: item.kind,
        }));

        const res = await fetch('/api/ai/curate', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            language: settings.language,
            profileName: activeProfile.name,
            profileRole: activeProfile.role,
            timeOfDay,
            favorites: activeProfile.favoriteIds,
            subscriptions: sources.map((s) => ({
              name: s.name,
              type: s.type,
              status: s.accountStatus,
              expiresAt: s.expiresAt,
              enabled: s.enabled !== false,
              channels: s.channelCount,
            })),
            catalog: catalogSample,
          }),
        });
        const json = (await res.json()) as AiCuratorResult & {error?: string};
        if (!res.ok) {
          throw new Error(json.error || 'AI curator unavailable.');
        }
        setCurator({...json, generatedAt: Date.now()});
      } catch (err) {
        setCuratorError(
          err instanceof Error
            ? err.message
            : settings.language === 'ar'
              ? 'تعذر تشغيل التحليل التلقائي حالياً.'
              : 'Automatic curation unavailable right now.'
        );
      } finally {
        setCuratorLoading(false);
      }
    },
    [
      settings.autoAiEnabled,
      settings.language,
      activeProfile.id,
      activeProfile.name,
      activeProfile.role,
      activeProfile.favoriteIds,
      sources,
      allChannels,
      allMovies,
    ]
  );

  useEffect(() => {
    if (companionCode || !settings.autoAiEnabled) return;
    runAutoCurator(false);
  }, [companionCode, settings.autoAiEnabled, runAutoCurator]);

  const handlePlayMedia = useCallback(
    (media: PlayableMedia) => {
      setPlayingMedia(media);
      setProfiles((prev) =>
        prev.map((p) => {
          if (p.id !== activeProfile.id) return p;
          const prevHist = p.watchHistory || [];
          const nextHist = [
            {
              mediaId: media.id,
              title: media.title,
              kind: media.kind,
              category: media.category,
              posterUrl: media.posterUrl,
              streamUrl: media.streamUrl,
              progressSec: 60,
              durationSec: media.kind === 'live' ? 0 : 900,
              updatedAt: Date.now(),
            },
            ...prevHist.filter((x) => x.mediaId !== media.id),
          ].slice(0, 15);
          return {...p, watchHistory: nextHist};
        })
      );
    },
    [activeProfile.id]
  );

  const handleToggleFavorite = useCallback(
    (mediaId: string) => {
      setProfiles((prev) =>
        prev.map((p) => {
          if (p.id !== activeProfile.id) return p;
          const exists = p.favoriteIds.includes(mediaId);
          return {
            ...p,
            favoriteIds: exists
              ? p.favoriteIds.filter((id) => id !== mediaId)
              : [...p.favoriteIds, mediaId],
          };
        })
      );
    },
    [activeProfile.id]
  );

  const handleAddParsedSource = useCallback(
    (
      source: PlaylistSource,
      newChannels: Channel[],
      newMovies: MovieItem[],
      newSeries: SeriesItem[] = []
    ) => {
      setSources((prev) => [...prev, source]);
      if (newChannels.length > 0) {
        setCustomChannels((prev) => [...prev, ...newChannels]);
      }
      if (newMovies.length > 0) {
        setCustomMovies((prev) => [...prev, ...newMovies]);
      }
      if (newSeries.length > 0) {
        setCustomSeries((prev) => [...prev, ...newSeries]);
      }
    },
    []
  );

  const handleLoadXtreamSeriesEpisodes = useCallback(async (item: SeriesItem): Promise<SeriesEpisode[]> => {
    const credentials = xtreamCredentials[item.sourceId];
    if (!credentials || !item.providerId) {
      throw new Error(settings.language === 'ar'
        ? 'أعد ربط اشتراك Xtream لتحميل حلقات هذا المسلسل. بيانات الدخول لا تُحفظ في التخزين المحلي.'
        : 'Reconnect this Xtream source to load episodes. Credentials are intentionally not stored on this device.');
    }
    const response = await fetchIptvApi('/api/iptv/xtream', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({...credentials, action: 'get_series_info', streamId: item.providerId}),
    });
    const payload = await response.json() as {
      data?: {episodes?: Record<string, Array<Record<string, unknown>>>};
      error?: string;
    };
    if (!response.ok || !payload.data) {
      throw new Error(payload.error || `Xtream series details failed (HTTP ${response.status}).`);
    }
    const episodes: SeriesEpisode[] = Object.entries(payload.data.episodes || {}).flatMap(([seasonKey, rows]) => {
      const season = Number(seasonKey) || 1;
      return rows.map((episode, index) => {
        const info = episode.info && typeof episode.info === 'object' ? episode.info as Record<string, unknown> : {};
        const episodeId = String(episode.id || episode.stream_id || `${season}-${index + 1}`);
        const episodeNumber = Number(episode.episode_num || episode.episode || index + 1) || index + 1;
        const rawExtension = String(episode.container_extension || 'mp4');
        const extension = rawExtension.startsWith('.') ? rawExtension.slice(1) : rawExtension;
        const directCandidate = typeof episode.direct_source === 'string' ? episode.direct_source.trim() : '';
        const direct = directCandidate.startsWith('http://') || directCandidate.startsWith('https://') ? directCandidate : '';
        let serverBase = credentials.serverUrl;
        while (serverBase.endsWith('/')) serverBase = serverBase.slice(0, -1);
        const streamUrl = direct || `${serverBase}/series/${encodeURIComponent(credentials.username)}/${encodeURIComponent(credentials.password)}/${encodeURIComponent(episodeId)}.${extension}`;
        return {
          id: `${item.id}-s${season}-e${episodeNumber}-${episodeId}`,
          season,
          episodeNumber,
          title: String(episode.title || episode.name || `Episode ${episodeNumber}`),
          duration: String(info.duration || info.duration_secs || ''),
          streamUrl,
          description: String(info.plot || episode.plot || ''),
        };
      });
    }).sort((left, right) => left.season - right.season || left.episodeNumber - right.episodeNumber);
    setCustomSeries((prev) => prev.map((series) => series.id === item.id ? {...series, episodes} : series));
    return episodes;
  }, [xtreamCredentials, settings.language]);

  const handleUpdateSource = useCallback((sourceId: string, patch: Partial<PlaylistSource>) => {
    setSources((prev) => prev.map((s) => (s.id === sourceId ? {...s, ...patch} : s)));
  }, []);

  const handleReplaceSourceContent = useCallback(
    (
      source: PlaylistSource,
      newChannels: Channel[],
      newMovies: MovieItem[],
      newSeries: SeriesItem[] = []
    ) => {
      setSources((prev) => prev.map((s) => (s.id === source.id ? source : s)));
      setCustomChannels((prev) => [
        ...prev.filter((c) => c.sourceId !== source.id),
        ...newChannels,
      ]);
      setCustomMovies((prev) => [...prev.filter((m) => m.sourceId !== source.id), ...newMovies]);
      setCustomSeries((prev) => [...prev.filter((sr) => sr.sourceId !== source.id), ...newSeries]);
    },
    []
  );

  const handleApplyAiCategories = useCallback((updates: {id: string; category: string}[]) => {
    const map = new Map(updates.map((u) => [u.id, u.category]));
    setCustomChannels((prev) =>
      prev.map((ch) => (map.has(ch.id) ? {...ch, category: map.get(ch.id)!} : ch))
    );
  }, []);

  const handleRemoveSource = useCallback((sourceId: string) => {
    setXtreamCredentials((prev) => {
      const next = {...prev};
      delete next[sourceId];
      return next;
    });
    setSources((prev) => prev.filter((s) => s.id !== sourceId));
    setCustomChannels((prev) => prev.filter((c) => c.sourceId !== sourceId));
    setCustomMovies((prev) => prev.filter((m) => m.sourceId !== sourceId));
    setCustomSeries((prev) => prev.filter((sr) => sr.sourceId !== sourceId));
  }, []);

  const handleCreateProfile = useCallback(
    (name: string, role: 'Family' | 'Kids', pin?: string) => {
      const words = name.trim().split(/\s+/);
      const initials =
        words.length >= 2
          ? `${words[0][0]}${words[1][0]}`.toUpperCase()
          : name.slice(0, 2).toUpperCase();
      const created: UserProfile = {
        id: `prof-${Date.now()}`,
        name,
        role,
        initials,
        pin,
        kidsRestricted: role === 'Kids',
        favoriteIds: [],
        recentIds: [],
        watchHistory: [],
      };
      setProfiles((prev) => [...prev, created]);
      setActiveProfileId(created.id);
    },
    []
  );

  const handleExportBackup = useCallback(() => {
    const payload = JSON.stringify(
      {sources, customChannels, customMovies, customSeries, profiles, settings},
      null,
      2
    );
    const blob = new Blob([payload], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `haydi3d-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [sources, customChannels, customMovies, customSeries, profiles, settings]);

  const handleImportBackup = useCallback((jsonText: string) => {
    try {
      const data = JSON.parse(jsonText) as {
        sources?: PlaylistSource[];
        customChannels?: Channel[];
        customMovies?: MovieItem[];
        customSeries?: SeriesItem[];
        profiles?: UserProfile[];
        settings?: Partial<AppSettings>;
      };
      if (Array.isArray(data.sources)) {
        const clean = data.sources.filter((s) => s.id !== 'builtin-legal');
        setSources([BUILTIN_SOURCE, ...clean]);
      }
      if (Array.isArray(data.customChannels)) setCustomChannels(data.customChannels);
      if (Array.isArray(data.customMovies)) setCustomMovies(data.customMovies);
      if (Array.isArray(data.customSeries)) setCustomSeries(data.customSeries);
      if (Array.isArray(data.profiles) && data.profiles.length > 0) setProfiles(data.profiles);
      if (data.settings) setSettings((prev) => ({...prev, ...data.settings}));
    } catch {
      // Ignore malformed backup
    }
  }, []);

  const handleRemoteBack = useCallback(() => {
    if (screensaverActive) {
      setScreensaverActive(false);
      return;
    }
    if (playingMedia) {
      setPlayingMedia(null);
      return;
    }
    if (activePlatform) {
      setActivePlatform(null);
      return;
    }
    if (favoritesOpen) {
      setFavoritesOpen(false);
      return;
    }
    if (activeTab !== 'discover') {
      setActiveTab('discover');
    }
  }, [screensaverActive, playingMedia, activePlatform, favoritesOpen, activeTab]);

  const handleNumberKey = useCallback(
    (digit: string) => {
      const next = (channelDigits + digit).slice(-3);
      setChannelDigits(next);
      if (digitTimerRef.current) {
        window.clearTimeout(digitTimerRef.current);
      }
      digitTimerRef.current = window.setTimeout(() => {
        const num = Number(next);
        const match = allChannels.find((c) => c.channelNumber === num);
        if (match) {
          handlePlayMedia(match);
        }
        setChannelDigits('');
      }, 950);
    },
    [channelDigits, allChannels, handlePlayMedia]
  );

  const {moveFocus, activateFocused, lastKeyLabel} = useRemoteNavigation({
    enabled: !companionCode && !playingMedia,
    onBack: handleRemoteBack,
    onNumberKey: handleNumberKey,
  });

  if (companionCode) {
    return (
      <CompanionConnectView
        pairingCode={companionCode}
        onExitCompanion={() => {
          setCompanionCode(null);
          window.history.replaceState({}, '', '/');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen text-[#F5EFE0] relative">
      {/* 60 Rotating 3D Backgrounds & 5 Animated 3D Backgrounds per Section */}
      <Dynamic3DBackground background={currentBackground} />

      <TopNav
        language={settings.language}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        activeProfile={activeProfile}
        onOpenProfiles={() => setActiveTab('settings')}
      />

      <main
        className={`relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 lg:px-12 pt-4 md:pt-6 ${
          settings.overscanSafePadding ? 'md:px-16 md:py-10' : ''
        }`}
      >
        {/* Full Rokhou-style Section Switcher Bar + 5 Section 3D Backdrop Dots */}
        <div className="mb-6 flex items-center justify-between gap-3 border-b border-white/10 pb-2">
          <div
            aria-label="All Sections"
            className="flex items-center gap-1.5 overflow-x-auto flex-1 min-w-0"
          >
            {ALL_SECTION_TABS.map((tab) => {
              const active = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => {
                    if (tab === 'sources') setSourcesTab('manage');
                    setActiveTab(tab);
                    if (bgMode === 'section5') {
                      setSectionBgStep(0);
                    }
                  }}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#D4AF37]/25 border border-[#D4AF37]/70 text-[#ECD279] backdrop-blur-md'
                      : 'text-[#D6CFC2] hover:text-[#FFF8E7] hover:bg-white/10 border border-transparent'
                  }`}
                >
                  {getNavLabel(tab, settings.language)}
                </button>
              );
            })}
          </div>

          {/* 5 Animated 3D Backgrounds per Section Switcher */}
          <div
            className="hidden sm:flex items-center gap-1.5 shrink-0 ps-2"
            title={
              settings.language === 'ar'
                ? '5 خلفيات 3D متحركة لكل قسم'
                : '5 animated 3D backdrops per section'
            }
          >
            {activeSectionBackgrounds.map((bgItem, i) => {
              const active = bgMode === 'section5' && sectionBgStep % 5 === i;
              return (
                <button
                  key={bgItem.id}
                  type="button"
                  aria-label={`${settings.language === 'ar' ? bgItem.titleAr : bgItem.titleEn}`}
                  onClick={() => {
                    setBgMode('section5');
                    setSectionBgStep(i);
                  }}
                  className={`w-2.5 h-2.5 rounded-full transition-all ${
                    active
                      ? 'bg-[#ECD279] scale-125 shadow-[0_0_10px_#D4AF37]'
                      : 'bg-white/30 hover:bg-white/65'
                  }`}
                />
              );
            })}
            <button
              type="button"
              onClick={() => {
                setBgMode('global60');
                setGlobalBgIndex((prev) => (prev + 1) % ALL_60_BACKGROUNDS.length);
              }}
              title={
                settings.language === 'ar'
                  ? `التالي من 60 خلفية (${globalBgIndex + 1}/60)`
                  : `Next of 60 backdrops (${globalBgIndex + 1}/60)`
              }
              className="ms-1 px-2 py-0.5 rounded-md bg-black/35 hover:bg-black/55 border border-white/15 text-[10px] font-mono-tabular text-[#ECD279] backdrop-blur-sm"
            >
              {globalBgIndex + 1}/60
            </button>
          </div>
        </div>

        {activeTab === 'discover' && (
          <DiscoverView
            language={settings.language}
            channels={allChannels}
            movies={allMovies}
            series={allSeries}
            favoriteIds={activeProfile.favoriteIds}
            watchHistory={activeProfile.watchHistory || []}
            platformMappings={platformMappings}
            searchQuery={searchQuery}
            curator={curator}
            curatorLoading={curatorLoading}
            onRefreshCurator={() => runAutoCurator(true)}
            onSearchChange={setSearchQuery}
            onPlayMedia={handlePlayMedia}
            onOpenPlatform={setActivePlatform}
            onToggleFavorite={handleToggleFavorite}
            onNavigate={(tab) => {
              if (tab === 'sources') setSourcesTab('manage');
              setActiveTab(tab);
            }}
            onOpenQrPairing={() => {
              setSourcesTab('qr');
              setActiveTab('sources');
            }}
            onOpenFavoritesDrawer={() => setFavoritesOpen(true)}
          />
        )}

        {activeTab === 'live' && (
          <LiveTVView
            language={settings.language}
            channels={allChannels}
            favoriteIds={activeProfile.favoriteIds}
            watchHistory={activeProfile.watchHistory || []}
            onPlayMedia={handlePlayMedia}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {(activeTab === 'movies' || activeTab === 'series') && (
          <CinemaView
            language={settings.language}
            movies={allMovies}
            series={allSeries}
            favoriteIds={activeProfile.favoriteIds}
            initialSection={activeTab}
            onPlayMedia={handlePlayMedia}
            onToggleFavorite={handleToggleFavorite}
            onLoadSeriesEpisodes={handleLoadXtreamSeriesEpisodes}
          />
        )}

        {activeTab === 'kids' && (
          <KidsView
            language={settings.language}
            channels={allChannels}
            movies={allMovies}
            series={allSeries}
            favoriteIds={activeProfile.favoriteIds}
            onPlayMedia={handlePlayMedia}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'sports' && (
          <SportsView
            language={settings.language}
            channels={allChannels}
            favoriteIds={activeProfile.favoriteIds}
            onPlayMedia={handlePlayMedia}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'documentary' && (
          <DocumentaryView
            language={settings.language}
            channels={allChannels}
            movies={allMovies}
            series={allSeries}
            favoriteIds={activeProfile.favoriteIds}
            onPlayMedia={handlePlayMedia}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'islamic' && <IslamicView language={settings.language} />}

        {activeTab === 'epg' && (
          <EpgGuideView
            language={settings.language}
            channels={allChannels}
            onPlayMedia={handlePlayMedia}
          />
        )}

        {activeTab === 'multiscreen' && (
          <MultiScreenView
            language={settings.language}
            channels={allChannels}
            onExpandMedia={handlePlayMedia}
          />
        )}

        {activeTab === 'catchup' && (
          <CatchUpView
            language={settings.language}
            channels={allChannels}
            watchHistory={activeProfile.watchHistory || []}
            onPlayMedia={handlePlayMedia}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesView
            language={settings.language}
            profileName={activeProfile.name}
            channels={allChannels}
            movies={allMovies}
            series={allSeries}
            favoriteIds={activeProfile.favoriteIds}
            onPlayMedia={handlePlayMedia}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {activeTab === 'apps' && (
          <AppsStoreView
            language={settings.language}
            channels={allChannels}
            movies={allMovies}
            series={allSeries}
            platformMappings={platformMappings}
            onOpenPlatform={setActivePlatform}
          />
        )}

        {activeTab === 'ai' && (
          <AiAssistantView
            language={settings.language}
            curator={curator}
            curatorLoading={curatorLoading}
            curatorError={curatorError}
            onRefreshCurator={() => runAutoCurator(true)}
            channels={allChannels}
            movies={allMovies}
            sources={sources}
            onPlayMedia={handlePlayMedia}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'sources' && (
          <SourcesView
            language={settings.language}
            autoAiEnabled={settings.autoAiEnabled}
            sources={sources}
            channels={allChannels}
            initialTab={sourcesTab}
            onAddParsedSource={handleAddParsedSource}
            onUpdateSource={handleUpdateSource}
            onReplaceSourceContent={handleReplaceSourceContent}
            onReplaceSourceChannels={(sourceId, newChannels) => {
              setCustomChannels((prev) => [
                ...prev.filter((channel) => channel.sourceId !== sourceId),
                ...newChannels,
              ]);
            }}
            onStoreXtreamCredentials={(credentials) => {
              setXtreamCredentials((prev) => ({...prev, [credentials.sourceId]: credentials}));
            }}
            onApplyAiCategories={handleApplyAiCategories}
            onRemoveSource={handleRemoveSource}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsProfilesView
            profiles={profiles}
            activeProfile={activeProfile}
            settings={settings}
            updateStatus={autoUpdate.status}
            lastCheckedAt={autoUpdate.lastCheckedAt}
            onCheckUpdate={() => {
              autoUpdate.checkForUpdate(true);
            }}
            onStartScreensaver={() => setScreensaverActive(true)}
            onReplayIntro={() => setShowSplashIntro(true)}
            onNextBackground={() => {
              setBgMode('global60');
              setGlobalBgIndex((prev) => (prev + 1) % ALL_60_BACKGROUNDS.length);
            }}
            currentBgIndex={globalBgIndex + 1}
            currentBgTitle={
              settings.language === 'ar'
                ? currentBackground.titleAr
                : currentBackground.titleEn
            }
            onSelectProfile={setActiveProfileId}
            onCreateProfile={handleCreateProfile}
            onUpdateSettings={(patch) => setSettings((prev) => ({...prev, ...patch}))}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
          />
        )}
      </main>

      {channelDigits && (
        <div className="fixed top-20 right-6 z-50 px-5 py-3 rounded-xl bg-[#101015]/95 border border-[#D4AF37] shadow-2xl">
          <div className="text-[10px] text-[#9B9588]">Tune Channel</div>
          <div className="font-mono-tabular text-3xl font-semibold text-[#ECD279]">
            {channelDigits}
          </div>
        </div>
      )}

      <RemoteControlHud
        visible={settings.tvRemoteHud && !playingMedia}
        lastKeyLabel={lastKeyLabel}
        onMove={moveFocus}
        onOk={activateFocused}
        onBack={handleRemoteBack}
        onCloseHud={() => setSettings((prev) => ({...prev, tvRemoteHud: false}))}
      />

      <FavoritesModal
        open={favoritesOpen}
        profileName={activeProfile.name}
        channels={allChannels}
        movies={allMovies}
        favoriteIds={activeProfile.favoriteIds}
        onPlayMedia={handlePlayMedia}
        onToggleFavorite={handleToggleFavorite}
        onClose={() => setFavoritesOpen(false)}
      />

      <PlatformHubModal
        service={activePlatform}
        language={settings.language}
        channels={allChannels}
        movies={allMovies}
        series={allSeries}
        mapping={activePlatform ? platformMappings[activePlatform.id] : undefined}
        onUpdateMapping={handleUpdatePlatformMapping}
        onPlayMedia={handlePlayMedia}
        onOpenSources={() => {
          setSourcesTab('m3u');
          setActiveTab('sources');
        }}
        onClose={() => setActivePlatform(null)}
      />

      <VideoPlayerModal
        media={playingMedia}
        channels={allChannels}
        isFavorite={playingMedia ? activeProfile.favoriteIds.includes(playingMedia.id) : false}
        lowLatencyHls={settings.lowLatencyHls}
        onToggleFavorite={handleToggleFavorite}
        onSelectMedia={handlePlayMedia}
        onClose={() => setPlayingMedia(null)}
      />

      <AutoUpdateToast
        language={settings.language}
        updateAvailable={autoUpdate.updateAvailable}
        isOnline={autoUpdate.isOnline}
        onApplyNow={autoUpdate.applyUpdateNow}
      />

      <ScreensaverOverlay
        active={screensaverActive}
        language={settings.language}
        initialBgIndex={globalBgIndex}
        onExit={() => setScreensaverActive(false)}
      />

      {showSplashIntro && (
        <SplashIntro
          language={settings.language}
          onFinish={() => setShowSplashIntro(false)}
        />
      )}
    </div>
  );
}
