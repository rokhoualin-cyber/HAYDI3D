import React from 'react';
import {Film, Grid2x2, Radio, Settings, Sparkles, Tv} from 'lucide-react';
import {AppLanguage, NavTab, UserProfile} from '../types/iptv';
import {BRAND_EMBLEM_URL} from '../data/legalCatalog';
import {getNavLabel} from '../utils/i18n';
import {CompactInstallButton} from './AppInstallAndUpdate';

interface TopNavProps {
  language: AppLanguage;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeProfile: UserProfile;
  onOpenProfiles: () => void;
}

const PRIMARY_TABS: NavTab[] = ['discover', 'live', 'movies', 'epg', 'sources'];

export const TopNav: React.FC<TopNavProps> = ({
  language,
  activeTab,
  onSelectTab,
  activeProfile,
  onOpenProfiles,
}) => {
  return (
    <>
      {/* Desktop & Android TV Top Bar (strict 3-zone contract) */}
      <header className="sticky top-0 z-40 hidden md:flex items-center justify-between gap-8 h-16 px-8 lg:px-12 bg-[#070709]/90 backdrop-blur-xl border-b border-[#D4AF37]/15">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          data-tv-focusable="true"
          onClick={() => onSelectTab('discover')}
          className="flex items-center gap-3 whitespace-nowrap shrink-0 text-start rounded-lg px-2 py-1 transition-all"
        >
          <img
            src={BRAND_EMBLEM_URL}
            alt="haydi 3d emblem"
            referrerPolicy="no-referrer"
            className="w-7 h-7 rounded-md object-cover border border-[#D4AF37]/40"
          />
          <span className="font-display text-2xl font-semibold tracking-wide text-[#F5EFE0]">
            haydi <span className="text-[#D4AF37]">3d</span>
          </span>
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="flex items-center gap-7">
          {PRIMARY_TABS.map((id) => {
            const isActive =
              activeTab === id ||
              (id === 'movies' && activeTab === 'series') ||
              (id === 'epg' && (activeTab === 'multiscreen' || activeTab === 'catchup'));
            return (
              <button
                key={id}
                type="button"
                data-tv-focusable="true"
                onClick={() => onSelectTab(id)}
                className={`relative py-2 px-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors rounded ${
                  isActive ? 'text-[#ECD279]' : 'text-[#A39C8E] hover:text-[#F5EFE0]'
                }`}
              >
                {getNavLabel(id, language)}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[2px] bg-gradient-to-r from-[#D4AF37] via-[#ECD279] to-[#D4AF37] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Profile Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={onOpenProfiles}
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg border border-[#D4AF37]/30 bg-[#121218] hover:border-[#D4AF37]/70 text-xs font-medium text-[#F5EFE0] whitespace-nowrap shrink-0 transition-all"
          >
            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-[#ECD279] to-[#9A7620] text-[#070709] font-semibold flex items-center justify-center text-[10px]">
              {activeProfile.initials}
            </span>
            <span>{activeProfile.name}</span>
          </button>
        </div>
      </header>

      {/* Mobile Compact Top App Bar (48px) */}
      <header className="sticky top-0 z-40 flex md:hidden items-center justify-between h-12 px-4 bg-[#070709]/92 backdrop-blur-xl border-b border-[#D4AF37]/15">
        <button
          type="button"
          onClick={() => onSelectTab('discover')}
          className="flex items-center gap-2 whitespace-nowrap shrink-0"
        >
          <img
            src={BRAND_EMBLEM_URL}
            alt="haydi 3d emblem"
            referrerPolicy="no-referrer"
            className="w-6 h-6 rounded object-cover border border-[#D4AF37]/40"
          />
          <span className="font-display text-xl font-semibold tracking-wide text-[#F5EFE0]">
            haydi <span className="text-[#D4AF37]">3d</span>
          </span>
        </button>

        <div className="flex items-center gap-1.5">
          <CompactInstallButton language={language} />
          <button
            type="button"
            onClick={() => onSelectTab('ai')}
            aria-label="Smart AI"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#D4AF37] hover:bg-[#17171D]"
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            aria-label="Settings"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#D4AF37] hover:bg-[#17171D]"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenProfiles}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg border border-[#D4AF37]/30 bg-[#121218] text-xs font-medium text-[#F5EFE0] whitespace-nowrap shrink-0"
          >
            <span className="w-4 h-4 rounded-full bg-gradient-to-br from-[#ECD279] to-[#9A7620] text-[#070709] font-bold flex items-center justify-center text-[9px]">
              {activeProfile.initials}
            </span>
          </button>
        </div>
      </header>

      {/* Mobile Fixed Bottom Thumb-Zone Tab Bar (56px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 md:hidden h-14 pb-safe bg-[#070709]/95 backdrop-blur-xl border-t border-[#D4AF37]/20"
      >
        {[
          {id: 'discover' as NavTab, Icon: Sparkles},
          {id: 'live' as NavTab, Icon: Tv},
          {id: 'movies' as NavTab, Icon: Film},
          {id: 'apps' as NavTab, Icon: Grid2x2},
          {id: 'sources' as NavTab, Icon: Radio},
        ].map(({id, Icon}) => {
          const active = activeTab === id || (id === 'movies' && activeTab === 'series');
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                active ? 'text-[#ECD279]' : 'text-[#8C8577]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium tracking-tight truncate max-w-[68px]">
                {getNavLabel(id, language)}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
