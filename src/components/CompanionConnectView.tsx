import React, {useState} from 'react';
import {CheckCircle2, Send, ShieldCheck} from 'lucide-react';
import {BRAND_EMBLEM_URL} from '../data/legalCatalog';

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
    <div className="min-h-screen bg-[#070709] text-[#F5EFE0] px-4 py-8 flex items-center justify-center">
      <div className="w-full max-w-md rounded-2xl bg-[#101015] border border-[#D4AF37]/35 p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_EMBLEM_URL}
              alt="haydi 3d"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg border border-[#D4AF37]/40"
            />
            <div>
              <h1 className="font-display text-2xl font-semibold">
                haydi <span className="text-[#D4AF37]">3d</span> Companion
              </h1>
              <p className="text-xs text-[#9B9588] font-mono-tabular">
                TV Session: {pairingCode}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitCompanion}
            className="text-xs text-[#D4AF37] hover:underline"
          >
            Open App
          </button>
        </div>

        {sent ? (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#D4AF37] mx-auto" />
            <h2 className="font-display text-2xl font-semibold text-[#F5EFE0]">
              Sent to Your TV
            </h2>
            <p className="text-sm text-[#9B9588]">
              Your haydi 3d screen is importing this authorized source automatically.
            </p>
            <button
              type="button"
              onClick={() => setSent(false)}
              className="min-h-[44px] px-5 rounded-xl bg-[#181820] border border-[#D4AF37]/30 text-sm text-[#ECD279]"
            >
              Send Another Source
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#09090D] border border-white/10">
              {(['m3u', 'xtream', 'stalker'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`py-2 rounded-lg text-xs font-medium uppercase ${
                    type === t
                      ? 'bg-[#D4AF37] text-[#070709] font-semibold'
                      : 'text-[#9B9588]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#A39C8E]">Source Label</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Authorized Home List"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#09090D] border border-white/10 text-sm text-[#F5EFE0]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-[#A39C8E]">
                {type === 'm3u' ? 'M3U URL' : type === 'xtream' ? 'Server URL' : 'Portal URL'}
              </label>
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#09090D] border border-white/10 text-sm text-[#F5EFE0]"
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
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#09090D] border border-white/10 text-sm text-[#F5EFE0]"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#09090D] border border-white/10 text-sm text-[#F5EFE0]"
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
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#09090D] border border-white/10 text-sm font-mono-tabular text-[#F5EFE0]"
              />
            )}

            {error && <p className="text-xs text-red-300">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-xl bg-gradient-to-r from-[#D4AF37] to-[#ECD279] text-[#070709] text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Sending to TV...' : 'Send to TV'}</span>
            </button>

            <div className="flex items-center gap-2 text-[11px] text-[#8C8577] pt-1">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37] shrink-0" />
              <span>Only connect legally authorized playlists and personal servers.</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
