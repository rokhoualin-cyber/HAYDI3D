import React from 'react';
import {History, Play, RotateCcw} from 'lucide-react';
import {AppLanguage, Channel, PlayableMedia, WatchProgressEntry} from '../types/iptv';

interface CatchUpViewProps {
  language: AppLanguage;
  channels: Channel[];
  watchHistory: WatchProgressEntry[];
  onPlayMedia: (media: PlayableMedia) => void;
}

export const CatchUpView: React.FC<CatchUpViewProps> = ({
  language,
  channels,
  watchHistory,
  onPlayMedia,
}) => {
  const isAr = language === 'ar';
  const catchupChannels = channels.filter((c) => c.catchupAvailable);

  return (
    <div className="space-y-10 pb-24 md:pb-16">
      <div className="border-b border-white/10 pb-6 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#E3A736]">
          <RotateCcw className="w-4 h-4" />
          <span>{isAr ? 'أرشيف القنوات وسجل المشاهدة' : 'Archive & Watch History'}</span>
        </div>
        <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F8EEDB]">
          {isAr ? 'الإعادة والأرشيف (Catch-Up)' : 'Catch-Up & Replay'}
        </h1>
        <p className="text-sm text-[#A99C82]">
          {isAr
            ? 'أكمل ما توقفت عنده أو أعد تشغيل البرامج المتوفرة في أرشيف القنوات الداعمة.'
            : 'Resume watching where you left off or replay archived broadcasts from supported channels.'}
        </p>
      </div>

      {/* Continue Watching / History */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#E3A736]" />
          <h2 className="font-display text-2xl font-semibold text-[#F8EEDB]">
            {isAr ? 'متابعة المشاهدة' : 'Continue Watching'}
          </h2>
        </div>

        {watchHistory.length === 0 ? (
          <div className="rounded-2xl bg-[#0E2C2D] border border-white/10 p-8 text-center text-sm text-[#A99C82]">
            {isAr
              ? 'لا يوجد سجل مشاهدة بعد. عند مشاهدة أي قناة أو فيلم سيظهر هنا للاستكمال السريع.'
              : 'No watch history yet. Play any channel, movie, or episode and it will appear here for instant resume.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {watchHistory.map((item) => {
              const pct =
                item.durationSec > 0
                  ? Math.min(100, Math.round((item.progressSec / item.durationSec) * 100))
                  : 0;
              return (
                <button
                  key={item.mediaId}
                  type="button"
                  data-tv-focusable="true"
                  onClick={() =>
                    onPlayMedia({
                      id: item.mediaId,
                      title: item.title,
                      category: item.category,
                      kind: item.kind,
                      streamUrl: item.streamUrl,
                      posterUrl: item.posterUrl,
                    })
                  }
                  className="rounded-xl bg-[#0E2C2D] border border-white/10 hover:border-[#E3A736]/60 p-4 text-start space-y-3 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#F8EEDB] truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#948A72]">
                        {item.category} · {item.kind}
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-[#E3A736] text-[#071A1B] flex items-center justify-center shrink-0">
                      <Play className="w-3.5 h-3.5 fill-[#071A1B]" />
                    </span>
                  </div>
                  {pct > 0 && (
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full bg-[#E3A736]"
                        style={{width: `${pct}%`}}
                      />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Supported Catch-Up Channels */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl font-semibold text-[#F8EEDB]">
          {isAr ? 'قنوات تدعم الإعادة والأرشيف' : 'Catch-Up Enabled Channels'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {catchupChannels.map((ch) => {
            const replays = (ch.epgSchedule || []).slice(0, 3);
            return (
              <div
                key={ch.id}
                className="rounded-2xl bg-[#0E2C2D] border border-white/10 p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono-tabular text-[#E3A736]">
                      CH {String(ch.channelNumber).padStart(2, '0')} · {isAr ? 'أرشيف متاح' : 'Archive Ready'}
                    </div>
                    <h3 className="text-base font-semibold text-[#F8EEDB]">{ch.title}</h3>
                  </div>
                  <button
                    type="button"
                    data-tv-focusable="true"
                    onClick={() => onPlayMedia(ch)}
                    className="px-3 py-1.5 rounded-lg bg-[#E3A736] text-[#071A1B] text-xs font-semibold"
                  >
                    {isAr ? 'مباشر' : 'Live'}
                  </button>
                </div>

                <div className="divide-y divide-white/5 border-t border-white/5">
                  {replays.map((slot) => (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() =>
                        onPlayMedia({
                          ...ch,
                          title: `${ch.title} — ${slot.title}`,
                        })
                      }
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-start hover:text-[#F8CB6B] transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#EFE2C8] truncate">
                          {slot.title}
                        </div>
                        <div className="text-[11px] text-[#948A72] font-mono-tabular">
                          {String(Math.floor(slot.startHour)).padStart(2, '0')}:00
                        </div>
                      </div>
                      <RotateCcw className="w-3.5 h-3.5 text-[#E3A736] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
