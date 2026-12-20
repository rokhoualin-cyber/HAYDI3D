import React, {useEffect, useState} from 'react';
import {AppLanguage} from '../types/iptv';

interface SplashIntroProps {
  language: AppLanguage;
  onFinish: () => void;
}

const INTRO_DURATION_MS = 7000;
const APP_COVER_URL = '/src/assets/images/app_cover_modern.jpg';

const PARTICLES = Array.from({length: 18}, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 94}%`,
  top: `${(i * 29 + 11) % 88}%`,
  size: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
  delay: `${(i * 0.35).toFixed(2)}s`,
  duration: `${(4.2 + (i % 4) * 0.8).toFixed(1)}s`,
}));

export const SplashIntro: React.FC<SplashIntroProps> = ({language, onFinish}) => {
  const isAr = language === 'ar';
  const [elapsed, setElapsed] = useState(0);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const start = Date.now();
    const tick = window.setInterval(() => {
      const next = Math.min(INTRO_DURATION_MS, Date.now() - start);
      setElapsed(next);
      if (next >= INTRO_DURATION_MS) {
        window.clearInterval(tick);
      }
    }, 50);

    const fadeTimer = window.setTimeout(() => {
      setExiting(true);
    }, INTRO_DURATION_MS - 650);

    const doneTimer = window.setTimeout(() => {
      onFinish();
    }, INTRO_DURATION_MS);

    return () => {
      window.clearInterval(tick);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  const progress = Math.min(100, (elapsed / INTRO_DURATION_MS) * 100);
  const secondsLeft = Math.max(0, Math.ceil((INTRO_DURATION_MS - elapsed) / 1000));

  const handleSkip = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(onFinish, 300);
  };

  return (
    <div
      role="presentation"
      className={`fixed inset-0 z-[200] bg-[#050507] overflow-hidden flex flex-col items-center justify-center transition-opacity duration-700 ease-out select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Modern Sculpted Gold 3D Cover Backdrop */}
      <img
        src={APP_COVER_URL}
        alt="haydi 3d cover"
        className="absolute inset-0 w-full h-full object-cover object-center splash-cover-zoom"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(5,5,7,0.35)_0%,rgba(5,5,7,0.78)_62%,rgba(5,5,7,0.96)_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050507] via-transparent to-[#050507]/70" />

      {/* Ambient Floating Gold Dust Particles */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute rounded-full bg-[#ECD279] splash-particle"
            style={{
              left: p.left,
              top: p.top,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: p.delay,
              animationDuration: p.duration,
            }}
          />
        ))}
      </div>

      {/* Skip Button */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-6 end-6 z-20 px-4 py-1.5 rounded-full bg-black/45 hover:bg-[#D4AF37] border border-[#D4AF37]/45 text-xs font-medium text-[#ECD279] hover:text-[#070709] backdrop-blur-md transition-colors"
      >
        {isAr ? `تخطي (${secondsLeft})` : `Skip (${secondsLeft}s)`}
      </button>

      {/* Center Animated 3D Logo Mark & Shimmer Wordmark */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-6">
        {/* Glowing Animated 3D Prism Emblem */}
        <div className="relative flex items-center justify-center splash-emblem-enter">
          <div className="absolute w-36 h-36 sm:w-44 sm:h-44 rounded-full bg-[#D4AF37]/25 blur-3xl animate-pulse" />
          <div className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-3xl border border-[#ECD279]/55 bg-[#09090D]/60 backdrop-blur-xl shadow-[0_0_60px_rgba(212,175,55,0.35)] flex items-center justify-center overflow-hidden">
            <svg viewBox="0 0 100 100" className="w-16 h-16 sm:w-20 sm:h-20" aria-hidden="true">
              <defs>
                <linearGradient id="haydiGold" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFF0B8" />
                  <stop offset="48%" stopColor="#D4AF37" />
                  <stop offset="100%" stopColor="#8F6B1E" />
                </linearGradient>
              </defs>
              <polygon
                points="28,18 82,50 28,82"
                fill="none"
                stroke="url(#haydiGold)"
                strokeWidth="5.5"
                strokeLinejoin="round"
                className="splash-draw-prism"
              />
              <polygon
                points="38,32 68,50 38,68"
                fill="url(#haydiGold)"
                opacity="0.92"
              />
            </svg>
            <div className="splash-sheen" />
          </div>
        </div>

        {/* Modern Shimmering Wordmark */}
        <div className="space-y-2 splash-title-enter" dir="ltr">
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl font-bold tracking-wider splash-gold-text">
            haydi <span className="font-light">3d</span>
          </h1>
          <p className="text-xs sm:text-sm tracking-[0.38em] uppercase text-[#D6CFC2]/90">
            {isAr ? 'سينما المستقبل · بث مباشر 4K' : 'CINEMA · LIVE TV · 4K'}
          </p>
        </div>

        {/* Subtle 7-Second Animated Gold Progress Line */}
        <div className="w-56 sm:w-72 pt-4 space-y-2 splash-title-enter">
          <div className="h-[3px] rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#8F6B1E] via-[#ECD279] to-[#FFF0B8] rounded-full transition-[width] duration-75 ease-linear shadow-[0_0_12px_#ECD279]"
              style={{width: `${progress}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#D4AF37]/85">
            <span>{isAr ? 'جارٍ تهيئة القنوات والخلفيات 3D...' : 'Preparing live channels & 3D stage...'}</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
