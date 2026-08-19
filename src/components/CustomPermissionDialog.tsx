import React from 'react';
import { Camera, Mic, ShieldCheck, CheckCircle2, Video } from 'lucide-react';
import { Language } from '../types';

interface CustomPermissionDialogProps {
  isOpen: boolean;
  onGrant: () => void;
  language: Language;
}

export const CustomPermissionDialog: React.FC<CustomPermissionDialogProps> = ({
  isOpen,
  onGrant,
  language,
}) => {
  if (!isOpen) return null;

  const isBn = language === 'bn';

  return (
    <div
      id="custom-camera-permission-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-xl animate-in fade-in duration-300 select-none"
    >
      <div className="w-full max-w-sm rounded-3xl bg-slate-900/95 border border-emerald-500/30 p-6 sm:p-7 text-white text-center shadow-[0_0_50px_rgba(16,185,129,0.15)] animate-in zoom-in-95 duration-200">
        {/* Glowing Icon */}
        <div className="relative w-20 h-20 mx-auto mb-4">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-slate-950 shadow-lg shadow-emerald-500/30">
            <Video className="w-10 h-10 stroke-[2.5]" />
          </div>
          <span className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-emerald-400 border-2 border-slate-900 flex items-center justify-center text-slate-950">
            <CheckCircle2 className="w-4 h-4 stroke-[3]" />
          </span>
        </div>

        {/* Title */}
        <h2 className="text-xl font-bold text-white mb-1.5 tracking-tight">
          {isBn ? 'ক্যামেরা ও মাইক অনুমতি দিন' : 'Camera & Mic Permission'}
        </h2>

        <p className="text-xs text-slate-300 mb-5 leading-relaxed">
          {isBn
            ? 'সরাসরি ভিডিও কলে কথা বলার জন্য ক্যামেরা ও মাইক্রোফোন অ্যাক্সেস প্রয়োজন।'
            : 'Access to camera and microphone is needed to start your high-definition video call.'}
        </p>

        {/* Feature Points */}
        <div className="space-y-2 mb-6 text-left">
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/60 border border-white/5 text-xs text-slate-200">
            <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{isBn ? 'রিয়েল-টাইম HD ভিডিও স্ট্রিমিং' : 'Real-time HD Video'}</span>
          </div>
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/60 border border-white/5 text-xs text-slate-200">
            <Mic className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{isBn ? 'নয়েজ ক্যান্সেলেশন অডিও' : 'Clear Noise-reduced Audio'}</span>
          </div>
          <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-950/60 border border-white/5 text-xs text-slate-200">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{isBn ? '১০০% ডিরেক্ট পিয়ার-টু-পিয়ার এনক্রিপশন' : '100% P2P Direct Encrypted'}</span>
          </div>
        </div>

        {/* Big Action Button (Yes / অনুমতি দিন) */}
        <button
          id="btn-custom-grant-permission"
          onClick={onGrant}
          className="w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm transition-all active:scale-95 shadow-xl shadow-emerald-500/30 cursor-pointer"
        >
          <span>{isBn ? 'হ্যাঁ, অনুমতি দিন (Allow Camera)' : 'Yes, Allow Camera & Mic'}</span>
        </button>

        <p className="text-[10px] text-slate-500 mt-3 font-normal">
          {isBn
            ? '* বাটনে চাপলে ব্রাউজারের অনুমতিতে একবার Allow করুন।'
            : '* Tap to grant permission in your browser.'}
        </p>
      </div>
    </div>
  );
};
