import React, { useEffect, useRef } from 'react';
import {
  MicOff,
  VideoOff,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  User,
  Sparkles,
} from 'lucide-react';

interface VideoTileProps {
  id: string;
  stream: MediaStream | null;
  userName: string;
  isLocal: boolean;
  isAudioMuted: boolean;
  isVideoOff: boolean;
  isSpeaking?: boolean;
  isMirrored?: boolean;
  audioLevel?: number; // 0 - 100
  isFloating?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
}

export const VideoTile: React.FC<VideoTileProps> = ({
  id,
  stream,
  userName,
  isLocal,
  isAudioMuted,
  isVideoOff,
  isSpeaking = false,
  isMirrored = false,
  audioLevel = 0,
  isFloating = false,
  onClick,
  onDoubleClick,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Attach media stream to HTMLVideoElement
  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    if (stream) {
      videoElement.srcObject = stream;
      videoElement
        .play()
        .catch((err) => {
          console.warn(`Autoplay blocked on video tile ${id}:`, err);
        });
    } else {
      videoElement.srcObject = null;
    }
  }, [stream, id]);

  // Speaking aura intensity
  const isActivelySpeaking = isSpeaking || (audioLevel > 15 && !isAudioMuted);

  return (
    <div
      id={id}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      className={`relative overflow-hidden rounded-2xl md:rounded-3xl bg-slate-900 border transition-all duration-300 select-none shadow-2xl ${
        isActivelySpeaking
          ? 'border-emerald-400 ring-4 ring-emerald-500/30'
          : 'border-white/10 hover:border-white/20'
      } ${
        isFloating
          ? 'w-28 h-40 sm:w-36 sm:h-52 md:w-44 md:h-64 shadow-2xl cursor-pointer hover:scale-105 active:scale-95'
          : 'w-full h-full'
      }`}
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal} // Always mute local to prevent audio feedback loop
        className={`w-full h-full object-cover transition-transform duration-300 ${
          isLocal && isMirrored ? 'scale-x-[-1]' : ''
        } ${isVideoOff ? 'opacity-0' : 'opacity-100'}`}
      />

      {/* Video Off Fallback Avatar */}
      {isVideoOff && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-slate-800 to-slate-950 p-4 text-center">
          <div className="relative">
            <div
              className={`w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-tr from-slate-700 to-slate-600 border-2 border-white/20 flex items-center justify-center text-white shadow-xl transition-transform ${
                isActivelySpeaking ? 'scale-110 ring-4 ring-emerald-400/50' : ''
              }`}
            >
              <span className="text-xl sm:text-2xl md:text-3xl font-bold uppercase tracking-wider">
                {userName.slice(0, 2) || 'U'}
              </span>
            </div>
            {isActivelySpeaking && (
              <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-slate-900 flex items-center justify-center animate-bounce">
                <Volume2 className="w-3 h-3 text-white" />
              </span>
            )}
          </div>
          <p className="mt-2 text-xs sm:text-sm font-medium text-slate-300 truncate max-w-[80%]">
            {userName}
          </p>
          <span className="text-[10px] text-slate-400 font-mono mt-0.5">
            Camera Off
          </span>
        </div>
      )}

      {/* Top Left Info & Mute Badge */}
      <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5 pointer-events-none">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-md border border-white/10 text-white text-[11px] font-medium shadow-sm">
          {isAudioMuted ? (
            <MicOff className="w-3 h-3 text-rose-400" />
          ) : (
            <span
              className={`w-2 h-2 rounded-full ${
                isActivelySpeaking ? 'bg-emerald-400 animate-ping' : 'bg-slate-400'
              }`}
            />
          )}
          <span className="truncate max-w-[100px] sm:max-w-[140px]">{userName}</span>
          {isLocal && (
            <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-semibold uppercase">
              You
            </span>
          )}
        </div>
      </div>

      {/* Bottom Audio Activity Bar */}
      {!isAudioMuted && audioLevel > 5 && (
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/40 overflow-hidden pointer-events-none">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-75"
            style={{ width: `${Math.min(100, audioLevel * 1.5)}%` }}
          />
        </div>
      )}
    </div>
  );
};
