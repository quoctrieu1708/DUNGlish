import { useState, useEffect, useRef, useCallback } from 'react';
import { useWebSocket } from './useWebSocket';

export interface PeerInfo {
  id: string; // unique client sessionId
  userId?: string; // underlying db userId
  name: string;
  role?: string;
  isMicOn?: boolean;
  isCamOn?: boolean;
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

    // 3. Open Relay Project STUN Pool
    { urls: 'stun:openrelay.metered.ca:80' },
    { urls: 'stun:openrelay.metered.ca:443' },
    { urls: 'stun:openrelay.metered.ca:3478' },

    // 4. Primary High-Reliability TURN Relay Pool (UDP, TCP & TLS across ports 80, 443, 3478)
    // Uses official Open Relay credentials: openrelayproject / openrelayproject
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:80?transport=tcp',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
        'turns:openrelay.metered.ca:443',
        'turns:openrelay.metered.ca:443?transport=tcp',
        'turn:openrelay.metered.ca:3478',
        'turn:openrelay.metered.ca:3478?transport=tcp'
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },

    // 5. Secondary Backup TURN Relay Pool
    {
      urls: [
        'turn:relay.metered.ca:80',
        'turn:relay.metered.ca:80?transport=tcp',
        'turn:relay.metered.ca:443',
        'turn:relay.metered.ca:443?transport=tcp'
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject'
    }
  ];

  if (customTurnUrl) {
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
    iceTransportPolicy: forceRelay ? 'relay' : 'all'
  };
};

export const useWebRTC = (roomId: string, userId: string, userName?: string, userRole?: string, enabled: boolean = true) => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [peers, setPeers] = useState<Record<string, MediaStream>>({});
  const [peerDetails, setPeerDetails] = useState<Record<string, PeerInfo>>({});
  
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [remoteWhiteboardData, setRemoteWhiteboardData] = useState<any>(null);
  const [isMediaReady, setIsMediaReady] = useState(false);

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

  // Generate unique client sessionId per tab/device to allow same-account multi-device testing
  const sessionIdRef = useRef<string>(
    `${userId || 'guest'}_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 7)}`
  );
  const mySessionId = sessionIdRef.current;

  // Track connection states per peer
  const [peerConnectionStates, setPeerConnectionStates] = useState<Record<string, RTCIceConnectionState>>({});

  // Helper to safely check if a signal originated from this client instance
  const isMe = useCallback((id: any) => String(id) === mySessionId, [mySessionId]);

  // Handle incoming signaling message
  const handleSignalMessage = useCallback(async (msg: any) => {
    if (!enabled || !msg || isMe(msg.senderId)) return; // Ignore own messages or when disabled

    const senderId = String(msg.senderId);
    const targetId = msg.targetId ? String(msg.targetId) : null;

    // Filter messages intended for specific peer
    if (targetId && !isMe(targetId)) return;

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
              isMicOn: true,
              isCamOn: true,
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
          isHandRaised
        });

        // Tie-breaker: ONLY the peer with greater sessionId initiates the offer (prevents glare/collision)
        if (mySessionId > senderId) {
          console.log(`[WebRTC] Peer ${mySessionId} is offerer to newcomer ${senderId}`);
          await handlePeerJoin(senderId);
        }
        break;
      }

      case 'INFO': {
        setPeerDetails(prev => ({
          ...prev,
          [senderId]: {
            id: senderId,
            userId: String(msg.userId || prev[senderId]?.userId || senderId),
            name: msg.senderName || prev[senderId]?.name || `Thành viên ${senderId.substring(0, 4)}`,
            role: msg.senderRole || prev[senderId]?.role,
            isMicOn: msg.isMicOn ?? prev[senderId]?.isMicOn ?? true,
            isCamOn: msg.isCamOn ?? prev[senderId]?.isCamOn ?? true,
            isHandRaised: msg.isHandRaised ?? prev[senderId]?.isHandRaised ?? false
          }
        }));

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
            }
          };
        });
        break;
      }

      case 'WHITEBOARD': {
        setRemoteWhiteboardData(msg.data);
        break;
      }

      default:
        break;
    }
  }, [roomId, userId, userName, userRole, isMicOn, isCamOn, isHandRaised, isMe, mySessionId]);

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

    if (pc && pc.signalingState !== 'closed') {
      return pc;
    }

    if (pc) {
      try { pc.close(); } catch {}
    }

    const isRelayForced = forcedRelayPeers.current.has(peerId);
    pc = new RTCPeerConnection(getIceServers(isRelayForced));

    // Auto ICE restart on failure with active renegotiation
    pc.oniceconnectionstatechange = async () => {
      const state = pc.iceConnectionState;
      console.log(`[WebRTC] Peer ${peerId} ICE state: ${state}`);
      setPeerConnectionStates(prev => ({ ...prev, [peerId]: state }));

      if (state === 'failed') {
        console.warn(`[WebRTC] ICE failed with peer ${peerId}. Triggering ICE restart renegotiation with TURN...`);
        forcedRelayPeers.current.add(peerId);
        // Glare prevention: only one peer initiates the auto ICE restart
        if (mySessionId > peerId) {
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
            console.error(`[WebRTC] ICE restart failed for peer ${peerId}:`, err);
          }
        }
      }
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log(`[WebRTC] Peer ${peerId} connection state: ${state}`);
      if (state === 'connected') {
        setPeerConnectionStates(prev => ({ ...prev, [peerId]: 'connected' }));
      } else if (state === 'failed') {
        setPeerConnectionStates(prev => ({ ...prev, [peerId]: 'failed' }));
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

      setPeers(prev => {
        const existing = prev[peerId];
        let streamToSet: MediaStream;
        if (existing) {
          if (!existing.getTracks().some(t => t.id === incomingTrack.id)) {
            existing.addTrack(incomingTrack);
          }
          // Clone all current tracks into a fresh MediaStream to ensure React detects prop change and VideoPlayer re-evaluates
          streamToSet = new MediaStream(existing.getTracks());
        } else {
          const raw = (event.streams && event.streams[0]) ? event.streams[0] : null;
          streamToSet = raw ? new MediaStream(raw.getTracks()) : new MediaStream([incomingTrack]);
        }
        return { ...prev, [peerId]: streamToSet };
      });

      incomingTrack.onended = () => {
        console.log(`[WebRTC] Peer ${peerId} track ended: ${incomingTrack.kind}`);
        setPeers(prev => {
          const current = prev[peerId];
          if (!current) return prev;
          const remaining = current.getTracks().filter(t => t.id !== incomingTrack.id);
          return { ...prev, [peerId]: new MediaStream(remaining) };
        });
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

    // Set bandwidth/bitrate parameters on video senders to avoid network congestion
    try {
      pc.getSenders().forEach(sender => {
        if (sender.track && sender.track.kind === 'video') {
          const params = sender.getParameters();
          if (params.encodings && params.encodings.length > 0) {
            params.encodings[0].maxBitrate = 1200000; // 1.2 Mbps
            params.degradationPreference = 'maintain-framerate';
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

    setPeers(prev => {
      const copy = { ...prev };
      delete copy[peerId];
      return copy;
    });
    setPeerDetails(prev => {
      const copy = { ...prev };
      delete copy[peerId];
      return copy;
    });
    setPeerConnectionStates(prev => {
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

    return () => {
      isCancelled = true;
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
        userId: userId,
        senderName: userName || 'Thành viên',
        senderRole: userRole
      });
    }
  }, [enabled, isConnected, isMediaReady, roomId, userId, userName, userRole, mySessionId, sendMessage]);

  // Periodic peer state sync
  useEffect(() => {
    if (!enabled || !isConnected || !roomId || !userId) return;

    const interval = setInterval(() => {
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'INFO',
        senderId: mySessionId,
        userId: userId,
        senderName: userName || 'Thành viên',
        senderRole: userRole,
        isMicOn,
        isCamOn,
        isHandRaised
      });
    }, 5000);

    return () => clearInterval(interval);
  }, [enabled, isConnected, roomId, userId, userName, userRole, isMicOn, isCamOn, isHandRaised, mySessionId, sendMessage]);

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
    const targetPeerIds = peerId ? [peerId] : Object.keys(peerConnections.current);
    for (const pId of targetPeerIds) {
      console.log(`[WebRTC] Manually reconnecting peer ${pId}...`);
      const pc = peerConnections.current[pId];
      if (pc) {
        try { pc.close(); } catch {}
        delete peerConnections.current[pId];
      }
      delete iceCandidateQueues.current[pId];
      forcedRelayPeers.current.add(pId);
      setPeerConnectionStates(prev => ({ ...prev, [pId]: 'checking' }));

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

  const stopScreenShare = async () => {
    const stream = screenStreamRef.current;
    if (stream) {
      const tracks = stream.getTracks();
      tracks.forEach(track => track.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
      setIsScreenSharing(false);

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
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = stream;
        setScreenStream(stream);
        setIsScreenSharing(true);
        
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
    peerDetails,
    peerConnectionStates,
    reconnectPeer,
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
