import React, {useEffect, useState} from 'react';
import {ExternalLink, Grid2x2, Heart} from 'lucide-react';
import {
  AppLanguage,
  Channel,
  MovieItem,
  OfficialServiceLink,
  SeriesItem,
} from '../types/iptv';
import {OFFICIAL_STREAMING_SERVICES} from '../data/legalCatalog';
import {
  getPlatformSubscriptionContent,
  getTotalPlatformCount,
  PlatformMappingsMap,
} from '../utils/platformMatcher';
import {PlatformLogo} from './PlatformLogo';

interface AppsStoreViewProps {
  language: AppLanguage;
  channels: Channel[];
  movies: MovieItem[];
  series: SeriesItem[];
  platformMappings: PlatformMappingsMap;
  onOpenPlatform: (service: OfficialServiceLink) => void;
}

const FAV_PLATFORMS_KEY = 'haydi3d_fav_platforms_v1';

export const AppsStoreView: React.FC<AppsStoreViewProps> = ({
  language,
  channels,
  movies,
  series,
  platformMappings,
  onOpenPlatform,
}) => {
  const isAr = language === 'ar';
  const [cat, setCat] = useState<'All' | 'Favorites' | 'Cinema' | 'Video' | 'Audio' | 'Live'>('All');
  const [favPlatformIds, setFavPlatformIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAV_PLATFORMS_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAV_PLATFORMS_KEY, JSON.stringify(favPlatformIds));
    } catch {
      // Ignore storage errors
    }
  }, [favPlatformIds]);

  const toggleFavPlatform = (id: string) => {
    setFavPlatformIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const items =
    cat === 'All'
      ? OFFICIAL_STREAMING_SERVICES
      : cat === 'Favorites'
        ? OFFICIAL_STREAMING_SERVICES.filter((s) => favPlatformIds.includes(s.id))
        : OFFICIAL_STREAMING_SERVICES.filter((s) => s.category === cat);

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="border-b border-white/10 pb-6 space-y-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[#E3A736]">
          <Grid2x2 className="w-4 h-4" />
          <span>
            {isAr
              ? 'روابط رسمية ومنظمة لمنصات البث العالمية والعربية'
              : 'Official Streaming Platforms Hub'}
          </span>
        </div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F8EEDB]">
          {isAr ? 'منصات المشاهدة الرسمية' : 'Streaming Platforms'}
        </h1>
        <p className="text-sm text-[#A99C82] max-w-3xl">
          {isAr
            ? 'اضغط على شعار أي منصة للوصول إلى القنوات المطابقة من اشتراكك أو فتح التطبيق/الموقع الرسمي مباشرة. لا يتم تجاوز أي حماية أو تخزين كلمات مرور.'
            : 'Tap any logo to browse matched items from your library or launch the official website/app directly. Subscriptions and DRM remain on each official service.'}
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['All', 'Favorites', 'Cinema', 'Video', 'Audio', 'Live'] as const).map((c) => (
          <button
            key={c}
            type="button"
            data-tv-focusable="true"
            onClick={() => setCat(c)}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-medium whitespace-nowrap ${
              cat === c
                ? 'bg-[#E3A736] text-[#071A1B] font-semibold'
                : 'bg-[#0E2C2D] border border-white/10 text-[#D9CDB4] hover:border-[#E3A736]/40'
            }`}
          >
            {c === 'All'
              ? isAr
                ? 'الكل'
                : 'All'
              : c === 'Favorites'
                ? isAr
                  ? `المفضلة (${favPlatformIds.length})`
                  : `Favorites (${favPlatformIds.length})`
                : c}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#0E2C2D] border border-white/10 p-10 text-center text-sm text-[#A99C82]">
          {isAr
            ? 'لم تضف أي منصة إلى المفضلة بعد. اضغط رمز القلب بجانب أي منصة.'
            : 'No favorite platforms saved yet. Tap the heart icon on any platform.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 py-2">
          {items.map((service) => {
            const matched = getPlatformSubscriptionContent(
              service.id,
              channels,
              movies,
              series,
              platformMappings[service.id]
            );
            const count = getTotalPlatformCount(matched);
            const isFav = favPlatformIds.includes(service.id);

            return (
              <div
                key={service.id}
                className="group rounded-2xl bg-[#0E2C2D]/85 border border-white/10 hover:border-[#E3A736]/60 p-5 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onOpenPlatform(service)}
                    aria-label={`${service.name} — ${count}`}
                    className="flex-1 flex items-center justify-center py-4 bg-transparent border-0 rounded-xl opacity-90 hover:opacity-100 hover:scale-105 transition-all"
                  >
                    <PlatformLogo
                      serviceId={service.id}
                      name={service.name}
                      size="md"
                      className="drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavPlatform(service.id)}
                    aria-label={`Favorite ${service.name}`}
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#948A72] hover:text-[#E3A736] shrink-0"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-[#E3A736] text-[#E3A736]' : ''}`} />
                  </button>
                </div>

                <div className="space-y-1 text-center">
                  <div className="text-xs text-[#D9CDB4]">{service.subtitle}</div>
                  <div className="text-[11px] font-mono-tabular text-[#E3A736]">
                    {count}{' '}
                    {isAr ? 'عنصر مطابق من مكتبتك' : 'matched library items'}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-white/5">
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onOpenPlatform(service)}
                    className="flex-1 min-h-[38px] rounded-lg bg-[#E3A736]/20 hover:bg-[#E3A736] border border-[#E3A736]/40 text-[#F8CB6B] hover:text-[#071A1B] text-xs font-semibold transition-colors"
                  >
                    {isAr ? 'فتح داخل المكتبة' : 'Open Hub'}
                  </button>
                  <a
                    href={service.webUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[38px] px-3 rounded-lg bg-[#123536] hover:border-[#E3A736]/60 border border-white/10 text-xs text-[#EFE2C8] flex items-center gap-1.5 whitespace-nowrap"
                    title={isAr ? 'فتح الموقع/التطبيق الرسمي' : 'Open official website/app'}
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#E3A736]" />
                    <span>{isAr ? 'الرسمي' : 'Official'}</span>
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
