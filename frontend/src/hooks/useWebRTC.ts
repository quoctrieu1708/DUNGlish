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

  const peerConnections = useRef<Record<string, RTCPeerConnection>>({});

  // Signaling via WebSocket
  const { sendMessage } = useWebSocket(`/topic/room/${roomId}`, (msg: any) => {
    if (msg.senderId === userId) return; // Ignore own messages

    switch (msg.type) {
      case 'JOIN':
        if (msg.senderName) {
          setPeerDetails(prev => ({
            ...prev,
            [msg.senderId]: {
              id: msg.senderId,
              name: msg.senderName,
              role: msg.senderRole,
              isMicOn: true,
              isCamOn: true,
              isHandRaised: false
            }
          }));
        }
        handlePeerJoin(msg.senderId);
        // Reply with our info so new joiner knows us
        sendMessage(`/app/room/${roomId}/signal`, {
          type: 'INFO',
          senderId: userId,
          targetId: msg.senderId,
          senderName: userName || 'Thành viên',
          senderRole: userRole,
          isMicOn,
          isCamOn,
          isHandRaised
        });
        break;

      case 'INFO':
        if (msg.targetId === userId || !msg.targetId) {
          setPeerDetails(prev => ({
            ...prev,
            [msg.senderId]: {
              id: msg.senderId,
              name: msg.senderName || prev[msg.senderId]?.name || `Thành viên ${msg.senderId.substring(0, 4)}`,
              role: msg.senderRole || prev[msg.senderId]?.role,
              isMicOn: msg.isMicOn ?? prev[msg.senderId]?.isMicOn ?? true,
              isCamOn: msg.isCamOn ?? prev[msg.senderId]?.isCamOn ?? true,
              isHandRaised: msg.isHandRaised ?? prev[msg.senderId]?.isHandRaised ?? false
            }
          }));
        }
        break;

      case 'OFFER':
        if (msg.targetId === userId || !msg.targetId) {
          handleOffer(msg.senderId, msg.sdp);
        }
        break;

      case 'ANSWER':
        if (msg.targetId === userId || !msg.targetId) {
          handleAnswer(msg.senderId, msg.sdp);
        }
        break;

      case 'ICE_CANDIDATE':
        if (msg.targetId === userId || !msg.targetId) {
          handleIceCandidate(msg.senderId, msg.candidate);
        }
        break;

      case 'LEAVE':
        handlePeerLeave(msg.senderId);
        break;

      case 'RAISE_HAND':
        setPeerDetails(prev => {
          if (!prev[msg.senderId]) return prev;
          return {
            ...prev,
            [msg.senderId]: {
              ...prev[msg.senderId],
              isHandRaised: msg.isHandRaised
            }
          };
        });
        break;

      case 'STATUS_CHANGE':
        setPeerDetails(prev => {
          if (!prev[msg.senderId]) return prev;
          return {
            ...prev,
            [msg.senderId]: {
              ...prev[msg.senderId],
              ...(msg.isMicOn !== undefined && { isMicOn: msg.isMicOn }),
              ...(msg.isCamOn !== undefined && { isCamOn: msg.isCamOn }),
            }
          };
        });
        break;

      case 'WHITEBOARD':
        setRemoteWhiteboardData(msg.data);
        break;
    }
  });

  // Initialize local media stream with graceful fallbacks & enhanced audio constraints
  useEffect(() => {
    let activeStream: MediaStream | null = null;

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
        // Try audio + video with high-definition audio for language learning
        activeStream = await navigator.mediaDevices.getUserMedia(mediaConstraints);
        setLocalStream(activeStream);
      } catch (err1) {
        console.warn('Cannot access video + audio with constraints, trying basic audio...', err1);
        try {
          activeStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true }
          });
          setLocalStream(activeStream);
          setIsCamOn(false);
        } catch (err2) {
          console.warn('Cannot access media devices, joining in receive-only mode.', err2);
          setIsCamOn(false);
          setIsMicOn(false);
        }
      } finally {
        // Announce join to room regardless of media access
        sendMessage(`/app/room/${roomId}/signal`, { 
          type: 'JOIN', 
          senderId: userId,
          senderName: userName || 'Thành viên',
          senderRole: userRole
        });
      }
    };

    initMedia();

    return () => {
      activeStream?.getTracks().forEach(track => track.stop());
      screenStream?.getTracks().forEach(track => track.stop());
      Object.values(peerConnections.current).forEach(pc => pc.close());
      sendMessage(`/app/room/${roomId}/signal`, { type: 'LEAVE', senderId: userId });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, userId]);

  const createPeerConnection = (peerId: string) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
        { urls: 'stun:stun4.l.google.com:19302' }
      ],
      iceCandidatePoolSize: 10
    });

    // Auto ICE restart on disconnect
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'failed') {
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
      setPeers(prev => ({ ...prev, [peerId]: event.streams[0] }));
    };

    if (localStream) {
      localStream.getTracks().forEach(track => {
        const sender = pc.addTrack(track, localStream);
        // Optimize video bitrate when multiple peers are connected
        if (track.kind === 'video' && sender && sender.getParameters) {
          try {
            const params = sender.getParameters();
            if (!params.encodings || params.encodings.length === 0) {
              params.encodings = [{}];
            }
            params.encodings[0].maxBitrate = 800000; // 800 kbps max for HD
            sender.setParameters(params).catch(() => {});
          } catch (e) {
            // Ignore if browser doesn't support setParameters
          }
        }
      });
    }
    
    if (screenStream) {
      screenStream.getTracks().forEach(track => pc.addTrack(track, screenStream));
    }

    peerConnections.current[peerId] = pc;
    return pc;
  };

  const handlePeerJoin = async (peerId: string) => {
    const pc = createPeerConnection(peerId);
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'OFFER',
        senderId: userId,
        targetId: peerId,
        sdp: offer
      });
    } catch (e) {
      console.error('Error creating offer', e);
    }
  };

  const handleOffer = async (peerId: string, sdp: RTCSessionDescriptionInit) => {
    const pc = createPeerConnection(peerId);
    try {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendMessage(`/app/room/${roomId}/signal`, {
        type: 'ANSWER',
        senderId: userId,
        targetId: peerId,
        sdp: answer
      });
    } catch (e) {
      console.error('Error handling offer', e);
    }
  };

  const handleAnswer = async (peerId: string, sdp: RTCSessionDescriptionInit) => {
    const pc = peerConnections.current[peerId];
    if (pc) {
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch (e) {
        console.error('Error handling answer', e);
      }
    }
  };

  const handleIceCandidate = async (peerId: string, candidate: RTCIceCandidateInit) => {
    const pc = peerConnections.current[peerId];
    if (pc) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.error('Error handling ICE candidate', e);
      }
    }
  };

  const handlePeerLeave = (peerId: string) => {
    if (peerConnections.current[peerId]) {
      peerConnections.current[peerId].close();
      delete peerConnections.current[peerId];
    }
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

  const toggleMic = () => {
    if (localStream) {
      const nextState = !isMicOn;
      localStream.getAudioTracks().forEach(track => {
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
    if (localStream) {
      const nextState = !isCamOn;
      localStream.getVideoTracks().forEach(track => {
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
      screenStream?.getTracks().forEach(track => track.stop());
      setScreenStream(null);
      setIsScreenSharing(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        setScreenStream(stream);
        setIsScreenSharing(true);
        
        stream.getVideoTracks()[0].onended = () => {
          setScreenStream(null);
          setIsScreenSharing(false);
        };

        Object.values(peerConnections.current).forEach(pc => {
          stream.getTracks().forEach(track => pc.addTrack(track, stream));
        });
      } catch (err) {
        console.error('Error sharing screen', err);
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
