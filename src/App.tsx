import React, { useState, useEffect, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  ConnectionStatus,
  Participant,
  ChatMessage,
  FloatingReaction,
  Language,
  ViewMode,
} from './types';
import { generateRoomId, getRoomIdFromUrl, buildRoomUrl } from './utils/room';
import { WebRTCManager } from './utils/webrtc';
import { sounds } from './utils/audioEffects';
import { translations } from './utils/translations';
import { Header } from './components/Header';
import { VideoTile } from './components/VideoTile';
import { CallControls } from './components/CallControls';
import { ShareCard } from './components/ShareCard';
import { InviteModal } from './components/InviteModal';
import { ChatDrawer } from './components/ChatDrawer';
import { ReactionOverlay } from './components/ReactionOverlay';
import { PermissionModal } from './components/PermissionModal';
import { DeviceSettingsModal } from './components/DeviceSettingsModal';
import { EndCallView } from './components/EndCallView';

export default function App() {
  // Room and Identity State
  const [roomId, setRoomId] = useState<string>('');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('idle');
  const [language, setLanguage] = useState<Language>('bn');
  const [isCopied, setIsCopied] = useState(false);
  const [callDuration, setCallDuration] = useState<number>(0);
  const [isCallEnded, setIsCallEnded] = useState<boolean>(false);
  const [finalDuration, setFinalDuration] = useState<number>(0);

  // Media & Controls State
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isFlippingCamera, setIsFlippingCamera] = useState(false);
  const [localAudioLevel, setLocalAudioLevel] = useState(0);
  const [remoteAudioLevel, setRemoteAudioLevel] = useState(0);
  const [viewMode, setViewMode] = useState<ViewMode>('pip');
  const [isSwappedView, setIsSwappedView] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);

  // Modals & Drawers
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Streams & Remote Peer State
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [remoteParticipant, setRemoteParticipant] = useState<Participant | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReaction[]>([]);

  // Stable Refs to prevent infinite re-rendering loops
  const socketRef = useRef<Socket | null>(null);
  const webrtcRef = useRef<WebRTCManager | null>(null);
  const timerRef = useRef<number | null>(null);
  const currentSocketIdRef = useRef<string>('');
  const isInitializingRef = useRef<boolean>(false);
  const isChatOpenRef = useRef<boolean>(false);
  isChatOpenRef.current = isChatOpen;

  // 1. Initialize Room ID & URL routing on mount
  useEffect(() => {
    let initialRoom = getRoomIdFromUrl();
    if (!initialRoom) {
      initialRoom = generateRoomId();
      const newUrl = `${window.location.pathname}?room=${initialRoom}`;
      window.history.replaceState({ path: newUrl }, '', newUrl);
    }
    setRoomId(initialRoom);
  }, []);

  // 2. Call Timer effect
  useEffect(() => {
    if (connectionStatus === 'connected') {
      timerRef.current = window.setInterval(() => {
        setCallDuration((prev) => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [connectionStatus]);

  // 3. Initialize WebRTC & Media stream (Safe from re-render loops)
  const startCallSession = async (targetRoomId: string) => {
    if (!targetRoomId || isInitializingRef.current) return;
    isInitializingRef.current = true;

    setConnectionStatus('requesting-permissions');
    setPermissionError(null);
    setIsCallEnded(false);
    setCallDuration(0);

    // Clean up any existing instances first
    if (webrtcRef.current) {
      webrtcRef.current.destroy();
      webrtcRef.current = null;
    }
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    // Create WebRTC Manager
    const rtcManager = new WebRTCManager({
      onRemoteStream: (stream, peerSocketId) => {
        console.log('[WebRTC] Received remote stream from:', peerSocketId);
        setRemoteStream(stream);
        setConnectionStatus('connected');
        sounds.playJoinSound();
      },
      onConnectionStateChange: (state, peerSocketId) => {
        console.log('[WebRTC] Connection state changed:', state, peerSocketId);
        if (state === 'connected') {
          setConnectionStatus('connected');
        } else if (state === 'disconnected' || state === 'failed') {
          setConnectionStatus('waiting');
          setRemoteStream(null);
        }
      },
      onIceConnectionStateChange: (state) => {
        if (state === 'disconnected' || state === 'failed') {
          console.log('[WebRTC] ICE state:', state);
        }
      },
      onSendSignal: (targetSocketId, signal) => {
        if (socketRef.current) {
          socketRef.current.emit('signal', {
            targetSocketId,
            signal,
            fromPeerId: socketRef.current.id,
          });
        }
      },
      onAudioLevel: (level, isLocal) => {
        if (isLocal) {
          setLocalAudioLevel(level);
        }
      },
    });

    webrtcRef.current = rtcManager;

    // Acquire User Media (Camera + Microphone)
    try {
      const stream = await rtcManager.getLocalMedia({
        video: true,
        audio: true,
        facingMode: 'user',
      });
      setLocalStream(stream);
      setIsAudioMuted(false);
      setIsVideoOff(false);
      setPermissionError(null);
    } catch (err: any) {
      console.error('Media permission error:', err);
      setPermissionError(err.message || 'Camera/Microphone permission denied');
      setConnectionStatus('error');
      isInitializingRef.current = false;
      return;
    }

    // Connect to Socket.IO Signaling Server
    setConnectionStatus('joining');

    const socket = io({
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      currentSocketIdRef.current = socket.id || '';
      console.log('[Socket] Connected with ID:', socket.id);

      // Join Room
      socket.emit('join-room', {
        roomId: targetRoomId,
        peerId: socket.id,
        userName: 'Anonymous',
        isAudioMuted: false,
        isVideoOff: false,
      });
    });

    // Existing users in room
    socket.on('room-users', ({ users }) => {
      console.log('[Socket] Room users list:', users);
      if (users.length > 0) {
        const partner = users[0];
        setRemoteParticipant(partner);
        setConnectionStatus('connecting');

        // Initiate WebRTC connection to existing participant
        rtcManager.createPeerConnection(partner.socketId, true);
      } else {
        setConnectionStatus('waiting');
      }
    });

    // When a new user joins room
    socket.on('user-joined', (user: Participant) => {
      console.log('[Socket] User joined room:', user);
      setRemoteParticipant(user);
      setConnectionStatus('connecting');
    });

    // WebRTC Signal Forwarding
    socket.on('signal', async ({ fromSocketId, signal }) => {
      if (webrtcRef.current) {
        await webrtcRef.current.handleSignal(fromSocketId, signal);
      }
    });

    // Media State changes
    socket.on('user-toggle-audio', ({ isAudioMuted }) => {
      setRemoteParticipant((prev) => (prev ? { ...prev, isAudioMuted } : null));
    });

    socket.on('user-toggle-video', ({ isVideoOff }) => {
      setRemoteParticipant((prev) => (prev ? { ...prev, isVideoOff } : null));
    });

    // In-call Chat
    socket.on('new-chat', (msg: ChatMessage) => {
      setChatMessages((prev) => [...prev, msg]);
      sounds.playMessageSound();
      if (!isChatOpenRef.current && msg.senderSocketId !== currentSocketIdRef.current) {
        setUnreadChatCount((prev) => prev + 1);
      }
    });

    // Floating Reactions
    socket.on('receive-reaction', ({ emoji, senderName, id }) => {
      const randomX = Math.floor(Math.random() * 70) + 15; // 15% - 85%
      setFloatingReactions((prev) => [
        ...prev,
        {
          id: id || `${Date.now()}-${Math.random()}`,
          emoji,
          senderName,
          xPosition: randomX,
        },
      ]);
    });

    // User Left Room
    socket.on('user-left', ({ socketId }) => {
      console.log('[Socket] User left:', socketId);
      if (webrtcRef.current) {
        webrtcRef.current.closePeerConnection(socketId);
      }
      setRemoteStream(null);
      setRemoteParticipant(null);
      setConnectionStatus('waiting');
      sounds.playLeaveSound();
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected from server');
    });

    isInitializingRef.current = false;
  };

  // Run call initialization once when roomId is set
  useEffect(() => {
    if (roomId) {
      startCallSession(roomId);
    }

    return () => {
      if (webrtcRef.current) {
        webrtcRef.current.destroy();
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [roomId]);

  // Controls Handlers
  const handleToggleAudio = () => {
    if (webrtcRef.current) {
      const isEnabled = webrtcRef.current.toggleAudio();
      const muted = !isEnabled;
      setIsAudioMuted(muted);
      sounds.playToggleSound(!muted);
      socketRef.current?.emit('toggle-audio', { isAudioMuted: muted });
    }
  };

  const handleToggleVideo = () => {
    if (webrtcRef.current) {
      const isEnabled = webrtcRef.current.toggleVideo();
      const videoOff = !isEnabled;
      setIsVideoOff(videoOff);
      sounds.playToggleSound(!videoOff);
      socketRef.current?.emit('toggle-video', { isVideoOff: videoOff });
    }
  };

  const handleFlipCamera = async () => {
    if (webrtcRef.current && !isFlippingCamera) {
      setIsFlippingCamera(true);
      try {
        await webrtcRef.current.flipCamera();
      } finally {
        setTimeout(() => setIsFlippingCamera(false), 500);
      }
    }
  };

  const handleToggleScreenShare = async () => {
    if (webrtcRef.current) {
      const isSharing = await webrtcRef.current.toggleScreenShare();
      setIsScreenSharing(isSharing);
    }
  };

  const handleSendReaction = (emoji: string) => {
    if (!emoji) return;
    const randomX = Math.floor(Math.random() * 70) + 15;
    const reactionObj: FloatingReaction = {
      id: `${Date.now()}-${Math.random()}`,
      emoji,
      senderName: 'You',
      xPosition: randomX,
    };
    setFloatingReactions((prev) => [...prev, reactionObj]);

    socketRef.current?.emit('send-reaction', {
      emoji,
      senderName: 'Friend',
    });
  };

  const handleRemoveReaction = (id: string) => {
    setFloatingReactions((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSendMessage = (text: string) => {
    if (!text.trim() || !socketRef.current) return;
    socketRef.current.emit('send-chat', {
      text,
      senderName: 'Anonymous',
    });
  };

  const handleToggleChat = () => {
    setIsChatOpen((prev) => {
      const next = !prev;
      if (next) setUnreadChatCount(0);
      return next;
    });
  };

  const handleToggleViewMode = () => {
    setViewMode((prev) => (prev === 'pip' ? 'grid' : 'pip'));
  };

  const handleCopyLink = async () => {
    const url = buildRoomUrl(roomId);
    try {
      await navigator.clipboard.writeText(url);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleEndCall = () => {
    setFinalDuration(callDuration);
    sounds.playLeaveSound();
    if (webrtcRef.current) {
      webrtcRef.current.destroy();
    }
    if (socketRef.current) {
      socketRef.current.emit('leave-room');
      socketRef.current.disconnect();
    }
    setRemoteStream(null);
    setIsCallEnded(true);
    setConnectionStatus('disconnected');
  };

  const handleRejoin = () => {
    setIsCallEnded(false);
    isInitializingRef.current = false;
    startCallSession(roomId);
  };

  const handleNewCall = () => {
    const newRoom = generateRoomId();
    setRoomId(newRoom);
    const newUrl = `${window.location.pathname}?room=${newRoom}`;
    window.history.replaceState({ path: newUrl }, '', newUrl);
    setIsCallEnded(false);
  };

  const handleDeviceChange = async (audioDeviceId?: string, videoDeviceId?: string) => {
    if (webrtcRef.current) {
      try {
        const stream = await webrtcRef.current.getLocalMedia({
          audioDeviceId,
          videoDeviceId,
        });
        setLocalStream(stream);
      } catch (err) {
        console.error('Device change error:', err);
      }
    }
  };

  // Render Post-Call View
  if (isCallEnded) {
    return (
      <EndCallView
        roomId={roomId}
        duration={finalDuration}
        language={language}
        onRejoin={handleRejoin}
        onNewCall={handleNewCall}
      />
    );
  }

  const isPartnerConnected = connectionStatus === 'connected' && remoteStream !== null;

  return (
    <div
      id="video-call-app-root"
      className="fixed inset-0 w-screen h-screen overflow-hidden bg-black text-white select-none flex flex-col"
    >
      {/* 1. WhatsApp Floating Minimal Header */}
      <Header
        roomId={roomId}
        connectionStatus={connectionStatus}
        callDuration={callDuration}
        language={language}
        onToggleLanguage={() => setLanguage((l) => (l === 'bn' ? 'en' : 'bn'))}
        onOpenInviteModal={() => setIsInviteModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onCopyLink={handleCopyLink}
        isCopied={isCopied}
        isCallActive={isPartnerConnected}
      />

      {/* 2. Main WhatsApp Video Canvas */}
      <main
        id="video-stage-canvas"
        className="relative w-full h-full flex-1 overflow-hidden"
      >
        {/* SCENARIO A: Waiting for partner (My video is full screen in background + floating WhatsApp invite card) */}
        {!isPartnerConnected && (
          <div className="relative w-full h-full">
            {/* Full-Screen Local Video Background */}
            <div className="absolute inset-0 w-full h-full">
              <VideoTile
                id="waiting-local-fullscreen"
                stream={localStream}
                userName="You (Local)"
                isLocal={true}
                isAudioMuted={isAudioMuted}
                isVideoOff={isVideoOff}
                isMirrored={true}
                audioLevel={localAudioLevel}
                isFullScreen={true}
              />
            </div>

            {/* Dark overlay for readability */}
            <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px] pointer-events-none" />

            {/* Floating Invite Card (WhatsApp Direct Share) */}
            <div className="absolute inset-0 flex items-center justify-center p-4 z-20 pointer-events-auto">
              <ShareCard
                roomId={roomId}
                language={language}
                onOpenInviteModal={() => setIsInviteModalOpen(true)}
              />
            </div>
          </div>
        )}

        {/* SCENARIO B: GF / Partner is Connected (WhatsApp Style: GF is Full Screen, My Face in Top-Right Corner) */}
        {isPartnerConnected && (
          <div className="relative w-full h-full">
            {/* 1. Full Screen Main Video (GF / Remote Face by default, or swapped) */}
            <div className="absolute inset-0 w-full h-full">
              <VideoTile
                id="whatsapp-primary-video-fullscreen"
                stream={isSwappedView ? localStream : remoteStream}
                userName={
                  isSwappedView
                    ? 'You'
                    : remoteParticipant?.userName || 'Partner (GF)'
                }
                isLocal={isSwappedView}
                isAudioMuted={
                  isSwappedView
                    ? isAudioMuted
                    : remoteParticipant?.isAudioMuted || false
                }
                isVideoOff={
                  isSwappedView
                    ? isVideoOff
                    : remoteParticipant?.isVideoOff || false
                }
                isMirrored={isSwappedView}
                audioLevel={
                  isSwappedView ? localAudioLevel : remoteAudioLevel
                }
                isFullScreen={true}
                onDoubleClick={() => setIsSwappedView(!isSwappedView)}
              />
            </div>

            {/* 2. Top-Right Floating PiP Video (My Face by default - Tap to swap) */}
            <div
              className="absolute top-16 right-4 sm:top-20 sm:right-6 z-30 transition-transform duration-200 active:scale-95"
              onClick={() => setIsSwappedView(!isSwappedView)}
              title="Tap to swap screens"
            >
              <VideoTile
                id="whatsapp-floating-corner-face"
                stream={isSwappedView ? remoteStream : localStream}
                userName={
                  isSwappedView
                    ? remoteParticipant?.userName || 'Partner'
                    : 'You'
                }
                isLocal={!isSwappedView}
                isAudioMuted={
                  isSwappedView
                    ? remoteParticipant?.isAudioMuted || false
                    : isAudioMuted
                }
                isVideoOff={
                  isSwappedView
                    ? remoteParticipant?.isVideoOff || false
                    : isVideoOff
                }
                isMirrored={!isSwappedView}
                audioLevel={
                  isSwappedView ? remoteAudioLevel : localAudioLevel
                }
                isFloating={true}
              />
            </div>
          </div>
        )}
      </main>

      {/* 3. Floating Bottom Control Dock (WhatsApp Style) */}
      <CallControls
        isAudioMuted={isAudioMuted}
        isVideoOff={isVideoOff}
        isScreenSharing={isScreenSharing}
        isFlippingCamera={isFlippingCamera}
        unreadChatCount={unreadChatCount}
        viewMode={viewMode}
        language={language}
        onToggleAudio={handleToggleAudio}
        onToggleVideo={handleToggleVideo}
        onFlipCamera={handleFlipCamera}
        onToggleScreenShare={handleToggleScreenShare}
        onToggleChat={handleToggleChat}
        onToggleViewMode={handleToggleViewMode}
        onSendReaction={handleSendReaction}
        onEndCall={handleEndCall}
      />

      {/* 4. Floating Emoji Reactions Overlay */}
      <ReactionOverlay
        reactions={floatingReactions}
        onRemoveReaction={handleRemoveReaction}
      />

      {/* 5. In-Call Chat Drawer */}
      <ChatDrawer
        isOpen={isChatOpen}
        messages={chatMessages}
        currentSocketId={currentSocketIdRef.current}
        language={language}
        onClose={() => setIsChatOpen(false)}
        onSendMessage={handleSendMessage}
      />

      {/* 6. Invite / QR Code Modal */}
      <InviteModal
        isOpen={isInviteModalOpen}
        roomId={roomId}
        language={language}
        onClose={() => setIsInviteModalOpen(false)}
      />

      {/* 7. Device Settings Modal */}
      <DeviceSettingsModal
        isOpen={isSettingsOpen}
        language={language}
        onClose={() => setIsSettingsOpen(false)}
        onDeviceChange={handleDeviceChange}
      />

      {/* 8. Permission Denied Modal */}
      <PermissionModal
        isOpen={permissionError !== null}
        errorMessage={permissionError || ''}
        language={language}
        onRetry={() => {
          isInitializingRef.current = false;
          startCallSession(roomId);
        }}
      />
    </div>
  );
}
