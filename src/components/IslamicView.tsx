import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  BookOpen,
  Clock,
  Moon,
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import {AppLanguage} from '../types/iptv';

interface IslamicViewProps {
  language: AppLanguage;
}

interface PrayerTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
}

interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  revelationType: string;
}

interface AyahItem {
  numberInSurah: number;
  text: string;
  audio?: string;
}

interface AzkarItem {
  id: string;
  category: 'morning' | 'evening' | 'tasbih';
  text: string;
  target: number;
}

const AUTHENTIC_AZKAR: AzkarItem[] = [
  {id: 'az-1', category: 'morning', text: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', target: 1},
  {id: 'az-2', category: 'morning', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', target: 100},
  {id: 'az-3', category: 'evening', text: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ', target: 1},
  {id: 'az-4', category: 'evening', text: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', target: 3},
  {id: 'az-5', category: 'tasbih', text: 'سُبْحَانَ اللَّهِ', target: 33},
  {id: 'az-6', category: 'tasbih', text: 'الْحَمْدُ لِلَّهِ', target: 33},
  {id: 'az-7', category: 'tasbih', text: 'اللَّهُ أَكْبَرُ', target: 34},
  {id: 'az-8', category: 'tasbih', text: 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', target: 10},
];

const ISLAMIC_RADIOS = [
  {id: 'rad-makkah', nameAr: 'إذاعة القرآن الكريم — البث المباشر', nameEn: 'Live Quran Radio', url: 'https://stream.radiojar.com/8s5u5tpdtwzuv'},
  {id: 'rad-alafasy', nameAr: 'تلاوات مشاري راشد العفاسي', nameEn: 'Mishary Alafasy Recitation', url: 'https://backup.qurango.net/radio/mishary_alafasi'},
  {id: 'rad-abdulbasit', nameAr: 'تلاوات عبد الباسط عبد الصمد', nameEn: 'Abdulbasit Abdussamad', url: 'https://backup.qurango.net/radio/abdulbasit_abdulsamad_mojawwad'},
  {id: 'rad-sudais', nameAr: 'تلاوات عبد الرحمن السديس', nameEn: 'Abdulrahman Al-Sudais', url: 'https://backup.qurango.net/radio/abdulrahman_alsudaes'},
  {id: 'rad-trabulsi', nameAr: 'تلاوات أحمد الطرابلسي', nameEn: 'Ahmed Al-Trabulsi', url: 'https://backup.qurango.net/radio/ahmed_altrabulsi'},
  {id: 'rad-tarateel', nameAr: 'تراتيل قصيرة خاشعة', nameEn: 'Short Recitations Radio', url: 'https://backup.qurango.net/radio/tarateel'},
];

const QUICK_CITIES: {labelAr: string; city: string; country: string}[] = [
  {labelAr: 'الجزائر', city: 'Algiers', country: 'Algeria'},
  {labelAr: 'وهران', city: 'Oran', country: 'Algeria'},
  {labelAr: 'قسنطينة', city: 'Constantine', country: 'Algeria'},
  {labelAr: 'تونس', city: 'Tunis', country: 'Tunisia'},
  {labelAr: 'الدار البيضاء', city: 'Casablanca', country: 'Morocco'},
  {labelAr: 'القاهرة', city: 'Cairo', country: 'Egypt'},
  {labelAr: 'مكة المكرمة', city: 'Makkah', country: 'Saudi Arabia'},
  {labelAr: 'باريس', city: 'Paris', country: 'France'},
];

const PRAYER_NAMES_AR: Record<keyof PrayerTimings, string> = {
  Fajr: 'الفجر',
  Sunrise: 'الشروق',
  Dhuhr: 'الظهر',
  Asr: 'العصر',
  Maghrib: 'المغرب',
  Isha: 'العشاء',
};

const STORAGE_KEYS = {
  city: 'haydi3d_islamic_city_v1',
  country: 'haydi3d_islamic_country_v1',
  azkarCounts: 'haydi3d_azkar_counts_v1',
  lastSurah: 'haydi3d_last_surah_v1',
};

export const IslamicView: React.FC<IslamicViewProps> = ({language}) => {
  const isAr = language === 'ar';
  const [subTab, setSubTab] = useState<'prayers' | 'quran' | 'azkar' | 'radio'>('prayers');

  // Prayer Times state (AlAdhan free public API)
  const [city, setCity] = useState(() => localStorage.getItem(STORAGE_KEYS.city) || 'Algiers');
  const [country, setCountry] = useState(() => localStorage.getItem(STORAGE_KEYS.country) || 'Algeria');
  const [timings, setTimings] = useState<PrayerTimings | null>(null);
  const [hijriDate, setHijriDate] = useState('');
  const [prayerLoading, setPrayerLoading] = useState(false);
  const [prayerError, setPrayerError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());

  // Quran state (AlQuran Cloud free public API)
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [surahQuery, setSurahQuery] = useState('');
  const [selectedSurah, setSelectedSurah] = useState<number>(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEYS.lastSurah));
    return saved >= 1 && saved <= 114 ? saved : 1;
  });
  const [ayahs, setAyahs] = useState<AyahItem[]>([]);
  const [quranLoading, setQuranLoading] = useState(false);
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Azkar state
  const [azkarFilter, setAzkarFilter] = useState<'morning' | 'evening' | 'tasbih'>('tasbih');
  const [azkarCounts, setAzkarCounts] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.azkarCounts);
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  // Radio state
  const [activeRadioId, setActiveRadioId] = useState<string | null>(null);
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.azkarCounts, JSON.stringify(azkarCounts));
    } catch {
      // Ignore storage errors
    }
  }, [azkarCounts]);

  const fetchPrayers = useCallback(async (c: string, co: string) => {
    setPrayerLoading(true);
    setPrayerError(null);
    try {
      localStorage.setItem(STORAGE_KEYS.city, c);
      localStorage.setItem(STORAGE_KEYS.country, co);
      const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(c)}&country=${encodeURIComponent(co)}&method=19`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const t = json?.data?.timings;
      if (t) {
        setTimings({
          Fajr: String(t.Fajr).slice(0, 5),
          Sunrise: String(t.Sunrise).slice(0, 5),
          Dhuhr: String(t.Dhuhr).slice(0, 5),
          Asr: String(t.Asr).slice(0, 5),
          Maghrib: String(t.Maghrib).slice(0, 5),
          Isha: String(t.Isha).slice(0, 5),
        });
      }
      const h = json?.data?.date?.hijri;
      if (h) {
        setHijriDate(`${h.day} ${isAr ? h.month?.ar : h.month?.en} ${h.year}`);
      }
    } catch {
      setPrayerError(
        isAr
          ? 'تعذر جلب مواقيت الصلاة حالياً — تحقق من اسم المدينة والاتصال.'
          : 'Unable to load prayer times right now. Check the city name and connection.'
      );
    } finally {
      setPrayerLoading(false);
    }
  }, [isAr]);

  useEffect(() => {
    fetchPrayers(city, country);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadSurahList = useCallback(async () => {
    if (surahs.length > 0) return;
    try {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      const json = await res.json();
      if (Array.isArray(json?.data)) {
        setSurahs(json.data);
      }
    } catch {
      // Ignore quietly
    }
  }, [surahs.length]);

  const loadSurah = useCallback(async (num: number) => {
    setSelectedSurah(num);
    localStorage.setItem(STORAGE_KEYS.lastSurah, String(num));
    setQuranLoading(true);
    setPlayingAyah(null);
    if (audioRef.current) {
      audioRef.current.pause();
    }
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${num}/ar.alafasy`);
      const json = await res.json();
      const rawAyahs = Array.isArray(json?.data?.ayahs) ? json.data.ayahs : [];
      setAyahs(
        rawAyahs.map((a: any) => ({
          numberInSurah: a.numberInSurah,
          text: a.text,
          audio: a.audio,
        }))
      );
    } catch {
      setAyahs([]);
    } finally {
      setQuranLoading(false);
    }
  }, []);

  useEffect(() => {
    if (subTab === 'quran') {
      loadSurahList();
      if (ayahs.length === 0) {
        loadSurah(selectedSurah);
      }
    }
  }, [subTab, loadSurahList, loadSurah, ayahs.length, selectedSurah]);

  const playAyahAudio = (ayah: AyahItem) => {
    if (!ayah.audio) return;
    setAudioError(null);
    if (playingAyah === ayah.numberInSurah && audioRef.current) {
      audioRef.current.pause();
      setPlayingAyah(null);
      return;
    }
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;
    audio.src = ayah.audio;
    audio.onended = () => {
      const next = ayahs.find((a) => a.numberInSurah === ayah.numberInSurah + 1);
      if (next?.audio) {
        playAyahAudio(next);
      } else {
        setPlayingAyah(null);
      }
    };
    audio.play().catch(() => {
      setPlayingAyah(null);
      setAudioError(
        isAr
          ? 'تعذر تشغيل التلاوة الصوتية حالياً — تحقق من الاتصال أو اضغط مجدداً.'
          : 'Unable to play audio recitation right now — check connection and retry.'
      );
    });
    setPlayingAyah(ayah.numberInSurah);
  };

  const toggleRadio = (radio: {id: string; url: string}) => {
    setAudioError(null);
    if (!radioAudioRef.current) {
      radioAudioRef.current = new Audio();
    }
    const el = radioAudioRef.current;
    if (activeRadioId === radio.id) {
      el.pause();
      setActiveRadioId(null);
      return;
    }
    el.src = radio.url;
    el.play().catch(() => {
      setActiveRadioId(null);
      setAudioError(
        isAr
          ? 'تعذر الاتصال بهذه الإذاعة الآن — جرّب إذاعة أخرى أو أعد المحاولة.'
          : 'Unable to connect to this radio stream right now — try another station.'
      );
    });
    setActiveRadioId(radio.id);
  };

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      radioAudioRef.current?.pause();
    };
  }, []);

  const nextPrayerInfo = useMemo(() => {
    if (!timings) return null;
    const now = new Date(nowMs);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const order: (keyof PrayerTimings)[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    for (const key of order) {
      const [h, m] = timings[key].split(':').map(Number);
      const mins = h * 60 + m;
      if (mins > nowMin) {
        const diff = mins - nowMin;
        return {
          key,
          time: timings[key],
          hours: Math.floor(diff / 60),
          minutes: diff % 60,
        };
      }
    }
    return {key: 'Fajr' as const, time: timings.Fajr, hours: 0, minutes: 0};
  }, [timings, nowMs]);

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.name.includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        String(s.number) === q
    );
  }, [surahs, surahQuery]);

  const activeSurahMeta = surahs.find((s) => s.number === selectedSurah);

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      {/* Header Banner */}
      <section className="rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#0F120E]/90 via-[#0B0D0F]/90 to-[#141008]/90 backdrop-blur-md p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-xs font-medium text-[#ECD279]">
            <Moon className="w-4 h-4 text-[#D4AF37]" />
            <span>HAYDI3D ISLAMIC</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'الركن الإسلامي والقرآن الكريم' : 'Islamic & Quran Hub'}
          </h1>
          <p className="text-sm text-[#C7C0B2]">
            {isAr
              ? 'مواقيت الصلاة الحية، القرآن الكريم كاملاً بالصوت، الأذكار اليومية، وإذاعات القرآن المباشرة.'
              : 'Live prayer times, full Holy Quran reader & audio recitation, daily Azkar, and live Quran radios.'}
          </p>
        </div>
        {hijriDate && (
          <div className="px-4 py-2 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/35 text-xs font-medium text-[#ECD279] whitespace-nowrap">
            {hijriDate}
          </div>
        )}
      </section>

      {/* Sub Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          {id: 'prayers' as const, labelAr: 'مواقيت الصلاة', labelEn: 'Prayer Times', Icon: Clock},
          {id: 'quran' as const, labelAr: 'القرآن الكريم', labelEn: 'Holy Quran', Icon: BookOpen},
          {id: 'azkar' as const, labelAr: 'الأذكار والتسبيح', labelEn: 'Azkar & Tasbih', Icon: Sparkles},
          {id: 'radio' as const, labelAr: 'إذاعات القرآن', labelEn: 'Quran Radio', Icon: Radio},
        ].map(({id, labelAr, labelEn, Icon}) => (
          <button
            key={id}
            type="button"
            data-tv-focusable="true"
            onClick={() => setSubTab(id)}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-medium flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
              subTab === id
                ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                : 'bg-[#101016] border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/50'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{isAr ? labelAr : labelEn}</span>
          </button>
        ))}
      </div>

      {/* Prayer Times */}
      {subTab === 'prayers' && (
        <section className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchPrayers(city.trim() || 'Algiers', country.trim() || 'Algeria');
            }}
            className="flex flex-wrap items-end gap-3 rounded-2xl bg-[#101016]/85 border border-white/10 p-4"
          >
            <div className="flex-1 min-w-[140px] space-y-1">
              <label className="text-[11px] text-[#A39C8E]">{isAr ? 'المدينة' : 'City'}</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#171720] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0]"
              />
            </div>
            <div className="flex-1 min-w-[140px] space-y-1">
              <label className="text-[11px] text-[#A39C8E]">{isAr ? 'الدولة' : 'Country'}</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#171720] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0]"
              />
            </div>
            <button
              type="submit"
              disabled={prayerLoading}
              className="min-h-[40px] px-5 rounded-lg bg-[#D4AF37] text-[#070709] text-xs font-semibold flex items-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${prayerLoading ? 'animate-spin' : ''}`} />
              <span>{isAr ? 'تحديث المواقيت' : 'Update'}</span>
            </button>
          </form>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {QUICK_CITIES.map((qc) => {
              const active = city.toLowerCase() === qc.city.toLowerCase();
              return (
                <button
                  key={qc.city}
                  type="button"
                  onClick={() => {
                    setCity(qc.city);
                    setCountry(qc.country);
                    fetchPrayers(qc.city, qc.country);
                  }}
                  className={`min-h-[34px] px-3 rounded-lg text-xs whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#D4AF37]/25 border border-[#D4AF37] text-[#ECD279]'
                      : 'bg-[#111118] border border-white/10 text-[#C7C0B2] hover:border-[#D4AF37]/40'
                  }`}
                >
                  {isAr ? qc.labelAr : qc.city}
                </button>
              );
            })}
          </div>

          {nextPrayerInfo && timings && (
            <div className="rounded-2xl bg-[#12110B] border border-[#D4AF37]/45 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-[#A39C8E]">{isAr ? 'الصلاة القادمة' : 'Next Prayer'}</div>
                <div className="font-display text-3xl text-[#ECD279] font-semibold">
                  {isAr ? PRAYER_NAMES_AR[nextPrayerInfo.key] : nextPrayerInfo.key} · {nextPrayerInfo.time}
                </div>
              </div>
              {(nextPrayerInfo.hours > 0 || nextPrayerInfo.minutes > 0) && (
                <div className="font-mono-tabular text-lg font-bold text-[#F5EFE0]">
                  {isAr
                    ? `بعد ${nextPrayerInfo.hours}س ${nextPrayerInfo.minutes}د`
                    : `in ${nextPrayerInfo.hours}h ${nextPrayerInfo.minutes}m`}
                </div>
              )}
            </div>
          )}

          {prayerError ? (
            <div className="rounded-xl bg-[#121219] border border-white/10 p-5 text-sm text-[#D6CFC2]">
              {prayerError}
            </div>
          ) : timings ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {(Object.keys(timings) as (keyof PrayerTimings)[]).map((key) => {
                const isNext = nextPrayerInfo?.key === key;
                return (
                  <div
                    key={key}
                    className={`rounded-2xl p-5 text-center border space-y-1.5 ${
                      isNext
                        ? 'bg-[#D4AF37]/15 border-[#D4AF37]'
                        : 'bg-[#101016]/85 border-white/10'
                    }`}
                  >
                    <div className="text-xs font-medium text-[#C7C0B2]">
                      {isAr ? PRAYER_NAMES_AR[key] : key}
                    </div>
                    <div className="font-mono-tabular text-2xl font-bold text-[#ECD279]">
                      {timings[key]}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </section>
      )}

      {/* Holy Quran Reader & Audio Recitation */}
      {subTab === 'quran' && (
        <section className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6">
          <div className="rounded-2xl bg-[#101016]/85 border border-white/10 p-4 flex flex-col max-h-[600px]">
            <div className="relative mb-3">
              <Search className="w-3.5 h-3.5 text-[#D4AF37] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={surahQuery}
                onChange={(e) => setSurahQuery(e.target.value)}
                placeholder={isAr ? 'ابحث باسم السورة أو رقمها...' : 'Search Surah...'}
                className="w-full min-h-[38px] ps-9 pe-3 rounded-lg bg-[#171720] border border-white/10 text-xs text-[#F5EFE0]"
              />
            </div>
            <div className="overflow-y-auto space-y-1 flex-1">
              {filteredSurahs.map((s) => (
                <button
                  key={s.number}
                  type="button"
                  onClick={() => loadSurah(s.number)}
                  className={`w-full px-3 py-2 rounded-lg text-start flex items-center justify-between gap-2 text-xs transition-colors ${
                    s.number === selectedSurah
                      ? 'bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#ECD279]'
                      : 'hover:bg-white/5 text-[#E5DEC9]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-mono-tabular text-[#D4AF37] w-6">{s.number}</span>
                    <span className="truncate font-medium">{s.name}</span>
                  </span>
                  <span className="text-[10px] text-[#8C8577] shrink-0">{s.numberOfAyahs}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#101016]/85 border border-white/10 p-5 md:p-6 space-y-4 max-h-[600px] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#ECD279]">
                  {activeSurahMeta ? `${activeSurahMeta.name} · ${activeSurahMeta.englishName}` : `Surah ${selectedSurah}`}
                </h2>
                <p className="text-xs text-[#9B9588]">
                  {isAr ? 'تلاوة الشيخ مشاري راشد العفاسي — اضغط على أي آية للاستماع' : 'Recitation: Mishary Alafasy — tap any ayah to listen'}
                </p>
              </div>
              {ayahs[0]?.audio && (
                <button
                  type="button"
                  onClick={() => playAyahAudio(ayahs[0])}
                  className="min-h-[38px] px-4 rounded-xl bg-[#D4AF37] text-[#070709] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5 fill-[#070709]" />
                  <span>{isAr ? 'تشغيل السورة' : 'Play Surah'}</span>
                </button>
              )}
            </div>

            {audioError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-400/40 p-3 text-xs text-rose-200">
                {audioError}
              </div>
            )}

            {quranLoading ? (
              <div className="py-12 text-center text-sm text-[#9B9588]">
                {isAr ? 'جارٍ تحميل السورة...' : 'Loading Surah...'}
              </div>
            ) : (
              <div className="space-y-3" dir="rtl">
                {ayahs.map((ayah) => {
                  const isPlaying = playingAyah === ayah.numberInSurah;
                  return (
                    <button
                      key={ayah.numberInSurah}
                      type="button"
                      onClick={() => playAyahAudio(ayah)}
                      className={`w-full text-right p-4 rounded-xl border transition-colors flex items-start justify-between gap-3 ${
                        isPlaying
                          ? 'bg-[#D4AF37]/15 border-[#D4AF37]/60'
                          : 'bg-[#14141C] border-white/5 hover:border-[#D4AF37]/30'
                      }`}
                    >
                      <p className="text-lg md:text-xl leading-loose text-[#F5EFE0] flex-1">
                        {ayah.text}{' '}
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-[#D4AF37]/50 text-[#ECD279] text-xs font-mono-tabular">
                          {ayah.numberInSurah}
                        </span>
                      </p>
                      <span className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0 mt-1 text-[#D4AF37]">
                        {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Daily Azkar & Tasbih Counter */}
      {subTab === 'azkar' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              {[
                {id: 'tasbih' as const, ar: 'التسبيح', en: 'Tasbih'},
                {id: 'morning' as const, ar: 'أذكار الصباح', en: 'Morning'},
                {id: 'evening' as const, ar: 'أذكار المساء', en: 'Evening'},
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAzkarFilter(cat.id)}
                  className={`min-h-[38px] px-4 rounded-lg text-xs font-medium ${
                    azkarFilter === cat.id
                      ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                      : 'bg-[#111116] border border-white/10 text-[#C7C0B2]'
                  }`}
                >
                  {isAr ? cat.ar : cat.en}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setAzkarCounts({})}
              className="min-h-[36px] px-3 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#C7C0B2] flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصفير العداد' : 'Reset'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {AUTHENTIC_AZKAR.filter((a) => a.category === azkarFilter).map((item) => {
              const count = azkarCounts[item.id] || 0;
              const done = count >= item.target;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setAzkarCounts((prev) => ({
                      ...prev,
                      [item.id]: Math.min((prev[item.id] || 0) + 1, item.target),
                    }))
                  }
                  className={`rounded-2xl p-6 text-right border transition-all flex flex-col justify-between gap-4 ${
                    done
                      ? 'bg-[#10B981]/10 border-[#10B981]/50'
                      : 'bg-[#101016]/85 border-white/10 hover:border-[#D4AF37]/60'
                  }`}
                >
                  <p className="text-lg leading-relaxed text-[#F5EFE0]" dir="rtl">
                    {item.text}
                  </p>
                  <div className="flex items-center justify-between text-xs pt-3 border-t border-white/5 w-full">
                    <span className={done ? 'text-emerald-400 font-semibold' : 'text-[#A39C8E]'}>
                      {done
                        ? isAr
                          ? 'مكتمل ✓'
                          : 'Completed ✓'
                        : isAr
                          ? 'اضغط للعدّ'
                          : 'Tap to count'}
                    </span>
                    <span className="font-mono-tabular text-base font-bold text-[#ECD279]">
                      {count} / {item.target}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Live Islamic Radio Stations */}
      {subTab === 'radio' && (
        <section className="space-y-4">
          {audioError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-400/40 p-3 text-xs text-rose-200">
              {audioError}
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ISLAMIC_RADIOS.map((radio) => {
            const playing = activeRadioId === radio.id;
            return (
              <div
                key={radio.id}
                className={`rounded-2xl p-5 border flex items-center justify-between gap-3 transition-all ${
                  playing
                    ? 'bg-[#D4AF37]/15 border-[#D4AF37]'
                    : 'bg-[#101016]/85 border-white/10 hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="text-[11px] text-[#D4AF37] flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5" />
                    <span>{playing ? (isAr ? 'يبث الآن' : 'Playing') : isAr ? 'بث مباشر' : 'Live Audio'}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#F5EFE0] truncate">
                    {isAr ? radio.nameAr : radio.nameEn}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRadio(radio)}
                  className="w-10 h-10 rounded-full bg-[#D4AF37] text-[#070709] flex items-center justify-center shrink-0"
                  aria-label={playing ? 'Pause radio' : 'Play radio'}
                >
                  {playing ? <Pause className="w-4 h-4 fill-[#070709]" /> : <Play className="w-4 h-4 fill-[#070709]" />}
                </button>
              </div>
            );
          })}
          </div>
        </section>
      )}
    </div>
  );
};
