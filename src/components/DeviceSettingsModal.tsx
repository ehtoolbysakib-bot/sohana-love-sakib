import React, { useEffect, useState } from 'react';
import { X, Mic, Video, Volume2, Check } from 'lucide-react';
import { Language } from '../types';
import { translations } from '../utils/translations';

interface DeviceSettingsModalProps {
  isOpen: boolean;
  language: Language;
  selectedAudioDeviceId?: string;
  selectedVideoDeviceId?: string;
  onClose: () => void;
  onDeviceChange: (audioDeviceId?: string, videoDeviceId?: string) => void;
}

export const DeviceSettingsModal: React.FC<DeviceSettingsModalProps> = ({
  isOpen,
  language,
  selectedAudioDeviceId,
  selectedVideoDeviceId,
  onClose,
  onDeviceChange,
}) => {
  const t = translations[language];
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([]);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [currentAudio, setCurrentAudio] = useState(selectedAudioDeviceId || '');
  const [currentVideo, setCurrentVideo] = useState(selectedVideoDeviceId || '');

  useEffect(() => {
    if (isOpen && navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        setAudioDevices(devices.filter((d) => d.kind === 'audioinput'));
        setVideoDevices(devices.filter((d) => d.kind === 'videoinput'));
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onDeviceChange(currentAudio || undefined, currentVideo || undefined);
    onClose();
  };

  return (
    <div
      id="device-settings-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full max-w-sm rounded-3xl bg-slate-900 border border-white/15 p-5 text-white shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-emerald-400" />
            {t.settings}
          </h3>
          <button
            id="btn-close-settings-modal"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Microphone Select */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
            <Mic className="w-3.5 h-3.5 text-emerald-400" />
            {t.audioInput}
          </label>
          <select
            id="select-audio-device"
            value={currentAudio}
            onChange={(e) => setCurrentAudio(e.target.value)}
            className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="">Default Microphone</option>
            {audioDevices.map((dev, idx) => (
              <option key={dev.deviceId || idx} value={dev.deviceId}>
                {dev.label || `Microphone ${idx + 1}`}
              </option>
            ))}
          </select>
        </div>

        {/* Camera Select */}
        <div className="mb-6">
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 text-emerald-400" />
            {t.videoInput}
          </label>
          <select
            id="select-video-device"
            value={currentVideo}
            onChange={(e) => setCurrentVideo(e.target.value)}
            className="w-full bg-slate-950 border border-white/10 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="">Default Camera</option>
            {videoDevices.map((dev, idx) => (
              <option key={dev.deviceId || idx} value={dev.deviceId}>
                {dev.label || `Camera ${idx + 1}`}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-save-settings"
            onClick={handleSave}
            className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5"
          >
            <Check className="w-4 h-4" />
            Save & Apply
          </button>
        </div>
      </div>
    </div>
  );
};
