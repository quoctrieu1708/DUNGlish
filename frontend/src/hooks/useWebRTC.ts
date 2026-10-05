import { useState, useEffect, useRef, useCallback } from 'react';
import { useWebSocket } from './useWebSocket';

export interface PeerInfo {
  id: string;
  name: string;
  role?: string;
  isMicOn?: boolean;
  isCamOn?: boolean;
  isHandRaised?: boolean;
  stream?: MediaStream;
}

const ICE_SERVERS: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    { urls: 'stun:stun.services.mozilla.com' },
    { urls: 'stun:global.stun.twilio.com:3478' }
  ],
  iceCandidatePoolSize: 10
};

export const useWebRTC = (roomId: string, userId: string, userName?: string, userRole?: string) => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [peers, setPeers] = useState<Record<string, MediaStream>>({});
  const [peerDetails, setPeerDetails] = useState<Record<string, PeerInfo>>({});
  
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [remoteWhiteboardData, setRemoteWhiteboardData] = useState<any>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const peerConnections = useRef<Record<string, RTCPeerConnection>>({});
  const iceCandidateQueues = useRef<Record<string, RTCIceCandidateInit[]>>({});
  const joinedRef = useRef(false);

  // Helper to safely compare IDs (number or string)
  const isMe = useCallback((id: any) => String(id) === String(userId), [userId]);

  // Handle incoming signaling message
  const handleSignalMessage = useCallback(async (msg: any) => {
    if (!msg || isMe(msg.senderId)) return; // Ignore own messages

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
          senderId: userId,
          targetId: senderId,
          senderName: userName || 'Thành viên',
          senderRole: userRole,
          isMicOn,
          isCamOn,
          isHandRaised
        });

        // The existing member initiates the WebRTC offer to the newcomer
        await handlePeerJoin(senderId);
        break;
      }

      case 'INFO': {
        setPeerDetails(prev => ({
          ...prev,
          [senderId]: {
            id: senderId,
            name: msg.senderName || prev[senderId]?.name || `Thành viên ${senderId.substring(0, 4)}`,
            role: msg.senderRole || prev[senderId]?.role,
            isMicOn: msg.isMicOn ?? prev[senderId]?.isMicOn ?? true,
            isCamOn: msg.isCamOn ?? prev[senderId]?.isCamOn ?? true,
            isHandRaised: msg.isHandRaised ?? prev[senderId]?.isHandRaised ?? false
          }
        }));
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
  }, [roomId, userId, userName, userRole, isMicOn, isCamOn, isHandRaised, isMe]);

  // Signaling via WebSocket with persistent connection
  const { isConnected, sendMessage } = useWebSocket(`/topic/room/${roomId}`, handleSignalMessage);

  // Process queued ICE candidates after remote description is set
  const processQueuedIceCandidates = async (peerId: string, pc: RTCPeerConnection) => {
    const queue = iceCandidateQueues.current[peerId];
    if (queue && queue.length > 0) {
      for (const cand of queue) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(cand));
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

    pc = new RTCPeerConnection(ICE_SERVERS);

    // Auto ICE restart on disconnect or failure
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'failed') {
        console.warn(`[WebRTC] ICE failed with peer ${peerId}, attempting ICE restart...`);
        pc.restartIce();
      }
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        sendMessage(`/app/room/${roomId}/signal`, {
          type: 'ICE_CANDIDATE',
          senderId: userId,
          targetId: peerId,
          candidate: event.candidate
        });
      }
    };

    pc.ontrack = (event) => {
      const incomingStream = (event.streams && event.streams[0]) ? event.streams[0] : new MediaStream();
      if (!event.streams || event.streams.length === 0) {
        incomingStream.addTrack(event.track);
      }

      setPeers(prev => {
        const existing = prev[peerId];
        if (existing) {
          if (!existing.getTracks().some(t => t.id === event.track.id)) {
            existing.addTrack(event.track);
          }
          return { ...prev, [peerId]: existing };
        }
        return { ...prev, [peerId]: incomingStream };
      });
    };

    // Attach local media stream
    const activeStream = localStreamRef.current || localStream;
    if (activeStream) {
      activeStream.getTracks().forEach(track => {
        try {
          pc.addTrack(track, activeStream);
        } catch (e) {
          console.warn('[WebRTC] Error adding local track to peer connection:', e);
        }
      });
    }

    // Attach active screen share if present
    const activeScreen = screenStreamRef.current || screenStream;
    if (activeScreen) {
      activeScreen.getTracks().forEach(track => {
        try {
          pc.addTrack(track, activeScreen);
        } catch (e) {
          console.warn('[WebRTC] Error adding screen track to peer connection:', e);
        }
      });
    }

    peerConnections.current[peerId] = pc;
    return pc;
  };

  const handlePeerJoin = async (peerId: string) => {
    const pc = getOrCreatePeerConnection(peerId);
    try {
      const offer = await pc.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: true
      });
      await pc.setLocalDescription(offer);
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'OFFER',
        senderId: userId,
        targetId: peerId,
        sdp: offer
      });
    } catch (e) {
      console.error('[WebRTC] Error creating offer for peer', peerId, e);
    }
  };

  const handleOffer = async (peerId: string, sdp: RTCSessionDescriptionInit) => {
    // If connection exists in conflicted state, reset it
    if (peerConnections.current[peerId] && peerConnections.current[peerId].signalingState !== 'stable') {
      try {
        peerConnections.current[peerId].close();
      } catch {}
      delete peerConnections.current[peerId];
    }

    const pc = getOrCreatePeerConnection(peerId);
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      await processQueuedIceCandidates(peerId, pc);

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'ANSWER',
        senderId: userId,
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
      // Queue until setRemoteDescription completes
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

  // Initialize media devices once on mount
  useEffect(() => {
    let activeStream: MediaStream | null = null;
    let isCancelled = false;

    const mediaConstraints = {
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        channelCount: 1,
        sampleRate: 48000
      },
      video: {
        width: { ideal: 1280, max: 1280 },
        height: { ideal: 720, max: 720 },
        frameRate: { ideal: 30, max: 30 }
      }
    };

    const initMedia = async () => {
      try {
        activeStream = await navigator.mediaDevices.getUserMedia(mediaConstraints);
        if (!isCancelled) {
          localStreamRef.current = activeStream;
          setLocalStream(activeStream);
        }
      } catch (err1) {
        console.warn('[WebRTC] Full media constraints failed, fallback to audio only...', err1);
        try {
          activeStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true }
          });
          if (!isCancelled) {
            localStreamRef.current = activeStream;
            setLocalStream(activeStream);
            setIsCamOn(false);
          }
        } catch (err2) {
          console.warn('[WebRTC] No media devices accessible, continuing in receive-only mode:', err2);
          if (!isCancelled) {
            setIsCamOn(false);
            setIsMicOn(false);
          }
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
      sendMessage(`/app/room/${roomId}/signal`, { type: 'LEAVE', senderId: userId });
    };
  }, [roomId, userId]);

  // Announce JOIN when WebSocket is connected
  useEffect(() => {
    if (isConnected && roomId && userId) {
      sendMessage(`/app/room/${roomId}/signal`, { 
        type: 'JOIN', 
        senderId: userId,
        senderName: userName || 'Thành viên',
        senderRole: userRole
      });
      joinedRef.current = true;
    }
  }, [isConnected, roomId, userId, userName, userRole, sendMessage]);

  // Periodic heartbeat / peer discovery (every 8 seconds when room is empty or to ensure sync)
  useEffect(() => {
    if (!isConnected || !roomId || !userId) return;

    const interval = setInterval(() => {
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'INFO',
        senderId: userId,
        senderName: userName || 'Thành viên',
        senderRole: userRole,
        isMicOn,
        isCamOn,
        isHandRaised
      });
    }, 8000);

    return () => clearInterval(interval);
  }, [isConnected, roomId, userId, userName, userRole, isMicOn, isCamOn, isHandRaised, sendMessage]);

  const toggleMic = () => {
    const stream = localStreamRef.current || localStream;
    if (stream) {
      const nextState = !isMicOn;
      stream.getAudioTracks().forEach(track => {
        track.enabled = nextState;
      });
      setIsMicOn(nextState);
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'STATUS_CHANGE',
        senderId: userId,
        isMicOn: nextState
      });
    }
  };

  const toggleCam = () => {
    const stream = localStreamRef.current || localStream;
    if (stream) {
      const nextState = !isCamOn;
      stream.getVideoTracks().forEach(track => {
        track.enabled = nextState;
      });
      setIsCamOn(nextState);
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'STATUS_CHANGE',
        senderId: userId,
        isCamOn: nextState
      });
    }
  };

  const toggleRaiseHand = () => {
    const nextState = !isHandRaised;
    setIsHandRaised(nextState);
    sendMessage(`/app/room/${roomId}/signal`, {
      type: 'RAISE_HAND',
      senderId: userId,
      isHandRaised: nextState
    });
  };

  const lowerAllHands = () => {
    setIsHandRaised(false);
    sendMessage(`/app/room/${roomId}/signal`, {
      type: 'RAISE_HAND',
      senderId: userId,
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
      senderId: userId,
      data: drawData
    });
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      screenStreamRef.current?.getTracks().forEach(track => track.stop());
      screenStreamRef.current = null;
      setScreenStream(null);
      setIsScreenSharing(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screenStreamRef.current = stream;
        setScreenStream(stream);
        setIsScreenSharing(true);
        
        stream.getVideoTracks()[0].onended = () => {
          screenStreamRef.current = null;
          setScreenStream(null);
          setIsScreenSharing(false);
        };

        Object.values(peerConnections.current).forEach(pc => {
          if (pc.signalingState !== 'closed') {
            stream.getTracks().forEach(track => pc.addTrack(track, stream));
          }
        });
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
    isMicOn,
    isCamOn,
    isScreenSharing,
    isHandRaised,
    remoteWhiteboardData,
    toggleMic,
    toggleCam,
    toggleRaiseHand,
    lowerAllHands,
    sendWhiteboardSignal,
    toggleScreenShare,
    sendMessage
  };
};
