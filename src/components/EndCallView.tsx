import React from 'react';
import { Phone, PlusCircle, RotateCcw, Clock, ShieldCheck, Heart } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../utils/translations';
import { formatCallDuration } from '../utils/room';

interface EndCallViewProps {
  roomId: string;
  duration: number;
  language: Language;
  onRejoin: () => void;
  onNewCall: () => void;
}

export const EndCallView: React.FC<EndCallViewProps> = ({
  roomId,
  duration,
  language,
  onRejoin,
  onNewCall,
}) => {
  const t = translations[language];

  return (
    <div
      id="end-call-view-container"
      className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white"
    >
      <div className="w-full max-w-sm sm:max-w-md rounded-3xl bg-slate-900/90 backdrop-blur-2xl border border-white/10 p-6 sm:p-8 text-center shadow-2xl animate-in fade-in zoom-in-95 duration-300">
        {/* Brand Icon */}
        <div className="w-16 h-16 rounded-3xl bg-slate-800 border border-white/10 flex items-center justify-center mx-auto mb-4 text-emerald-400 shadow-xl">
          <ShieldCheck className="w-8 h-8" />
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">
          {t.callEnded}
        </h2>
        <p className="text-xs text-slate-400 mb-6">
          রুম আইডি: <span className="font-mono text-emerald-400 font-semibold">{roomId}</span>
        </p>

        {/* Call Summary Card */}
        <div className="p-4 rounded-2xl bg-slate-950/70 border border-white/10 mb-6 flex items-center justify-around">
          <div className="flex flex-col items-center">
            <Clock className="w-5 h-5 text-emerald-400 mb-1" />
            <span className="text-[11px] text-slate-400">{t.callDuration}</span>
            <span className="text-base font-bold text-white font-mono mt-0.5">
              {formatCallDuration(duration)}
            </span>
          </div>
          <div className="w-px h-10 bg-white/10" />
          <div className="flex flex-col items-center">
            <Heart className="w-5 h-5 text-rose-400 mb-1" />
            <span className="text-[11px] text-slate-400">P2P Encryption</span>
            <span className="text-xs font-semibold text-emerald-400 mt-0.5">
              100% Direct
            </span>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-3">
          <button
            id="btn-rejoin-call"
            onClick={onRejoin}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-all active:scale-95 shadow-lg shadow-emerald-600/30 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.rejoinCall}</span>
          </button>

          <button
            id="btn-start-new-call"
            onClick={onNewCall}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 font-semibold text-sm transition-all active:scale-95 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4 text-emerald-400" />
            <span>{t.newCall}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
