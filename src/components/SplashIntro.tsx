import React, {useEffect, useState} from 'react';
import {AppLanguage} from '../types/iptv';

interface SplashIntroProps {
  language: AppLanguage;
  onFinish: () => void;
}

const INTRO_DURATION_MS = 7000;
const SPLASH_BG = '/redesign/splash.webp';
const SPLASH_LOGO = '/redesign/logo.webp';

const PARTICLES = Array.from({length: 18}, (_, i) => ({
  id: i,
  left: `${(i * 19 + 7) % 94}%`,
  top: `${(i * 29 + 11) % 88}%`,
  size: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
  delay: `${(i * 0.35).toFixed(2)}s`,
  duration: `${(4.2 + (i % 4) * 0.8).toFixed(1)}s`,
}));

/**
 * Saffron Court — HAYDI3D 2026-12 opening stage.
 * A Persian courtyard at dusk: pine & teal architecture, saffron lanterns,
 * pomegranate accents, and the isometric 3D cube medallion.
 */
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
      className={`saffron-splash fixed inset-0 z-[200] bg-[#041214] overflow-hidden flex flex-col items-center justify-center transition-opacity duration-700 ease-out select-none ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Saffron Court cover artwork */}
      <img
        src={SPLASH_BG}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="absolute inset-0 w-full h-full object-cover object-center splash-cover-zoom"
      />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgba(248,203,107,0.20)_0%,rgba(4,18,20,0.42)_52%,rgba(4,18,20,0.92)_100%)]" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#041214] via-transparent to-[#041214]/70" />
      <div className="saffron-grain pointer-events-none absolute inset-0" />

      {/* Ambient saffron lantern dust */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none">
        {PARTICLES.map((p) => (
          <span
            key={p.id}
            className="absolute rounded-full bg-[#FFD676] splash-particle"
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

      {/* Skip Button — large touch target for TV remotes */}
      <button
        type="button"
        onClick={handleSkip}
        className="absolute top-6 end-6 z-20 min-h-11 px-5 py-2.5 rounded-full bg-[#041214]/60 hover:bg-[#E3A736] border border-[#E3A736]/55 text-xs font-semibold text-[#F8CB6B] hover:text-[#071A1B] backdrop-blur-md transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFD676]"
      >
        {isAr ? `تخطي (${secondsLeft})` : `Skip (${secondsLeft}s)`}
      </button>

      {/* Center medallion & wordmark */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 space-y-6">
        <div className="relative flex items-center justify-center splash-emblem-enter">
          <div className="absolute w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-[#E3A736]/25 blur-3xl animate-pulse" />
          <div className="saffron-glass relative w-32 h-32 sm:w-36 sm:h-36 rounded-[2rem] flex items-center justify-center overflow-hidden">
            <img
              src={SPLASH_LOGO}
              alt=""
              width={104}
              height={104}
              style={{width: 104, height: 104}}
              className="drop-shadow-[0_10px_28px_rgba(0,0,0,0.55)]"
            />
            <div className="splash-sheen" />
          </div>
        </div>

        <div className="space-y-2 splash-title-enter" dir="ltr">
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl font-bold tracking-wide splash-gold-text">
            haydi <span className="font-light">3d</span>
          </h1>
          <p className="text-[11px] sm:text-xs tracking-[0.4em] uppercase text-[#E3D8C2]/90">
            SAFFRON COURT · PREMIUM IPTV
          </p>
          <p dir="rtl" className="text-[13px] sm:text-sm text-[#E3D8C2]/75 pt-1 font-[El_Messiri]">
            {isAr ? 'صحن الزعفران — فناء فارسي يضيء ليلتك' : 'Le patio au safran veille sur vos soirées.'}
          </p>
        </div>

        <div className="w-60 sm:w-80 pt-4 space-y-2 splash-title-enter">
          <div className="h-[3px] rounded-full bg-[#F8EEDB]/12 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#B8741E] via-[#F8CB6B] to-[#FFE7A8] rounded-full transition-[width] duration-75 ease-linear shadow-[0_0_12px_#F8CB6B]"
              style={{width: `${progress}%`}}
            />
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono-tabular text-[#E3A736]/90" dir={isAr ? 'rtl' : 'ltr'}>
            <span>{isAr ? 'جارٍ تجهيز القنوات وفوانيس الفناء...' : 'Lighting the courtyard lanterns...'}</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
