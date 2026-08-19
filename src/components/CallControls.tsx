import React, { useState } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  RefreshCw,
  ScreenShare,
  MessageSquare,
  Smile,
  LayoutGrid,
  Maximize2,
  Sparkles,
} from 'lucide-react';
import { Language, ViewMode } from '../types';
import { translations } from '../utils/translations';

interface CallControlsProps {
  isAudioMuted: boolean;
  isVideoOff: boolean;
  isScreenSharing: boolean;
  isFlippingCamera: boolean;
  unreadChatCount: number;
  viewMode: ViewMode;
  language: Language;
  onToggleAudio: () => void;
  onToggleVideo: () => void;
  onFlipCamera: () => void;
  onToggleScreenShare: () => void;
  onToggleChat: () => void;
  onToggleViewMode: () => void;
  onSendReaction: (emoji: string) => void;
  onEndCall: () => void;
}

const QUICK_EMOJIS = ['❤️', '😂', '🔥', '👏', '😍', '🎉', '😘', '👍'];

export const CallControls: React.FC<CallControlsProps> = ({
  isAudioMuted,
  isVideoOff,
  isScreenSharing,
  isFlippingCamera,
  unreadChatCount,
  viewMode,
  language,
  onToggleAudio,
  onToggleVideo,
  onFlipCamera,
  onToggleScreenShare,
  onToggleChat,
  onToggleViewMode,
  onSendReaction,
  onEndCall,
}) => {
  const t = translations[language];
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);

  const handleEmojiClick = (emoji: string) => {
    onSendReaction(emoji);
    setShowEmojiPicker(false);
  };

  return (
    <div
      id="call-controls-container"
      className="fixed bottom-3 md:bottom-6 left-0 right-0 z-30 flex flex-col items-center pointer-events-none px-3 select-none"
    >
      {/* Floating Quick Emoji Reaction Bar (Expanded when clicked) */}
      {showEmojiPicker && (
        <div
          id="emoji-reaction-picker"
          className="pointer-events-auto mb-3 flex items-center gap-1.5 p-2 rounded-full bg-slate-900/90 backdrop-blur-2xl border border-white/20 shadow-2xl animate-in fade-in slide-in-from-bottom-3 duration-200"
        >
          {QUICK_EMOJIS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => handleEmojiClick(emoji)}
              className="w-10 h-10 rounded-full hover:bg-white/20 active:scale-125 transition-all text-xl flex items-center justify-center cursor-pointer"
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Main Control Dock */}
      <div
        id="main-control-dock"
        className="pointer-events-auto flex items-center justify-center gap-2 sm:gap-3 p-2 sm:p-2.5 rounded-full bg-slate-950/80 backdrop-blur-2xl border border-white/15 shadow-[0_10px_35px_rgba(0,0,0,0.6)]"
      >
        {/* 1. Microphone Toggle */}
        <button
          id="btn-toggle-mic"
          onClick={onToggleAudio}
          title={isAudioMuted ? t.micUnmute : t.micMute}
          className={`w-11 h-11 sm:w-13 sm:h-13 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 shadow-md ${
            isAudioMuted
              ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/30'
              : 'bg-slate-800/90 hover:bg-slate-700 text-white border border-white/10'
          }`}
        >
          {isAudioMuted ? (
            <MicOff className="w-5 h-5 sm:w-6 sm:h-6" />
          ) : (
            <Mic className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
          )}
        </button>

        {/* 2. Video Toggle */}
        <button
          id="btn-toggle-video"
          onClick={onToggleVideo}
          title={isVideoOff ? t.camOn : t.camOff}
          className={`w-11 h-11 sm:w-13 sm:h-13 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 shadow-md ${
            isVideoOff
              ? 'bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/30'
              : 'bg-slate-800/90 hover:bg-slate-700 text-white border border-white/10'
          }`}
        >
          {isVideoOff ? (
            <VideoOff className="w-5 h-5 sm:w-6 sm:h-6" />
          ) : (
            <Video className="w-5 h-5 sm:w-6 sm:h-6 text-emerald-400" />
          )}
        </button>

        {/* 3. Flip Camera (Mobile Friendly Switch) */}
        <button
          id="btn-flip-camera"
          onClick={onFlipCamera}
          disabled={isFlippingCamera || isVideoOff}
          title={t.flipCam}
          className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-white/10 ${
            isVideoOff ? 'opacity-40 cursor-not-allowed' : ''
          }`}
        >
          <RefreshCw
            className={`w-4 h-4 sm:w-5 sm:h-5 ${isFlippingCamera ? 'animate-spin text-emerald-400' : ''}`}
          />
        </button>

        {/* 4. Screen Sharing */}
        <button
          id="btn-toggle-screen"
          onClick={onToggleScreenShare}
          title={isScreenSharing ? t.screenSharing : t.screenShare}
          className={`hidden sm:flex w-10 h-10 sm:w-12 sm:h-12 rounded-full items-center justify-center transition-all duration-200 active:scale-95 ${
            isScreenSharing
              ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/30'
              : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-white/10'
          }`}
        >
          <ScreenShare className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* 5. Emoji Reactions Picker Trigger */}
        <button
          id="btn-toggle-reactions"
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          title={t.reactions}
          className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 ${
            showEmojiPicker
              ? 'bg-pink-600 text-white shadow-lg shadow-pink-500/30'
              : 'bg-slate-800/90 hover:bg-slate-700 text-pink-400 border border-white/10'
          }`}
        >
          <Smile className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* 6. Chat Drawer Trigger with Badge */}
        <button
          id="btn-toggle-chat"
          onClick={onToggleChat}
          title={t.chat}
          className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-white/10 transition-all duration-200 active:scale-95"
        >
          <MessageSquare className="w-4 h-4 sm:w-5 sm:h-5" />
          {unreadChatCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold flex items-center justify-center border-2 border-slate-900 shadow-md">
              {unreadChatCount > 9 ? '9+' : unreadChatCount}
            </span>
          )}
        </button>

        {/* 7. View Mode Switch (Grid vs PiP) */}
        <button
          id="btn-toggle-view"
          onClick={onToggleViewMode}
          title={t.switchLayout}
          className="hidden xs:flex w-10 h-10 sm:w-12 sm:h-12 rounded-full items-center justify-center bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-white/10 transition-all duration-200 active:scale-95"
        >
          <LayoutGrid className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* 8. End Call Button (WhatsApp / Meet inspired large red circle) */}
        <button
          id="btn-end-call"
          onClick={onEndCall}
          title={t.endCall}
          className="w-11 h-11 sm:w-13 sm:h-13 ml-1 sm:ml-2 rounded-full flex items-center justify-center bg-rose-600 hover:bg-rose-500 active:scale-95 text-white shadow-xl shadow-rose-600/40 transition-all duration-200 hover:rotate-12 cursor-pointer"
        >
          <PhoneOff className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );
};
