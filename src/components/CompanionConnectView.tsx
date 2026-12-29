import React, {useState} from 'react';
import {CheckCircle2, Send, ShieldCheck} from 'lucide-react';
import {BRAND_EMBLEM_URL} from '../data/legalCatalog';
import {parseSubscriptionText} from '../utils/subscriptionParser';

interface CompanionConnectViewProps {
  pairingCode: string;
  onExitCompanion: () => void;
}

export const CompanionConnectView: React.FC<CompanionConnectViewProps> = ({
  pairingCode,
  onExitCompanion,
}) => {
  const [type, setType] = useState<'m3u' | 'xtream' | 'stalker'>('m3u');
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [mac, setMac] = useState('00:1A:79:4B:82:1F');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const [smartText, setSmartText] = useState('');
  const [smartMessage, setSmartMessage] = useState('');

  const applySmart = (raw: string, explicit: boolean): boolean => {
    if (!raw.trim()) {
      if (explicit) setSmartMessage('Paste a subscription link or provider message first.');
      return false;
    }
    const parsed = parseSubscriptionText(raw, true);
    if (!parsed) {
      if (explicit) setSmartMessage('No subscription recognized in this text. Check the link or details.');
      return false;
    }
    const fallbackName =
      parsed.name ||
      (parsed.server || '').replace(/^https?:\/\//i, '').split('/')[0].split(':')[0] ||
      'Authorized Source';
    if (parsed.type === 'xtream') {
      setType('xtream');
      if (!name.trim()) setName(parsed.name || fallbackName);
      setUrl(parsed.server);
      setUsername(parsed.username);
      setPassword(parsed.password);
      if (!parsed.server || !parsed.username || !parsed.password) {
        setSmartMessage('Incomplete Xtream details: check server, username and password.');
        return false;
      }
      setError('');
      setSmartMessage('Xtream subscription detected — fields filled. Review then send to TV.');
      return true;
    }
    if (parsed.type === 'stalker') {
      setType('stalker');
      if (!name.trim()) setName(parsed.name || fallbackName);
      setUrl(parsed.server);
      setMac(parsed.mac);
      if (!parsed.server || !parsed.mac) {
        setSmartMessage('Stalker portal detected — add the MAC address from your provider message.');
        return false;
      }
      setError('');
      setSmartMessage('Stalker portal detected — portal and MAC filled. Review then send to TV.');
      return true;
    }
    if (parsed.type === 'm3u' || parsed.type === 'm3u8') {
      const link = parsed.playlistUrl || parsed.server;
      setType('m3u');
      if (!name.trim()) setName(parsed.name || fallbackName);
      setUrl(link);
      if (!link) {
        setSmartMessage('Invalid playlist link.');
        return false;
      }
      setError('');
      setSmartMessage((parsed.type === 'm3u8' ? 'M3U8' : 'M3U') + ' playlist detected — field filled. Review then send to TV.');
      return true;
    }
    if (explicit) setSmartMessage('No subscription recognized in this text. Check the link or details.');
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const res = await fetch(`/api/connect/session/${pairingCode}`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          type,
          name: name.trim() || `${type.toUpperCase()} Playlist`,
          url: url.trim(),
          username: type === 'xtream' ? username.trim() : undefined,
          password: type === 'xtream' ? password : undefined,
          mac: type === 'stalker' ? mac.trim() : undefined,
          rawText: smartText.trim() || url.trim(),
        }),
      });
      const data = (await res.json()) as {ok?: boolean; error?: string};
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Unable to send configuration to TV.');
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pairing submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#071A1B] text-[#F8EEDB] px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl bg-[#0E2C2D] border border-[#E3A736]/35 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_EMBLEM_URL}
              alt="haydi 3d"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg border border-[#E3A736]/40"
            />
            <div>
              <h1 className="font-display text-2xl font-semibold">
                haydi <span className="text-[#E3A736]">3d</span> Companion
              </h1>
              <p className="text-xs text-[#A99C82] font-mono-tabular">
                TV Session: {pairingCode}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitCompanion}
            className="text-xs text-[#E3A736] hover:underline"
          >
            Open App
          </button>
        </div>

        {sent ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#E3A736] mx-auto" />
            <h2 className="font-display text-2xl font-semibold text-[#F8EEDB]">
              Sent to Your TV
            </h2>
            <p className="text-sm text-[#A99C82]">
              Your haydi 3d screen is importing this authorized source automatically.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="min-h-[44px] px-5 rounded-xl bg-[#123536] border border-[#E3A736]/30 text-sm text-[#F8CB6B]"
            >
              Send Another Source
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-xl border border-[#E3A736]/35 bg-[#0B2526] p-3 space-y-2">
              <p className="text-xs font-semibold text-[#F8EEDB]">Read any subscription (auto-detect)</p>
              <p className="text-[11px] leading-relaxed text-[#A99C82]">
                Paste any link or provider message: M3U / M3U8, Xtream (get.php, player_api.php, xtream://), Stalker + MAC, JSON or QR payload.
              </p>
              <textarea
                id="pair-smart-text"
                rows={3}
                value={smartText}
                onChange={(e) => {
                  const value = e.target.value;
                  setSmartText(value);
                  setSmartMessage('');
                  if (value.trim().length >= 12) applySmart(value, false);
                }}
                placeholder="http://host:8080/get.php?username=...&password=... or the full provider message"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#071A1B] border border-white/10 text-xs font-mono text-[#F8EEDB]"
              />
              <button
                type="button"
                onClick={() => applySmart(smartText, true)}
                className="w-full min-h-[40px] rounded-xl bg-[#123536] border border-[#E3A736]/30 text-xs font-semibold text-[#F8CB6B]"
              >
                Analyze &amp; fill fields
              </button>
              {smartMessage && <p className="text-[11px] text-[#F8CB6B]">{smartMessage}</p>}
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0B2526] border border-white/10">
              {(['m3u', 'xtream', 'stalker'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`py-2 rounded-lg text-xs font-medium uppercase ${
                    type === t
                      ? 'bg-[#E3A736] text-[#071A1B] font-semibold'
                      : 'text-[#A99C82]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#B7A98B]">Source Label</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Authorized Home List"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 text-sm text-[#F8EEDB]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#B7A98B]">
                {type === 'm3u' ? 'M3U URL' : type === 'xtream' ? 'Server URL' : 'Portal URL'}
              </label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => {
                  const value = e.target.value;
                  const pastedBlock = value.length - url.length > 20 || value.includes('\n');
                  if (pastedBlock) {
                    setSmartText(value);
                    applySmart(value, false);
                  } else {
                    setUrl(value);
                  }
                }}
                placeholder="https://..."
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 text-sm text-[#F8EEDB]"
              />
            </div>

            {type === 'xtream' && (
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 text-sm text-[#F8EEDB]"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 text-sm text-[#F8EEDB]"
                />
              </div>
            )}

            {type === 'stalker' && (
              <input
                type="text"
                required
                value={mac}
                onChange={(e) => setMac(e.target.value.toUpperCase())}
                placeholder="00:1A:79:XX:XX:XX"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#0B2526] border border-white/10 text-sm font-mono-tabular text-[#F8EEDB]"
              />
            )}

            {error && <p className="text-xs text-red-300">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#E3A736] to-[#F8CB6B] text-[#071A1B] text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Sending to TV...' : 'Send to TV'}</span>
            </button>

            <div className="flex items-center gap-2 text-[11px] text-[#948A72] pt-1">
              <ShieldCheck className="w-4 h-4 text-[#E3A736] shrink-0" />
              <span>Only connect legally authorized playlists and personal servers.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
