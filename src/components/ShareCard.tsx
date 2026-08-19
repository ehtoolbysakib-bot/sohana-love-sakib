import React, { useState, useEffect } from 'react';
import {
  Copy,
  Check,
  Share2,
  QrCode,
  Sparkles,
  MessageCircle,
  ExternalLink,
  Users,
} from 'lucide-react';
import { Language } from '../types';
import { translations } from '../utils/translations';
import { buildRoomUrl, shareRoom, generateQrCodeDataUrl } from '../utils/room';

interface ShareCardProps {
  roomId: string;
  language: Language;
  onOpenInviteModal?: () => void;
}

export const ShareCard: React.FC<ShareCardProps> = ({ roomId, language, onOpenInviteModal }) => {
  const t = translations[language];
  const [isCopied, setIsCopied] = useState(false);
  const roomUrl = buildRoomUrl(roomId);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(
      `📹 এসো সরাসরি ভিডিও কলে কথা বলি! এই লিংকে ক্লিক করলেই জয়েন হয়ে যাবে (কোনো লগইন লাগবে না):\n${roomUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleNativeShare = async () => {
    await shareRoom(roomId);
  };

  return (
    <div
      id="waiting-share-card"
      className="max-w-md w-full mx-auto p-5 sm:p-6 rounded-3xl bg-slate-900/90 backdrop-blur-2xl border border-white/15 text-white shadow-2xl animate-in fade-in zoom-in-95 duration-300"
    >
      {/* Animated Radar Pulse */}
      <div className="flex flex-col items-center text-center mb-5">
        <div className="relative mb-3">
          <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Users className="w-8 h-8 animate-pulse" />
          </div>
          <span className="absolute inset-0 rounded-full border-2 border-emerald-400/40 animate-ping" />
        </div>
        <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
          {t.waitingTitle}
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xs leading-relaxed">
          {t.waitingSubtitle}
        </p>
      </div>

      {/* Instant Copy Box */}
      <div className="mb-4">
        <div className="flex items-center gap-2 p-1.5 pl-3.5 bg-slate-950/80 border border-white/10 rounded-2xl shadow-inner">
          <span className="text-xs font-mono text-emerald-400 truncate flex-1 select-all">
            {roomUrl}
          </span>
          <button
            id="btn-copy-room-link-card"
            onClick={handleCopy}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all active:scale-95 ${
              isCopied
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            }`}
          >
            {isCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{isCopied ? t.linkCopied : t.copyLink}</span>
          </button>
        </div>
      </div>

      {/* Quick Sharing Action Buttons */}
      <div className="grid grid-cols-2 gap-2.5">
        {/* WhatsApp Share Button */}
        <button
          id="btn-share-whatsapp"
          onClick={handleWhatsAppShare}
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-bold text-xs sm:text-sm transition-all active:scale-95 shadow-md shadow-[#25D366]/20 cursor-pointer"
        >
          <MessageCircle className="w-4 h-4 fill-slate-950" />
          <span>{t.shareWhatsapp}</span>
        </button>

        {/* Native Mobile Share Sheet or QR Modal */}
        <button
          id="btn-share-options"
          onClick={onOpenInviteModal || handleNativeShare}
          className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium text-xs sm:text-sm border border-white/10 transition-all active:scale-95 cursor-pointer"
        >
          <Share2 className="w-4 h-4 text-emerald-400" />
          <span>{t.shareNative} / QR</span>
        </button>
      </div>
    </div>
  );
};
