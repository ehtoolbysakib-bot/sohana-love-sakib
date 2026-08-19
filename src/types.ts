export type ConnectionStatus =
  | 'idle'
  | 'requesting-permissions'
  | 'joining'
  | 'waiting'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface Participant {
  socketId: string;
  peerId: string;
  userName: string;
  isAudioMuted: boolean;
  isVideoOff: boolean;
  isSpeaking?: boolean;
}

export interface ChatMessage {
  id: string;
  text: string;
  senderName: string;
  senderSocketId: string;
  timestamp: number;
}

export interface FloatingReaction {
  id: string;
  emoji: string;
  senderName: string;
  xPosition: number; // percentage 10-90%
}

export interface MediaDeviceOptions {
  audioInputId?: string;
  videoInputId?: string;
  audioOutputId?: string;
  facingMode: 'user' | 'environment';
}

export type ViewMode = 'grid' | 'pip' | 'spotlight';
export type Language = 'bn' | 'en';
