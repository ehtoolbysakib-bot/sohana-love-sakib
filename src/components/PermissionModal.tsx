import React from 'react';
import {
  CameraOff,
  MicOff,
  AlertTriangle,
  RotateCw,
  HelpCircle,
  Smartphone,
  ShieldAlert,
} from 'lucide-react';
import { Language } from '../types';
import { translations } from '../utils/translations';

interface PermissionModalProps {
  isOpen: boolean;
  errorMessage?: string;
  language: Language;
  onRetry: () => void;
}

export const PermissionModal: React.FC<PermissionModalProps> = ({
  isOpen,
  errorMessage,
  language,
  onRetry,
}) => {
  const t = translations[language];

  if (!isOpen) return null;

  return (
    <div
      id="permission-denied-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-rose-500/30 p-6 text-white shadow-2xl shadow-rose-950/50">
        {/* Header Icon */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center mb-3">
            <CameraOff className="w-8 h-8" />
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white">
            {t.permissionDeniedTitle}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {t.permissionDeniedDesc}
          </p>
        </div>

        {/* Step-by-step Guides */}
        <div className="space-y-3 mb-6">
          {/* Chrome / Android Guide */}
          <div className="p-3 rounded-2xl bg-slate-950/70 border border-white/10 text-xs">
            <p className="font-semibold text-emerald-400 mb-1 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              Google Chrome (Android / PC):
            </p>
            <p className="text-slate-300 whitespace-pre-line leading-relaxed">
              {t.permissionStepsChrome}
            </p>
          </div>

          {/* Safari / iOS iPhone Guide */}
          <div className="p-3 rounded-2xl bg-slate-950/70 border border-white/10 text-xs">
            <p className="font-semibold text-sky-400 mb-1 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5" />
              Safari (iPhone / iPad / Mac):
            </p>
            <p className="text-slate-300 whitespace-pre-line leading-relaxed">
              {t.permissionStepsSafari}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <button
          id="btn-retry-permission"
          onClick={onRetry}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-all active:scale-95 shadow-lg shadow-emerald-600/30 cursor-pointer"
        >
          <RotateCw className="w-4 h-4" />
          <span>{t.retryMedia}</span>
        </button>
      </div>
    </div>
  );
};
