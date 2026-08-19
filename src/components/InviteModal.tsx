import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  Share2,
  QrCode,
  MessageCircle,
  Send,
  Smartphone,
  ExternalLink,
} from 'lucide-react';
import { Language } from '../types';
import { translations } from '../utils/translations';
import { buildRoomUrl, generateQrCodeDataUrl, shareRoom } from '../utils/room';

interface InviteModalProps {
  isOpen: boolean;
  roomId: string;
  language: Language;
  onClose: () => void;
}

export const InviteModal: React.FC<InviteModalProps> = ({
  isOpen,
  roomId,
  language,
  onClose,
}) => {
  const t = translations[language];
  const [qrCodeUrl, setQrCodeUrl] = useState<string>('');
  const [isCopied, setIsCopied] = useState(false);
  const roomUrl = buildRoomUrl(roomId);

  useEffect(() => {
    if (isOpen && roomId) {
      generateQrCodeDataUrl(roomUrl).then(setQrCodeUrl);
    }
  }, [isOpen, roomId, roomUrl]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(roomUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleWhatsApp = () => {
    const text = encodeURIComponent(
      `📹 এসো সরাসরি ভিডিও কলে কথা বলি! লিংকে ক্লিক করো আর কানেক্ট হয়ে যাও:\n${roomUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleTelegram = () => {
    const text = encodeURIComponent('📹 এসো ভিডিও কলে কথা বলি:');
    window.open(`https://t.me/share/url?url=${encodeURIComponent(roomUrl)}&text=${text}`, '_blank');
  };

  const handleNativeShare = async () => {
    await shareRoom(roomId);
  };

  return (
    <div
      id="invite-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div
        id="invite-modal-card"
        className="relative w-full max-w-sm rounded-3xl bg-slate-900 border border-white/15 p-5 sm:p-6 text-white shadow-2xl animate-in zoom-in-95 duration-200"
      >
        {/* Close Button */}
        <button
          id="btn-close-invite-modal"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-full bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mx-auto mb-2">
            <Share2 className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-white">{t.shareNative}</h3>
          <p className="text-xs text-slate-300 mt-0.5">
            {t.waitingSubtitle}
          </p>
        </div>

        {/* QR Code */}
        {qrCodeUrl && (
          <div className="flex flex-col items-center justify-center p-3 mb-4 rounded-2xl bg-white text-slate-900 shadow-inner">
            <img
              src={qrCodeUrl}
              alt="Room QR Code"
              className="w-44 h-44 object-contain rounded-lg"
              referrerPolicy="no-referrer"
            />
            <span className="text-[11px] font-medium text-slate-600 mt-1 flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5" />
              ক্যামেরা দিয়ে স্ক্যান করে সরাসরি জয়েন করুন
            </span>
          </div>
        )}

        {/* Link Box */}
        <div className="flex items-center gap-2 p-1.5 pl-3 bg-slate-950/80 border border-white/10 rounded-xl mb-4">
          <span className="text-xs font-mono text-emerald-400 truncate flex-1 select-all">
            {roomUrl}
          </span>
          <button
            id="btn-modal-copy-link"
            onClick={handleCopy}
            className="p-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white transition-colors"
          >
            {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            id="btn-modal-whatsapp"
            onClick={handleWhatsApp}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-slate-950 font-bold text-xs transition-all active:scale-95 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 fill-slate-950" />
            <span>WhatsApp</span>
          </button>

          <button
            id="btn-modal-telegram"
            onClick={handleTelegram}
            className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#229ED9] hover:bg-[#1e8cc0] text-white font-bold text-xs transition-all active:scale-95 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Telegram</span>
          </button>
        </div>
      </div>
    </div>
  );
};
