import React from 'react';
import {Compass, Film, Grid2x2, Radio, Settings, Sparkles, Tv, UserRound} from 'lucide-react';
import {AppLanguage, NavTab, UserProfile} from '../types/iptv';
import {getNavLabel} from '../utils/i18n';
import {CompactInstallButton} from './AppInstallAndUpdate';

interface TopNavProps {
  language: AppLanguage;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeProfile: UserProfile;
  onOpenProfiles: () => void;
}

const PRIMARY_TABS: {id: NavTab; Icon: React.ElementType}[] = [
  {id: 'discover', Icon: Compass}, {id: 'live', Icon: Tv},
  {id: 'movies', Icon: Film}, {id: 'apps', Icon: Grid2x2},
  {id: 'sources', Icon: Radio},
];

export const TopNav: React.FC<TopNavProps> = ({language, activeTab, onSelectTab, activeProfile, onOpenProfiles}) => (
  <>
    <header className="sticky top-0 z-40 hidden md:block px-5 lg:px-10 pt-4">
      <div className="mx-auto max-w-[1600px] h-[76px] flex items-center justify-between gap-5 px-5 lg:px-8 rounded-[26px] border border-cyan-300/20 bg-[#07111f]/90 backdrop-blur-2xl shadow-[0_18px_55px_rgba(0,0,0,.38)]">
        <button type="button" data-tv-focusable="true" onClick={() => onSelectTab('discover')} className="flex items-center gap-3 min-w-0">
          <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-300 via-blue-500 to-violet-600 shadow-[0_0_28px_rgba(34,211,238,.28)]">
            <span className="font-black text-xl text-white">H3</span><span className="absolute -right-1 -bottom-1 h-3.5 w-3.5 rounded-full border-2 border-[#07111f] bg-cyan-200"/>
          </span>
          <span className="text-start leading-none"><span className="block text-[10px] font-bold tracking-[.34em] text-cyan-200">ENTERTAINMENT</span><span className="mt-1 block text-2xl font-black tracking-tight text-white">HAYDI<span className="text-cyan-300">3D</span></span></span>
        </button>
        <nav aria-label="Primary Navigation" className="flex items-center gap-1 rounded-2xl border border-white/10 bg-black/25 p-1.5">
          {PRIMARY_TABS.map(({id, Icon}) => {
            const active = activeTab === id || (id === 'movies' && activeTab === 'series');
            return <button key={id} type="button" data-tv-focusable="true" onClick={() => onSelectTab(id)} className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${active ? 'bg-gradient-to-r from-cyan-400/20 to-blue-500/20 text-cyan-100 shadow-[inset_0_0_0_1px_rgba(103,232,249,.28)]' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}><Icon className="h-4 w-4"/><span>{getNavLabel(id, language)}</span></button>;
          })}
        </nav>
        <div className="flex items-center gap-3">
          <button type="button" data-tv-focusable="true" onClick={() => onSelectTab('settings')} aria-label="Settings" className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-200 hover:border-cyan-300/40 hover:text-cyan-200"><Settings className="h-4 w-4"/></button>
          <button type="button" data-tv-focusable="true" onClick={onOpenProfiles} className="flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-3 py-2.5 text-sm text-white hover:bg-cyan-300/15">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-300 to-blue-600 text-sm font-black text-slate-950">{activeProfile.initials}</span><span className="max-w-28 truncate">{activeProfile.name}</span><UserRound className="h-4 w-4 text-cyan-200"/>
          </button>
        </div>
      </div>
    </header>
    <header className="sticky top-0 z-40 flex md:hidden items-center justify-between border-b border-cyan-300/20 bg-[#07111f]/95 px-4 py-3 backdrop-blur-xl">
      <button type="button" onClick={() => onSelectTab('discover')} className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-300 to-blue-600 font-black text-slate-950">H3</span><span className="font-black tracking-tight text-white">HAYDI<span className="text-cyan-300">3D</span></span></button>
      <div className="flex items-center gap-1"><CompactInstallButton language={language}/><button type="button" onClick={() => onSelectTab('ai')} aria-label="Smart AI" className="flex h-10 w-10 items-center justify-center rounded-xl text-cyan-200"><Sparkles className="h-5 w-5"/></button><button type="button" onClick={() => onSelectTab('settings')} aria-label="Settings" className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-200"><Settings className="h-5 w-5"/></button><button type="button" onClick={onOpenProfiles} className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-300/15 text-sm font-bold text-cyan-100">{activeProfile.initials}</button></div>
    </header>
    <nav aria-label="Mobile Navigation" className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-cyan-300/20 bg-[#07111f]/95 pb-safe backdrop-blur-2xl md:hidden">
      {PRIMARY_TABS.map(({id, Icon}) => {const active = activeTab === id || (id === 'movies' && activeTab === 'series'); return <button key={id} type="button" onClick={() => onSelectTab(id)} className={`flex min-h-16 flex-col items-center justify-center gap-1 ${active ? 'text-cyan-200' : 'text-slate-400'}`}><Icon className={`h-5 w-5 ${active ? 'drop-shadow-[0_0_9px_rgba(103,232,249,.8)]' : ''}`}/><span className="max-w-16 truncate text-[10px] font-semibold">{getNavLabel(id, language)}</span></button>;})}
    </nav>
  </>
);
