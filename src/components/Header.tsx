import React from 'react';
import {
  Copy,
  Check,
  Share2,
  Globe,
  Settings,
  ShieldCheck,
  Radio,
  WifiOff,
  MessageCircle,
} from 'lucide-react';
import { ConnectionStatus, Language } from '../types';
import { translations } from '../utils/translations';
import { formatCallDuration, buildRoomUrl } from '../utils/room';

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

  // Quick WhatsApp share direct trigger
  const handleWhatsAppQuickShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = buildRoomUrl(roomId);
    const text = encodeURIComponent(
      `📹 এসো সরাসরি ভিডিও কলে কথা বলি! লিংকে ক্লিক করলেই জয়েন হয়ে যাবে:\n${url}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const renderStatusBadge = () => {
    switch (connectionStatus) {
      case 'connected':
        return (
          <div
            id="status-badge-connected"
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/50 text-emerald-400 border border-emerald-500/30 text-xs font-mono font-bold backdrop-blur-md shadow-lg"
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
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-medium backdrop-blur-md animate-pulse shadow-lg"
          >
            <Radio className="w-3.5 h-3.5 animate-spin" />
            <span>{t.statusConnecting}</span>
          </div>
        );
      case 'waiting':
        return (
          <div
            id="status-badge-waiting"
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-xs font-medium backdrop-blur-md shadow-lg"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            <span>{t.statusWaiting}</span>
          </div>
        );
      case 'disconnected':
      case 'error':
        return (
          <div
            id="status-badge-disconnected"
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/30 text-rose-300 border border-rose-500/30 text-xs font-medium backdrop-blur-md shadow-lg"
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
      className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between px-3 py-3 md:px-5 md:py-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent text-white pointer-events-none select-none transition-all"
    >
      {/* Left: App Logo & Room Pill */}
      <div className="flex items-center gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/10 px-2.5 py-1 rounded-full shadow-lg">
          <div className="w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center text-slate-950">
            <ShieldCheck className="w-3.5 h-3.5 stroke-[2.5]" />
          </div>
          <span className="text-xs font-bold text-white hidden xs:inline">WhatsApp Style Call</span>
          {roomId && (
            <button
              id="header-copy-link-btn"
              onClick={onCopyLink}
              title={t.copyLink}
              className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 hover:text-white transition-colors ml-1 px-1.5 py-0.5 rounded bg-white/10"
            >
              <span>{roomId}</span>
              {isCopied ? (
                <Check className="w-3 h-3 text-emerald-400" />
              ) : (
                <Copy className="w-3 h-3 text-slate-300" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Center: Call Timer / Connection Status */}
      <div className="pointer-events-auto flex items-center justify-center">
        {renderStatusBadge()}
      </div>

      {/* Right: Quick WhatsApp Share & Settings */}
      <div className="flex items-center gap-1.5 pointer-events-auto">
        {/* WhatsApp Share */}
        <button
          id="header-whatsapp-share-btn"
          onClick={handleWhatsAppQuickShare}
          title="Share via WhatsApp"
          className="flex items-center gap-1.5 bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 px-2.5 py-1 rounded-full text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
        >
          <MessageCircle className="w-3.5 h-3.5 fill-slate-950" />
          <span className="hidden sm:inline">WhatsApp</span>
        </button>

        {/* Share / QR Modal */}
        <button
          id="header-share-btn"
          onClick={onOpenInviteModal}
          title={t.shareNative}
          className="p-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-white rounded-full transition-colors shadow-md active:scale-95"
        >
          <Share2 className="w-4 h-4" />
        </button>

        {/* Language Switch */}
        <button
          id="header-language-toggle-btn"
          onClick={onToggleLanguage}
          title="Language"
          className="p-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-slate-200 hover:text-white rounded-full text-xs font-semibold transition-colors shadow-md"
        >
          <Globe className="w-4 h-4 text-emerald-400" />
        </button>

        {/* Settings */}
        <button
          id="header-settings-btn"
          onClick={onOpenSettings}
          title={t.settings}
          className="p-1.5 bg-black/40 hover:bg-black/60 backdrop-blur-md border border-white/15 text-slate-300 hover:text-white rounded-full transition-colors shadow-md"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
