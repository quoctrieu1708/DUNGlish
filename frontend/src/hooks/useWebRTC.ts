import { useState, useEffect, useRef, useCallback } from 'react';
import { useWebSocket } from './useWebSocket';

export interface PeerInfo {
  id: string; // unique client sessionId
  userId?: string; // underlying db userId
  name: string;
  role?: string;
  isMicOn?: boolean;
  isCamOn?: boolean;
  isScreenSharing?: boolean;
  isHandRaised?: boolean;
  stream?: MediaStream;
  connectionState?: RTCIceConnectionState;
}

export type MicMode = 'voice_isolation' | 'standard' | 'wide_spectrum';

export const getIceServers = (forceRelay = false): RTCConfiguration => {
  const customTurnUrl = (import.meta.env.VITE_TURN_URL || localStorage.getItem('webrtc_custom_turn_url') || '').trim();
  const customTurnUser = (import.meta.env.VITE_TURN_USERNAME || localStorage.getItem('webrtc_custom_turn_user') || '').trim();
  const customTurnCred = (import.meta.env.VITE_TURN_CREDENTIAL || localStorage.getItem('webrtc_custom_turn_cred') || '').trim();

  const servers: RTCIceServer[] = [
    // 1. Google High-Availability Global STUN Pool
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },

    // 2. Cloudflare & Mozilla Global Anycast STUN
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.services.mozilla.com' },

    // 3. Active Metered Anycast STUN Pool (IPv4 verified)
    { urls: 'stun:a.relay.metered.ca:80' },
    { urls: 'stun:global.relay.metered.ca:80' },
    { urls: 'stun:standard.relay.metered.ca:80' },

    // 4. Active TURN Relay Pool (UDP, TCP & TLS across ports 80, 443)
    {
      urls: [
        'turns:global.relay.metered.ca:443?transport=tcp',
        'turn:global.relay.metered.ca:443?transport=tcp',
        'turn:global.relay.metered.ca:443',
        'turn:global.relay.metered.ca:80?transport=tcp',
        'turn:global.relay.metered.ca:80',
        'turns:a.relay.metered.ca:443?transport=tcp',
        'turn:a.relay.metered.ca:443?transport=tcp',
        'turn:a.relay.metered.ca:80?transport=tcp',
        'turns:standard.relay.metered.ca:443?transport=tcp',
        'turn:standard.relay.metered.ca:443?transport=tcp'
      ],
      username: customTurnUser || 'openrelayproject',
      credential: customTurnCred || 'openrelayproject'
    }
  ];

  const hasCustomTurn = Boolean(customTurnUrl && customTurnUser && customTurnCred);
  if (hasCustomTurn) {
    servers.unshift({
      urls: customTurnUrl.split(',').map((u: string) => u.trim()),
      username: customTurnUser,
      credential: customTurnCred
    });
  }

  return {
    iceServers: servers,
    iceCandidatePoolSize: 4,
    bundlePolicy: 'max-bundle',
    // Method 2: Use strict 'relay' policy when custom TURN credentials are provided;
    // otherwise keep 'all' for RTCPeerConnection while WSS Port 443 Relay handles firewall bypass.
    iceTransportPolicy: (forceRelay && hasCustomTurn) ? 'relay' : 'all'
  };
};

interface RelayPeerMedia {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  stream: MediaStream;
  img: HTMLImageElement;
  lastFrameAt: number;
}

export const useWebRTC = (roomId: string, userId: string, userName?: string, userRole?: string, enabled: boolean = true) => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [peers, setPeers] = useState<Record<string, MediaStream>>({});
  const [remoteScreenStreams, setRemoteScreenStreams] = useState<Record<string, MediaStream>>({});
  const [peerDetails, setPeerDetails] = useState<Record<string, PeerInfo>>({});
  
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [remoteWhiteboardData, setRemoteWhiteboardData] = useState<any[]>([]);
  const [isMediaReady, setIsMediaReady] = useState(false);

  // Auto HD WebRTC P2P first, with automatic Method 2 Relay fallback if P2P is blocked
  const [isForceRelay, setIsForceRelay] = useState<boolean>(() => {
    const saved = localStorage.getItem('webrtc_force_relay_v2');
    return saved === 'true';
  });
  const isForceRelayRef = useRef<boolean>(isForceRelay);
  useEffect(() => {
    isForceRelayRef.current = isForceRelay;
    localStorage.setItem('webrtc_force_relay_v2', String(isForceRelay));
  }, [isForceRelay]);

  // Device IDs & Audio Mode state
  const [selectedAudioInputId, setSelectedAudioInputId] = useState<string>(() => localStorage.getItem('webrtc_pref_audio') || '');
  const [selectedVideoInputId, setSelectedVideoInputId] = useState<string>(() => localStorage.getItem('webrtc_pref_video') || '');
  const [selectedAudioOutputId, setSelectedAudioOutputId] = useState<string>(() => localStorage.getItem('webrtc_pref_output') || '');
  const [micMode, setMicMode] = useState<MicMode>(() => (localStorage.getItem('webrtc_mic_mode') as MicMode) || 'voice_isolation');

  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peerConnections = useRef<Record<string, RTCPeerConnection>>({});
  const iceCandidateQueues = useRef<Record<string, RTCIceCandidateInit[]>>({});
  const hasAnnouncedJoinRef = useRef(false);
  const forcedRelayPeers = useRef<Set<string>>(new Set());
  const nativeVideoPeersRef = useRef<Set<string>>(new Set());
  const nativeStreamsRef = useRef<Record<string, MediaStream>>({});
  const peerLastSeenRef = useRef<Record<string, number>>({});
  const peerDetailsRef = useRef<Record<string, PeerInfo>>({});
  useEffect(() => {
    peerDetailsRef.current = peerDetails;
  }, [peerDetails]);

  // WSS Port 443 Media Relay refs (Method 2 firewall bypass)
  const relayPeersRef = useRef<Record<string, RelayPeerMedia>>({});
  const relayScreensRef = useRef<Record<string, RelayPeerMedia>>({});
  const receiverAudioCtxRef = useRef<AudioContext | null>(null);
  const nextAudioTimeRef = useRef<Record<string, number>>({});

  // Persist client sessionId per tab (sessionStorage) so reloading (F5) reuses the exact same sessionId
  const sessionIdRef = useRef<string>('');
  const previousSessionIdRef = useRef<string | null>(null);
  if (!sessionIdRef.current) {
    const storageKey = `etm_rtc_sid_${roomId || 'default'}_${userId || 'guest'}`;
    const lastStorageKey = `etm_rtc_last_sid_${roomId || 'default'}_${userId || 'guest'}`;
    let existingSid = '';
    try {
      existingSid = sessionStorage.getItem(storageKey) || '';
      previousSessionIdRef.current = localStorage.getItem(lastStorageKey);
    } catch {}
    if (!existingSid) {
      existingSid = `${userId || 'guest'}_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`;
      try {
        sessionStorage.setItem(storageKey, existingSid);
      } catch {}
    }
    try {
      localStorage.setItem(lastStorageKey, existingSid);
    } catch {}
    sessionIdRef.current = existingSid;
  }
  const mySessionId = sessionIdRef.current;

  // Track connection states per peer
  const [peerConnectionStates, setPeerConnectionStates] = useState<Record<string, RTCIceConnectionState>>({});

  // Helper to safely check if a signal originated from this client instance
  const isMe = useCallback((id: any) => String(id) === mySessionId, [mySessionId]);

  // Ensure a high-clarity 640x360 WSS Relay MediaStream exists for a remote peer when direct P2P is blocked
  const ensureRelayPeerMedia = useCallback((peerId: string): RelayPeerMedia => {
    let media = relayPeersRef.current[peerId];
    if (!media) {
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      const stream: MediaStream = typeof canvas.captureStream === 'function'
        ? canvas.captureStream(20)
        : typeof (canvas as any).mozCaptureStream === 'function'
          ? (canvas as any).mozCaptureStream(20)
          : new MediaStream();
      const img = new Image();
      media = {
        canvas,
        ctx,
        stream,
        img,
        lastFrameAt: Date.now()
      };
      img.onload = () => {
        if (media.ctx) {
          if (img.naturalWidth > 0 && img.naturalHeight > 0 && (media.canvas.width !== img.naturalWidth || media.canvas.height !== img.naturalHeight)) {
            media.canvas.width = img.naturalWidth;
            media.canvas.height = img.naturalHeight;
            media.ctx.imageSmoothingEnabled = true;
            media.ctx.imageSmoothingQuality = 'high';
          }
          media.ctx.drawImage(img, 0, 0, media.canvas.width, media.canvas.height);
        }
        // Only attach relay stream if native HD P2P video isn't actively connected or Force Relay is enabled
        if (isForceRelayRef.current || !nativeVideoPeersRef.current.has(peerId)) {
          setPeers(prev => {
            if (prev[peerId] === media.stream) return prev;
            return { ...prev, [peerId]: media.stream };
          });
          setPeerConnectionStates(prev => {
            if (prev[peerId] === 'connected') return prev;
            return { ...prev, [peerId]: 'connected' };
          });
        }
      };
      relayPeersRef.current[peerId] = media;
    }
    return media;
  }, []);

  // Ensure a high-resolution 960x540 WSS Relay MediaStream exists for remote screen sharing
  const ensureRelayScreenMedia = useCallback((peerId: string): RelayPeerMedia => {
    let media = relayScreensRef.current[peerId];
    if (!media) {
      const canvas = document.createElement('canvas');
      canvas.width = 960;
      canvas.height = 540;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      const stream: MediaStream = typeof canvas.captureStream === 'function'
        ? canvas.captureStream(15)
        : typeof (canvas as any).mozCaptureStream === 'function'
          ? (canvas as any).mozCaptureStream(15)
          : new MediaStream();
      const img = new Image();
      media = {
        canvas,
        ctx,
        stream,
        img,
        lastFrameAt: Date.now()
      };
      img.onload = () => {
        if (media.ctx) {
          if (img.naturalWidth > 0 && img.naturalHeight > 0 && (media.canvas.width !== img.naturalWidth || media.canvas.height !== img.naturalHeight)) {
            media.canvas.width = img.naturalWidth;
            media.canvas.height = img.naturalHeight;
            media.ctx.imageSmoothingEnabled = true;
            media.ctx.imageSmoothingQuality = 'high';
          }
          media.ctx.drawImage(img, 0, 0, media.canvas.width, media.canvas.height);
        }
        setRemoteScreenStreams(prev => {
          if (prev[peerId] === media.stream) return prev;
          return { ...prev, [peerId]: media.stream };
        });
      };
      relayScreensRef.current[peerId] = media;
    }
    return media;
  }, []);

  // Handle incoming signaling message
  const handleSignalMessage = useCallback(async (msg: any) => {
    if (!enabled || !msg || isMe(msg.senderId)) return; // Ignore own messages or when disabled

    const senderId = String(msg.senderId);
    const targetId = msg.targetId ? String(msg.targetId) : null;

    // Filter messages intended for specific peer
    if (targetId && !isMe(targetId)) return;

    peerLastSeenRef.current[senderId] = Date.now();

    // Evict any stale ghost session from the same user on reload
    const incomingUserId = msg.userId ? String(msg.userId) : null;
    if (msg.previousSenderId && msg.previousSenderId !== senderId && peerDetailsRef.current[msg.previousSenderId]) {
      handlePeerLeave(String(msg.previousSenderId));
    }
    if ((msg.type === 'JOIN' || msg.type === 'INFO') && incomingUserId) {
      Object.entries(peerDetailsRef.current).forEach(([existingPeerId, info]) => {
        if (existingPeerId !== senderId && info.userId === incomingUserId) {
          // If the same user joined/reloaded, clean up their previous sessionId
          handlePeerLeave(existingPeerId);
        }
      });
    }

    switch (msg.type) {
      case 'JOIN': {
        // Register peer details
        if (msg.senderName) {
          setPeerDetails(prev => ({
            ...prev,
            [senderId]: {
              id: senderId,
              userId: String(msg.userId || senderId),
              name: msg.senderName,
              role: msg.senderRole,
              isMicOn: msg.isMicOn ?? true,
              isCamOn: msg.isCamOn ?? true,
              isScreenSharing: msg.isScreenSharing ?? false,
              isHandRaised: false
            }
          }));
        }

        // Send back our current state so the joiner immediately knows about us
        sendMessage(`/app/room/${roomId}/signal`, {
          type: 'INFO',
          senderId: mySessionId,
          userId: userId,
          targetId: senderId,
          senderName: userName || 'Thành viên',
          senderRole: userRole,
          isMicOn,
          isCamOn,
          isScreenSharing,
          isHandRaised
        });

        // If Force Relay (Method 2) is active, immediately prepare WSS Port 443 Relay stream
        if (isForceRelayRef.current && !nativeVideoPeersRef.current.has(senderId)) {
          const relayMedia = ensureRelayPeerMedia(senderId);
          setPeers(prev => prev[senderId] ? prev : { ...prev, [senderId]: relayMedia.stream });
          setPeerConnectionStates(prev => ({ ...prev, [senderId]: 'connected' }));
        }

        // Tie-breaker: ONLY the peer with greater sessionId initiates the offer (prevents glare/collision)
        if (mySessionId > senderId) {
          console.log(`[WebRTC] Peer ${mySessionId} is offerer to newcomer ${senderId}`);
          await handlePeerJoin(senderId);
        }
        break;
      }

      case 'INFO': {
        const nextScreenSharing = msg.isScreenSharing ?? peerDetailsRef.current[senderId]?.isScreenSharing ?? false;
        setPeerDetails(prev => ({
          ...prev,
          [senderId]: {
            id: senderId,
            userId: String(msg.userId || prev[senderId]?.userId || senderId),
            name: msg.senderName || prev[senderId]?.name || `Thành viên ${senderId.substring(0, 4)}`,
            role: msg.senderRole || prev[senderId]?.role,
            isMicOn: msg.isMicOn ?? prev[senderId]?.isMicOn ?? true,
            isCamOn: msg.isCamOn ?? prev[senderId]?.isCamOn ?? true,
            isScreenSharing: nextScreenSharing,
            isHandRaised: msg.isHandRaised ?? prev[senderId]?.isHandRaised ?? false
          }
        }));

        if (!nextScreenSharing) {
          setRemoteScreenStreams(prev => {
            if (!prev[senderId]) return prev;
            const copy = { ...prev };
            delete copy[senderId];
            return copy;
          });
        }

        if (isForceRelayRef.current && !nativeVideoPeersRef.current.has(senderId)) {
          const relayMedia = ensureRelayPeerMedia(senderId);
          setPeers(prev => prev[senderId] ? prev : { ...prev, [senderId]: relayMedia.stream });
          setPeerConnectionStates(prev => ({ ...prev, [senderId]: 'connected' }));
        }

        // Auto-connect if no connection exists yet, or recover failed connection
        const existingPc = peerConnections.current[senderId];
        if (!existingPc && mySessionId > senderId) {
          console.log(`[WebRTC] Initiating connection with discovered peer ${senderId}...`);
          await handlePeerJoin(senderId);
        } else if (existingPc && existingPc.iceConnectionState === 'failed') {
          if (mySessionId > senderId) {
            console.log(`[WebRTC] Recovering failed connection with peer ${senderId}...`);
            await handlePeerJoin(senderId);
          }
        }
        break;
      }

      case 'OFFER': {
        if (msg.sdp) {
          await handleOffer(senderId, msg.sdp);
        }
        break;
      }

      case 'ANSWER': {
        if (msg.sdp) {
          await handleAnswer(senderId, msg.sdp);
        }
        break;
      }

      case 'ICE_CANDIDATE': {
        if (msg.candidate) {
          await handleIceCandidate(senderId, msg.candidate);
        }
        break;
      }

      case 'RESET_PEER': {
        console.log(`[WebRTC] Received RESET_PEER from ${senderId}. Cleaning up peer connection for fresh renegotiation.`);
        if (msg.forceRelay) {
          forcedRelayPeers.current.add(senderId);
        }
        if (peerConnections.current[senderId]) {
          try { peerConnections.current[senderId].close(); } catch {}
          delete peerConnections.current[senderId];
        }
        delete iceCandidateQueues.current[senderId];
        setPeerConnectionStates(prev => ({ ...prev, [senderId]: 'checking' }));
        break;
      }

      case 'LEAVE': {
        handlePeerLeave(senderId);
        break;
      }

      case 'RAISE_HAND': {
        setPeerDetails(prev => {
          if (!prev[senderId]) return prev;
          return {
            ...prev,
            [senderId]: {
              ...prev[senderId],
              isHandRaised: msg.isHandRaised
            }
          };
        });
        break;
      }

      case 'STATUS_CHANGE': {
        setPeerDetails(prev => {
          if (!prev[senderId]) return prev;
          return {
            ...prev,
            [senderId]: {
              ...prev[senderId],
              ...(msg.isMicOn !== undefined && { isMicOn: msg.isMicOn }),
              ...(msg.isCamOn !== undefined && { isCamOn: msg.isCamOn }),
              ...(msg.isScreenSharing !== undefined && { isScreenSharing: msg.isScreenSharing }),
            }
          };
        });
        if (msg.isScreenSharing === false) {
          setRemoteScreenStreams(prev => {
            if (!prev[senderId]) return prev;
            const copy = { ...prev };
            delete copy[senderId];
            return copy;
          });
        }
        break;
      }

      case 'WHITEBOARD': {
        if (msg.data) {
          const item = { ...msg.data, _wid: `${Date.now()}_${Math.random().toString(36).substring(2, 8)}` };
          setRemoteWhiteboardData(prev => [...prev.slice(-400), item]);
        }
        break;
      }

      case 'RELAY_VIDEO': {
        if (msg.frame && typeof msg.frame === 'string') {
          const media = ensureRelayPeerMedia(senderId);
          media.lastFrameAt = Date.now();
          media.img.src = msg.frame;
        }
        break;
      }

      case 'RELAY_SCREEN': {
        if (msg.frame && typeof msg.frame === 'string') {
          const screenMedia = ensureRelayScreenMedia(senderId);
          screenMedia.lastFrameAt = Date.now();
          screenMedia.img.src = msg.frame;
          setPeerDetails(prev => {
            if (!prev[senderId] || prev[senderId].isScreenSharing) return prev;
            return {
              ...prev,
              [senderId]: { ...prev[senderId], isScreenSharing: true }
            };
          });
        }
        break;
      }

      case 'RELAY_AUDIO': {
        if (msg.pcm && typeof msg.pcm === 'string' && (isForceRelayRef.current || !nativeVideoPeersRef.current.has(senderId))) {
          try {
            const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioCtx) break;
            if (!receiverAudioCtxRef.current) {
              receiverAudioCtxRef.current = new AudioCtx();
            }
            const audioCtx = receiverAudioCtxRef.current;
            if (audioCtx.state === 'suspended') {
              audioCtx.resume().catch(() => {});
            }

            const binary = window.atob(msg.pcm);
            const len = binary.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            const int16 = new Int16Array(bytes.buffer);
            const sampleRate = msg.sampleRate || 8000;
            const audioBuffer = audioCtx.createBuffer(1, int16.length, sampleRate);
            const channelData = audioBuffer.getChannelData(0);
            for (let i = 0; i < int16.length; i++) {
              channelData[i] = int16[i] / 32768.0;
            }

            const source = audioCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioCtx.destination);

            const now = audioCtx.currentTime;
            let startAt = nextAudioTimeRef.current[senderId] || now;
            if (startAt < now || startAt > now + 0.6) {
              startAt = now + 0.02;
            }
            source.start(startAt);
            nextAudioTimeRef.current[senderId] = startAt + audioBuffer.duration;
          } catch (e) {
            // ignore malformed audio frame
          }
        }
        break;
      }

      default:
        break;
    }
  }, [roomId, userId, userName, userRole, isMicOn, isCamOn, isScreenSharing, isHandRaised, isMe, mySessionId, ensureRelayPeerMedia, ensureRelayScreenMedia]);

  // Signaling via WebSocket with persistent connection
  const { isConnected, sendMessage } = useWebSocket(`/topic/room/${roomId}`, handleSignalMessage);

  // Process queued ICE candidates after remote description is set
  const processQueuedIceCandidates = async (peerId: string, pc: RTCPeerConnection) => {
    const queue = iceCandidateQueues.current[peerId];
    if (queue && queue.length > 0) {
      for (const cand of queue) {
        try {
          if (cand && cand.candidate) {
            await pc.addIceCandidate(new RTCIceCandidate(cand));
          }
        } catch (e) {
          console.warn(`[WebRTC] Error adding queued ICE candidate for peer ${peerId}:`, e);
        }
      }
      delete iceCandidateQueues.current[peerId];
    }
  };

  // Create or retrieve Peer Connection
  const getOrCreatePeerConnection = (peerId: string): RTCPeerConnection => {
    let pc = peerConnections.current[peerId];

    if (pc && pc.signalingState !== 'closed' && pc.iceConnectionState !== 'failed' && pc.connectionState !== 'failed') {
      return pc;
    }

    if (pc) {
      try { pc.close(); } catch {}
    }

    const isRelayForced = isForceRelayRef.current || forcedRelayPeers.current.has(peerId);
    pc = new RTCPeerConnection(getIceServers(isRelayForced));

    // Auto ICE restart & Method 2 WSS Port 443 Relay fallback on failure
    pc.oniceconnectionstatechange = async () => {
      const state = pc.iceConnectionState;
      console.log(`[WebRTC] Peer ${peerId} ICE state: ${state}`);

      if (state === 'connected' || state === 'completed') {
        if (!isForceRelayRef.current) {
          nativeVideoPeersRef.current.add(peerId);
          const nativeStream = nativeStreamsRef.current[peerId];
          if (nativeStream && nativeStream.getVideoTracks().length > 0) {
            setPeers(prev => ({ ...prev, [peerId]: nativeStream }));
          }
        }
        setPeerConnectionStates(prev => ({ ...prev, [peerId]: 'connected' }));
        return;
      }

      if (state === 'failed' || state === 'disconnected') {
        nativeVideoPeersRef.current.delete(peerId);
        forcedRelayPeers.current.add(peerId);
        // Immediately activate WSS Port 443 Relay stream so video/audio are never blocked
        const relayMedia = ensureRelayPeerMedia(peerId);
        setPeers(prev => ({ ...prev, [peerId]: relayMedia.stream }));
        setPeerConnectionStates(prev => ({ ...prev, [peerId]: 'connected' }));

        if (state === 'failed' && mySessionId > peerId) {
          console.warn(`[WebRTC] Direct P2P blocked with ${peerId}. WSS Port 443 Relay active + attempting background ICE restart...`);
          try {
            pc.restartIce();
            const offer = await pc.createOffer({ iceRestart: true });
            await pc.setLocalDescription(offer);
            sendMessage(`/app/room/${roomId}/signal`, {
              type: 'OFFER',
              senderId: mySessionId,
              userId: userId,
              targetId: peerId,
              sdp: offer
            });
          } catch (err) {
            console.warn(`[WebRTC] Background ICE restart skipped for peer ${peerId}:`, err);
          }
        }
        return;
      }

      setPeerConnectionStates(prev => ({ ...prev, [peerId]: state }));
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log(`[WebRTC] Peer ${peerId} connection state: ${state}`);
      if (state === 'connected') {
        if (!isForceRelayRef.current) {
          nativeVideoPeersRef.current.add(peerId);
          const nativeStream = nativeStreamsRef.current[peerId];
          if (nativeStream && nativeStream.getVideoTracks().length > 0) {
            setPeers(prev => ({ ...prev, [peerId]: nativeStream }));
          }
        }
        setPeerConnectionStates(prev => ({ ...prev, [peerId]: 'connected' }));
      } else if (state === 'failed') {
        nativeVideoPeersRef.current.delete(peerId);
        const relayMedia = ensureRelayPeerMedia(peerId);
        setPeers(prev => ({ ...prev, [peerId]: relayMedia.stream }));
        setPeerConnectionStates(prev => ({ ...prev, [peerId]: 'connected' }));
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate && event.candidate.candidate) {
        const candidateData = typeof event.candidate.toJSON === 'function'
          ? event.candidate.toJSON()
          : {
              candidate: event.candidate.candidate,
              sdpMid: event.candidate.sdpMid,
              sdpMLineIndex: event.candidate.sdpMLineIndex,
              usernameFragment: event.candidate.usernameFragment
            };
        sendMessage(`/app/room/${roomId}/signal`, {
          type: 'ICE_CANDIDATE',
          senderId: mySessionId,
          userId: userId,
          targetId: peerId,
          candidate: candidateData
        });
      }
    };

    pc.ontrack = (event) => {
      const incomingTrack = event.track;
      console.log(`[WebRTC] Peer ${peerId} ontrack: ${incomingTrack.kind} (${incomingTrack.id})`);

      const existingNative = nativeStreamsRef.current[peerId];
      // If peer already has a live primary video track and a second video track arrives, it's a screen share track
      if (
        incomingTrack.kind === 'video' &&
        existingNative &&
        existingNative.getVideoTracks().length > 0 &&
        !existingNative.getVideoTracks().some(t => t.id === incomingTrack.id)
      ) {
        const screenMediaStream = new MediaStream([incomingTrack]);
        setRemoteScreenStreams(prev => ({ ...prev, [peerId]: screenMediaStream }));
        incomingTrack.onended = () => {
          setRemoteScreenStreams(prev => {
            const copy = { ...prev };
            delete copy[peerId];
            return copy;
          });
        };
        return;
      }

      let updatedNative: MediaStream;
      if (existingNative) {
        if (!existingNative.getTracks().some(t => t.id === incomingTrack.id)) {
          existingNative.addTrack(incomingTrack);
        }
        updatedNative = new MediaStream(existingNative.getTracks());
      } else {
        const raw = (event.streams && event.streams[0]) ? event.streams[0] : null;
        updatedNative = raw ? new MediaStream(raw.getTracks()) : new MediaStream([incomingTrack]);
      }
      nativeStreamsRef.current[peerId] = updatedNative;

      const isIceConnected = pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed' || pc.connectionState === 'connected';
      if (incomingTrack.kind === 'video' && isIceConnected && !isForceRelayRef.current) {
        nativeVideoPeersRef.current.add(peerId);
      }

      if (!isForceRelayRef.current) {
        setPeers(prev => ({ ...prev, [peerId]: updatedNative }));
      }

      incomingTrack.onended = () => {
        console.log(`[WebRTC] Peer ${peerId} track ended: ${incomingTrack.kind}`);
        if (incomingTrack.kind === 'video') {
          nativeVideoPeersRef.current.delete(peerId);
        }
      };
    };

    // Attach local media tracks to peer connection safely
    attachTracksToPeer(pc);

    peerConnections.current[peerId] = pc;
    return pc;
  };

  // Helper to ensure all local media tracks are attached to an RTCPeerConnection
  const attachTracksToPeer = (pc: RTCPeerConnection) => {
    const stream = localStreamRef.current || localStream;
    const senders = pc.getSenders();

    if (stream) {
      stream.getTracks().forEach(track => {
        const alreadyHas = senders.some(s => s.track && s.track.id === track.id);
        if (!alreadyHas) {
          const sameKind = senders.find(s => s.track && s.track.kind === track.kind);
          if (sameKind) {
            sameKind.replaceTrack(track).catch(console.warn);
          } else {
            try {
              pc.addTrack(track, stream);
            } catch (e) {
              console.warn('[WebRTC] Error adding local track:', e);
            }
          }
        }
      });
    }

    const screen = screenStreamRef.current || screenStream;
    if (screen) {
      const currentSenders = pc.getSenders();
      screen.getTracks().forEach(track => {
        const alreadyHas = currentSenders.some(s => s.track && s.track.id === track.id);
        if (!alreadyHas) {
          try {
            pc.addTrack(track, screen);
          } catch (e) {
            console.warn('[WebRTC] Error adding screen track:', e);
          }
        }
      });
    }

    // Ensure audio & video transceivers exist (Unified Plan sendrecv)
    try {
      const transceivers = pc.getTransceivers();
      const hasAudio = transceivers.some(t => t.receiver?.track?.kind === 'audio');
      const hasVideo = transceivers.some(t => t.receiver?.track?.kind === 'video');
      if (!hasAudio) {
        pc.addTransceiver('audio', { direction: 'sendrecv' });
      }
      if (!hasVideo) {
        pc.addTransceiver('video', { direction: 'sendrecv' });
      }
    } catch (e) {
      console.warn('[WebRTC] Transceivers verification:', e);
    }

    // Set HD bitrate parameters on video senders for sharp video quality
    try {
      pc.getSenders().forEach(sender => {
        if (sender.track && sender.track.kind === 'video') {
          const params = sender.getParameters();
          if (params.encodings && params.encodings.length > 0) {
            params.encodings[0].maxBitrate = 2500000; // 2.5 Mbps HD
            params.degradationPreference = 'maintain-resolution';
            sender.setParameters(params).catch(() => {});
          }
        }
      });
    } catch (e) {
      // ignore
    }
  };

  const handlePeerJoin = async (peerId: string) => {
    const pc = getOrCreatePeerConnection(peerId);
    attachTracksToPeer(pc);
    if (pc.signalingState !== 'stable') {
      console.log(`[WebRTC] Peer ${peerId} signaling state is ${pc.signalingState}, waiting for stability before offering`);
      return;
    }
    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true
      });
      await pc.setLocalDescription(offer);
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'OFFER',
        senderId: mySessionId,
        userId: userId,
        targetId: peerId,
        sdp: offer
      });
    } catch (e) {
      console.error('[WebRTC] Error creating offer for peer', peerId, e);
    }
  };

  const handleOffer = async (peerId: string, sdp: RTCSessionDescriptionInit) => {
    const isPolite = mySessionId < peerId;
    let pc: RTCPeerConnection | undefined = peerConnections.current[peerId];

    // If existing connection is failed or closed, recreate it cleanly
    if (pc && (pc.connectionState === 'failed' || pc.connectionState === 'closed' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed')) {
      console.log(`[WebRTC] Existing connection with ${peerId} is failed/closed. Recreating for incoming offer.`);
      try { pc.close(); } catch {}
      delete peerConnections.current[peerId];
      delete iceCandidateQueues.current[peerId];
      pc = undefined;
    }

    if (pc && pc.signalingState !== 'stable') {
      if (!isPolite) {
        console.log(`[WebRTC] Glare with ${peerId}: Impolite peer ignores colliding offer`);
        return;
      }
      console.log(`[WebRTC] Glare with ${peerId}: Polite peer rolls back local offer`);
      try {
        await pc.setRemoteDescription({ type: 'rollback' } as any);
      } catch (err) {
        console.warn(`[WebRTC] Rollback error, recreating connection:`, err);
        try { pc.close(); } catch {}
        delete peerConnections.current[peerId];
        delete iceCandidateQueues.current[peerId];
        pc = undefined;
      }
    }

    if (!pc) {
      pc = getOrCreatePeerConnection(peerId);
    }
    attachTracksToPeer(pc);

    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await processQueuedIceCandidates(peerId, pc);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'ANSWER',
        senderId: mySessionId,
        userId: userId,
        targetId: peerId,
        sdp: answer
      });
    } catch (e) {
      console.error('[WebRTC] Error handling offer from peer', peerId, e);
    }
  };

  const handleAnswer = async (peerId: string, sdp: RTCSessionDescriptionInit) => {
    const pc = peerConnections.current[peerId];
    if (pc) {
      if (pc.signalingState !== 'have-local-offer') {
        console.warn(`[WebRTC] Ignoring ANSWER from ${peerId} in state ${pc.signalingState}`);
        return;
      }
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        await processQueuedIceCandidates(peerId, pc);
      } catch (e) {
        console.error('[WebRTC] Error handling answer from peer', peerId, e);
      }
    }
  };

  const handleIceCandidate = async (peerId: string, candidate: RTCIceCandidateInit) => {
    if (!candidate) return;
    const pc = peerConnections.current[peerId];
    if (pc && pc.remoteDescription && pc.remoteDescription.type) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.warn(`[WebRTC] Failed to add ICE candidate for peer ${peerId}:`, e);
      }
    } else {
      if (!iceCandidateQueues.current[peerId]) {
        iceCandidateQueues.current[peerId] = [];
      }
      iceCandidateQueues.current[peerId].push(candidate);
    }
  };

  const handlePeerLeave = (peerId: string) => {
    if (peerConnections.current[peerId]) {
      try {
        peerConnections.current[peerId].close();
      } catch {}
      delete peerConnections.current[peerId];
    }
    delete iceCandidateQueues.current[peerId];
    nativeVideoPeersRef.current.delete(peerId);
    delete nativeStreamsRef.current[peerId];
    delete peerLastSeenRef.current[peerId];
    if (relayPeersRef.current[peerId]) {
      try {
        relayPeersRef.current[peerId].stream.getTracks().forEach(t => t.stop());
      } catch {}
      delete relayPeersRef.current[peerId];
    }
    if (relayScreensRef.current[peerId]) {
      try {
        relayScreensRef.current[peerId].stream.getTracks().forEach(t => t.stop());
      } catch {}
      delete relayScreensRef.current[peerId];
    }
    delete nextAudioTimeRef.current[peerId];

    setPeers(prev => {
      if (!prev[peerId]) return prev;
      const copy = { ...prev };
      delete copy[peerId];
      return copy;
    });
    setRemoteScreenStreams(prev => {
      if (!prev[peerId]) return prev;
      const copy = { ...prev };
      delete copy[peerId];
      return copy;
    });
    setPeerDetails(prev => {
      if (!prev[peerId]) return prev;
      const copy = { ...prev };
      delete copy[peerId];
      return copy;
    });
    setPeerConnectionStates(prev => {
      if (!prev[peerId]) return prev;
      const copy = { ...prev };
      delete copy[peerId];
      return copy;
    });
  };

  // Sync local stream tracks to any already-created peer connections
  useEffect(() => {
    if (localStream) {
      localStreamRef.current = localStream;
      Object.entries(peerConnections.current).forEach(([peerId, pc]) => {
        if (pc.signalingState !== 'closed') {
          const senders = pc.getSenders();
          localStream.getTracks().forEach(track => {
            const alreadyHasTrack = senders.some(s => s.track && s.track.id === track.id);
            if (!alreadyHasTrack) {
              try {
                pc.addTrack(track, localStream);
              } catch (e) {
                console.warn(`[WebRTC] Could not attach track to existing connection ${peerId}:`, e);
              }
            }
          });
        }
      });
    }
  }, [localStream]);

  // Seamlessly switch camera device without renegotiation
  const switchCamera = async (deviceId: string): Promise<boolean> => {
    setSelectedVideoInputId(deviceId);
    localStorage.setItem('webrtc_pref_video', deviceId);
    try {
      const constraints: MediaStreamConstraints = {
        video: {
          deviceId: { exact: deviceId },
          width: { ideal: 1280, max: 1280 },
          height: { ideal: 720, max: 720 },
          frameRate: { ideal: 30, max: 30 }
        }
      };
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      const newVideoTrack = newStream.getVideoTracks()[0];
      if (!newVideoTrack) return false;

      newVideoTrack.enabled = isCamOn;

      if (localStreamRef.current) {
        const oldTrack = localStreamRef.current.getVideoTracks()[0];
        if (oldTrack) {
          localStreamRef.current.removeTrack(oldTrack);
          oldTrack.stop();
        }
        localStreamRef.current.addTrack(newVideoTrack);
        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      }

      // Replace track on all active peer connections
      Object.values(peerConnections.current).forEach(pc => {
        if (pc.signalingState !== 'closed') {
          const sender = pc.getSenders().find(s => s.track && s.track.kind === 'video');
          if (sender) {
            sender.replaceTrack(newVideoTrack).catch(console.warn);
          }
        }
      });
      return true;
    } catch (err) {
      console.warn('[WebRTC] Failed to switch camera device:', err);
      return false;
    }
  };

  // Helper to generate audio constraints based on device and mic processing mode
  const getAudioConstraints = (deviceId?: string, mode?: MicMode): MediaTrackConstraints => {
    const currentMode = mode || micMode;
    const base: MediaTrackConstraints = deviceId ? { deviceId: { exact: deviceId } } : {};

    if (currentMode === 'voice_isolation') {
      return {
        ...base,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
        sampleRate: 48000
      };
    } else if (currentMode === 'standard') {
      return {
        ...base,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1
      };
    } else { // wide_spectrum
      return {
        ...base,
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 2,
        sampleRate: 48000
      };
    }
  };

  // Seamlessly switch microphone device without renegotiation
  const switchMicrophone = async (deviceId: string, overrideMode?: MicMode): Promise<boolean> => {
    setSelectedAudioInputId(deviceId);
    localStorage.setItem('webrtc_pref_audio', deviceId);
    try {
      const constraints: MediaStreamConstraints = {
        audio: getAudioConstraints(deviceId, overrideMode || micMode)
      };
      const newStream = await navigator.mediaDevices.getUserMedia(constraints);
      const newAudioTrack = newStream.getAudioTracks()[0];
      if (!newAudioTrack) return false;

      newAudioTrack.enabled = isMicOn;

      if (localStreamRef.current) {
        const oldTrack = localStreamRef.current.getAudioTracks()[0];
        if (oldTrack) {
          localStreamRef.current.removeTrack(oldTrack);
          oldTrack.stop();
        }
        localStreamRef.current.addTrack(newAudioTrack);
        setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
      }

      // Replace track on all active peer connections
      Object.values(peerConnections.current).forEach(pc => {
        if (pc.signalingState !== 'closed') {
          const sender = pc.getSenders().find(s => s.track && s.track.kind === 'audio');
          if (sender) {
            sender.replaceTrack(newAudioTrack).catch(console.warn);
          }
        }
      });
      return true;
    } catch (err) {
      console.warn('[WebRTC] Failed to switch microphone device:', err);
      return false;
    }
  };

  // Switch microphone processing mode (Tách giọng nói / Tiêu chuẩn / Mở rộng)
  const switchMicMode = async (newMode: MicMode): Promise<boolean> => {
    setMicMode(newMode);
    localStorage.setItem('webrtc_mic_mode', newMode);

    const stream = localStreamRef.current || localStream;
    if (!stream) return false;

    const audioTrack = stream.getAudioTracks()[0];
    if (!audioTrack) return false;

    const newConstraints = getAudioConstraints(selectedAudioInputId, newMode);

    try {
      await audioTrack.applyConstraints(newConstraints);
      console.log(`[WebRTC] Successfully applied mic mode: ${newMode}`);
      return true;
    } catch (err) {
      console.warn(`[WebRTC] applyConstraints failed, re-acquiring audio track with new mode...`, err);
      return await switchMicrophone(selectedAudioInputId, newMode);
    }
  };

  const switchAudioOutput = (deviceId: string) => {
    setSelectedAudioOutputId(deviceId);
    localStorage.setItem('webrtc_pref_output', deviceId);
  };

  // Initialize media devices once on mount using saved preferences if available
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let isCancelled = false;

    const mediaConstraints: MediaStreamConstraints = {
      audio: getAudioConstraints(selectedAudioInputId, micMode),
      video: selectedVideoInputId ? {
        deviceId: { exact: selectedVideoInputId },
        width: { ideal: 1280, max: 1280 },
        height: { ideal: 720, max: 720 }
      } : {
        width: { ideal: 1280, max: 1280 },
        height: { ideal: 720, max: 720 }
      }
    };

    if (!enabled) {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach(track => track.stop());
        localStreamRef.current = null;
        setLocalStream(null);
      }
      setIsMediaReady(false);
      return;
    }

    const initMedia = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.warn('[WebRTC] MediaDevices API not available (insecure context or unsupported browser). Continuing in receive-only mode.');
        if (!isCancelled) {
          setIsCamOn(false);
          setIsMicOn(false);
          setIsMediaReady(true);
        }
        return;
      }

      try {
        activeStream = await navigator.mediaDevices.getUserMedia(mediaConstraints);
        if (!isCancelled) {
          localStreamRef.current = activeStream;
          setLocalStream(activeStream);
          Object.values(peerConnections.current).forEach(pc => {
            if (pc.signalingState !== 'closed') {
              attachTracksToPeer(pc);
            }
          });
        }
      } catch (err1) {
        console.warn('[WebRTC] Preferred media constraints failed, fallback to default audio/video...', err1);
        try {
          activeStream = await navigator.mediaDevices.getUserMedia({ 
            audio: getAudioConstraints(undefined, micMode), 
            video: true 
          });
          if (!isCancelled) {
            localStreamRef.current = activeStream;
            setLocalStream(activeStream);
            Object.values(peerConnections.current).forEach(pc => {
              if (pc.signalingState !== 'closed') {
                attachTracksToPeer(pc);
              }
            });
          }
        } catch (err2) {
          console.warn('[WebRTC] Video failed, fallback to audio only...', err2);
          try {
            activeStream = await navigator.mediaDevices.getUserMedia({
              audio: getAudioConstraints(undefined, micMode)
            });
            if (!isCancelled) {
              localStreamRef.current = activeStream;
              setLocalStream(activeStream);
              setIsCamOn(false);
              Object.values(peerConnections.current).forEach(pc => {
                if (pc.signalingState !== 'closed') {
                  attachTracksToPeer(pc);
                }
              });
            }
          } catch (err3) {
            console.warn('[WebRTC] No media devices accessible, continuing in receive-only mode:', err3);
            if (!isCancelled) {
              setIsCamOn(false);
              setIsMicOn(false);
            }
          }
        }
      } finally {
        if (!isCancelled) {
          setIsMediaReady(true);
        }
      }
    };

    initMedia();

    const handleBeforeUnload = () => {
      try {
        sendMessage(`/app/room/${roomId}/signal`, { type: 'LEAVE', senderId: mySessionId, userId: userId });
      } catch {}
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('pagehide', handleBeforeUnload);

    return () => {
      isCancelled = true;
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('pagehide', handleBeforeUnload);
      activeStream?.getTracks().forEach(track => track.stop());
      screenStreamRef.current?.getTracks().forEach(track => track.stop());
      Object.values(peerConnections.current).forEach(pc => {
        try { pc.close(); } catch {}
      });
      sendMessage(`/app/room/${roomId}/signal`, { type: 'LEAVE', senderId: mySessionId, userId: userId });
    };
  }, [enabled, roomId, userId, mySessionId]);

  // Announce JOIN when WebSocket is connected AND media initialization has completed (only once per connection)
  useEffect(() => {
    if (!enabled || !isConnected) {
      hasAnnouncedJoinRef.current = false;
      return;
    }

    if (isConnected && isMediaReady && roomId && userId && !hasAnnouncedJoinRef.current) {
      hasAnnouncedJoinRef.current = true;
      sendMessage(`/app/room/${roomId}/signal`, { 
        type: 'JOIN', 
        senderId: mySessionId,
        previousSenderId: previousSessionIdRef.current,
        userId: userId,
        senderName: userName || 'Thành viên',
        senderRole: userRole,
        isMicOn,
        isCamOn,
        isScreenSharing
      });
    }
  }, [enabled, isConnected, isMediaReady, roomId, userId, userName, userRole, isMicOn, isCamOn, isScreenSharing, mySessionId, sendMessage]);

  // Periodic peer state sync, ghost session pruning & Auto-Relay Watchdog (Method 2 firewall bypass)
  useEffect(() => {
    if (!enabled || !isConnected || !roomId || !userId) return;

    const interval = setInterval(() => {
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'INFO',
        senderId: mySessionId,
        previousSenderId: previousSessionIdRef.current,
        userId: userId,
        senderName: userName || 'Thành viên',
        senderRole: userRole,
        isMicOn,
        isCamOn,
        isScreenSharing,
        isHandRaised
      });

      const now = Date.now();
      // Ensure every discovered peer has an active stream (or prune ghost peers that reloaded/disconnected >11s ago)
      Object.keys(peerDetailsRef.current).forEach(pId => {
        const lastSeen = peerLastSeenRef.current[pId] || now;
        if (now - lastSeen > 11500) {
          console.log(`[WebRTC] Pruning stale/reloaded peer session ${pId}`);
          handlePeerLeave(pId);
          return;
        }

        if (isForceRelayRef.current || !nativeVideoPeersRef.current.has(pId)) {
          const relayMedia = ensureRelayPeerMedia(pId);
          setPeers(prev => {
            if (prev[pId]) return prev;
            return { ...prev, [pId]: relayMedia.stream };
          });
          setPeerConnectionStates(prev => {
            if (prev[pId] === 'connected') return prev;
            return { ...prev, [pId]: 'connected' };
          });
        }
      });
    }, 3000);

    return () => clearInterval(interval);
  }, [enabled, isConnected, roomId, userId, userName, userRole, isMicOn, isCamOn, isScreenSharing, isHandRaised, mySessionId, sendMessage, ensureRelayPeerMedia]);

  // Method 2: High-Clarity 640x360 WSS Port 443 Camera Relay Sender (bypasses UDP/P2P network blocks)
  useEffect(() => {
    if (!enabled || !isConnected || !roomId) return;

    const videoEl = document.createElement('video');
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.autoplay = true;

    const canvas = document.createElement('canvas');
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }

    const interval = setInterval(() => {
      const remotePeerIds = Object.keys(peerDetailsRef.current);
      if (remotePeerIds.length === 0) return;

      // Send camera relay frames if Force Relay (Method 2) is active OR any peer lacks native P2P video
      const needsRelay = isForceRelayRef.current || remotePeerIds.some(id => !nativeVideoPeersRef.current.has(id));
      if (!needsRelay) return;

      const activeStream = isCamOn ? localStreamRef.current : null;
      if (!activeStream) return;
      const vTracks = activeStream.getVideoTracks();
      if (vTracks.length === 0 || !vTracks[0].enabled || vTracks[0].readyState !== 'live') return;

      if (videoEl.srcObject !== activeStream) {
        videoEl.srcObject = activeStream;
        videoEl.play().catch(() => {});
      }

      if (videoEl.readyState >= 2 && ctx) {
        try {
          ctx.drawImage(videoEl, 0, 0, 640, 360);
          const frameDataUrl = canvas.toDataURL('image/jpeg', 0.72);
          sendMessage(`/app/room/${roomId}/signal`, {
            type: 'RELAY_VIDEO',
            senderId: mySessionId,
            userId: userId,
            frame: frameDataUrl
          });
        } catch (err) {
          // ignore frame capture error
        }
      }
    }, 180);

    return () => {
      clearInterval(interval);
      videoEl.srcObject = null;
    };
  }, [enabled, isConnected, roomId, userId, mySessionId, isCamOn, sendMessage]);

  // Method 2: High-Resolution 960x540 WSS Port 443 Screen Share Relay Sender
  // Ensures remote peers always see BOTH the presenter's shared screen AND the presenter's camera frame!
  useEffect(() => {
    if (!enabled || !isConnected || !roomId || !isScreenSharing || !screenStream) return;

    const screenVideoEl = document.createElement('video');
    screenVideoEl.muted = true;
    screenVideoEl.playsInline = true;
    screenVideoEl.autoplay = true;
    screenVideoEl.srcObject = screenStream;
    screenVideoEl.play().catch(() => {});

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
    }

    const interval = setInterval(() => {
      const remotePeerIds = Object.keys(peerDetailsRef.current);
      if (remotePeerIds.length === 0) return;

      const vTracks = screenStream.getVideoTracks();
      if (vTracks.length === 0 || vTracks[0].readyState !== 'live') return;

      if (screenVideoEl.readyState >= 2 && ctx) {
        try {
          ctx.drawImage(screenVideoEl, 0, 0, 960, 540);
          const frameDataUrl = canvas.toDataURL('image/jpeg', 0.76);
          sendMessage(`/app/room/${roomId}/signal`, {
            type: 'RELAY_SCREEN',
            senderId: mySessionId,
            userId: userId,
            frame: frameDataUrl
          });
        } catch (err) {
          // ignore screen frame capture error
        }
      }
    }, 220);

    return () => {
      clearInterval(interval);
      screenVideoEl.srcObject = null;
    };
  }, [enabled, isConnected, roomId, userId, mySessionId, isScreenSharing, screenStream, sendMessage]);

  // Method 2: WSS Port 443 Audio Relay Sender (bypasses UDP/P2P network blocks)
  useEffect(() => {
    if (!enabled || !isConnected || !roomId || !localStream || !isMicOn) return;

    const audioTracks = localStream.getAudioTracks();
    if (audioTracks.length === 0 || !audioTracks[0].enabled) return;

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;

    let audioCtx: AudioContext | null = null;
    let processor: ScriptProcessorNode | null = null;
    let source: MediaStreamAudioSourceNode | null = null;

    try {
      audioCtx = new AudioCtx();
      source = audioCtx.createMediaStreamSource(localStream);
      processor = audioCtx.createScriptProcessor(4096, 1, 1);

      const inputSampleRate = audioCtx.sampleRate;
      const targetSampleRate = 8000;
      const ratio = inputSampleRate / targetSampleRate;

      processor.onaudioprocess = (e) => {
        const remotePeerIds = Object.keys(peerDetailsRef.current);
        if (remotePeerIds.length === 0) return;

        const needsRelay = isForceRelayRef.current || remotePeerIds.some(id => !nativeVideoPeersRef.current.has(id));
        if (!needsRelay) return;

        const inputData = e.inputBuffer.getChannelData(0);
        // Check RMS energy (silence gate)
        let sumSquares = 0;
        for (let i = 0; i < inputData.length; i += 4) {
          sumSquares += inputData[i] * inputData[i];
        }
        const rms = Math.sqrt(sumSquares / (inputData.length / 4));
        if (rms < 0.004) return;

        const outLength = Math.floor(inputData.length / ratio);
        const int16 = new Int16Array(outLength);
        for (let i = 0; i < outLength; i++) {
          const sample = Math.max(-1, Math.min(1, inputData[Math.floor(i * ratio)]));
          int16[i] = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
        }

        const bytes = new Uint8Array(int16.buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        const base64Pcm = window.btoa(binary);

        sendMessage(`/app/room/${roomId}/signal`, {
          type: 'RELAY_AUDIO',
          senderId: mySessionId,
          userId: userId,
          pcm: base64Pcm,
          sampleRate: targetSampleRate
        });
      };

      source.connect(processor);
      processor.connect(audioCtx.destination);
    } catch (err) {
      console.warn('[WebRTC] Audio relay setup skipped:', err);
    }

    return () => {
      try { processor?.disconnect(); } catch {}
      try { source?.disconnect(); } catch {}
      try { audioCtx?.close(); } catch {}
    };
  }, [enabled, isConnected, roomId, userId, mySessionId, localStream, isMicOn, sendMessage]);

  const toggleMic = async () => {
    const stream = localStreamRef.current || localStream;
    if (stream && stream.getAudioTracks().length > 0) {
      const nextState = !isMicOn;
      stream.getAudioTracks().forEach(track => {
        track.enabled = nextState;
      });
      setIsMicOn(nextState);
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'STATUS_CHANGE',
        senderId: mySessionId,
        userId: userId,
        isMicOn: nextState
      });
    } else {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      try {
        const newStream = await navigator.mediaDevices.getUserMedia({
          audio: getAudioConstraints(selectedAudioInputId, micMode)
        });
        const aTrack = newStream.getAudioTracks()[0];
        if (aTrack) {
          if (localStreamRef.current) {
            localStreamRef.current.addTrack(aTrack);
            setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
          } else {
            localStreamRef.current = newStream;
            setLocalStream(newStream);
          }
          setIsMicOn(true);
          Object.values(peerConnections.current).forEach(pc => {
            if (pc.signalingState !== 'closed') {
              pc.addTrack(aTrack, localStreamRef.current!);
            }
          });
          sendMessage(`/app/room/${roomId}/signal`, {
            type: 'STATUS_CHANGE',
            senderId: mySessionId,
            userId: userId,
            isMicOn: true
          });
        }
      } catch (err) {
        console.warn('[WebRTC] Could not acquire audio track on toggle:', err);
      }
    }
  };

  const toggleCam = async () => {
    const stream = localStreamRef.current || localStream;
    if (stream && stream.getVideoTracks().length > 0) {
      const nextState = !isCamOn;
      stream.getVideoTracks().forEach(track => {
        track.enabled = nextState;
      });
      setIsCamOn(nextState);
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'STATUS_CHANGE',
        senderId: mySessionId,
        userId: userId,
        isCamOn: nextState
      });
    } else {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      try {
        const newStream = await navigator.mediaDevices.getUserMedia({
          video: selectedVideoInputId ? { deviceId: { exact: selectedVideoInputId } } : true
        });
        const vTrack = newStream.getVideoTracks()[0];
        if (vTrack) {
          if (localStreamRef.current) {
            localStreamRef.current.addTrack(vTrack);
            setLocalStream(new MediaStream(localStreamRef.current.getTracks()));
          } else {
            localStreamRef.current = newStream;
            setLocalStream(newStream);
          }
          setIsCamOn(true);
          Object.values(peerConnections.current).forEach(pc => {
            if (pc.signalingState !== 'closed') {
              pc.addTrack(vTrack, localStreamRef.current!);
            }
          });
          sendMessage(`/app/room/${roomId}/signal`, {
            type: 'STATUS_CHANGE',
            senderId: mySessionId,
            userId: userId,
            isCamOn: true
          });
        }
      } catch (err) {
        console.warn('[WebRTC] Could not acquire video track on toggle:', err);
      }
    }
  };

  const toggleRaiseHand = () => {
    const nextState = !isHandRaised;
    setIsHandRaised(nextState);
    sendMessage(`/app/room/${roomId}/signal`, {
      type: 'RAISE_HAND',
      senderId: mySessionId,
      userId: userId,
      isHandRaised: nextState
    });
  };

  const lowerAllHands = () => {
    setIsHandRaised(false);
    sendMessage(`/app/room/${roomId}/signal`, {
      type: 'RAISE_HAND',
      senderId: mySessionId,
      userId: userId,
      isHandRaised: false
    });
    setPeerDetails(prev => {
      const updated: Record<string, PeerInfo> = {};
      Object.keys(prev).forEach(id => {
        updated[id] = { ...prev[id], isHandRaised: false };
      });
      return updated;
    });
  };

  const sendWhiteboardSignal = (drawData: any) => {
    sendMessage(`/app/room/${roomId}/signal`, {
      type: 'WHITEBOARD',
      senderId: mySessionId,
      userId: userId,
      data: drawData
    });
  };

  const reconnectPeer = async (peerId?: string) => {
    const targetPeerIds = peerId
      ? [peerId]
      : Array.from(new Set([...Object.keys(peerConnections.current), ...Object.keys(peerDetailsRef.current)]));
    setIsForceRelay(true);
    isForceRelayRef.current = true;
    for (const pId of targetPeerIds) {
      console.log(`[WebRTC] Activating Method 2 Relay (Port 443) & reconnecting peer ${pId}...`);
      const pc = peerConnections.current[pId];
      if (pc) {
        try { pc.close(); } catch {}
        delete peerConnections.current[pId];
      }
      delete iceCandidateQueues.current[pId];
      nativeVideoPeersRef.current.delete(pId);
      forcedRelayPeers.current.add(pId);

      // Immediately attach WSS Port 443 Relay stream so user sees video & audio right away
      const relayMedia = ensureRelayPeerMedia(pId);
      setPeers(prev => ({ ...prev, [pId]: relayMedia.stream }));
      setPeerConnectionStates(prev => ({ ...prev, [pId]: 'connected' }));

      // Notify remote peer to reset their connection as well for clean renegotiation
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'RESET_PEER',
        senderId: mySessionId,
        userId: userId,
        targetId: pId,
        forceRelay: true
      });

      // Brief delay for remote peer to close and reset
      await new Promise(r => setTimeout(r, 120));
      await handlePeerJoin(pId);
    }
  };

  const toggleForceRelay = async () => {
    const nextState = !isForceRelay;
    setIsForceRelay(nextState);
    isForceRelayRef.current = nextState;
    if (nextState) {
      await reconnectPeer();
    } else {
      // Restore native HD streams for any connected peers
      Object.entries(peerConnections.current).forEach(([pId, pc]) => {
        if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed' || pc.connectionState === 'connected') {
          nativeVideoPeersRef.current.add(pId);
          const nativeStream = nativeStreamsRef.current[pId];
          if (nativeStream) {
            setPeers(prev => ({ ...prev, [pId]: nativeStream }));
          }
        }
      });
    }
  };

  const stopScreenShare = async () => {
    const stream = screenStreamRef.current;
    if (stream) {
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
      setIsScreenSharing(false);

      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'STATUS_CHANGE',
        senderId: mySessionId,
        userId: userId,
        isScreenSharing: false
      });

      for (const [pId, pc] of Object.entries(peerConnections.current)) {
        if (pc.signalingState === 'stable') {
          pc.getSenders().forEach(s => {
            if (s.track && tracks.some(t => t.id === s.track?.id)) {
              try { pc.removeTrack(s); } catch {}
            }
          });
          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            sendMessage(`/app/room/${roomId}/signal`, {
              type: 'OFFER',
              senderId: mySessionId,
              userId: userId,
              targetId: pId,
              sdp: offer
            });
          } catch (e) {}
        }
      }
    }
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      await stopScreenShare();
    } else {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        console.warn('[WebRTC] getDisplayMedia not supported');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: {
            width: { ideal: 1920, max: 1920 },
            height: { ideal: 1080, max: 1080 },
            frameRate: { ideal: 24, max: 30 }
          }
        });
        screenStreamRef.current = stream;
        setScreenStream(stream);
        setIsScreenSharing(true);

        sendMessage(`/app/room/${roomId}/signal`, {
          type: 'STATUS_CHANGE',
          senderId: mySessionId,
          userId: userId,
          isScreenSharing: true
        });
        
        stream.getVideoTracks()[0].onended = () => {
          stopScreenShare();
        };

        for (const [pId, pc] of Object.entries(peerConnections.current)) {
          if (pc.signalingState === 'stable') {
            stream.getTracks().forEach(track => {
              try { pc.addTrack(track, stream); } catch {}
            });
            try {
              const offer = await pc.createOffer();
              await pc.setLocalDescription(offer);
              sendMessage(`/app/room/${roomId}/signal`, {
                type: 'OFFER',
                senderId: mySessionId,
                userId: userId,
                targetId: pId,
                sdp: offer
              });
            } catch (err) {
              console.warn(`[WebRTC] Renegotiate screen share failed for ${pId}:`, err);
            }
          }
        }
      } catch (err) {
        console.error('[WebRTC] Error sharing screen:', err);
      }
    }
  };

  return {
    localStream,
    screenStream,
    peers,
    remoteScreenStreams,
    peerDetails,
    peerConnectionStates,
    reconnectPeer,
    isForceRelay,
    toggleForceRelay,
    isMicOn,
    isCamOn,
    isScreenSharing,
    isHandRaised,
    remoteWhiteboardData,
    selectedAudioInputId,
    selectedVideoInputId,
    selectedAudioOutputId,
    micMode,
    switchCamera,
    switchMicrophone,
    switchAudioOutput,
    switchMicMode,
    toggleMic,
    toggleCam,
    toggleRaiseHand,
    lowerAllHands,
    sendWhiteboardSignal,
    toggleScreenShare,
    sendMessage
  };
};
