// WebRTC Peer Connection & Media Streams Manager

export const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export interface WebRTCEventCallbacks {
  onRemoteStream: (stream: MediaStream, peerSocketId: string) => void;
  onRemoteTrackEnded?: (peerSocketId: string) => void;
  onConnectionStateChange: (state: RTCPeerConnectionState, peerSocketId: string) => void;
  onIceConnectionStateChange: (state: RTCIceConnectionState, peerSocketId: string) => void;
  onSendSignal: (targetSocketId: string, signal: any) => void;
  onAudioLevel?: (level: number, isLocal: boolean) => void;
}

export class WebRTCManager {
  private peerConnections = new Map<string, RTCPeerConnection>();
  private localStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private callbacks: WebRTCEventCallbacks;
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private animFrameId: number | null = null;
  private currentFacingMode: 'user' | 'environment' = 'user';

  constructor(callbacks: WebRTCEventCallbacks) {
    this.callbacks = callbacks;
  }

  // Get user media stream (camera + mic)
  async getLocalMedia(options: {
    video?: boolean;
    audio?: boolean;
    facingMode?: 'user' | 'environment';
    videoDeviceId?: string;
    audioDeviceId?: string;
  } = {}): Promise<MediaStream> {
    const {
      video = true,
      audio = true,
      facingMode = 'user',
      videoDeviceId,
      audioDeviceId,
    } = options;

    this.currentFacingMode = facingMode;

    const constraints: MediaStreamConstraints = {
      audio: audio
        ? {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            ...(audioDeviceId ? { deviceId: { exact: audioDeviceId } } : {}),
          }
        : false,
      video: video
        ? {
            width: { ideal: 1280, max: 1920 },
            height: { ideal: 720, max: 1080 },
            facingMode: facingMode,
            ...(videoDeviceId ? { deviceId: { exact: videoDeviceId } } : {}),
          }
        : false,
    };

    try {
      // If previous stream exists, stop previous tracks before requesting new
      if (this.localStream) {
        this.localStream.getTracks().forEach((track) => track.stop());
      }

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      this.localStream = stream;
      this.setupAudioAnalysis(stream);
      return stream;
    } catch (err: any) {
      console.warn('Primary media constraints failed, attempting fallback constraints...', err);
      // Fallback: try basic video and audio
      try {
        const fallbackStream = await navigator.mediaDevices.getUserMedia({
          video: video ? true : false,
          audio: audio ? true : false,
        });
        this.localStream = fallbackStream;
        this.setupAudioAnalysis(fallbackStream);
        return fallbackStream;
      } catch (fallbackErr) {
        console.error('Failed to obtain user media:', fallbackErr);
        throw fallbackErr;
      }
    }
  }

  // Flip Camera on mobile (switch between user and environment)
  async flipCamera(): Promise<'user' | 'environment'> {
    if (!this.localStream) return this.currentFacingMode;

    const newFacingMode: 'user' | 'environment' =
      this.currentFacingMode === 'user' ? 'environment' : 'user';

    try {
      const newStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { exact: newFacingMode },
        },
        audio: false,
      });

      const newVideoTrack = newStream.getVideoTracks()[0];
      const oldVideoTrack = this.localStream.getVideoTracks()[0];

      if (oldVideoTrack) {
        this.localStream.removeTrack(oldVideoTrack);
        oldVideoTrack.stop();
      }

      this.localStream.addTrack(newVideoTrack);
      this.currentFacingMode = newFacingMode;

      // Replace track on all existing peer connections
      for (const [socketId, pc] of this.peerConnections.entries()) {
        const senders = pc.getSenders();
        const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
        if (videoSender) {
          await videoSender.replaceTrack(newVideoTrack);
        } else {
          pc.addTrack(newVideoTrack, this.localStream);
        }
      }

      return newFacingMode;
    } catch (err) {
      console.warn('Exact facingMode failed, trying relaxed facing mode:', err);
      try {
        const relaxedStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: newFacingMode },
          audio: false,
        });
        const newVideoTrack = relaxedStream.getVideoTracks()[0];
        const oldVideoTrack = this.localStream.getVideoTracks()[0];
        if (oldVideoTrack) {
          this.localStream.removeTrack(oldVideoTrack);
          oldVideoTrack.stop();
        }
        this.localStream.addTrack(newVideoTrack);
        this.currentFacingMode = newFacingMode;

        for (const [, pc] of this.peerConnections.entries()) {
          const senders = pc.getSenders();
          const videoSender = senders.find((s) => s.track && s.track.kind === 'video');
          if (videoSender) {
            await videoSender.replaceTrack(newVideoTrack);
          }
        }
        return newFacingMode;
      } catch (err2) {
        console.error('Camera flip failed:', err2);
        return this.currentFacingMode;
      }
    }
  }

  // Toggle Screen Sharing
  async toggleScreenShare(): Promise<boolean> {
    if (this.screenStream) {
      // Stop screen share and revert to camera
      this.screenStream.getTracks().forEach((track) => track.stop());
      this.screenStream = null;

      if (this.localStream) {
        const cameraTrack = this.localStream.getVideoTracks()[0];
        if (cameraTrack) {
          for (const [, pc] of this.peerConnections.entries()) {
            const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
            if (sender) {
              sender.replaceTrack(cameraTrack);
            }
          }
        }
      }
      return false;
    } else {
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            cursor: 'always',
          } as any,
          audio: false,
        });

        this.screenStream = screenStream;
        const screenTrack = screenStream.getVideoTracks()[0];

        // Handle user stopping screen share from browser floating toolbar
        screenTrack.onended = () => {
          this.toggleScreenShare();
        };

        for (const [, pc] of this.peerConnections.entries()) {
          const sender = pc.getSenders().find((s) => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(screenTrack);
          }
        }

        return true;
      } catch (err) {
        console.warn('Screen share canceled or failed:', err);
        return false;
      }
    }
  }

  // Toggle Mute Audio
  toggleAudio(enable?: boolean): boolean {
    if (!this.localStream) return false;
    const audioTracks = this.localStream.getAudioTracks();
    if (audioTracks.length === 0) return false;

    const newState = enable !== undefined ? enable : !audioTracks[0].enabled;
    audioTracks.forEach((track) => {
      track.enabled = newState;
    });
    return newState;
  }

  // Toggle Camera Video
  toggleVideo(enable?: boolean): boolean {
    if (!this.localStream) return false;
    const videoTracks = this.localStream.getVideoTracks();
    if (videoTracks.length === 0) return false;

    const newState = enable !== undefined ? enable : !videoTracks[0].enabled;
    videoTracks.forEach((track) => {
      track.enabled = newState;
    });
    return newState;
  }

  // Create or retrieve an RTCPeerConnection for a target socket
  createPeerConnection(targetSocketId: string, isInitiator: boolean): RTCPeerConnection {
    if (this.peerConnections.has(targetSocketId)) {
      return this.peerConnections.get(targetSocketId)!;
    }

    const pc = new RTCPeerConnection({
      iceServers: ICE_SERVERS,
      iceCandidatePoolSize: 10,
    });

    this.peerConnections.set(targetSocketId, pc);

    // Add local tracks to peer connection
    const currentStream = this.screenStream || this.localStream;
    if (currentStream) {
      currentStream.getTracks().forEach((track) => {
        pc.addTrack(track, currentStream);
      });
    }

    // ICE Candidate handler
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.callbacks.onSendSignal(targetSocketId, {
          type: 'candidate',
          candidate: event.candidate,
        });
      }
    };

    // Remote Track handler
    pc.ontrack = (event) => {
      if (event.streams && event.streams[0]) {
        this.callbacks.onRemoteStream(event.streams[0], targetSocketId);
      }
    };

    // Connection state changes
    pc.onconnectionstatechange = () => {
      this.callbacks.onConnectionStateChange(pc.connectionState, targetSocketId);
    };

    pc.oniceconnectionstatechange = () => {
      this.callbacks.onIceConnectionStateChange(pc.iceConnectionState, targetSocketId);
    };

    // If this peer is the initiator, create offer
    if (isInitiator) {
      pc.onnegotiationneeded = async () => {
        try {
          const offer = await pc.createOffer({
            offerToReceiveAudio: true,
            offerToReceiveVideo: true,
          });
          await pc.setLocalDescription(offer);
          this.callbacks.onSendSignal(targetSocketId, {
            type: 'offer',
            sdp: pc.localDescription,
          });
        } catch (err) {
          console.error('Error creating offer:', err);
        }
      };
    }

    return pc;
  }

  // Handle incoming signaling message (Offer, Answer, Candidate)
  async handleSignal(fromSocketId: string, signal: any) {
    let pc = this.peerConnections.get(fromSocketId);

    if (signal.type === 'offer') {
      if (!pc) {
        pc = this.createPeerConnection(fromSocketId, false);
      }
      await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      this.callbacks.onSendSignal(fromSocketId, {
        type: 'answer',
        sdp: pc.localDescription,
      });
    } else if (signal.type === 'answer') {
      if (pc) {
        await pc.setRemoteDescription(new RTCSessionDescription(signal.sdp));
      }
    } else if (signal.type === 'candidate') {
      if (pc && signal.candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(signal.candidate));
        } catch (err) {
          console.warn('Error adding ICE candidate:', err);
        }
      }
    }
  }

  // Close peer connection for a specific peer
  closePeerConnection(targetSocketId: string) {
    const pc = this.peerConnections.get(targetSocketId);
    if (pc) {
      pc.close();
      this.peerConnections.delete(targetSocketId);
    }
  }

  // Audio level analyzer to detect speaking
  private setupAudioAnalysis(stream: MediaStream) {
    try {
      const audioTrack = stream.getAudioTracks()[0];
      if (!audioTrack) return;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.audioContext) {
        this.audioContext = new AudioCtx();
      }

      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume().catch(() => {});
      }

      const source = this.audioContext.createMediaStreamSource(stream);
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.5;
      source.connect(this.analyser);

      const bufferLength = this.analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkVolume = () => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;
        const normalized = Math.min(100, Math.round((average / 128) * 100));

        if (this.callbacks.onAudioLevel) {
          this.callbacks.onAudioLevel(normalized, true);
        }

        this.animFrameId = requestAnimationFrame(checkVolume);
      };

      if (this.animFrameId) {
        cancelAnimationFrame(this.animFrameId);
      }
      this.animFrameId = requestAnimationFrame(checkVolume);
    } catch (e) {
      console.warn('Audio analysis setup error:', e);
    }
  }

  // Cleanup all streams, connections, audio contexts
  destroy() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.audioContext) {
      this.audioContext.close().catch(() => {});
      this.audioContext = null;
    }
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => track.stop());
      this.localStream = null;
    }
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((track) => track.stop());
      this.screenStream = null;
    }
    for (const [, pc] of this.peerConnections.entries()) {
      pc.close();
    }
    this.peerConnections.clear();
  }

  getLocalStream(): MediaStream | null {
    return this.localStream;
  }

  getScreenStream(): MediaStream | null {
    return this.screenStream;
  }
}
