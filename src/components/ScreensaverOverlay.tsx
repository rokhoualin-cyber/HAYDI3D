import React, {useEffect, useState} from 'react';
import {AppLanguage} from '../types/iptv';
import {ALL_60_BACKGROUNDS} from '../data/backgrounds3d';
import {Dynamic3DBackground} from './Dynamic3DBackground';

interface ScreensaverOverlayProps {
  active: boolean;
  language: AppLanguage;
  initialBgIndex: number;
  onExit: () => void;
}

export const ScreensaverOverlay: React.FC<ScreensaverOverlayProps> = ({
  active,
  language,
  initialBgIndex,
  onExit,
}) => {
  const isAr = language === 'ar';
  const [now, setNow] = useState(() => new Date());
  const [bgIndex, setBgIndex] = useState(initialBgIndex);

  useEffect(() => {
    if (!active) return;
    setBgIndex(initialBgIndex);
    setNow(new Date());

    const clockTimer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);

    // Smoothly cycle through all 60 3D backgrounds every 15s inside screensaver
    const bgTimer = window.setInterval(() => {
      setBgIndex((prev) => (prev + 1) % ALL_60_BACKGROUNDS.length);
    }, 15_000);

    const handleKey = () => onExit();
    window.addEventListener('keydown', handleKey);

    return () => {
      window.clearInterval(clockTimer);
      window.clearInterval(bgTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [active, initialBgIndex, onExit]);

  if (!active) return null;

  const bg = ALL_60_BACKGROUNDS[bgIndex % ALL_60_BACKGROUNDS.length];
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');

  const dateText = now.toLocaleDateString(isAr ? 'ar' : 'en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div
      role="dialog"
      aria-label={isAr ? 'شاشة التوقف' : 'Screensaver'}
      onClick={onExit}
      onTouchStart={onExit}
      onMouseMove={onExit}
      className="fixed inset-0 z-[100] bg-[#070709] cursor-pointer overflow-hidden flex flex-col items-center justify-center select-none"
    >
      <Dynamic3DBackground background={bg} className="!z-0" />

      {/* Centered Giant Luxury Clock */}
      <div className="relative z-10 text-center px-6 space-y-5">
        <div
          dir="ltr"
          className="font-mono-tabular text-6xl sm:text-8xl md:text-9xl font-semibold tracking-tight text-[#FFF8E7] drop-shadow-[0_12px_40px_rgba(0,0,0,0.85)] flex items-baseline justify-center gap-2"
        >
          <span>{hours}</span>
          <span className="text-[#D4AF37] animate-pulse">:</span>
          <span>{minutes}</span>
          <span className="text-3xl sm:text-5xl md:text-6xl text-[#ECD279]/90 font-normal ms-1">
            {seconds}
          </span>
        </div>

        <div className="text-base sm:text-xl font-medium text-[#E5DEC9] tracking-wide drop-shadow-[0_4px_18px_rgba(0,0,0,0.9)]">
          {dateText}
        </div>

        <div className="text-xs sm:text-sm text-[#D4AF37]/90 font-display tracking-widest uppercase drop-shadow-[0_2px_12px_rgba(0,0,0,0.9)]">
          haydi 3d · {isAr ? bg.titleAr : bg.titleEn}
        </div>
      </div>

      <div className="absolute bottom-8 z-10 text-xs text-[#C7C0B2]/75 tracking-wide">
        {isAr ? 'المس الشاشة أو اضغط أي زر للمتابعة' : 'Touch or press any key to resume'}
      </div>
    </div>
  );
};
