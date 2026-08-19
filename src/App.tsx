import React, { useState, useEffect, useRef, useCallback } from 'react';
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

  // Refs
  const socketRef = useRef<Socket | null>(null);
  const webrtcRef = useRef<WebRTCManager | null>(null);
  const timerRef = useRef<number | null>(null);
  const currentSocketIdRef = useRef<string>('');

  // 1. Initialize Room ID & URL routing on mount
  useEffect(() => {
    let initialRoom = getRoomIdFromUrl();
    if (!initialRoom) {
      initialRoom = generateRoomId();
      // Update browser URL without reload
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

  // 3. Initialize WebRTC & Media stream
  const initializeCall = useCallback(
    async (targetRoomId: string) => {
      if (!targetRoomId) return;

      setConnectionStatus('requesting-permissions');
      setPermissionError(null);
      setIsCallEnded(false);
      setCallDuration(0);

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
            if (remoteStream) {
              setConnectionStatus('disconnected');
            }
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
      } catch (err: any) {
        console.error('Media permission error:', err);
        setPermissionError(err.message || 'Camera/Microphone permission denied');
        setConnectionStatus('error');
        return;
      }

      // Connect to Socket.IO Signaling Server
      setConnectionStatus('joining');

      // Create Socket.IO connection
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
        if (!isChatOpen && msg.senderSocketId !== currentSocketIdRef.current) {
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
        if (connectionStatus === 'connected') {
          setConnectionStatus('disconnected');
        }
      });
    },
    [isChatOpen, remoteStream, connectionStatus]
  );

  // Trigger call connection once room ID is available
  useEffect(() => {
    if (roomId) {
      initializeCall(roomId);
    }

    return () => {
      // Cleanup on unmount
      if (webrtcRef.current) {
        webrtcRef.current.destroy();
      }
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [roomId, initializeCall]);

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
    initializeCall(roomId);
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
      className="relative w-screen h-screen overflow-hidden bg-slate-950 text-white flex flex-col select-none"
    >
      {/* 1. Top Header */}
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

      {/* 2. Main Stage Video Canvas */}
      <main
        id="video-stage-canvas"
        className="relative flex-1 w-full h-full pt-14 pb-20 md:pb-24 px-2 md:px-4 flex items-center justify-center overflow-hidden"
      >
        {/* Waiting for partner screen */}
        {!isPartnerConnected && (
          <div className="relative w-full h-full max-w-4xl max-h-[85vh] flex flex-col md:flex-row items-center justify-center gap-4 p-2">
            {/* Local Preview Tile */}
            <div className="w-full md:w-1/2 h-64 sm:h-80 md:h-full max-h-[500px]">
              <VideoTile
                id="waiting-local-preview"
                stream={localStream}
                userName="You (Local)"
                isLocal={true}
                isAudioMuted={isAudioMuted}
                isVideoOff={isVideoOff}
                isMirrored={true}
                audioLevel={localAudioLevel}
              />
            </div>

            {/* Prominent Invite / WhatsApp Share Card */}
            <div className="w-full md:w-1/2 flex items-center justify-center">
              <ShareCard
                roomId={roomId}
                language={language}
                onOpenInviteModal={() => setIsInviteModalOpen(true)}
              />
            </div>
          </div>
        )}

        {/* Active Connected Call Screen */}
        {isPartnerConnected && (
          <>
            {/* Mode A: Picture-in-Picture Mode */}
            {viewMode === 'pip' && (
              <div className="relative w-full h-full max-w-6xl max-h-[90vh] flex items-center justify-center">
                {/* Primary Large Video (Remote or Local if swapped) */}
                <div className="w-full h-full">
                  <VideoTile
                    id="primary-video-tile"
                    stream={isSwappedView ? localStream : remoteStream}
                    userName={
                      isSwappedView
                        ? 'You'
                        : remoteParticipant?.userName || 'Partner'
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
                    onDoubleClick={() => setIsSwappedView(!isSwappedView)}
                  />
                </div>

                {/* Floating Corner Video Tile (Tap to Swap Primary) */}
                <div
                  className="absolute bottom-4 right-4 z-20 transition-all duration-300 transform active:scale-95"
                  onClick={() => setIsSwappedView(!isSwappedView)}
                >
                  <VideoTile
                    id="floating-pip-tile"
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

            {/* Mode B: Equal Grid Layout */}
            {viewMode === 'grid' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full h-full max-w-6xl max-h-[90vh] p-2">
                {/* Local Video */}
                <div className="w-full h-full min-h-0">
                  <VideoTile
                    id="grid-local-video"
                    stream={localStream}
                    userName="You"
                    isLocal={true}
                    isAudioMuted={isAudioMuted}
                    isVideoOff={isVideoOff}
                    isMirrored={true}
                    audioLevel={localAudioLevel}
                  />
                </div>

                {/* Remote Video */}
                <div className="w-full h-full min-h-0">
                  <VideoTile
                    id="grid-remote-video"
                    stream={remoteStream}
                    userName={remoteParticipant?.userName || 'Partner'}
                    isLocal={false}
                    isAudioMuted={remoteParticipant?.isAudioMuted || false}
                    isVideoOff={remoteParticipant?.isVideoOff || false}
                    audioLevel={remoteAudioLevel}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* 3. Floating Bottom Control Dock */}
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
        onRetry={() => initializeCall(roomId)}
      />
    </div>
  );
}
