import React from 'react';
import {
  Copy,
  Check,
  Share2,
  QrCode,
  Globe,
  Settings,
  ShieldCheck,
  Radio,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ConnectionStatus, Language } from '../types';
import { translations } from '../utils/translations';
import { formatCallDuration } from '../utils/room';

interface HeaderProps {
  roomId: string;
  connectionStatus: ConnectionStatus;
  callDuration: number;
  language: Language;
  onToggleLanguage: () => void;
  onOpenInviteModal: () => void;
  onOpenSettings: () => void;
  onCopyLink: () => void;
  isCopied: boolean;
  isCallActive: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  roomId,
  connectionStatus,
  callDuration,
  language,
  onToggleLanguage,
  onOpenInviteModal,
  onOpenSettings,
  onCopyLink,
  isCopied,
  isCallActive,
}) => {
  const t = translations[language];

  // Status Badge Rendering
  const renderStatusBadge = () => {
    switch (connectionStatus) {
      case 'connected':
        return (
          <div
            id="status-badge-connected"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-medium backdrop-blur-md"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>{isCallActive ? formatCallDuration(callDuration) : t.statusConnected}</span>
          </div>
        );
      case 'connecting':
      case 'joining':
        return (
          <div
            id="status-badge-connecting"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-medium backdrop-blur-md animate-pulse"
          >
            <Radio className="w-3.5 h-3.5 animate-spin" />
            <span>{t.statusConnecting}</span>
          </div>
        );
      case 'waiting':
        return (
          <div
            id="status-badge-waiting"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-medium backdrop-blur-md"
          >
            <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
            <span>{t.statusWaiting}</span>
          </div>
        );
      case 'disconnected':
      case 'error':
        return (
          <div
            id="status-badge-disconnected"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-medium backdrop-blur-md"
          >
            <WifiOff className="w-3.5 h-3.5" />
            <span>{t.statusDisconnected}</span>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <header
      id="app-header"
      className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-3 py-2.5 md:px-6 md:py-3.5 bg-slate-950/60 backdrop-blur-xl border-b border-white/10 text-white transition-all select-none"
    >
      {/* Left: App Brand & Room Badge */}
      <div className="flex items-center gap-2 md:gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 md:w-9 md:h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <ShieldCheck className="w-5 h-5 text-slate-950 stroke-[2.5]" />
          </div>
          <div className="hidden sm:block">
            <h1 className="text-sm md:text-base font-bold tracking-tight text-white leading-tight">
              {t.appTitle}
            </h1>
            <p className="text-[10px] text-slate-400 font-normal leading-tight">
              P2P WebRTC Direct
            </p>
          </div>
        </div>

        {/* Room Code Chip */}
        {roomId && (
          <div
            id="room-info-chip"
            className="flex items-center gap-1.5 bg-slate-900/80 hover:bg-slate-800/90 border border-white/10 px-2.5 py-1 rounded-lg text-xs font-mono text-slate-300 transition-colors shadow-inner"
          >
            <span className="text-slate-400 hidden xs:inline">{t.room}:</span>
            <span className="font-semibold text-emerald-400">{roomId}</span>
            <button
              id="header-copy-link-btn"
              onClick={onCopyLink}
              title={t.copyLink}
              className="p-1 hover:text-white transition-colors rounded"
            >
              {isCopied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400 hover:text-slate-200" />
              )}
            </button>
          </div>
        )}
      </div>

      {/* Center: Live Connection State */}
      <div className="flex items-center justify-center">
        {renderStatusBadge()}
      </div>

      {/* Right: Actions (Share, QR, Language, Settings) */}
      <div className="flex items-center gap-1.5 md:gap-2">
        {/* Share Button */}
        <button
          id="header-share-btn"
          onClick={onOpenInviteModal}
          className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-2.5 py-1.5 md:px-3 rounded-lg text-xs md:text-sm font-medium transition-all shadow-md shadow-emerald-600/20"
        >
          <Share2 className="w-3.5 h-3.5 md:w-4 md:h-4" />
          <span className="hidden sm:inline">{t.shareNative}</span>
        </button>

        {/* Language Switch */}
        <button
          id="header-language-toggle-btn"
          onClick={onToggleLanguage}
          title="Toggle Language"
          className="flex items-center gap-1 bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white px-2 py-1.5 rounded-lg text-xs font-medium transition-colors"
        >
          <Globe className="w-3.5 h-3.5 text-emerald-400" />
          <span>{t.toggleLanguage}</span>
        </button>

        {/* Device Settings */}
        <button
          id="header-settings-btn"
          onClick={onOpenSettings}
          title={t.settings}
          className="p-1.5 bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-white rounded-lg transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
