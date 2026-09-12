import { useState, useEffect, useRef, useCallback } from 'react';
import { useWebSocket } from './useWebSocket';

interface Peer {
  id: string;
  connection: RTCPeerConnection;
  stream: MediaStream;
}

export const useWebRTC = (roomId: string, userId: string) => {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [screenStream, setScreenStream] = useState<MediaStream | null>(null);
  const [peers, setPeers] = useState<Record<string, MediaStream>>({});
  
  const [isMicOn, setIsMicOn] = useState(true);
  const [isCamOn, setIsCamOn] = useState(true);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const peerConnections = useRef<Record<string, RTCPeerConnection>>({});

  // Signaling via WebSocket
  const { sendMessage } = useWebSocket(`/topic/room/${roomId}`, (msg: any) => {
    if (msg.senderId === userId) return; // Ignore own messages

    switch (msg.type) {
      case 'JOIN':
        handlePeerJoin(msg.senderId);
        break;
      case 'OFFER':
        handleOffer(msg.senderId, msg.sdp);
        break;
      case 'ANSWER':
        handleAnswer(msg.senderId, msg.sdp);
        break;
      case 'ICE_CANDIDATE':
        handleIceCandidate(msg.senderId, msg.candidate);
        break;
      case 'LEAVE':
        handlePeerLeave(msg.senderId);
        break;
    }
  });

  // Initialize local stream
  useEffect(() => {
    const initMedia = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        setLocalStream(stream);
        // Announce join
        sendMessage(`/app/room/${roomId}/signal`, { type: 'JOIN', senderId: userId });
      } catch (error) {
        console.error('Error accessing media devices.', error);
      }
    };
    initMedia();

    return () => {
      localStream?.getTracks().forEach(track => track.stop());
      screenStream?.getTracks().forEach(track => track.stop());
      Object.values(peerConnections.current).forEach(pc => pc.close());
      sendMessage(`/app/room/${roomId}/signal`, { type: 'LEAVE', senderId: userId });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, userId]);

  const createPeerConnection = (peerId: string) => {
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });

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
      localStream.getTracks().forEach(track => pc.addTrack(track, localStream));
    }
    
    if (screenStream) {
      screenStream.getTracks().forEach(track => pc.addTrack(track, screenStream));
    }

    peerConnections.current[peerId] = pc;
    return pc;
  };

  const handlePeerJoin = async (peerId: string) => {
    const pc = createPeerConnection(peerId);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    sendMessage(`/app/room/${roomId}/signal`, {
      type: 'OFFER',
      senderId: userId,
      targetId: peerId,
      sdp: offer
    });
  };

  const handleOffer = async (peerId: string, sdp: RTCSessionDescriptionInit) => {
    const pc = createPeerConnection(peerId);
    await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    sendMessage(`/app/room/${roomId}/signal`, {
      type: 'ANSWER',
      senderId: userId,
      targetId: peerId,
      sdp: answer
    });
  };

  const handleAnswer = async (peerId: string, sdp: RTCSessionDescriptionInit) => {
    const pc = peerConnections.current[peerId];
    if (pc) {
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
    }
  };

  const handleIceCandidate = async (peerId: string, candidate: RTCIceCandidateInit) => {
    const pc = peerConnections.current[peerId];
    if (pc) {
      await pc.addIceCandidate(new RTCIceCandidate(candidate));
    }
  };

  const handlePeerLeave = (peerId: string) => {
    if (peerConnections.current[peerId]) {
      peerConnections.current[peerId].close();
      delete peerConnections.current[peerId];
    }
    setPeers(prev => {
      const newPeers = { ...prev };
      delete newPeers[peerId];
      return newPeers;
    });
  };

  const toggleMic = () => {
    if (localStream) {
      localStream.getAudioTracks().forEach(track => {
        track.enabled = !isMicOn;
      });
      setIsMicOn(!isMicOn);
    }
  };

  const toggleCam = () => {
    if (localStream) {
      localStream.getVideoTracks().forEach(track => {
        track.enabled = !isCamOn;
      });
      setIsCamOn(!isCamOn);
    }
  };

  const toggleScreenShare = async () => {
    if (isScreenSharing) {
      screenStream?.getTracks().forEach(track => track.stop());
      setScreenStream(null);
      setIsScreenSharing(false);
      // Remove screen track from PCs (simplified)
    } else {
      try {
        const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
        setScreenStream(stream);
        setIsScreenSharing(true);
        
        // Handle stop sharing from browser UI
        stream.getVideoTracks()[0].onended = () => {
          setScreenStream(null);
          setIsScreenSharing(false);
        };

        // Add screen track to all existing peer connections
        Object.values(peerConnections.current).forEach(pc => {
          stream.getTracks().forEach(track => pc.addTrack(track, stream));
        });
        
        // Notify peers to renegotiate (simplified)
      } catch (err) {
        console.error('Error sharing screen', err);
      }
    }
  };

  return {
    localStream,
    screenStream,
    peers,
    isMicOn,
    isCamOn,
    isScreenSharing,
    toggleMic,
    toggleCam,
    toggleScreenShare,
    sendMessage // Expose for chat
  };
};
