import React, {useState} from 'react';
import {Grid2x2} from 'lucide-react';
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

export const AppsStoreView: React.FC<AppsStoreViewProps> = ({
  language,
  channels,
  movies,
  series,
  platformMappings,
  onOpenPlatform,
}) => {
  const isAr = language === 'ar';
  const [cat, setCat] = useState<'All' | 'Cinema' | 'Video' | 'Audio' | 'Live'>('All');

  const items =
    cat === 'All'
      ? OFFICIAL_STREAMING_SERVICES
      : OFFICIAL_STREAMING_SERVICES.filter((s) => s.category === cat);

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="border-b border-white/10 pb-6 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
          <Grid2x2 className="w-4 h-4" />
          <span>
            {isAr ? 'مرتبطة تلقائياً باشتراكك' : 'Automatically Linked to Your Subscription'}
          </span>
        </div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
          {isAr ? 'المنصات والقنوات التلقائية' : 'Streaming Platforms'}
        </h1>
        <p className="text-sm text-[#9B9588]">
          {isAr
            ? 'اضغط مباشرة على أي أيقونة للدخول فوراً إلى قنواتها وأفلامها المربوطة تلقائياً من اشتراكك دون أي إعداد.'
            : 'Click any platform icon to jump straight into its automatically matched live channels, movies, and series.'}
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(['All', 'Cinema', 'Video', 'Audio', 'Live'] as const).map((c) => (
          <button
            key={c}
            type="button"
            data-tv-focusable="true"
            onClick={() => setCat(c)}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-medium whitespace-nowrap ${
              cat === c
                ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                : 'bg-[#111116] border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/40'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-8 gap-y-12 py-8 items-center justify-items-center">
        {items.map((service) => {
          const matched = getPlatformSubscriptionContent(
            service.id,
            channels,
            movies,
            series,
            platformMappings[service.id]
          );
          const count = getTotalPlatformCount(matched);

          return (
            <button
              key={service.id}
              type="button"
              data-tv-focusable="true"
              onClick={() => onOpenPlatform(service)}
              title={`${service.name} (${count})`}
              aria-label={`${service.name} — ${count} ${isAr ? 'قناة وفيلم جاهزة تلقائياً' : 'channels & movies ready'}`}
              className="group p-3 flex items-center justify-center bg-transparent border-0 rounded-xl opacity-90 hover:opacity-100 hover:scale-110 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-[#D4AF37] focus-visible:outline-offset-4"
            >
              <PlatformLogo
                serviceId={service.id}
                name={service.name}
                size="md"
                className="drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)] group-hover:drop-shadow-[0_0_24px_rgba(255,255,255,0.24)] transition-all"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
