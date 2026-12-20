import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {Calendar, Clock, Heart, Play, RefreshCw, Trophy, Tv} from 'lucide-react';
import {AppLanguage, Channel, PlayableMedia} from '../types/iptv';

interface SportsViewProps {
  language: AppLanguage;
  channels: Channel[];
  favoriteIds: string[];
  onPlayMedia: (media: PlayableMedia) => void;
  onToggleFavorite: (id: string) => void;
}

interface LeagueConfig {
  id: string;
  labelAr: string;
  labelEn: string;
  sportPath: string;
  leaguePath: string;
}

interface MatchItem {
  id: string;
  leagueLabel: string;
  homeTeam: string;
  awayTeam: string;
  homeLogo?: string;
  awayLogo?: string;
  homeScore: string;
  awayScore: string;
  state: 'pre' | 'in' | 'post';
  statusText: string;
  kickoffIso: string;
  venue?: string;
}

const LEAGUES: LeagueConfig[] = [
  {id: 'eng.1', labelAr: 'الدوري الإنجليزي', labelEn: 'Premier League', sportPath: 'soccer', leaguePath: 'eng.1'},
  {id: 'esp.1', labelAr: 'الدوري الإسباني', labelEn: 'La Liga', sportPath: 'soccer', leaguePath: 'esp.1'},
  {id: 'uefa.champions', labelAr: 'دوري الأبطال', labelEn: 'Champions League', sportPath: 'soccer', leaguePath: 'uefa.champions'},
  {id: 'ita.1', labelAr: 'الدوري الإيطالي', labelEn: 'Serie A', sportPath: 'soccer', leaguePath: 'ita.1'},
  {id: 'fra.1', labelAr: 'الدوري الفرنسي', labelEn: 'Ligue 1', sportPath: 'soccer', leaguePath: 'fra.1'},
  {id: 'nba', labelAr: 'كرة السلة NBA', labelEn: 'NBA', sportPath: 'basketball', leaguePath: 'nba'},
];

const SPORTS_KEYWORDS = [
  'sport',
  'bein',
  'ssc',
  'dazn',
  'espn',
  'red bull',
  'football',
  'soccer',
  'nba',
  'f1',
  'ufc',
  'golf',
  'رياض',
  'مبار',
  'بي ان',
  'بي إن',
  'كأس',
  'دوري',
  'أبو ظبي الرياضية',
];

function matchesSports(text: string): boolean {
  const lower = text.toLowerCase();
  return SPORTS_KEYWORDS.some((kw) => lower.includes(kw));
}

function parseEspnEvents(json: any, leagueLabel: string): MatchItem[] {
  const events = Array.isArray(json?.events) ? json.events : [];
  return events.slice(0, 16).map((ev: any) => {
    const comp = ev?.competitions?.[0];
    const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
    const home = competitors.find((c: any) => c.homeAway === 'home') || competitors[0];
    const away = competitors.find((c: any) => c.homeAway === 'away') || competitors[1];
    const stateRaw = ev?.status?.type?.state;
    const state: 'pre' | 'in' | 'post' =
      stateRaw === 'in' ? 'in' : stateRaw === 'post' ? 'post' : 'pre';
    return {
      id: String(ev?.id || Math.random()),
      leagueLabel,
      homeTeam: home?.team?.shortDisplayName || home?.team?.displayName || 'Home',
      awayTeam: away?.team?.shortDisplayName || away?.team?.displayName || 'Away',
      homeLogo: home?.team?.logo || undefined,
      awayLogo: away?.team?.logo || undefined,
      homeScore: home?.score ?? '-',
      awayScore: away?.score ?? '-',
      state,
      statusText: ev?.status?.type?.shortDetail || ev?.status?.type?.description || '',
      kickoffIso: ev?.date || '',
      venue: comp?.venue?.fullName || undefined,
    };
  });
}

export const SportsView: React.FC<SportsViewProps> = ({
  language,
  channels,
  favoriteIds,
  onPlayMedia,
  onToggleFavorite,
}) => {
  const isAr = language === 'ar';
  const [selectedLeague, setSelectedLeague] = useState<string>('eng.1');
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const activeLeague = useMemo(
    () => LEAGUES.find((l) => l.id === selectedLeague) || LEAGUES[0],
    [selectedLeague]
  );

  const sportsChannels = useMemo(() => {
    const exact = channels.filter((c) => matchesSports(`${c.title} ${c.category} ${c.subtitle || ''}`));
    return exact.length > 0 ? exact : channels.slice(0, 4);
  }, [channels]);

  const loadScoreboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const label = isAr ? activeLeague.labelAr : activeLeague.labelEn;
    try {
      // Direct public ESPN free JSON scoreboard (no key required)
      const url = `https://site.api.espn.com/apis/site/v2/sports/${activeLeague.sportPath}/${activeLeague.leaguePath}/scoreboard`;
      const res = await fetch(url, {cache: 'no-store'});
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setMatches(parseEspnEvents(data, label));
      setLastUpdated(Date.now());
    } catch {
      setMatches([]);
      setErrorMsg(
        isAr
          ? 'تعذر جلب مواقيت المباريات المباشرة حالياً — تأكد من اتصال الإنترنت ثم أعد المحاولة.'
          : 'Unable to load live match schedules right now — check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [activeLeague, isAr]);

  useEffect(() => {
    loadScoreboard();
    const timer = window.setInterval(loadScoreboard, 60_000);
    return () => window.clearInterval(timer);
  }, [loadScoreboard]);

  const formatLocalKickoff = (iso: string) => {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      return d.toLocaleString(isAr ? 'ar' : 'en', {
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-10 pb-24 md:pb-16">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#10B981]/35 bg-[#0A1311]/70 backdrop-blur-md p-6 md:p-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#34D399]">
            <Trophy className="w-4 h-4" />
            <span>{isAr ? 'مواقيت ونتائج المباريات مباشرة' : 'Live Match Schedules & Scores'}</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'الرياضة والمباريات' : 'Sports & Live Scores'}
          </h1>
          <p className="text-sm text-[#C3D3CC]">
            {isAr
              ? 'تابع مواعيد المباريات بتوقيتك المحلي والنتائج المباشرة مع تحديث تلقائي كل دقيقة.'
              : 'Track fixtures in your local timezone and live scores, automatically refreshed every minute.'}
          </p>
        </div>

        <button
          type="button"
          data-tv-focusable="true"
          onClick={loadScoreboard}
          disabled={loading}
          className="self-start md:self-auto min-h-[42px] px-4 rounded-xl bg-[#10B981]/20 border border-[#10B981]/45 hover:bg-[#10B981]/30 text-xs font-semibold text-[#6EE7B7] flex items-center gap-2 whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{isAr ? 'تحديث النتائج' : 'Refresh Scores'}</span>
        </button>
      </section>

      {/* League Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {LEAGUES.map((league) => {
          const active = league.id === selectedLeague;
          return (
            <button
              key={league.id}
              type="button"
              data-tv-focusable="true"
              onClick={() => setSelectedLeague(league.id)}
              className={`min-h-[40px] px-4 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-all ${
                active
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'bg-[#101018]/75 backdrop-blur-md border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/50'
              }`}
            >
              {isAr ? league.labelAr : league.labelEn}
            </button>
          );
        })}
      </div>

      {/* Matches Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 text-xs text-[#A3B0AA]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#34D399]" />
            <span>{isAr ? activeLeague.labelAr : activeLeague.labelEn}</span>
          </div>
          {lastUpdated && (
            <span className="font-mono-tabular">
              {isAr ? 'آخر تحديث: ' : 'Updated: '}
              {new Date(lastUpdated).toLocaleTimeString(isAr ? 'ar' : 'en', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>

        {loading && matches.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="h-36 rounded-2xl bg-[#11131A]/65 border border-white/10 animate-pulse"
              />
            ))}
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl bg-[#121219]/80 border border-white/10 p-6 text-sm text-[#D6CFC2]">
            {errorMsg}
          </div>
        ) : matches.length === 0 ? (
          <div className="rounded-2xl bg-[#121219]/80 border border-white/10 p-6 text-sm text-[#A39C8E]">
            {isAr
              ? 'لا توجد مباريات مجدولة اليوم في هذه البطولة.'
              : 'No matches scheduled today in this league.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matches.map((match) => (
              <div
                key={match.id}
                className="rounded-2xl bg-[#0E1117]/80 backdrop-blur-md border border-white/10 hover:border-[#34D399]/60 p-5 space-y-4 transition-all"
              >
                {/* Top Status Row */}
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span
                    className={`font-semibold flex items-center gap-1.5 ${
                      match.state === 'in'
                        ? 'text-red-400'
                        : match.state === 'post'
                          ? 'text-[#9B9588]'
                          : 'text-[#34D399]'
                    }`}
                  >
                    {match.state === 'in' && (
                      <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                    )}
                    {match.state === 'in'
                      ? isAr
                        ? `مباشر · ${match.statusText}`
                        : `LIVE · ${match.statusText}`
                      : match.state === 'post'
                        ? isAr
                          ? 'انتهت'
                          : 'FT'
                        : isAr
                          ? 'قادمة'
                          : 'Upcoming'}
                  </span>
                  <span className="font-mono-tabular text-[#B5AEA0] flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatLocalKickoff(match.kickoffIso)}
                  </span>
                </div>

                {/* Teams & Scoreboard */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <div className="flex flex-col items-center text-center gap-2 min-w-0">
                    {match.homeLogo ? (
                      <img
                        src={match.homeLogo}
                        alt={match.homeTeam}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 object-contain"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
                        {match.homeTeam.slice(0, 2)}
                      </div>
                    )}
                    <span className="text-xs font-semibold text-[#F5EFE0] truncate w-full">
                      {match.homeTeam}
                    </span>
                  </div>

                  <div className="px-3 py-1.5 rounded-xl bg-[#07080B]/80 border border-white/10 font-mono-tabular text-xl font-bold text-[#ECD279] tracking-wider whitespace-nowrap">
                    {match.state === 'pre'
                      ? 'VS'
                      : `${match.homeScore} - ${match.awayScore}`}
                  </div>

                  <div className="flex flex-col items-center text-center gap-2 min-w-0">
                    {match.awayLogo ? (
                      <img
                        src={match.awayLogo}
                        alt={match.awayTeam}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 object-contain"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
                        {match.awayTeam.slice(0, 2)}
                      </div>
                    )}
                    <span className="text-xs font-semibold text-[#F5EFE0] truncate w-full">
                      {match.awayTeam}
                    </span>
                  </div>
                </div>

                {match.venue && (
                  <div className="text-[11px] text-[#8C8577] text-center truncate pt-2 border-t border-white/5">
                    {match.venue}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sports Live Channels */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 text-lg font-semibold text-[#34D399]">
          <Tv className="w-5 h-5" />
          <h2>
            {isAr
              ? `القنوات الرياضية المباشرة (${sportsChannels.length})`
              : `Live Sports Channels (${sportsChannels.length})`}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {sportsChannels.map((ch) => {
            const fav = favoriteIds.includes(ch.id);
            return (
              <div
                key={ch.id}
                className="group rounded-2xl bg-[#0E1117]/75 backdrop-blur-md border border-white/10 hover:border-[#34D399]/70 p-4 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onPlayMedia(ch)}
                    className="text-start flex-1 min-w-0 space-y-1"
                  >
                    <div className="text-[11px] font-mono-tabular text-[#34D399]">
                      CH {String(ch.channelNumber).padStart(2, '0')} · {ch.resolution || 'HD'}
                    </div>
                    <h3 className="text-base font-semibold text-[#F5EFE0] truncate group-hover:text-[#6EE7B7]">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-[#9AA6B8] truncate">{ch.programNow}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(ch.id)}
                    aria-label={`Favorite ${ch.title}`}
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#9AA6B8] hover:text-[#34D399]"
                  >
                    <Heart className={`w-4 h-4 ${fav ? 'fill-[#34D399] text-[#34D399]' : ''}`} />
                  </button>
                </div>

                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => onPlayMedia(ch)}
                  className="w-full min-h-[40px] rounded-xl bg-[#10B981]/15 hover:bg-[#10B981] text-[#6EE7B7] hover:text-[#070709] text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'مشاهدة القناة' : 'Watch Channel'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
