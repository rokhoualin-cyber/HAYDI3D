import {AppLanguage, NavTab} from '../types/iptv';

export interface Translations {
  home: string;
  liveTv: string;
  movies: string;
  series: string;
  kids: string;
  sports: string;
  documentary: string;
  islamic: string;
  epgGuide: string;
  multiScreen: string;
  catchUp: string;
  favorites: string;
  apps: string;
  aiAssistant: string;
  subscriptions: string;
  settings: string;
  searchPlaceholder: string;
  watchNow: string;
  qrConnect: string;
  aiAutoTitle: string;
  aiAutoRefreshing: string;
  officialApps: string;
  continueWatching: string;
  liveNow: string;
  cinemaVault: string;
  allSections: string;
  addSubscription: string;
  refreshAll: string;
  checkStatus: string;
  daysLeft: string;
  unlimited: string;
  expired: string;
  active: string;
  disabled: string;
  connections: string;
  noFavoritesYet: string;
}

const AR: Translations = {
  home: 'الرئيسية',
  liveTv: 'البث المباشر',
  movies: 'الأفلام',
  series: 'المسلسلات',
  kids: 'الأطفال',
  sports: 'الرياضة والمباريات',
  documentary: 'الوثائقيات',
  islamic: 'الإسلاميات والقرآن',
  epgGuide: 'دليل البرامج',
  multiScreen: 'شاشات متعددة',
  catchUp: 'الإعادة والأرشيف',
  favorites: 'المفضلة',
  apps: 'القنوات الرسمية',
  aiAssistant: 'الذكاء التلقائي',
  subscriptions: 'الاشتراكات',
  settings: 'الإعدادات',
  searchPlaceholder: 'ابحث في القنوات، الأفلام، المسلسلات، أو الفئات...',
  watchNow: 'مشاهدة الآن',
  qrConnect: 'ربط عبر QR',
  aiAutoTitle: 'ترشيحات الذكاء التلقائي',
  aiAutoRefreshing: 'جاري تحليل ذوقك واشتراكاتك تلقائياً...',
  officialApps: 'منصات البث الرسمية',
  continueWatching: 'متابعة المشاهدة',
  liveNow: 'يبث الآن مباشرة',
  cinemaVault: 'مكتبة السينما المفتوحة',
  allSections: 'جميع الأقسام',
  addSubscription: 'إضافة اشتراك',
  refreshAll: 'تحديث الكل',
  checkStatus: 'فحص الاتصال',
  daysLeft: 'يوم متبقي',
  unlimited: 'غير محدود',
  expired: 'منتهي',
  active: 'نشط',
  disabled: 'معطل',
  connections: 'الأجهزة المتصلة',
  noFavoritesYet: 'لم تضف أي قنوات أو أفلام للمفضلة بعد.',
};

const EN: Translations = {
  home: 'Home',
  liveTv: 'Live TV',
  movies: 'Movies',
  series: 'Series',
  kids: 'Kids',
  sports: 'Sports',
  documentary: 'Documentaries',
  islamic: 'Islamic & Quran',
  epgGuide: 'TV Guide',
  multiScreen: 'Multi-Screen',
  catchUp: 'Catch-Up',
  favorites: 'Favorites',
  apps: 'Official Apps',
  aiAssistant: 'Smart AI',
  subscriptions: 'Subscriptions',
  settings: 'Settings',
  searchPlaceholder: 'Search live channels, movies, series, or categories...',
  watchNow: 'Watch Now',
  qrConnect: 'QR Connect',
  aiAutoTitle: 'Automatic AI Picks',
  aiAutoRefreshing: 'Automatically analyzing your catalog and subscriptions...',
  officialApps: 'Official Streaming Apps',
  continueWatching: 'Continue Watching',
  liveNow: 'Live Broadcasts',
  cinemaVault: 'Curated Cinema Vault',
  allSections: 'All Sections',
  addSubscription: 'Add Subscription',
  refreshAll: 'Refresh All',
  checkStatus: 'Check Health',
  daysLeft: 'days left',
  unlimited: 'Unlimited',
  expired: 'Expired',
  active: 'Active',
  disabled: 'Paused',
  connections: 'Connections',
  noFavoritesYet: 'No favorites saved yet.',
};

export function getTranslations(lang: AppLanguage): Translations {
  return lang === 'ar' ? AR : EN;
}

export function getNavLabel(tab: NavTab, lang: AppLanguage): string {
  const t = getTranslations(lang);
  const map: Record<NavTab, string> = {
    discover: t.home,
    live: t.liveTv,
    movies: t.movies,
    series: t.series,
    kids: t.kids,
    sports: t.sports,
    documentary: t.documentary,
    islamic: t.islamic,
    epg: t.epgGuide,
    multiscreen: t.multiScreen,
    catchup: t.catchUp,
    favorites: t.favorites,
    apps: t.apps,
    ai: t.aiAssistant,
    sources: t.subscriptions,
    settings: t.settings,
  };
  return map[tab];
}
