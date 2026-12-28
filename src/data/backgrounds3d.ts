import {NavTab} from '../types/iptv';

export type MotionPreset3D = 'drift' | 'orbit' | 'zoom' | 'tilt' | 'horizon';

export interface Background3DItem {
  id: string;
  index: number;
  titleAr: string;
  titleEn: string;
  imageUrl: string;
  filter: string;
  overlayGradient: string;
  orbColorA: string;
  orbColorB: string;
  motion: MotionPreset3D;
}

const IMAGE_POOL = {
  appCover: '/redesign/cover.webp',
  goldWaves: '/src/assets/images/bg_gold_3d_waves.jpg',
  heroCinema: '/src/assets/images/hero_cinema_backdrop_1795869700079.jpg',
  kids3d: '/src/assets/images/bg_kids_3d.jpg',
  sports3d: '/src/assets/images/bg_sports_3d.jpg',
  doc3d: '/src/assets/images/bg_documentary_3d.jpg',
  ocean3d: '/src/assets/images/bg_ocean_3d.jpg',
  nebula3d: '/src/assets/images/bg_nebula_3d.jpg',
  sintel: '/src/assets/images/movie_sintel_poster_1795869700364.jpg',
  tears: '/src/assets/images/movie_tears_steel_1795869701233.jpg',
  cosmos: '/src/assets/images/movie_cosmos_poster_1795869701109.jpg',
};

const MOTIONS: MotionPreset3D[] = ['drift', 'orbit', 'zoom', 'tilt', 'horizon'];

const BASE_SCENES: {
  imageUrl: string;
  nameAr: string;
  nameEn: string;
  hueBase: number;
  orbA: string;
  orbB: string;
}[] = [
  { imageUrl: IMAGE_POOL.appCover, nameAr: 'صحن الزعفران — فناء هايدي 3D', nameEn: 'Saffron Court — HAYDI3D Courtyard', hueBase: 0, orbA: 'rgba(248,203,107,0.30)', orbB: 'rgba(42,140,134,0.26)' },
  { imageUrl: IMAGE_POOL.goldWaves, nameAr: 'أمواج الذهب الملكية', nameEn: 'Imperial Gold Waves', hueBase: 0, orbA: 'rgba(227,166,54,0.28)', orbB: 'rgba(140,95,20,0.20)' },
  { imageUrl: IMAGE_POOL.heroCinema, nameAr: 'قاعة السينما الخاصة', nameEn: 'Private Cinema Hall', hueBase: 0, orbA: 'rgba(248,203,107,0.24)', orbB: 'rgba(80,55,130,0.20)' },
  { imageUrl: IMAGE_POOL.nebula3d, nameAr: 'سديم المجرة الذهبي', nameEn: 'Golden Cosmic Nebula', hueBase: 0, orbA: 'rgba(100,120,255,0.25)', orbB: 'rgba(227,166,54,0.22)' },
  { imageUrl: IMAGE_POOL.doc3d, nameAr: 'الشفق القطبي من المدار', nameEn: 'Orbital Aurora Horizon', hueBase: 0, orbA: 'rgba(34,211,238,0.22)', orbB: 'rgba(227,166,54,0.20)' },
  { imageUrl: IMAGE_POOL.ocean3d, nameAr: 'أعماق المحيط المضيء', nameEn: 'Bioluminescent Abyss', hueBase: 0, orbA: 'rgba(14,165,233,0.25)', orbB: 'rgba(248,203,107,0.18)' },
  { imageUrl: IMAGE_POOL.sports3d, nameAr: 'ملعب الأضواء الليلية', nameEn: 'Floodlit Night Arena', hueBase: 0, orbA: 'rgba(16,185,129,0.25)', orbB: 'rgba(248,203,107,0.20)' },
  { imageUrl: IMAGE_POOL.kids3d, nameAr: 'جزيرة الأحلام السحرية', nameEn: 'Floating Dream Island', hueBase: 0, orbA: 'rgba(251,191,36,0.26)', orbB: 'rgba(139,92,246,0.24)' },
  { imageUrl: IMAGE_POOL.sintel, nameAr: 'قمم الأساطير الجليدية', nameEn: 'Frozen Legend Peaks', hueBase: 0, orbA: 'rgba(244,114,182,0.20)', orbB: 'rgba(227,166,54,0.20)' },
  { imageUrl: IMAGE_POOL.tears, nameAr: 'أفق المستقبل السايبراني', nameEn: 'Neo-Future Skyline', hueBase: 0, orbA: 'rgba(56,189,248,0.22)', orbB: 'rgba(245,158,11,0.20)' },
  { imageUrl: IMAGE_POOL.cosmos, nameAr: 'جزيرة العوالم الموازية', nameEn: 'Parallel Horizon Isle', hueBase: 0, orbA: 'rgba(45,212,191,0.22)', orbB: 'rgba(168,85,247,0.20)' },
];

const ATMOSPHERES: {
  labelAr: string;
  labelEn: string;
  filter: (hue: number) => string;
  tint: string;
}[] = [
  {
    labelAr: 'كلاسيكي',
    labelEn: 'Classic',
    filter: (h) => `hue-rotate(${h}deg) saturate(1.08) brightness(0.72) contrast(1.05)`,
    tint: 'linear-gradient(135deg, rgba(7,7,9,0.72) 0%, rgba(16,14,10,0.48) 50%, rgba(7,7,9,0.78) 100%)',
  },
  {
    labelAr: 'زمردي',
    labelEn: 'Emerald',
    filter: (h) => `hue-rotate(${h + 18}deg) saturate(1.18) brightness(0.68) contrast(1.08)`,
    tint: 'linear-gradient(160deg, rgba(6,18,16,0.70) 0%, rgba(7,7,9,0.52) 55%, rgba(14,12,8,0.80) 100%)',
  },
  {
    labelAr: 'ياقوتي',
    labelEn: 'Sapphire',
    filter: (h) => `hue-rotate(${h - 24}deg) saturate(1.22) brightness(0.70) contrast(1.08)`,
    tint: 'linear-gradient(145deg, rgba(8,14,28,0.72) 0%, rgba(10,10,16,0.50) 55%, rgba(7,7,9,0.80) 100%)',
  },
  {
    labelAr: 'عنبر ليلي',
    labelEn: 'Night Amber',
    filter: (h) => `hue-rotate(${h + 8}deg) sepia(0.22) saturate(1.2) brightness(0.66) contrast(1.10)`,
    tint: 'linear-gradient(180deg, rgba(22,14,6,0.68) 0%, rgba(10,8,6,0.52) 50%, rgba(7,7,9,0.82) 100%)',
  },
  {
    labelAr: 'بنفسجي ملكي',
    labelEn: 'Royal Violet',
    filter: (h) => `hue-rotate(${h + 42}deg) saturate(1.2) brightness(0.68) contrast(1.07)`,
    tint: 'linear-gradient(135deg, rgba(18,8,28,0.72) 0%, rgba(8,8,14,0.50) 50%, rgba(7,7,9,0.80) 100%)',
  },
  {
    labelAr: 'أوبسيديان دافئ',
    labelEn: 'Warm Obsidian',
    filter: (h) => `hue-rotate(${h - 10}deg) saturate(1.02) brightness(0.62) contrast(1.12)`,
    tint: 'linear-gradient(200deg, rgba(18,15,10,0.70) 0%, rgba(7,7,9,0.56) 50%, rgba(12,10,8,0.84) 100%)',
  },
];

// 60 unique rotating 3D backgrounds (10 base scenes × 6 curated cinema color grades)
export const ALL_60_BACKGROUNDS: Background3DItem[] = Array.from({length: 60}, (_, idx) => {
  const scene = BASE_SCENES[idx % BASE_SCENES.length];
  const atm = ATMOSPHERES[Math.floor(idx / BASE_SCENES.length) % ATMOSPHERES.length];
  const motion = MOTIONS[idx % MOTIONS.length];
  return {
    id: `bg-3d-${idx + 1}`,
    index: idx + 1,
    titleAr: `${scene.nameAr} · ${atm.labelAr}`,
    titleEn: `${scene.nameEn} · ${atm.labelEn}`,
    imageUrl: scene.imageUrl,
    filter: atm.filter(scene.hueBase),
    overlayGradient: atm.tint,
    orbColorA: scene.orbA,
    orbColorB: scene.orbB,
    motion,
  };
});

function pick5(indices: number[], prefix: string): Background3DItem[] {
  return indices.slice(0, 5).map((idx, i) => ({
    ...ALL_60_BACKGROUNDS[idx % ALL_60_BACKGROUNDS.length],
    id: `${prefix}-bg-${i + 1}`,
    motion: MOTIONS[i % MOTIONS.length],
  }));
}

// 5 dedicated animated 3D backgrounds for EVERY section
export const SECTION_3D_BACKGROUNDS: Record<NavTab, Background3DItem[]> = {
  discover: pick5([0, 1, 2, 10, 20], 'discover'),
  live: pick5([1, 11, 21, 31, 41], 'live'),
  movies: pick5([7, 1, 17, 27, 37], 'movies'),
  series: pick5([8, 9, 18, 28, 38], 'series'),
  kids: pick5([6, 16, 26, 36, 46], 'kids'),
  sports: pick5([5, 15, 25, 35, 45], 'sports'),
  documentary: pick5([3, 4, 13, 14, 23], 'documentary'),
  islamic: pick5([11, 1, 21, 33, 44], 'islamic'),
  epg: pick5([2, 12, 22, 32, 42], 'epg'),
  multiscreen: pick5([8, 18, 28, 48, 58], 'multiscreen'),
  catchup: pick5([9, 19, 29, 39, 49], 'catchup'),
  favorites: pick5([0, 30, 40, 50, 20], 'favorites'),
  apps: pick5([1, 2, 3, 21, 32], 'apps'),
  ai: pick5([2, 22, 42, 52, 12], 'ai'),
  sources: pick5([0, 10, 20, 30, 50], 'sources'),
  settings: pick5([50, 40, 30, 10, 0], 'settings'),
};
