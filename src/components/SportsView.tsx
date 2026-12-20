import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Bell,
  BellRing,
  Calendar,
  Clock,
  ExternalLink,
  Heart,
  Newspaper,
  Play,
  RefreshCw,
  Search,
  Star,
  TableProperties,
  Trophy,
  Tv,
} from 'lucide-react';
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
  group: 'europe' | 'africa' | 'world' | 'other';
  sportPath: string;
  leaguePath: string;
  hasStandings?: boolean;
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

interface StandingRow {
  rank: number;
  team: string;
  logo?: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
}

interface NewsItem {
  id: string;
  headline: string;
  description: string;
  published?: string;
  link?: string;
  image?: string;
}

const LEAGUES: LeagueConfig[] = [
  {id: 'eng.1', labelAr: 'الدوري الإنجليزي', labelEn: 'Premier League', group: 'europe', sportPath: 'soccer', leaguePath: 'eng.1', hasStandings: true},
  {id: 'esp.1', labelAr: 'الدوري الإسباني', labelEn: 'La Liga', group: 'europe', sportPath: 'soccer', leaguePath: 'esp.1', hasStandings: true},
  {id: 'uefa.champions', labelAr: 'دوري الأبطال', labelEn: 'Champions League', group: 'europe', sportPath: 'soccer', leaguePath: 'uefa.champions', hasStandings: true},
  {id: 'ita.1', labelAr: 'الدوري الإيطالي', labelEn: 'Serie A', group: 'europe', sportPath: 'soccer', leaguePath: 'ita.1', hasStandings: true},
  {id: 'ger.1', labelAr: 'الدوري الألماني', labelEn: 'Bundesliga', group: 'europe', sportPath: 'soccer', leaguePath: 'ger.1', hasStandings: true},
  {id: 'fra.1', labelAr: 'الدوري الفرنسي', labelEn: 'Ligue 1', group: 'europe', sportPath: 'soccer', leaguePath: 'fra.1', hasStandings: true},
  {id: 'caf.nations', labelAr: 'إفريقيا / AFCON', labelEn: 'AFCON / Africa', group: 'africa', sportPath: 'soccer', leaguePath: 'caf.nations', hasStandings: true},
  {id: 'fifa.world', labelAr: 'البطولات العالمية', labelEn: 'World Soccer', group: 'world', sportPath: 'soccer', leaguePath: 'fifa.world', hasStandings: false},
  {id: 'nba', labelAr: 'كرة السلة NBA', labelEn: 'NBA Basketball', group: 'other', sportPath: 'basketball', leaguePath: 'nba', hasStandings: true},
  {id: 'atp', labelAr: 'التنس ATP', labelEn: 'ATP Tennis', group: 'other', sportPath: 'tennis', leaguePath: 'atp', hasStandings: false},
  {id: 'f1', labelAr: 'فورمولا 1', labelEn: 'Formula 1', group: 'other', sportPath: 'racing', leaguePath: 'f1', hasStandings: false},
  {id: 'ufc', labelAr: 'UFC فنون القتال', labelEn: 'UFC / MMA', group: 'other', sportPath: 'mma', leaguePath: 'ufc', hasStandings: false},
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
  'tennis',
  'رياض',
  'مبار',
  'بي ان',
  'بي إن',
  'كأس',
  'دوري',
  'أبو ظبي الرياضية',
];

const STORAGE = {
  favLeagues: 'haydi3d_fav_leagues_v1',
  favTeams: 'haydi3d_fav_teams_v1',
  reminders: 'haydi3d_match_reminders_v1',
};

function loadArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function matchesSports(text: string): boolean {
  const lower = text.toLowerCase();
  return SPORTS_KEYWORDS.some((kw) => lower.includes(kw));
}

function parseEspnEvents(json: any, leagueLabel: string): MatchItem[] {
  const events = Array.isArray(json?.events) ? json.events : [];
  return events.slice(0, 18).map((ev: any) => {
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
      homeTeam: home?.team?.shortDisplayName || home?.team?.displayName || ev?.shortName || 'Match',
      awayTeam: away?.team?.shortDisplayName || away?.team?.displayName || '',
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

function parseStandings(json: any): StandingRow[] {
  const children = Array.isArray(json?.children) ? json.children : [];
  const entries = children[0]?.standings?.entries || json?.standings?.entries || [];
  if (!Array.isArray(entries)) return [];
  return entries.slice(0, 20).map((entry: any, idx: number) => {
    const stats = Array.isArray(entry?.stats) ? entry.stats : [];
    const statVal = (name: string) =>
      Number(stats.find((s: any) => s.name === name)?.value ?? 0);
    return {
      rank: statVal('rank') || idx + 1,
      team: entry?.team?.shortDisplayName || entry?.team?.displayName || 'Team',
      logo: entry?.team?.logos?.[0]?.href || undefined,
      played: statVal('gamesPlayed'),
      wins: statVal('wins'),
      draws: statVal('ties') || statVal('draws'),
      losses: statVal('losses'),
      points: statVal('points'),
    };
  });
}

function parseNews(json: any): NewsItem[] {
  const articles = Array.isArray(json?.articles) ? json.articles : [];
  return articles.slice(0, 12).map((a: any, idx: number) => ({
    id: String(a?.id || idx),
    headline: a?.headline || '',
    description: a?.description || '',
    published: a?.published || undefined,
    link: a?.links?.web?.href || undefined,
    image: a?.images?.[0]?.url || undefined,
  }));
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
  const [subTab, setSubTab] = useState<'matches' | 'standings' | 'news'>('matches');
  const [query, setQuery] = useState('');
  const [matches, setMatches] = useState<MatchItem[]>([]);
  const [standings, setStandings] = useState<StandingRow[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const [favLeagues, setFavLeagues] = useState<string[]>(() => loadArray(STORAGE.favLeagues));
  const [favTeams, setFavTeams] = useState<string[]>(() => loadArray(STORAGE.favTeams));
  const [reminders, setReminders] = useState<string[]>(() => loadArray(STORAGE.reminders));
  const [alertBanner, setAlertBanner] = useState<string | null>(null);
  const [notifiedIds, setNotifiedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE.favLeagues, JSON.stringify(favLeagues));
      localStorage.setItem(STORAGE.favTeams, JSON.stringify(favTeams));
      localStorage.setItem(STORAGE.reminders, JSON.stringify(reminders));
    } catch {
      // Ignore storage quota errors
    }
  }, [favLeagues, favTeams, reminders]);

  const activeLeague = useMemo(
    () => LEAGUES.find((l) => l.id === selectedLeague) || LEAGUES[0],
    [selectedLeague]
  );

  const sportsChannels = useMemo(() => {
    const exact = channels.filter((c) =>
      matchesSports(`${c.title} ${c.category} ${c.subtitle || ''}`)
    );
    return exact.length > 0 ? exact : channels.slice(0, 4);
  }, [channels]);

  const toggleFavLeague = (id: string) => {
    setFavLeagues((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleFavTeam = (team: string) => {
    if (!team) return;
    setFavTeams((prev) => (prev.includes(team) ? prev.filter((x) => x !== team) : [...prev, team]));
  };

  const toggleReminder = (matchId: string) => {
    setReminders((prev) => {
      const next = prev.includes(matchId)
        ? prev.filter((x) => x !== matchId)
        : [...prev, matchId];
      if (!prev.includes(matchId) && typeof Notification !== 'undefined' && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
      return next;
    });
  };

  const loadScoreboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const label = isAr ? activeLeague.labelAr : activeLeague.labelEn;
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/${activeLeague.sportPath}/${activeLeague.leaguePath}/scoreboard`;
      const res = await fetch(url, {cache: 'no-store'});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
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

  const loadStandings = useCallback(async () => {
    if (!activeLeague.hasStandings) {
      setStandings([]);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const url = `https://site.api.espn.com/apis/v2/sports/${activeLeague.sportPath}/${activeLeague.leaguePath}/standings`;
      const res = await fetch(url, {cache: 'no-store'});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setStandings(parseStandings(data));
    } catch {
      setStandings([]);
      setErrorMsg(
        isAr
          ? 'ترتيب الفرق غير متاح حالياً لهذه البطولة.'
          : 'Standings are currently unavailable for this league.'
      );
    } finally {
      setLoading(false);
    }
  }, [activeLeague, isAr]);

  const loadNews = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const url = `https://site.api.espn.com/apis/site/v2/sports/${activeLeague.sportPath}/${activeLeague.leaguePath}/news`;
      const res = await fetch(url, {cache: 'no-store'});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setNews(parseNews(data));
    } catch {
      setNews([]);
      setErrorMsg(
        isAr
          ? 'تعذر جلب أخبار الرياضة حالياً.'
          : 'Sports news is currently unavailable.'
      );
    } finally {
      setLoading(false);
    }
  }, [activeLeague, isAr]);

  useEffect(() => {
    if (matches.length === 0 || reminders.length === 0) return;
    const now = Date.now();
    for (const m of matches) {
      if (!reminders.includes(m.id) || notifiedIds[m.id]) continue;
      const kickoffMs = m.kickoffIso ? new Date(m.kickoffIso).getTime() : 0;
      const startingSoon = kickoffMs > now && kickoffMs - now <= 15 * 60 * 1000;
      if (m.state === 'in' || startingSoon) {
        const msg =
          m.state === 'in'
            ? isAr
              ? `بدأت المباراة الآن: ${m.homeTeam} ضد ${m.awayTeam}`
              : `Match LIVE now: ${m.homeTeam} vs ${m.awayTeam}`
            : isAr
              ? `تنبيه: ${m.homeTeam} ضد ${m.awayTeam} تنطلق خلال أقل من 15 دقيقة`
              : `Starting soon: ${m.homeTeam} vs ${m.awayTeam}`;
        setAlertBanner(msg);
        setNotifiedIds((prev) => ({...prev, [m.id]: true}));
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            new Notification('HAYDI3D SPORT', {body: msg});
          } catch {
            // Ignore notification errors in sandboxed iframes
          }
        }
      }
    }
  }, [matches, reminders, notifiedIds, isAr]);

  useEffect(() => {
    if (subTab === 'matches') {
      loadScoreboard();
      const timer = window.setInterval(loadScoreboard, 60_000);
      return () => window.clearInterval(timer);
    } else if (subTab === 'standings') {
      loadStandings();
    } else {
      loadNews();
    }
  }, [subTab, loadScoreboard, loadStandings, loadNews]);

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? matches.filter(
          (m) =>
            m.homeTeam.toLowerCase().includes(q) ||
            m.awayTeam.toLowerCase().includes(q) ||
            (m.venue || '').toLowerCase().includes(q)
        )
      : matches;
    // Bubble matches with favorite teams to the top
    return [...list].sort((a, b) => {
      const aFav = favTeams.includes(a.homeTeam) || favTeams.includes(a.awayTeam) ? 1 : 0;
      const bFav = favTeams.includes(b.homeTeam) || favTeams.includes(b.awayTeam) ? 1 : 0;
      return bFav - aFav;
    });
  }, [matches, query, favTeams]);

  const filteredStandings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? standings.filter((s) => s.team.toLowerCase().includes(q)) : standings;
  }, [standings, query]);

  const filteredNews = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? news.filter(
          (n) =>
            n.headline.toLowerCase().includes(q) || n.description.toLowerCase().includes(q)
        )
      : news;
  }, [news, query]);

  const orderedLeagues = useMemo(() => {
    return [...LEAGUES].sort((a, b) => {
      const aFav = favLeagues.includes(a.id) ? 1 : 0;
      const bFav = favLeagues.includes(b.id) ? 1 : 0;
      return bFav - aFav;
    });
  }, [favLeagues]);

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
    <div className="space-y-8 pb-24 md:pb-16">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#10B981]/35 bg-[#0A1311]/75 backdrop-blur-md p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[#34D399]">
            <Trophy className="w-4 h-4" />
            <span>HAYDI3D SPORT</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'عالم الرياضة والمباريات' : 'Sports, Standings & News'}
          </h1>
          <p className="text-sm text-[#C3D3CC]">
            {isAr
              ? 'نتائج مباشرة، جداول المباريات، ترتيب الفرق، أخبار رسمية، وتنبيهات للفرق والبطولات المفضلة.'
              : 'Live scores, fixtures, league standings, sports news, favorite teams, and kickoff reminders.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[#34D399] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? 'ابحث عن نادي أو خبر...' : 'Search club or news...'}
              className="w-full min-h-[40px] ps-9 pe-3 rounded-xl bg-black/40 border border-white/15 focus:border-[#34D399] focus:outline-none text-xs text-[#F5EFE0]"
            />
          </div>
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => {
              if (subTab === 'matches') loadScoreboard();
              else if (subTab === 'standings') loadStandings();
              else loadNews();
            }}
            disabled={loading}
            className="min-h-[40px] px-4 rounded-xl bg-[#10B981]/20 border border-[#10B981]/45 hover:bg-[#10B981]/30 text-xs font-semibold text-[#6EE7B7] flex items-center gap-2 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{isAr ? 'تحديث' : 'Refresh'}</span>
          </button>
        </div>
      </section>

      {/* Active Match Alert Banner */}
      {alertBanner && (
        <div className="rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37] px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#FFF3C4]">
          <div className="flex items-center gap-2 font-semibold">
            <BellRing className="w-4 h-4 text-[#ECD279] shrink-0" />
            <span>{alertBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setAlertBanner(null)}
            className="text-[#ECD279] hover:text-white underline whitespace-nowrap"
          >
            {isAr ? 'إغلاق' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* Sub-Tabs: Matches / Standings / News */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#111116] border border-white/10">
          {[
            {id: 'matches' as const, labelAr: 'المباريات والنتائج', labelEn: 'Matches & Scores', Icon: Calendar},
            {id: 'standings' as const, labelAr: 'ترتيب الفرق', labelEn: 'Standings', Icon: TableProperties},
            {id: 'news' as const, labelAr: 'الأخبار الرياضية', labelEn: 'News', Icon: Newspaper},
          ].map(({id, labelAr, labelEn, Icon}) => (
            <button
              key={id}
              type="button"
              data-tv-focusable="true"
              onClick={() => setSubTab(id)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                subTab === id
                  ? 'bg-[#10B981] text-[#070709] font-semibold'
                  : 'text-[#C7C0B2] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{isAr ? labelAr : labelEn}</span>
            </button>
          ))}
        </div>

        {(favTeams.length > 0 || reminders.length > 0) && (
          <div className="text-[11px] text-[#6EE7B7] font-mono-tabular">
            {isAr
              ? `${favTeams.length} أندية مفضلة · ${reminders.length} تنبيه مباراة`
              : `${favTeams.length} favorite clubs · ${reminders.length} match alerts`}
          </div>
        )}
      </div>

      {/* League Tabs with Favorite Star */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {orderedLeagues.map((league) => {
          const active = league.id === selectedLeague;
          const isFav = favLeagues.includes(league.id);
          return (
            <div
              key={league.id}
              className={`inline-flex items-center rounded-xl shrink-0 transition-all ${
                active
                  ? 'bg-[#D4AF37] text-[#070709]'
                  : 'bg-[#101018]/75 border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/50'
              }`}
            >
              <button
                type="button"
                data-tv-focusable="true"
                onClick={() => setSelectedLeague(league.id)}
                className="min-h-[38px] ps-3.5 pe-2 text-xs font-semibold whitespace-nowrap"
              >
                {isAr ? league.labelAr : league.labelEn}
              </button>
              <button
                type="button"
                onClick={() => toggleFavLeague(league.id)}
                aria-label={`Pin ${league.labelEn}`}
                className="min-h-[38px] pe-2.5 flex items-center"
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    isFav
                      ? active
                        ? 'fill-[#070709] text-[#070709]'
                        : 'fill-[#D4AF37] text-[#D4AF37]'
                      : 'opacity-45'
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      {/* Matches & Scores */}
      {subTab === 'matches' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4 text-xs text-[#A3B0AA]">
            <span>{isAr ? activeLeague.labelAr : activeLeague.labelEn}</span>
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

          {loading && filteredMatches.length === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-36 rounded-2xl bg-[#11131A]/65 border border-white/10 animate-pulse" />
              ))}
            </div>
          ) : errorMsg ? (
            <div className="rounded-2xl bg-[#121219]/80 border border-white/10 p-6 text-sm text-[#D6CFC2]">
              {errorMsg}
            </div>
          ) : filteredMatches.length === 0 ? (
            <div className="rounded-2xl bg-[#121219]/80 border border-white/10 p-6 text-sm text-[#A39C8E]">
              {isAr ? 'لا توجد مباريات مجدولة حالياً في هذه البطولة.' : 'No matches scheduled right now in this league.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMatches.map((match) => {
                const reminded = reminders.includes(match.id);
                const homeFav = favTeams.includes(match.homeTeam);
                const awayFav = favTeams.includes(match.awayTeam);
                return (
                  <div
                    key={match.id}
                    className={`rounded-2xl bg-[#0E1117]/80 backdrop-blur-md border p-5 space-y-4 transition-all ${
                      homeFav || awayFav
                        ? 'border-[#D4AF37]/65'
                        : 'border-white/10 hover:border-[#34D399]/60'
                    }`}
                  >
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

                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-[#B5AEA0] flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatLocalKickoff(match.kickoffIso)}
                        </span>
                        {match.state === 'pre' && (
                          <button
                            type="button"
                            onClick={() => toggleReminder(match.id)}
                            title={isAr ? 'تنبيه قبل المباراة' : 'Match reminder'}
                            className={`p-1 rounded-md ${reminded ? 'text-[#ECD279]' : 'text-[#8C8577] hover:text-white'}`}
                          >
                            {reminded ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                      <button
                        type="button"
                        onClick={() => toggleFavTeam(match.homeTeam)}
                        className="flex flex-col items-center text-center gap-1.5 min-w-0"
                        title={isAr ? 'إضافة/إزالة النادي من المفضلة' : 'Toggle favorite club'}
                      >
                        {match.homeLogo ? (
                          <img src={match.homeLogo} alt={match.homeTeam} referrerPolicy="no-referrer" className="w-9 h-9 object-contain" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
                            {match.homeTeam.slice(0, 2)}
                          </div>
                        )}
                        <span className={`text-xs font-semibold truncate w-full ${homeFav ? 'text-[#ECD279]' : 'text-[#F5EFE0]'}`}>
                          {homeFav ? '★ ' : ''}{match.homeTeam}
                        </span>
                      </button>

                      <div className="px-3 py-1.5 rounded-xl bg-[#07080B]/80 border border-white/10 font-mono-tabular text-xl font-bold text-[#ECD279] tracking-wider whitespace-nowrap">
                        {match.state === 'pre' ? 'VS' : `${match.homeScore} - ${match.awayScore}`}
                      </div>

                      {match.awayTeam ? (
                        <button
                          type="button"
                          onClick={() => toggleFavTeam(match.awayTeam)}
                          className="flex flex-col items-center text-center gap-1.5 min-w-0"
                          title={isAr ? 'إضافة/إزالة النادي من المفضلة' : 'Toggle favorite club'}
                        >
                          {match.awayLogo ? (
                            <img src={match.awayLogo} alt={match.awayTeam} referrerPolicy="no-referrer" className="w-9 h-9 object-contain" />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-xs font-bold">
                              {match.awayTeam.slice(0, 2)}
                            </div>
                          )}
                          <span className={`text-xs font-semibold truncate w-full ${awayFav ? 'text-[#ECD279]' : 'text-[#F5EFE0]'}`}>
                            {awayFav ? '★ ' : ''}{match.awayTeam}
                          </span>
                        </button>
                      ) : (
                        <div />
                      )}
                    </div>

                    {match.venue && (
                      <div className="text-[11px] text-[#8C8577] text-center truncate pt-2 border-t border-white/5">
                        {match.venue}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* League Standings */}
      {subTab === 'standings' && (
        <section className="rounded-2xl bg-[#0E1117]/85 border border-white/10 overflow-hidden">
          {!activeLeague.hasStandings ? (
            <div className="p-8 text-center text-sm text-[#9B9588]">
              {isAr
                ? 'جدول الترتيب متاح للبطولات التي تدعم الترتيب المباشر (الدوريات الأوروبية، إفريقيا، NBA).'
                : 'Standings table is available for league-format competitions.'}
            </div>
          ) : loading ? (
            <div className="p-8 text-center text-sm text-[#9B9588]">
              {isAr ? 'جارٍ تحميل ترتيب الفرق...' : 'Loading standings...'}
            </div>
          ) : filteredStandings.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#9B9588]">
              {errorMsg || (isAr ? 'لا توجد بيانات ترتيب متاحة حالياً.' : 'No standings data available.')}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-white/5 text-[#A3B0AA]">
                  <tr>
                    <th className="py-3 px-4 text-start">#</th>
                    <th className="py-3 px-4 text-start">{isAr ? 'الفريق' : 'Club'}</th>
                    <th className="py-3 px-3 text-center">{isAr ? 'لعب' : 'MP'}</th>
                    <th className="py-3 px-3 text-center">{isAr ? 'فوز' : 'W'}</th>
                    <th className="py-3 px-3 text-center">{isAr ? 'تعادل' : 'D'}</th>
                    <th className="py-3 px-3 text-center">{isAr ? 'خسارة' : 'L'}</th>
                    <th className="py-3 px-4 text-center text-[#ECD279]">{isAr ? 'نقاط' : 'PTS'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredStandings.map((row) => {
                    const isFav = favTeams.includes(row.team);
                    return (
                      <tr
                        key={`${row.rank}-${row.team}`}
                        className={isFav ? 'bg-[#D4AF37]/10' : 'hover:bg-white/5'}
                      >
                        <td className="py-2.5 px-4 font-mono-tabular text-[#D4AF37]">{row.rank}</td>
                        <td className="py-2.5 px-4">
                          <button
                            type="button"
                            onClick={() => toggleFavTeam(row.team)}
                            className="flex items-center gap-2.5 text-start font-medium text-[#F5EFE0]"
                          >
                            {row.logo && (
                              <img src={row.logo} alt={row.team} referrerPolicy="no-referrer" className="w-5 h-5 object-contain" />
                            )}
                            <span>{isFav ? '★ ' : ''}{row.team}</span>
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono-tabular text-[#C7C0B2]">{row.played}</td>
                        <td className="py-2.5 px-3 text-center font-mono-tabular text-emerald-400">{row.wins}</td>
                        <td className="py-2.5 px-3 text-center font-mono-tabular text-[#A39C8E]">{row.draws}</td>
                        <td className="py-2.5 px-3 text-center font-mono-tabular text-rose-400">{row.losses}</td>
                        <td className="py-2.5 px-4 text-center font-mono-tabular font-bold text-[#ECD279]">{row.points}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Sports News */}
      {subTab === 'news' && (
        <section>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 rounded-2xl bg-[#11131A]/65 border border-white/10 animate-pulse" />
              ))}
            </div>
          ) : filteredNews.length === 0 ? (
            <div className="rounded-2xl bg-[#121219]/80 border border-white/10 p-6 text-sm text-[#A39C8E]">
              {errorMsg || (isAr ? 'لا توجد أخبار متاحة حالياً.' : 'No news articles available.')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#0E1117]/80 border border-white/10 overflow-hidden flex flex-col justify-between"
                >
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.headline}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-40 object-cover"
                    />
                  )}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-[#F5EFE0] leading-snug">
                        {item.headline}
                      </h3>
                      <p className="text-xs text-[#9B9588] line-clamp-2">{item.description}</p>
                    </div>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-[#34D399] hover:text-[#6EE7B7] inline-flex items-center gap-1"
                      >
                        <span>{isAr ? 'قراءة الخبر الرسمي' : 'Read Official Article'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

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
