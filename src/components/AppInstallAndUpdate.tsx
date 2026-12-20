import React, {useState} from 'react';
import {Download, RefreshCw, Share2, Smartphone, WifiOff, X} from 'lucide-react';
import {AppLanguage} from '../types/iptv';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface PhoneInstallGuideModalProps {
  open: boolean;
  language: AppLanguage;
  isIOS: boolean;
  isInstallable: boolean;
  onNativeInstall: () => void;
  onClose: () => void;
}

export const PhoneInstallGuideModal: React.FC<PhoneInstallGuideModalProps> = ({
  open,
  language,
  isIOS,
  isInstallable,
  onNativeInstall,
  onClose,
}) => {
  const isAr = language === 'ar';
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#101015] border border-[#D4AF37]/40 p-6 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#F5EFE0]">
                {isAr ? 'تثبيت haydi 3d على الهاتف' : 'Install haydi 3d on Phone'}
              </h3>
              <p className="text-xs text-[#9B9588]">
                {isAr ? 'يتحدث تلقائياً عند كل فتح للتطبيق' : 'Auto-updates every time you open the app'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#9B9588] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isInstallable && (
          <button
            type="button"
            onClick={() => {
              onNativeInstall();
              onClose();
            }}
            className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#ECD279] text-[#070709] text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>{isAr ? 'تثبيت التطبيق الآن بضغطة واحدة' : 'Install App in One Tap'}</span>
          </button>
        )}

        <div className="space-y-4">
          {/* Android Instructions */}
          <div
            className={`rounded-xl border p-4 space-y-2 ${
              !isIOS
                ? 'bg-[#15151E] border-[#D4AF37]/40'
                : 'bg-[#0C0C11] border-white/10'
            }`}
          >
            <div className="text-xs font-semibold text-[#ECD279]">
              {isAr ? 'هواتف أندرويد (Android / Chrome)' : 'Android (Chrome / Edge)'}
            </div>
            <ol className="text-xs text-[#C7C0B2] space-y-1.5 list-decimal list-inside leading-relaxed">
              {isAr ? (
                <>
                  <li>افتح رابط التطبيق مباشرة في متصفح Chrome.</li>
                  <li>اضغط القائمة (⋮) في أعلى المتصفح.</li>
                  <li>اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</li>
                </>
              ) : (
                <>
                  <li>Open the app link directly in Chrome.</li>
                  <li>Tap the menu icon (⋮) in the top corner.</li>
                  <li>Tap &ldquo;Install app&rdquo; or &ldquo;Add to Home screen&rdquo;.</li>
                </>
              )}
            </ol>
          </div>

          {/* iOS Instructions */}
          <div
            className={`rounded-xl border p-4 space-y-2 ${
              isIOS
                ? 'bg-[#15151E] border-[#D4AF37]/40'
                : 'bg-[#0C0C11] border-white/10'
            }`}
          >
            <div className="text-xs font-semibold text-[#ECD279] flex items-center gap-1.5">
              <Share2 className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{isAr ? 'هواتف آيفون وآيباد (iOS Safari)' : 'iPhone & iPad (Safari)'}</span>
            </div>
            <ol className="text-xs text-[#C7C0B2] space-y-1.5 list-decimal list-inside leading-relaxed">
              {isAr ? (
                <>
                  <li>افتح رابط التطبيق في متصفح Safari.</li>
                  <li>اضغط زر المشاركة (⬆️) في شريط المتصفح السفلي.</li>
                  <li>مرّر للأسفل واختر «إضافة إلى الشاشة الرئيسية» ثم «إضافة».</li>
                </>
              ) : (
                <>
                  <li>Open the app link in Safari.</li>
                  <li>Tap the Share button in the toolbar.</li>
                  <li>Scroll down and tap &ldquo;Add to Home Screen&rdquo;, then &ldquo;Add&rdquo;.</li>
                </>
              )}
            </ol>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[42px] rounded-xl bg-[#181820] border border-white/10 text-xs font-medium text-[#F5EFE0] hover:border-[#D4AF37]/60"
        >
          {isAr ? 'حسناً' : 'Done'}
        </button>
      </div>
    </div>
  );
};

interface CompactInstallButtonProps {
  language: AppLanguage;
}

export const CompactInstallButton: React.FC<CompactInstallButtonProps> = ({language}) => {
  const isAr = language === 'ar';
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) return null;

  const handleClick = () => {
    if (isInstallable) {
      install();
    } else {
      setGuideOpen(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={isAr ? 'تثبيت التطبيق' : 'Install App'}
        title={isAr ? 'تثبيت التطبيق على الهاتف' : 'Install app on phone'}
        className="min-h-[38px] px-2.5 flex items-center gap-1.5 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#ECD279] text-[11px] font-medium hover:bg-[#D4AF37]/25 transition-colors whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        <span>{isAr ? 'تثبيت' : 'Install'}</span>
      </button>

      <PhoneInstallGuideModal
        open={guideOpen}
        language={language}
        isIOS={isIOS}
        isInstallable={isInstallable}
        onNativeInstall={install}
        onClose={() => setGuideOpen(false)}
      />
    </>
  );
};

interface AutoUpdateToastProps {
  language: AppLanguage;
  updateAvailable: boolean;
  isOnline: boolean;
  onApplyNow: () => void;
}

export const AutoUpdateToast: React.FC<AutoUpdateToastProps> = ({
  language,
  updateAvailable,
  isOnline,
  onApplyNow,
}) => {
  const isAr = language === 'ar';

  if (updateAvailable) {
    return (
      <div className="fixed bottom-16 md:bottom-6 start-4 end-4 md:start-auto md:end-6 z-50 md:max-w-sm rounded-2xl bg-[#111118]/95 backdrop-blur-xl border border-[#D4AF37] p-4 shadow-2xl flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <RefreshCw className="w-4 h-4 text-[#D4AF37] animate-spin shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#ECD279]">
              {isAr ? 'يتوفر تحديث جديد للتطبيق' : 'New Update Available'}
            </div>
            <div className="text-[11px] text-[#C7C0B2]">
              {isAr ? 'جارٍ التحديث تلقائياً...' : 'Updating automatically...'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onApplyNow}
          className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#070709] text-[11px] font-semibold whitespace-nowrap shrink-0"
        >
          {isAr ? 'الآن' : 'Now'}
        </button>
      </div>
    );
  }

  if (!isOnline) {
    return (
      <div className="fixed bottom-16 md:bottom-6 start-4 z-50 rounded-xl bg-[#181410]/95 border border-amber-500/50 px-3.5 py-2 flex items-center gap-2 text-xs text-amber-200 shadow-xl">
        <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span>{isAr ? 'لا يوجد اتصال — يعمل الوضع دون إنترنت' : 'Offline mode — cached data active'}</span>
      </div>
    );
  }

  return null;
};
