import React, {useState} from 'react';
import {
  Check,
  Copy,
  Download,
  Gauge,
  Globe,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  Smartphone,
  Sparkles,
  Tv,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import {AppLanguage, AppSettings, UserProfile} from '../types/iptv';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {AutoUpdateStatus} from '../hooks/useAutoUpdate';
import {PhoneInstallGuideModal} from './AppInstallAndUpdate';

interface SettingsProfilesViewProps {
  profiles: UserProfile[];
  activeProfile: UserProfile;
  settings: AppSettings;
  updateStatus?: AutoUpdateStatus;
  lastCheckedAt?: number | null;
  onCheckUpdate?: () => void;
  onStartScreensaver?: () => void;
  onReplayIntro?: () => void;
  onNextBackground?: () => void;
  currentBgIndex?: number;
  currentBgTitle?: string;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string, role: 'Family' | 'Kids', pin?: string) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
}

export const SettingsProfilesView: React.FC<SettingsProfilesViewProps> = ({
  profiles,
  activeProfile,
  settings,
  updateStatus = 'idle',
  lastCheckedAt = null,
  onCheckUpdate,
  onStartScreensaver,
  onReplayIntro,
  onNextBackground,
  currentBgIndex = 1,
  currentBgTitle,
  onSelectProfile,
  onCreateProfile,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
}) => {
  const isAr = settings.language === 'ar';
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState<'Family' | 'Kids'>('Family');
  const [newPin, setNewPin] = useState('');
  const [copiedApk, setCopiedApk] = useState(false);

  const [pinPromptProfile, setPinPromptProfile] = useState<UserProfile | null>(null);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');

  // Network speed test state
  const [speedTesting, setSpeedTesting] = useState(false);
  const [speedResult, setSpeedResult] = useState<{pingMs: number; mbps: number} | null>(null);
  const [backupNotice, setBackupNotice] = useState('');

  const handleProfileClick = (profile: UserProfile) => {
    if (profile.pin && profile.id !== activeProfile.id) {
      setPinPromptProfile(profile);
      setPinAttempt('');
      setPinError('');
    } else {
      onSelectProfile(profile.id);
    }
  };

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinPromptProfile) return;
    if (pinAttempt === pinPromptProfile.pin) {
      onSelectProfile(pinPromptProfile.id);
      setPinPromptProfile(null);
    } else {
      setPinError(isAr ? 'رمز PIN غير صحيح.' : 'Incorrect 4-digit PIN.');
    }
  };

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateProfile(newName.trim(), newRole, newPin.trim() || undefined);
    setNewName('');
    setNewPin('');
  };

  const runSpeedTest = async () => {
    setSpeedTesting(true);
    setSpeedResult(null);
    try {
      const p0 = performance.now();
      await fetch('/api/network/ping', {cache: 'no-store'});
      const pingMs = Math.round(performance.now() - p0);

      const s0 = performance.now();
      const res = await fetch('/api/network/speed', {cache: 'no-store'});
      const buf = await res.arrayBuffer();
      const elapsedSec = Math.max(0.01, (performance.now() - s0) / 1000);
      const mbps = Number((((buf.byteLength * 8) / elapsedSec) / 1_000_000).toFixed(1));
      setSpeedResult({pingMs, mbps});
    } catch {
      setSpeedResult({pingMs: 0, mbps: 0});
    } finally {
      setSpeedTesting(false);
    }
  };

  const handleBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      onImportBackup(text);
      setBackupNotice(isAr ? 'تمت استعادة النسخة الاحتياطية بنجاح.' : 'Backup restored successfully.');
    };
    reader.readAsText(file);
  };

  const apkBuildCommands = `npm run build
npx cap add android
npx cap sync android
cd android && ./gradlew assembleRelease`;

  const copyBuildCommands = () => {
    navigator.clipboard?.writeText(apkBuildCommands);
    setCopiedApk(true);
    window.setTimeout(() => setCopiedApk(false), 2000);
  };

  const toggleLanguage = (lang: AppLanguage) => {
    onUpdateSettings({language: lang});
  };

  return (
    <div className="space-y-10 pb-24 md:pb-16">
      <div className="border-b border-white/10 pb-6 space-y-1.5">
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
          {isAr ? 'الملفات الشخصية والإعدادات' : 'Profiles & System Settings'}
        </h1>
        <p className="text-sm text-[#9B9588]">
          {isAr
            ? 'اللغة، الذكاء التلقائي، الرقابة الأبوية، اختبار السرعة، النسخ الاحتياطي، وتصدير Android APK.'
            : 'Language, automatic AI, parental controls, speed test, backup/restore, and Android APK export.'}
        </p>
      </div>

      {/* Language & Auto AI Quick Card */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#101015] border border-white/10 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-[#D4AF37]" />
            <div>
              <div className="text-sm font-semibold text-[#F5EFE0]">
                {isAr ? 'لغة التطبيق' : 'App Language'}
              </div>
              <div className="text-xs text-[#8C8577]">
                {isAr ? 'دعم كامل للاتجاه من اليمين لليسار (RTL)' : 'Full RTL Arabic & English support'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#09090D] border border-white/10">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => toggleLanguage('ar')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                settings.language === 'ar'
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'text-[#A39C8E]'
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => toggleLanguage('en')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                settings.language === 'en'
                  ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                  : 'text-[#A39C8E]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#101015] border border-white/10 p-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#D4AF37]" />
            <div>
              <div className="text-sm font-semibold text-[#F5EFE0]">
                {isAr ? 'الذكاء التلقائي' : 'Automatic Built-In AI'}
              </div>
              <div className="text-xs text-[#8C8577]">
                {isAr ? 'يرتب قوائمك ويختار لك تلقائياً عند التشغيل' : 'Auto-curates lineup & sorts imported playlists'}
              </div>
            </div>
          </div>

          <button
            type="button"
            data-tv-focusable="true"
            role="switch"
            aria-checked={settings.autoAiEnabled}
            onClick={() => onUpdateSettings({autoAiEnabled: !settings.autoAiEnabled})}
            className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
              settings.autoAiEnabled ? 'bg-[#D4AF37]' : 'bg-[#242430]'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-[#070709] transition-transform ${
                settings.autoAiEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </section>

      {/* 60 Rotating 3D Backgrounds & 2-Minute Screensaver Control */}
      {(onStartScreensaver || onNextBackground) && (
        <section className="rounded-2xl bg-[#101015]/80 backdrop-blur-md border border-[#D4AF37]/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-[#F5EFE0]">
              {isAr
                ? 'خلفيات 3D المتحركة وشاشة التوقف (بعد دقيقتين)'
                : '3D Rotating Backdrops & 2-Min Screensaver'}
            </div>
            <div className="text-xs text-[#A39C8E]">
              {isAr
                ? `60 خلفية تتغير تلقائياً كل 60 ثانية · الخلفية الحالية (${currentBgIndex}/60)${currentBgTitle ? ` — ${currentBgTitle}` : ''}`
                : `60 backdrops rotating every 60 seconds · Active (${currentBgIndex}/60)${currentBgTitle ? ` — ${currentBgTitle}` : ''}`}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onNextBackground && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={onNextBackground}
                className="min-h-[40px] px-4 rounded-xl bg-[#181820] border border-white/15 hover:border-[#D4AF37] text-xs font-medium text-[#F5EFE0]"
              >
                {isAr ? 'تغيير الخلفية الآن' : 'Next Backdrop'}
              </button>
            )}
            {onReplayIntro && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={onReplayIntro}
                className="min-h-[40px] px-4 rounded-xl bg-[#181820] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-xs font-medium text-[#ECD279]"
              >
                {isAr ? 'شعار الدخول (7ث)' : 'Replay 7s Intro'}
              </button>
            )}
            {onStartScreensaver && (
              <button
                type="button"
                data-tv-focusable="true"
                onClick={onStartScreensaver}
                className="min-h-[40px] px-4 rounded-xl bg-[#D4AF37] hover:bg-[#ECD279] text-[#070709] text-xs font-semibold"
              >
                {isAr ? 'تشغيل السكرين سيفر' : 'Launch Screensaver'}
              </button>
            )}
          </div>
        </section>
      )}

      {/* User Profiles Section */}
      <section className="space-y-5">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-[#D4AF37]" />
          <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">
            {isAr ? 'الملفات الشخصية' : 'User Profiles'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {profiles.map((p) => {
            const active = p.id === activeProfile.id;
            return (
              <button
                key={p.id}
                type="button"
                data-tv-focusable="true"
                onClick={() => handleProfileClick(p)}
                className={`rounded-2xl p-5 text-start border transition-all flex items-center justify-between gap-4 ${
                  active
                    ? 'bg-[#17171E] border-[#D4AF37]'
                    : 'bg-[#101015] border-white/10 hover:border-[#D4AF37]/50'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#ECD279] to-[#9A7620] text-[#070709] font-bold flex items-center justify-center text-sm shrink-0">
                    {p.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-base font-semibold text-[#F5EFE0] truncate">{p.name}</div>
                    <div className="text-xs text-[#9B9588]">
                      {p.role} · {p.favoriteIds.length} {isAr ? 'مفضلة' : 'favorites'}
                    </div>
                  </div>
                </div>
                {p.pin ? (
                  <Lock className="w-4 h-4 text-[#D4AF37] shrink-0" />
                ) : active ? (
                  <UserCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
                ) : null}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={handleAddProfile}
          className="rounded-2xl bg-[#101015] border border-white/10 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
        >
          <div className="space-y-1">
            <label className="text-xs text-[#A39C8E]">{isAr ? 'اسم الملف الجديد' : 'New Profile Name'}</label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={isAr ? 'مثال: صالة الضيوف' : 'e.g. Guest Lounge'}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#09090D] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A39C8E]">{isAr ? 'نوع الحساب' : 'Profile Mode'}</label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as 'Family' | 'Kids')}
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#09090D] border border-white/10 text-sm text-[#F5EFE0]"
            >
              <option value="Family">{isAr ? 'عائلي' : 'Family'}</option>
              <option value="Kids">{isAr ? 'وضع الأطفال الآمن' : 'Kids Safe Mode'}</option>
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[#A39C8E]">{isAr ? 'رمز PIN اختياري' : 'Optional 4-Digit PIN'}</label>
            <input
              type="password"
              maxLength={4}
              inputMode="numeric"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="PIN"
              className="w-full min-h-[42px] px-3 rounded-xl bg-[#09090D] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm font-mono-tabular text-[#F5EFE0]"
            />
          </div>
          <button
            type="submit"
            data-tv-focusable="true"
            className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] hover:bg-[#ECD279] text-[#070709] text-sm font-semibold flex items-center justify-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إضافة ملف' : 'Add Profile'}</span>
          </button>
        </form>
      </section>

      {/* Speed Test & Backup/Restore */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#101015] border border-white/10 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Gauge className="w-5 h-5 text-[#D4AF37]" />
              <h3 className="text-sm font-semibold text-[#F5EFE0]">
                {isAr ? 'اختبار سرعة الإنترنت والبث' : 'Network & Stream Speed Test'}
              </h3>
            </div>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={runSpeedTest}
              disabled={speedTesting}
              className="px-3.5 py-2 rounded-lg bg-[#D4AF37] text-[#070709] text-xs font-semibold"
            >
              {speedTesting ? '...' : isAr ? 'بدء الفحص' : 'Run Test'}
            </button>
          </div>
          {speedResult ? (
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="rounded-xl bg-[#09090D] border border-white/10 p-3">
                <div className="text-[11px] text-[#8C8577]">Ping</div>
                <div className="font-mono-tabular text-xl font-semibold text-[#ECD279]">
                  {speedResult.pingMs} ms
                </div>
              </div>
              <div className="rounded-xl bg-[#09090D] border border-white/10 p-3">
                <div className="text-[11px] text-[#8C8577]">Throughput</div>
                <div className="font-mono-tabular text-xl font-semibold text-[#ECD279]">
                  {speedResult.mbps} Mbps
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#8C8577]">
              {isAr ? 'افحص جاهزية الشبكة لتشغيل قنوات HD و 4K بدون تقطيع.' : 'Check your connection readiness for HD and 4K IPTV streams.'}
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-[#101015] border border-white/10 p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#D4AF37]" />
            <h3 className="text-sm font-semibold text-[#F5EFE0]">
              {isAr ? 'النسخ الاحتياطي والاستعادة' : 'Backup & Restore'}
            </h3>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onExportBackup}
              className="min-h-[40px] px-4 rounded-xl bg-[#181820] border border-[#D4AF37]/30 text-xs font-medium text-[#ECD279] flex items-center gap-2"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصدير الإعدادات JSON' : 'Export Backup'}</span>
            </button>
            <label className="min-h-[40px] px-4 rounded-xl bg-[#181820] border border-white/15 text-xs font-medium text-[#F5EFE0] flex items-center gap-2 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>{isAr ? 'استعادة نسخة' : 'Restore Backup'}</span>
              <input type="file" accept=".json" onChange={handleBackupFile} className="hidden" />
            </label>
          </div>
          {backupNotice && <p className="text-xs text-[#ECD279]">{backupNotice}</p>}
        </div>
      </section>

      {/* Playback & TV Remote Settings */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Tv className="w-5 h-5 text-[#D4AF37]" />
          <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">
            {isAr ? 'تفضيلات Android TV والمشغل' : 'Android TV & Player Preferences'}
          </h2>
        </div>

        <div className="divide-y divide-white/10 rounded-2xl bg-[#101015] border border-white/10 overflow-hidden">
          {[
            {
              key: 'tvRemoteHud' as const,
              title: isAr ? 'ريموت تحكم على الشاشة (D-Pad)' : 'On-Screen TV Remote HUD',
              desc: isAr
                ? 'إظهار وحدة تحكم افتراضية لتجربة التنقل بالأسهم.'
                : 'Show a floating D-Pad controller for remote testing.',
            },
            {
              key: 'overscanSafePadding' as const,
              title: isAr ? 'هوامش أمان شاشات التلفاز (Overscan)' : 'TV Overscan Safe Margin',
              desc: isAr
                ? 'إضافة حواف آمنة لأجهزة التلفاز القديمة وأجهزة العرض.'
                : 'Adds extra outer safe padding for HDMI TVs.',
            },
            {
              key: 'lowLatencyHls' as const,
              title: isAr ? 'بث HLS منخفض التأخير' : 'Low-Latency HLS Tuning',
              desc: isAr
                ? 'تسريع التنقل بين القنوات المباشرة وتقليل التأخير.'
                : 'Prioritize faster live channel switching.',
            },
            {
              key: 'autoPlayNext' as const,
              title: isAr ? 'تشغيل الحلقة التالية تلقائياً' : 'Auto-Play Next Episode',
              desc: isAr
                ? 'الانتقال التلقائي إلى الحلقة التالية في المسلسلات.'
                : 'Automatically advance through series episodes.',
            },
          ].map((item) => {
            const enabled = settings[item.key];
            return (
              <div key={item.key} className="p-5 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-[#F5EFE0]">{item.title}</div>
                  <div className="text-xs text-[#8C8577]">{item.desc}</div>
                </div>
                <button
                  type="button"
                  data-tv-focusable="true"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => onUpdateSettings({[item.key]: !enabled})}
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
                    enabled ? 'bg-[#D4AF37]' : 'bg-[#242430]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-[#070709] transition-transform ${
                      enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Android APK & PWA Deployment */}
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Smartphone className="w-5 h-5 text-[#D4AF37]" />
          <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">
            {isAr ? 'تصدير تطبيق Android APK والتثبيت' : 'Android APK Export & App Install'}
          </h2>
        </div>

        <div className="rounded-2xl bg-[#101015] border border-[#D4AF37]/30 p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#F5EFE0]">
                {isAr ? 'مشروع Capacitor جاهز للهاتف و Android TV' : 'Capacitor Android & Leanback TV Configured'}
              </div>
              <p className="text-xs text-[#9B9588]">
                Package ID: <span className="font-mono-tabular text-[#ECD279]">com.haydi3d.iptv</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!isInstalled && (
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={() => (isInstallable ? install() : setShowInstallGuide(true))}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#ECD279] text-[#070709] text-xs font-semibold flex items-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>{isAr ? 'تثبيت على الهاتف' : 'Install on Phone'}</span>
                </button>
              )}

              {onCheckUpdate && (
                <button
                  type="button"
                  data-tv-focusable="true"
                  onClick={onCheckUpdate}
                  disabled={updateStatus === 'checking' || updateStatus === 'updating'}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#181820] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-xs font-medium text-[#ECD279] flex items-center gap-2"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#D4AF37] ${
                      updateStatus === 'checking' || updateStatus === 'updating'
                        ? 'animate-spin'
                        : ''
                    }`}
                  />
                  <span>
                    {updateStatus === 'checking'
                      ? isAr
                        ? 'جارٍ الفحص...'
                        : 'Checking...'
                      : updateStatus === 'updating'
                        ? isAr
                          ? 'جارٍ التحديث...'
                          : 'Updating...'
                        : updateStatus === 'up-to-date'
                          ? isAr
                            ? 'أنت على أحدث إصدار'
                            : 'Up to date'
                          : isAr
                            ? 'التحقق من التحديث'
                            : 'Check for Update'}
                  </span>
                </button>
              )}

              <button
                type="button"
                data-tv-focusable="true"
                onClick={copyBuildCommands}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#181820] border border-white/15 hover:border-[#D4AF37] text-xs font-medium text-[#F5EFE0] flex items-center gap-2"
              >
                {copiedApk ? <Check className="w-3.5 h-3.5 text-[#D4AF37]" /> : <Copy className="w-3.5 h-3.5 text-[#D4AF37]" />}
                <span>{copiedApk ? (isAr ? 'تم النسخ' : 'Copied') : isAr ? 'نسخ أوامر APK' : 'Copy APK Commands'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#0B0B10] border border-[#D4AF37]/20 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#C7C0B2]">
              {isAr
                ? 'التحديث التلقائي مفعّل — يتحقق التطبيق ويحدّث نفسه تلقائياً في كل مرة تفتحه فيها.'
                : 'Auto-update is active — the app checks and applies updates automatically every time you open it.'}
            </span>
            {lastCheckedAt && (
              <span className="font-mono-tabular text-[11px] text-[#ECD279]">
                {new Date(lastCheckedAt).toLocaleTimeString(isAr ? 'ar' : 'en', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            )}
          </div>

          <pre dir="ltr" className="p-4 rounded-xl bg-[#070709] border border-white/10 text-xs font-mono-tabular text-[#D6CFC2] overflow-x-auto">
            {apkBuildCommands}
          </pre>
        </div>
      </section>

      {pinPromptProfile && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleVerifyPin}
            className="w-full max-w-sm rounded-2xl bg-[#101015] border border-[#D4AF37]/40 p-6 space-y-4"
          >
            <h3 className="font-display text-2xl font-semibold text-[#F5EFE0]">
              {pinPromptProfile.name}
            </h3>
            <input
              type="password"
              maxLength={4}
              inputMode="numeric"
              autoFocus
              value={pinAttempt}
              onChange={(e) => setPinAttempt(e.target.value.replace(/\D/g, '').slice(0, 4))}
              placeholder="PIN"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#09090D] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-center text-lg tracking-[0.4em] font-mono-tabular text-[#F5EFE0]"
            />
            {pinError && <p className="text-xs text-red-300">{pinError}</p>}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setPinPromptProfile(null)}
                className="flex-1 min-h-[42px] rounded-xl border border-white/15 text-xs text-[#A39C8E]"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[42px] rounded-xl bg-[#D4AF37] text-[#070709] text-xs font-semibold"
              >
                {isAr ? 'فتح' : 'Unlock'}
              </button>
            </div>
          </form>
        </div>
      )}

      <PhoneInstallGuideModal
        open={showInstallGuide}
        language={settings.language}
        isIOS={isIOS}
        isInstallable={isInstallable}
        onNativeInstall={install}
        onClose={() => setShowInstallGuide(false)}
      />
    </div>
  );
};
