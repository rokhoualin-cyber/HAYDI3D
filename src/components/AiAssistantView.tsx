import React, {useState} from 'react';
import {Bot, Play, RefreshCw, Send, Sparkles} from 'lucide-react';
import {
  AiCuratorResult,
  AppLanguage,
  Channel,
  MovieItem,
  NavTab,
  PlayableMedia,
  PlaylistSource,
} from '../types/iptv';

interface AiAssistantViewProps {
  language: AppLanguage;
  curator: AiCuratorResult | null;
  curatorLoading: boolean;
  curatorError: string | null;
  onRefreshCurator: () => void;
  channels: Channel[];
  movies: MovieItem[];
  sources: PlaylistSource[];
  onPlayMedia: (media: PlayableMedia) => void;
  onNavigate: (tab: NavTab) => void;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  recommendedIds?: string[];
  suggestedAction?: string;
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  language,
  curator,
  curatorLoading,
  curatorError,
  onRefreshCurator,
  channels,
  movies,
  sources,
  onPlayMedia,
  onNavigate,
}) => {
  const isAr = language === 'ar';
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: isAr
        ? 'مرحباً! أنا الذكاء التلقائي داخل haydi 3d. أختار لك المحتوى المناسب تلقائياً، أفرز اشتراكاتك، وأساعدك في حل مشاكل M3U و Xtream و Stalker.'
        : 'Welcome! I am the built-in automatic AI inside haydi 3d. I curate your lineup automatically, analyze your subscriptions, and help troubleshoot M3U, Xtream, or Stalker setups.',
    },
  ]);

  const allPlayables: PlayableMedia[] = [...channels, ...movies];

  const handleSend = async (promptText?: string) => {
    const q = (promptText ?? input).trim();
    if (!q || sending) return;
    setError(null);
    setInput('');
    setMessages((prev) => [...prev, {role: 'user', text: q}]);
    setSending(true);

    try {
      const res = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          message: q,
          language,
          history: messages.slice(-6).map((m) => ({role: m.role, text: m.text})),
          subscriptions: sources.map((s) => ({
            name: s.name,
            type: s.type,
            status: s.accountStatus,
            expiresAt: s.expiresAt,
            channels: s.channelCount,
          })),
          catalog: allPlayables.slice(0, 45).map((item) => ({
            id: item.id,
            title: item.title,
            category: item.category,
            kind: item.kind,
          })),
        }),
      });
      const json = (await res.json()) as {
        reply?: string;
        recommendedIds?: string[];
        suggestedAction?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'AI service request failed.');
      }

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: json.reply || (isAr ? 'تم العثور على ترشيحات مناسبة لك.' : 'Here is what I found for you.'),
          recommendedIds: json.recommendedIds,
          suggestedAction: json.suggestedAction,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI service.');
    } finally {
      setSending(false);
    }
  };

  const quickPrompts = isAr
    ? [
        'رشح لي فيلماً سينمائياً ممتعاً الآن',
        'ما هي أفضل قناة أخبار عربية مباشرة؟',
        'كيف أفحص أو أصلح اشتراك Xtream Codes؟',
        'افحص حالة اشتراكاتي الحالية',
      ]
    : [
        'Recommend a great film to watch tonight',
        'Which live news channels are available?',
        'How do I troubleshoot an Xtream subscription?',
        'Summarize my current subscription health',
      ];

  return (
    <div className="space-y-8 pb-24 md:pb-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
            <Sparkles className="w-4 h-4" />
            <span>{isAr ? 'يعمل تلقائياً بالذكاء الاصطناعي' : 'Automatic Built-In Intelligence'}</span>
          </div>
          <h1 className="font-display text-3xl md:text-5xl font-semibold text-[#F5EFE0]">
            {isAr ? 'الذكاء التلقائي والمساعد الذكي' : 'Smart AI Curator & Concierge'}
          </h1>
          <p className="text-sm text-[#9B9588]">
            {isAr
              ? 'ترشيحات تلقائية يومية، تحليل ذكي للاشتراكات، وفرز القنوات حسب اهتمامك.'
              : 'Automatic daily curation, subscription health diagnostics, and instant catalog discovery.'}
          </p>
        </div>

        <button
          type="button"
          data-tv-focusable="true"
          onClick={onRefreshCurator}
          disabled={curatorLoading}
          className="min-h-[42px] px-4 rounded-xl bg-[#111116] border border-[#D4AF37]/35 hover:border-[#D4AF37] text-xs font-medium text-[#ECD279] flex items-center gap-2 self-start"
        >
          <RefreshCw className={`w-4 h-4 ${curatorLoading ? 'animate-spin' : ''}`} />
          <span>{isAr ? 'تحديث التحليل التلقائي' : 'Refresh Auto Curation'}</span>
        </button>
      </div>

      {/* Automatic Briefing Card */}
      <div className="rounded-2xl bg-[#101015] border border-[#D4AF37]/30 p-6 space-y-5">
        {curatorLoading ? (
          <div className="flex items-center gap-3 text-sm text-[#ECD279]">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>
              {isAr
                ? 'جاري تحليل قنواتك واشتراكاتك تلقائياً...'
                : 'Automatically analyzing your catalog and subscriptions...'}
            </span>
          </div>
        ) : curatorError ? (
          <div className="text-sm text-amber-200">{curatorError}</div>
        ) : curator ? (
          <>
            <div className="space-y-1.5">
              <h2 className="font-display text-2xl font-semibold text-[#ECD279]">
                {curator.headline}
              </h2>
              <p className="text-sm text-[#C7C0B2] leading-relaxed">{curator.moodSummary}</p>
            </div>

            {curator.subscriptionInsight && (
              <div className="rounded-xl bg-[#16161F] border border-white/10 p-4 text-xs text-[#E5DEC9]">
                <span className="text-[#D4AF37] font-semibold">
                  {isAr ? 'تحليل الاشتراكات: ' : 'Subscription Insight: '}
                </span>
                {curator.subscriptionInsight}
              </div>
            )}

            {curator.picks.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {curator.picks.map((pick) => {
                  const media = allPlayables.find((m) => m.id === pick.itemId);
                  if (!media) return null;
                  return (
                    <button
                      key={pick.itemId}
                      type="button"
                      data-tv-focusable="true"
                      onClick={() => onPlayMedia(media)}
                      className="rounded-xl bg-[#15151D] border border-white/10 hover:border-[#D4AF37] p-4 text-start space-y-2 transition-all"
                    >
                      <div className="text-[11px] text-[#D4AF37] font-medium">{pick.tag}</div>
                      <div className="text-sm font-semibold text-[#F5EFE0] truncate">
                        {media.title}
                      </div>
                      <p className="text-xs text-[#9B9588] line-clamp-2">{pick.reason}</p>
                      <div className="pt-1 flex items-center gap-1.5 text-xs text-[#ECD279] font-medium">
                        <Play className="w-3 h-3 fill-[#ECD279]" />
                        <span>{isAr ? 'تشغيل' : 'Play'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {curator.smartTips.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                {curator.smartTips.map((tip, i) => (
                  <div
                    key={i}
                    className="rounded-xl bg-[#0B0B0F] border border-white/5 px-4 py-3 text-xs text-[#B5AEA0]"
                  >
                    {tip}
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <p className="text-sm text-[#9B9588]">
            {isAr
              ? 'اضغط على تحديث التحليل التلقائي لتشغيل الذكاء الاصطناعي على مكتبتك.'
              : 'Click Refresh Auto Curation to analyze your catalog and subscriptions.'}
          </p>
        )}
      </div>

      {/* Smart Concierge Chat */}
      <div className="rounded-2xl bg-[#101015] border border-white/10 overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-white/10 flex items-center gap-2.5">
          <Bot className="w-5 h-5 text-[#D4AF37]" />
          <span className="text-sm font-semibold text-[#F5EFE0]">
            {isAr ? 'المساعد الذكي للبحث وحل المشاكل' : 'Smart Finder & Troubleshooting'}
          </span>
        </div>

        <div className="p-6 space-y-4 max-h-[420px] overflow-y-auto">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed space-y-3 ${
                  msg.role === 'user'
                    ? 'bg-[#D4AF37] text-[#070709] font-medium'
                    : 'bg-[#17171F] border border-white/10 text-[#F5EFE0]'
                }`}
              >
                <p>{msg.text}</p>

                {msg.recommendedIds && msg.recommendedIds.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {msg.recommendedIds.map((id) => {
                      const item = allPlayables.find((x) => x.id === id);
                      if (!item) return null;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onPlayMedia(item)}
                          className="px-3 py-1.5 rounded-lg bg-[#0D0D12] border border-[#D4AF37]/40 hover:border-[#D4AF37] text-xs text-[#ECD279] flex items-center gap-1.5"
                        >
                          <Play className="w-3 h-3 fill-[#ECD279]" />
                          <span>{item.title}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {msg.suggestedAction &&
                  ['live', 'movies', 'series', 'epg', 'multiscreen', 'sources', 'settings'].includes(
                    msg.suggestedAction
                  ) && (
                    <button
                      type="button"
                      onClick={() => onNavigate(msg.suggestedAction as NavTab)}
                      className="text-xs underline text-[#ECD279] block pt-1"
                    >
                      {isAr ? `الانتقال إلى قسم ${msg.suggestedAction}` : `Open ${msg.suggestedAction}`}
                    </button>
                  )}
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 pb-3 flex flex-wrap gap-2">
          {quickPrompts.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => handleSend(p)}
              className="px-3 py-1.5 rounded-lg bg-[#16161F] border border-white/10 hover:border-[#D4AF37]/50 text-xs text-[#C7C0B2] transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        {error && <div className="px-6 pb-3 text-xs text-red-300">{error}</div>}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-4 border-t border-white/10 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isAr
                ? 'اسأل الذكاء الاصطناعي أو اطلب تشغيل فيلم أو قناة...'
                : 'Ask AI or request a channel / movie to play...'
            }
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#09090D] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-[#F5EFE0]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] hover:bg-[#ECD279] disabled:opacity-50 text-[#070709] text-sm font-semibold flex items-center gap-2 shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{sending ? '...' : isAr ? 'إرسال' : 'Ask'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
