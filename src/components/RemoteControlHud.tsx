import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CornerDownLeft,
  Tv,
  Undo2,
  X,
} from 'lucide-react';

interface RemoteControlHudProps {
  visible: boolean;
  lastKeyLabel: string | null;
  onMove: (dir: 'up' | 'down' | 'left' | 'right') => void;
  onOk: () => void;
  onBack: () => void;
  onCloseHud: () => void;
}

export const RemoteControlHud: React.FC<RemoteControlHudProps> = ({
  visible,
  lastKeyLabel,
  onMove,
  onOk,
  onBack,
  onCloseHud,
}) => {
  if (!visible) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 right-5 z-40 w-52 rounded-2xl bg-[#101015]/95 border border-[#D4AF37]/35 backdrop-blur-xl p-4 shadow-2xl">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#ECD279]">
          <Tv className="w-3.5 h-3.5" />
          <span>TV Remote</span>
        </div>
        <button
          type="button"
          onClick={onCloseHud}
          className="text-[#8C8577] hover:text-[#F5EFE0] p-1"
          aria-label="Hide TV Remote"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1.5 max-w-[144px] mx-auto">
        <div />
        <button
          type="button"
          onClick={() => onMove('up')}
          className="h-10 rounded-lg bg-[#1A1A22] hover:bg-[#D4AF37]/20 border border-white/10 flex items-center justify-center text-[#F5EFE0]"
          aria-label="Remote Up"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <div />

        <button
          type="button"
          onClick={() => onMove('left')}
          className="h-10 rounded-lg bg-[#1A1A22] hover:bg-[#D4AF37]/20 border border-white/10 flex items-center justify-center text-[#F5EFE0]"
          aria-label="Remote Left"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onOk}
          className="h-10 rounded-lg bg-[#D4AF37] hover:bg-[#ECD279] text-[#070709] font-bold text-xs flex items-center justify-center"
          aria-label="Remote OK"
        >
          OK
        </button>
        <button
          type="button"
          onClick={() => onMove('right')}
          className="h-10 rounded-lg bg-[#1A1A22] hover:bg-[#D4AF37]/20 border border-white/10 flex items-center justify-center text-[#F5EFE0]"
          aria-label="Remote Right"
        >
          <ArrowRight className="w-4 h-4" />
        </button>

        <div />
        <button
          type="button"
          onClick={() => onMove('down')}
          className="h-10 rounded-lg bg-[#1A1A22] hover:bg-[#D4AF37]/20 border border-white/10 flex items-center justify-center text-[#F5EFE0]"
          aria-label="Remote Down"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
        <div />
      </div>

      <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 py-1.5 rounded-lg bg-[#181820] hover:bg-white/10 text-[11px] font-medium text-[#D6CFC2] flex items-center justify-center gap-1"
        >
          <Undo2 className="w-3 h-3" />
          Back
        </button>
        <div className="flex-1 py-1.5 rounded-lg bg-[#09090C] text-[10px] font-mono-tabular text-center text-[#D4AF37] truncate px-1.5">
          {lastKeyLabel || <span className="inline-flex items-center gap-1"><CornerDownLeft className="w-2.5 h-2.5" /> D-Pad</span>}
        </div>
      </div>
    </div>
  );
};
