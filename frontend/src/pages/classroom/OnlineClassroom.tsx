import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useWebRTC } from '../../hooks/useWebRTC';
import { useWebSocket } from '../../hooks/useWebSocket';
import { VideoPlayer } from '../../components/classroom/VideoPlayer';
import { VideoGrid } from '../../components/classroom/VideoGrid';
import { ControlBar } from '../../components/classroom/ControlBar';
import { ChatPanel } from '../../components/classroom/ChatPanel';
import { ParticipantList } from '../../components/classroom/ParticipantList';
import { ScreenShare } from '../../components/classroom/ScreenShare';
import { Whiteboard } from '../../components/classroom/Whiteboard';
import { 
  MessageSquare, Users, Link, Check, Radio, Clock, 
  Palette, LayoutGrid, Maximize2, Shield, Info, X, AlertTriangle,
  Zap, Settings2, ShieldCheck, Sparkles, Film
} from 'lucide-react';
import { attendanceApi } from '../../api/attendanceApi';
import { recordingApi } from '../../api/recordingApi';
import { meetSessionApi } from '../../api/meetSessionApi';
import { MeetSessionModal } from '../../components/classroom/MeetSessionModal';
import { DeviceSettingsModal } from '../../components/classroom/DeviceSettingsModal';
import { toast } from '../../store/toastStore';
import { saveLocalRecording } from '../../utils/recordingStorage';
import axiosInstance from '../../api/axiosConfig';

const OnlineClassroom = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'TEACHER';
  const isAdmin = user?.role === 'ADMIN';

  const {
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
    toggleScreenShare
  } = useWebRTC(roomId!, user!.id.toString(), user?.fullName, user?.role, true);

  const [activeSidebar, setActiveSidebar] = useState<'chat' | 'participants' | null>(() =>
    typeof window !== 'undefined' && window.innerWidth >= 1024 ? 'chat' : null
  );
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [isDeviceSettingsModalOpen, setIsDeviceSettingsModalOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [showAutoRecordToast, setShowAutoRecordToast] = useState(false);
  const [isSavingRecording, setIsSavingRecording] = useState(false);
  const [savingProgress, setSavingProgress] = useState(0);
  const [savingStatusText, setSavingStatusText] = useState('Đang khởi tạo lưu trữ...');
  const [savingBytes, setSavingBytes] = useState<{ loaded: number; total: number } | null>(null);
  const [scheduleId, setScheduleId] = useState<number | null>(null);
  const [classroomId, setClassroomId] = useState<number | null>(null);
  const [meetingTitle, setMeetingTitle] = useState<string>('Phòng học trực tuyến');
  const [classroomName, setClassroomName] = useState<string>('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const elapsedSecondsRef = useRef(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isMeetSessionModalOpen, setIsMeetSessionModalOpen] = useState(false);
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [pinnedPeerId, setPinnedPeerId] = useState<string | null>(null);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  // Discover all remote peers and deduplicate by userId so page reloads never show ghost duplicates
  const rawRemotePeerIds = Array.from(new Set([...Object.keys(peerDetails), ...Object.keys(peers)]));
  const seenRemoteUsers = new Map<string, string>();
  rawRemotePeerIds.forEach(pId => {
    const uKey = peerDetails[pId]?.userId || pId;
    seenRemoteUsers.set(uKey, pId);
  });
  const allRemotePeerIds = Array.from(seenRemoteUsers.values());

  // Detect active screen share (either local or remote presenter)
  const remotePresentingPeerId = allRemotePeerIds.find(
    id => peerDetails[id]?.isScreenSharing || Boolean(remoteScreenStreams[id])
  );
  const activeScreenStream = (isScreenSharing && screenStream)
    ? screenStream
    : (remotePresentingPeerId ? (remoteScreenStreams[remotePresentingPeerId] || peers[remotePresentingPeerId] || null) : null);
  const activeScreenPresenterName = (isScreenSharing && screenStream)
    ? user!.fullName
    : (remotePresentingPeerId ? (peerDetails[remotePresentingPeerId]?.name || `Thành viên ${remotePresentingPeerId.substring(0, 4)}`) : '');

  const isInsecureContext = !window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingAudioCtxRef = useRef<AudioContext | null>(null);
  const pendingSessionNotesRef = useRef<string | undefined>(undefined);
  const recordedChunksRef = useRef<Blob[]>([]);
  const hasAutoStartedRecordingRef = useRef(false);
  const isLeavingRef = useRef(false);
  const sessionStartTimeRef = useRef(new Date().toISOString());
  const maxParticipantCountRef = useRef(1);

  // 1. Duration Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds(prev => {
        elapsedSecondsRef.current = prev + 1;
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatDuration = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    if (hrs > 0) {
      return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // 2. Attendance & Schedule Info
  useEffect(() => {
    if (!roomId) return;

    if (roomId.startsWith('class-')) {
      const parsedId = parseInt(roomId.substring(6));
      if (!isNaN(parsedId)) setClassroomId(parsedId);
    }

    axiosInstance.get(`/schedules/room/${roomId}`)
      .then(res => {
        if (res.data) {
          if (res.data.id) setScheduleId(res.data.id);
          if (res.data.classroomId) setClassroomId(res.data.classroomId);
          if (res.data.lessonTitle) setMeetingTitle(res.data.lessonTitle);
          if (res.data.classroomName) setClassroomName(res.data.classroomName);
        }
      })
      .catch(() => {
        const numericId = parseInt(roomId);
        if (!isNaN(numericId)) {
          setScheduleId(numericId);
        }
      });

    attendanceApi.joinRoom({ roomId }).catch(console.error);

    return () => {
      attendanceApi.leaveRoom({ roomId }).catch(console.error);
    };
  }, [roomId]);

  // Track max participant count
  useEffect(() => {
    const count = 1 + allRemotePeerIds.length;
    if (count > maxParticipantCountRef.current) {
      maxParticipantCountRef.current = count;
    }
  }, [allRemotePeerIds.length]);

  // Keyboard Shortcuts (Ctrl+Space to mute, Ctrl+V to cam)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.code === 'Space' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toggleMic();
      } else if (e.code === 'KeyV' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toggleCam();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleMic, toggleCam]);

  // 3. Chat History
  useEffect(() => {
    if (!roomId) return;

    axiosInstance.get(`/chat/${roomId}/history`)
      .then(res => {
        if (Array.isArray(res.data)) {
          const history = res.data.map((m: any) => ({
            id: m.id?.toString() || Date.now().toString(),
            senderId: m.senderId?.toString(),
            senderName: m.senderName,
            content: m.content,
            timestamp: m.sentAt
          }));
          setMessages(history);
        }
      })
      .catch(console.error);
  }, [roomId]);

  // 4. WebSocket Chat Subscription
  const { isConnected: isWsConnected, sendMessage: sendChatMessage } = useWebSocket(`/topic/chat/${roomId}`, (chatMsg: any) => {
    setMessages(prev => {
      if (prev.some(m => m.id === chatMsg.id?.toString())) return prev;
      return [...prev, {
        id: chatMsg.id?.toString() || Date.now().toString(),
        senderId: chatMsg.senderId?.toString(),
        senderName: chatMsg.senderName,
        content: chatMsg.content,
        timestamp: chatMsg.sentAt || new Date().toISOString()
      }];
    });

    if (activeSidebar !== 'chat') {
      setUnreadChatCount(prev => prev + 1);
    }
  });

  const handleSendMessage = async (content: string) => {
    const payload = {
      content,
      senderId: user?.id,
      senderName: user?.fullName,
      username: user?.username
    };

    const sent = isWsConnected ? sendChatMessage(`/app/chat/send/${roomId}`, payload) : false;
    if (!sent) {
      try {
        await axiosInstance.post(`/chat/${roomId}/send`, payload);
      } catch (err) {
        console.error('Failed to send chat message via fallback', err);
      }
    }
  };

  const handleCopyLink = () => {
    const inviteUrl = window.location.href;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  // 5. Audio mixer helper for multi-party audio recording
  const createMixedStream = (videoStream: MediaStream, audioStreams: (MediaStream | null | undefined)[]) => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return videoStream;
      if (recordingAudioCtxRef.current) {
        try { recordingAudioCtxRef.current.close(); } catch {}
      }
      const audioCtx = new AudioCtx();
      recordingAudioCtxRef.current = audioCtx;
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(console.warn);
      }
      const dest = audioCtx.createMediaStreamDestination();

      // Keep a silent oscillator running so the audio track clock never stalls when mics are muted
      try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        gain.gain.value = 0.00001;
        osc.connect(gain);
        gain.connect(dest);
        osc.start();
      } catch {}

      audioStreams.forEach(s => {
        if (s && s.getAudioTracks().length > 0) {
          try {
            const src = audioCtx.createMediaStreamSource(s);
            src.connect(dest);
          } catch (e) {
            // ignore
          }
        }
      });

      return new MediaStream([
        ...videoStream.getVideoTracks(),
        ...dest.stream.getAudioTracks()
      ]);
    } catch (e) {
      console.warn('Audio mixing not supported, fallback to video stream', e);
      return videoStream;
    }
  };

  // Start MediaRecorder
  const startRecording = () => {
    try {
      const currentStream = screenStream || localStream;
      if (!currentStream) return;

      const allAudioStreams = [localStream, ...Object.values(peers)];
      const streamToRecord = createMixedStream(currentStream, allAudioStreams);

      recordedChunksRef.current = [];
      const preferredTypes = [
        'video/webm;codecs=vp8,opus',
        'video/webm;codecs=vp9,opus',
        'video/webm',
        'video/mp4'
      ];
      let mimeType = '';
      for (const candidate of preferredTypes) {
        if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(candidate)) {
          mimeType = candidate;
          break;
        }
      }

      const options = mimeType ? { mimeType } : undefined;
      const recorder = new MediaRecorder(streamToRecord, options);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setIsSavingRecording(true);
        setSavingProgress(5);
        setSavingStatusText('Đang nén và chuẩn bị tệp video...');
        setSavingBytes(null);

        if (recordingAudioCtxRef.current) {
          try { recordingAudioCtxRef.current.close(); } catch {}
          recordingAudioCtxRef.current = null;
        }

        const blobMimeType = recorder.mimeType || mimeType || 'video/webm';
        const recordedBlob = new Blob(recordedChunksRef.current, { type: blobMimeType });
        if (recordedBlob.size === 0) {
          setIsSavingRecording(false);
          if (isLeavingRef.current) navigate('/meet');
          return;
        }

        const ext = blobMimeType.includes('mp4') ? 'mp4' : 'webm';
        const fileName = `meet-${roomId}-${Date.now()}.${ext}`;
        const file = new File([recordedBlob], fileName, { type: blobMimeType });

        setSavingProgress(15);
        setSavingStatusText('Đang lưu bản sao bộ nhớ trình duyệt...');

        // Save local copy to IndexedDB immediately for offline / instant direct playback
        if (roomId) {
          try {
            await saveLocalRecording(`room-${roomId}`, recordedBlob, meetingTitle);
          } catch (e) {
            console.warn('Local recording cache skipped', e);
          }
        }

        setSavingProgress(25);
        setSavingStatusText('Bắt đầu tải video lên máy chủ...');

        try {
          const res = await recordingApi.uploadRecording({
            scheduleId: scheduleId || undefined,
            roomId: roomId,
            file: file,
            title: `Bản ghi phòng meet ${meetingTitle || roomId} - ${new Date().toLocaleDateString('vi-VN')} ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`,
            durationSeconds: Math.max(elapsedSecondsRef.current, 1),
            onProgress: (percent, loaded, total) => {
              // Scale upload progress between 25% and 95%
              const overallPercent = Math.min(95, Math.round(25 + (percent * 0.7)));
              setSavingProgress(overallPercent);
              setSavingBytes({ loaded, total });
              setSavingStatusText(`Đang tải video lên máy chủ (${percent}%)...`);
            }
          });

          setSavingProgress(96);
          setSavingStatusText('Đang liên kết bản ghi với lịch sử cuộc họp...');

          if (res?.id) {
            try {
              await saveLocalRecording(res.id, recordedBlob, res.title);
            } catch (e) {
              console.warn('Local indexed recording update skipped', e);
            }
          }

          // Re-sync MeetSession after upload so MeetSession.recordingId is guaranteed to link to this recording
          if (roomId && (isTeacher || isAdmin)) {
            try {
              await meetSessionApi.saveSession({
                roomId: roomId,
                classroomId: classroomId || undefined,
                scheduleId: scheduleId || undefined,
                title: meetingTitle,
                startedAt: sessionStartTimeRef.current,
                endedAt: new Date().toISOString(),
                durationSeconds: elapsedSecondsRef.current,
                participantCount: maxParticipantCountRef.current,
                notes: pendingSessionNotesRef.current
              });
            } catch (e) {
              console.warn('MeetSession recording link sync skipped', e);
            }
          }

          setSavingProgress(100);
          setSavingStatusText('Đã lưu trữ thành công!');
          toast.success('Bản ghi cuộc họp đã được lưu trữ thành công!');
          
          // Brief pause so user sees 100% completion
          await new Promise((resolve) => setTimeout(resolve, 600));
        } catch (err: any) {
          console.error('Failed to upload recording to backend, downloading locally', err);
          toast.warning('Không thể lưu lên máy chủ, đã tự động lưu bản ghi vào trình duyệt & tải về máy.');
          const url = URL.createObjectURL(recordedBlob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.click();
        } finally {
          setIsSavingRecording(false);
          if (isLeavingRef.current) {
            navigate('/meet');
          }
        }
      };

      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setShowAutoRecordToast(true);
      setTimeout(() => setShowAutoRecordToast(false), 4500);
    } catch (err: any) {
      console.warn('Auto recording could not start', err);
    }
  };

  // 6. Auto-start recording when local media stream is ready
  useEffect(() => {
    if (localStream && (isTeacher || isAdmin) && !hasAutoStartedRecordingRef.current) {
      hasAutoStartedRecordingRef.current = true;
      const timer = setTimeout(() => {
        startRecording();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [localStream, isTeacher, isAdmin]);

  // Clean up recording on unmount
  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (recordingAudioCtxRef.current) {
        try { recordingAudioCtxRef.current.close(); } catch {}
      }
    };
  }, []);

  const handleToggleRecord = () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    } else {
      startRecording();
    }
  };

  const handleLeave = () => {
    if (isTeacher) {
      setIsMeetSessionModalOpen(true);
      return;
    }
    executeLeave();
  };

  const handleSaveMeetSessionAndLeave = async (notes: string) => {
    setIsSavingSession(true);
    const trimmedNotes = notes.trim() ? notes.trim() : undefined;
    pendingSessionNotesRef.current = trimmedNotes;
    try {
      await meetSessionApi.saveSession({
        roomId: roomId!,
        classroomId: classroomId || undefined,
        scheduleId: scheduleId || undefined,
        title: meetingTitle,
        startedAt: sessionStartTimeRef.current,
        endedAt: new Date().toISOString(),
        durationSeconds: elapsedSecondsRef.current,
        participantCount: maxParticipantCountRef.current,
        notes: trimmedNotes
      });
    } catch (err) {
      console.warn('Could not save meet session notes', err);
    } finally {
      setIsSavingSession(false);
      setIsMeetSessionModalOpen(false);
      executeLeave();
    }
  };

  const handleLeaveOnly = () => {
    pendingSessionNotesRef.current = undefined;
    meetSessionApi.saveSession({
      roomId: roomId!,
      classroomId: classroomId || undefined,
      scheduleId: scheduleId || undefined,
      title: meetingTitle,
      startedAt: sessionStartTimeRef.current,
      endedAt: new Date().toISOString(),
      durationSeconds: elapsedSecondsRef.current,
      participantCount: maxParticipantCountRef.current
    }).catch(console.warn);

    setIsMeetSessionModalOpen(false);
    executeLeave();
  };

  const executeLeave = () => {
    isLeavingRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      setIsSavingRecording(true);
      mediaRecorderRef.current.stop();
    } else {
      navigate('/meet');
    }
  };

  // Compile full participant list
  const participants = [
    { 
      id: user!.id.toString(), 
      name: user!.fullName, 
      isTeacher, 
      isMicOn, 
      isCamOn,
      isHandRaised
    },
    ...allRemotePeerIds.map(peerId => {
      const details = peerDetails[peerId];
      return {
        id: peerId,
        name: details?.name || `Học viên (${peerId.substring(0, 4)})`,
        isTeacher: details?.role === 'TEACHER',
        isMicOn: details?.isMicOn ?? true,
        isCamOn: details?.isCamOn ?? true,
        isHandRaised: details?.isHandRaised ?? false,
        connectionState: peerConnectionStates[peerId]
      };
    })
  ];

  const totalVideos = 1 + allRemotePeerIds.length;

  return (
    <div
      className="fixed inset-0 bg-gradient-to-b from-white to-[#EFE7FF] flex flex-col gap-3 p-2.5 sm:p-4 z-50 overflow-hidden font-sans text-[#2B1F4B]"
      data-node-id="10:156"
    >
      {/* Ambient Glass Violet Blobs (Figma 10:157 - 10:158) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -left-28 -top-28 w-[520px] h-[520px] rounded-full bg-[#8B5CF6]/18 blur-[110px]" />
        <div className="absolute right-[-120px] bottom-[-120px] w-[520px] h-[520px] rounded-full bg-[#38BDF8]/18 blur-[110px]" />
      </div>

      {/* Insecure Context Warning Banner */}
      {isInsecureContext && (
        <div className="relative z-40 bg-[#F59E0B] text-white text-xs px-4 py-2 rounded-[14px] flex items-center justify-between shrink-0 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 animate-bounce" />
            <span>
              <strong>Lưu ý kết nối:</strong> Trình duyệt đang mở phòng học qua HTTP không mã hóa ({window.location.hostname}). Vui lòng truy cập qua HTTPS hoặc cấu hình cờ{' '}
              <code className="bg-amber-600 px-1 py-0.5 rounded text-[11px]">
                chrome://flags/#unsafely-treat-insecure-origin-as-secure
              </code>
              .
            </span>
          </div>
        </div>
      )}

      {/* 1. Top Glass Bar (Figma 10:159) */}
      <header
        className="relative z-30 backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[16px] px-3 sm:px-4 py-2.5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] flex items-center gap-2 sm:gap-3 shrink-0"
        data-node-id="10:159"
      >
        {/* TRỰC TIẾP Badge */}
        <span className="bg-[rgba(239,68,68,0.14)] pl-2.5 pr-3 py-1 rounded-full flex items-center gap-1.5 shrink-0">
          <span className="w-[7px] h-[7px] rounded-full bg-[#EF4444] animate-pulse" />
          <span className="text-[11px] sm:text-[12px] leading-[18px] text-[#2B1F4B] font-medium">
            TRỰC TIẾP
          </span>
        </span>

        {/* REC Badge */}
        {isRecording && (
          <span className="bg-[rgba(239,68,68,0.14)] pl-2.5 pr-3 py-1 rounded-full flex items-center gap-1.5 shrink-0">
            <span className="w-[7px] h-[7px] rounded-full bg-[#EF4444] animate-ping" />
            <span className="text-[11px] sm:text-[12px] leading-[18px] text-[#2B1F4B] font-medium">
              REC
            </span>
          </span>
        )}

        {/* Title & Subtitle */}
        <div className="min-w-0 flex flex-col">
          <p className="text-[13px] sm:text-[14px] leading-[20px] font-medium text-[#2B1F4B] truncate max-w-[140px] sm:max-w-[260px] md:max-w-[340px]">
            {classroomName ? `${classroomName} · ${meetingTitle}` : meetingTitle}
          </p>
          <p className="text-[11px] sm:text-[12px] leading-[16px] text-[#6A5E8E] truncate hidden xs:block">
            {user?.fullName || 'Phòng học trực tuyến'}
          </p>
        </div>

        {/* Room Code Badge */}
        <span className="hidden md:inline-flex items-center gap-1.5 bg-[rgba(139,92,246,0.14)] pl-2.5 pr-3 py-1 rounded-full text-[12px] leading-[18px] text-[#2B1F4B] shrink-0">
          <span className="w-[7px] h-[7px] rounded-full bg-[#8B5CF6]" />
          <span className="truncate max-w-[120px]">{roomId}</span>
        </span>

        {/* Timer */}
        <div className="hidden sm:flex items-center gap-1.5 text-[14px] leading-[22px] font-medium text-[#2B1F4B] shrink-0">
          <Clock className="w-4 h-4 text-[#7544E6]" />
          <span>{formatDuration(elapsedSeconds)}</span>
        </div>

        <div className="flex-1 min-w-2" />

        {/* Connection Mode & Force Relay Toggle (Figma 10:179) */}
        <button
          type="button"
          onClick={() => {
            toggleForceRelay();
            toast.info(
              !isForceRelay
                ? 'Đã bật chế độ Ép Relay (Port 443) để vượt tường lửa mạng chặn luồng trực tiếp.'
                : 'Đã chuyển sang chế độ Tự động (P2P kết hợp Relay dự phòng).'
            );
          }}
          title={
            isForceRelay
              ? 'Đang bật Ép Relay qua cổng 443. Nhấn để chuyển sang Tự động.'
              : 'Đang dùng chế độ Tự động (P2P + Relay). Nhấn để bật Ép Relay qua cổng 443.'
          }
          className="inline-flex items-center gap-1.5 bg-[rgba(56,189,248,0.18)] hover:bg-[rgba(56,189,248,0.28)] pl-2.5 pr-3 py-1 rounded-full text-[11px] sm:text-[12px] leading-[18px] text-[#2B1F4B] shrink-0 transition-all cursor-pointer"
        >
          <span
            className={`w-[7px] h-[7px] rounded-full shrink-0 ${
              isForceRelay ? 'bg-[#8B5CF6] animate-ping' : 'bg-[#38BDF8]'
            }`}
          />
          <span className="hidden sm:inline">
            {isForceRelay ? 'Ép Relay (Port 443)' : 'WebRTC P2P & Relay'}
          </span>
          <span className="sm:hidden">{isForceRelay ? 'Relay 443' : 'P2P & Relay'}</span>
        </button>

        {/* Secondary Topbar Action Buttons (Figma 10:182 - 10:188) */}
        <button
          type="button"
          onClick={handleCopyLink}
          className="bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] rounded-[12px] px-3 sm:px-4 py-2 text-xs sm:text-[14px] font-semibold text-[#5F34C7] transition-all shrink-0 flex items-center gap-1.5"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-[#10B981]" /> : null}
          <span>{copiedLink ? 'Đã chép' : 'Chép link'}</span>
        </button>

        <button
          type="button"
          onClick={() => setIsWhiteboardOpen(!isWhiteboardOpen)}
          className={`hidden md:inline-flex items-center justify-center rounded-[12px] px-4 py-2 text-[14px] font-semibold transition-all shrink-0 ${
            isWhiteboardOpen
              ? 'bg-[#8B5CF6] text-white shadow-[0px_8px_12px_rgba(139,92,246,0.42)]'
              : 'bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] text-[#5F34C7]'
          }`}
        >
          Bảng trắng
        </button>

        <button
          type="button"
          onClick={() =>
            setActiveSidebar(activeSidebar === 'participants' ? null : 'participants')
          }
          className={`hidden sm:inline-flex items-center justify-center rounded-[12px] px-3.5 py-2 text-xs sm:text-[14px] font-semibold transition-all shrink-0 ${
            activeSidebar === 'participants'
              ? 'bg-[#8B5CF6] text-white shadow-[0px_8px_12px_rgba(139,92,246,0.42)]'
              : 'bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] text-[#5F34C7]'
          }`}
        >
          Thành viên {participants.length}
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveSidebar(activeSidebar === 'chat' ? null : 'chat');
            setUnreadChatCount(0);
          }}
          className={`inline-flex items-center justify-center rounded-[12px] px-3.5 py-2 text-xs sm:text-[14px] font-semibold transition-all shrink-0 ${
            activeSidebar === 'chat'
              ? 'bg-[#8B5CF6] text-white shadow-[0px_8px_12px_rgba(139,92,246,0.42)]'
              : 'bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] text-[#5F34C7]'
          }`}
        >
          Chat {unreadChatCount > 0 ? unreadChatCount : messages.length}
        </button>
      </header>

      {/* 2. Stage + Glass Sidebar Row (Figma 10:190) */}
      <div className="relative z-10 flex-1 flex gap-3 min-h-0 overflow-hidden">
        {/* Main Video & Content Stage */}
        <div className="flex-1 flex flex-col min-w-0 relative overflow-hidden">
          
          {isWhiteboardOpen ? (
            <div className="h-full flex flex-col gap-3">
              <div className="flex-1 min-h-0">
                <Whiteboard 
                  onClose={() => setIsWhiteboardOpen(false)}
                  onDrawSignal={sendWhiteboardSignal}
                  remoteDrawData={remoteWhiteboardData}
                />
              </div>
              {/* Mini participant strip while whiteboard is active */}
              <div className="h-32 shrink-0 flex gap-2 overflow-x-auto pb-1">
                <div className="w-48 h-full shrink-0">
                  <VideoPlayer 
                    stream={localStream} 
                    name={user!.fullName} 
                    isMuted={!isMicOn} 
                    isVideoOff={!isCamOn} 
                    isLocal 
                    isHandRaised={isHandRaised}
                    role={user?.role}
                  />
                </div>
                {allRemotePeerIds.map(id => {
                  const p = peerDetails[id];
                  const stream = peers[id] || null;
                  return (
                    <div key={id} className="w-48 h-full shrink-0">
                      <VideoPlayer 
                        stream={stream} 
                        name={p?.name || `Thành viên ${id.substring(0, 4)}`}
                        isMuted={p?.isMicOn === false}
                        isVideoOff={p?.isCamOn === false}
                        audioOutputId={selectedAudioOutputId}
                        isHandRaised={p?.isHandRaised}
                        role={p?.role}
                        connectionState={peerConnectionStates[id]}
                        onReconnect={() => reconnectPeer(id)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeScreenStream ? (
            /* Active Mode 2: Screen Sharing (Local or Remote Presenter) */
            <div className="h-full flex flex-col gap-3">
              <div className="flex-1 min-h-0">
                <ScreenShare
                  stream={activeScreenStream}
                  presenterName={activeScreenPresenterName}
                  isLocal={Boolean(isScreenSharing && screenStream)}
                />
              </div>
              {/* Participant camera strip (always shows presenter's camera frame + all participants) */}
              <div className="h-32 sm:h-36 shrink-0 flex gap-2.5 overflow-x-auto pb-1">
                <div className="w-44 sm:w-52 h-full shrink-0">
                  <VideoPlayer 
                    stream={localStream} 
                    name={user!.fullName} 
                    isMuted={!isMicOn} 
                    isVideoOff={!isCamOn} 
                    isLocal 
                    isHandRaised={isHandRaised}
                    role={user?.role}
                  />
                </div>
                {allRemotePeerIds.map(id => {
                  const p = peerDetails[id];
                  const stream = peers[id] || null;
                  return (
                    <div key={id} className="w-44 sm:w-52 h-full shrink-0">
                      <VideoPlayer 
                        stream={stream} 
                        name={p?.name || `Thành viên ${id.substring(0, 4)}`} 
                        isMuted={p?.isMicOn === false}
                        isVideoOff={p?.isCamOn === false}
                        audioOutputId={selectedAudioOutputId}
                        isHandRaised={p?.isHandRaised}
                        role={p?.role}
                        connectionState={peerConnectionStates[id]}
                        onReconnect={() => reconnectPeer(id)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : pinnedPeerId ? (
            /* Active Mode 3: Spotlight / Pinned Speaker Mode */
            <div className="h-full flex flex-col gap-3">
              <div className="flex-1 min-h-0 relative">
                {pinnedPeerId === 'local' ? (
                  <VideoPlayer 
                    stream={localStream} 
                    name={user!.fullName} 
                    isMuted={!isMicOn} 
                    isVideoOff={!isCamOn} 
                    isLocal 
                    isHandRaised={isHandRaised}
                    isPinned={true}
                    onPin={() => setPinnedPeerId(null)}
                    role={user?.role}
                  />
                ) : (pinnedPeerId && (peerDetails[pinnedPeerId] || peers[pinnedPeerId])) ? (
                  <VideoPlayer 
                    stream={peers[pinnedPeerId] || null} 
                    name={peerDetails[pinnedPeerId]?.name || `Thành viên ${pinnedPeerId.substring(0, 4)}`} 
                    isMuted={peerDetails[pinnedPeerId]?.isMicOn === false}
                    isVideoOff={peerDetails[pinnedPeerId]?.isCamOn === false}
                    audioOutputId={selectedAudioOutputId}
                    isHandRaised={peerDetails[pinnedPeerId]?.isHandRaised}
                    isPinned={true}
                    onPin={() => setPinnedPeerId(null)}
                    role={peerDetails[pinnedPeerId]?.role}
                    connectionState={peerConnectionStates[pinnedPeerId]}
                    onReconnect={() => reconnectPeer(pinnedPeerId)}
                  />
                ) : (
                  <div className="h-full flex items-center justify-center text-slate-500">
                    Người tham gia này đã rời phòng.
                  </div>
                )}
              </div>
              {/* Bottom filmstrip with all other participants */}
              <div className="h-28 sm:h-32 shrink-0 flex gap-2.5 overflow-x-auto pb-1">
                {pinnedPeerId !== 'local' && (
                  <div className="w-44 sm:w-48 h-full shrink-0">
                    <VideoPlayer 
                      stream={localStream} 
                      name={user!.fullName} 
                      isMuted={!isMicOn} 
                      isVideoOff={!isCamOn} 
                      isLocal 
                      isHandRaised={isHandRaised}
                      isPinned={false}
                      onPin={() => setPinnedPeerId('local')}
                      role={user?.role}
                    />
                  </div>
                )}
                {allRemotePeerIds.map(id => {
                  if (id === pinnedPeerId) return null;
                  const p = peerDetails[id];
                  const stream = peers[id] || null;
                  return (
                    <div key={id} className="w-44 sm:w-48 h-full shrink-0">
                      <VideoPlayer 
                        stream={stream} 
                        name={p?.name || `Thành viên ${id.substring(0, 4)}`} 
                        isMuted={p?.isMicOn === false}
                        isVideoOff={p?.isCamOn === false}
                        audioOutputId={selectedAudioOutputId}
                        isHandRaised={p?.isHandRaised}
                        isPinned={false}
                        onPin={() => setPinnedPeerId(id)}
                        role={p?.role}
                        connectionState={peerConnectionStates[id]}
                        onReconnect={() => reconnectPeer(id)}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Active Mode 4: Standard Video Grid */
            <div className="flex-1 min-h-0">
              <VideoGrid count={totalVideos}>
                <VideoPlayer 
                  stream={localStream} 
                  name={user!.fullName} 
                  isMuted={!isMicOn} 
                  isVideoOff={!isCamOn} 
                  isLocal 
                  isHandRaised={isHandRaised}
                  onPin={() => setPinnedPeerId('local')}
                  role={user?.role}
                />
                {allRemotePeerIds.map(id => {
                  const p = peerDetails[id];
                  const stream = peers[id] || null;
                  return (
                    <VideoPlayer 
                      key={id} 
                      stream={stream} 
                      name={p?.name || `Thành viên ${id.substring(0, 4)}`} 
                      isMuted={p?.isMicOn === false}
                      isVideoOff={p?.isCamOn === false}
                      audioOutputId={selectedAudioOutputId}
                      isHandRaised={p?.isHandRaised}
                      onPin={() => setPinnedPeerId(id)}
                      role={p?.role}
                      connectionState={peerConnectionStates[id]}
                      onReconnect={() => reconnectPeer(id)}
                    />
                  );
                })}
              </VideoGrid>
            </div>
          )}
        </div>

        {/* Unified Glass Violet Right Sidebar (Figma 10:295) */}
        {activeSidebar && (
          <div
            className="fixed inset-3 z-40 sm:static sm:inset-auto sm:z-30 w-auto sm:w-[320px] shrink-0 backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-4 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] flex flex-col gap-3 animate-in slide-in-from-right duration-200"
            data-node-id="10:295"
          >
            {/* Segmented Tabs (Figma 10:296) */}
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-[rgba(139,92,246,0.14)] p-1 rounded-[14px] flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setActiveSidebar('chat');
                    setUnreadChatCount(0);
                  }}
                  className={`flex-1 py-2 px-2.5 rounded-[11px] text-[14px] font-semibold transition-all ${
                    activeSidebar === 'chat'
                      ? 'bg-white text-[#5F34C7] shadow-[0px_4px_12px_0px_rgba(139,92,246,0.18)]'
                      : 'text-[#6A5E8E] hover:text-[#2B1F4B]'
                  }`}
                >
                  Trò chuyện
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSidebar('participants')}
                  className={`flex-1 py-2 px-2.5 rounded-[11px] text-[14px] font-semibold transition-all ${
                    activeSidebar === 'participants'
                      ? 'bg-white text-[#5F34C7] shadow-[0px_4px_12px_0px_rgba(139,92,246,0.18)]'
                      : 'text-[#6A5E8E] hover:text-[#2B1F4B]'
                  }`}
                >
                  Thành viên ({participants.length})
                </button>
              </div>
              <button
                type="button"
                onClick={() => setActiveSidebar(null)}
                className="sm:hidden p-2 rounded-[12px] bg-[rgba(139,92,246,0.14)] text-[#5F34C7]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activeSidebar === 'chat' ? (
              <ChatPanel
                messages={messages}
                onSendMessage={handleSendMessage}
                onClose={() => setActiveSidebar(null)}
              />
            ) : (
              <ParticipantList
                participants={participants}
                isCurrentUserTeacher={isTeacher}
                onLowerAllHands={lowerAllHands}
                onCopyInviteLink={handleCopyLink}
                onClose={() => setActiveSidebar(null)}
                copied={copiedLink}
              />
            )}
          </div>
        )}
      </div>

      {/* 3. Bottom Floating Glass Control Dock (Figma 10:327) */}
      <ControlBar
        isMicOn={isMicOn}
        isCamOn={isCamOn}
        isScreenSharing={isScreenSharing}
        isRecording={isRecording}
        recordingDurationFormatted={formatDuration(elapsedSeconds)}
        isTeacher={isTeacher}
        isHandRaised={isHandRaised}
        isWhiteboardOpen={isWhiteboardOpen}
        isChatOpen={activeSidebar === 'chat'}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleScreenShare={toggleScreenShare}
        onToggleRecord={handleToggleRecord}
        onToggleRaiseHand={toggleRaiseHand}
        onToggleWhiteboard={() => setIsWhiteboardOpen(!isWhiteboardOpen)}
        onToggleChat={() => {
          setActiveSidebar(activeSidebar === 'chat' ? null : 'chat');
          setUnreadChatCount(0);
        }}
        onOpenInfo={() => setIsInfoModalOpen(true)}
        onOpenSettings={() => setIsDeviceSettingsModalOpen(true)}
        onLeave={handleLeave}
      />

      {/* 4. Room Info Modal (Glass Violet) */}
      {isInfoModalOpen && (
        <div className="fixed inset-0 bg-[#2B1F4B]/35 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="backdrop-blur-xl bg-[rgba(255,255,255,0.92)] border-[1.5px] border-[rgba(255,255,255,0.9)] rounded-[24px] w-full max-w-md p-6 text-[#2B1F4B] shadow-[0px_16px_48px_0px_rgba(139,92,246,0.24)]">
            <div className="flex items-center justify-between pb-4 border-b border-[#D8C6FF]/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-[rgba(139,92,246,0.14)] text-[#7544E6] rounded-[12px]">
                  <Info className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-lg text-[#2B1F4B]">
                  Chi tiết phòng học
                </h3>
              </div>
              <button
                onClick={() => setIsInfoModalOpen(false)}
                className="p-1.5 text-[#6A5E8E] hover:text-[#2B1F4B] rounded-lg hover:bg-[rgba(139,92,246,0.14)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-sm">
              <div>
                <p className="text-xs text-[#6A5E8E] font-semibold uppercase tracking-wider mb-1">
                  Tên phòng / Bài học
                </p>
                <p className="font-bold text-[#2B1F4B]">{meetingTitle}</p>
                {classroomName && (
                  <p className="text-xs text-[#7544E6] font-medium mt-0.5">
                    Lớp học: {classroomName}
                  </p>
                )}
              </div>

              <div>
                <p className="text-xs text-[#6A5E8E] font-semibold uppercase tracking-wider mb-1">
                  Mã phòng
                </p>
                <div className="flex items-center gap-2 bg-[rgba(139,92,246,0.10)] px-3 py-2 rounded-[12px] font-mono text-[#5F34C7] font-bold border border-[#D8C6FF]">
                  <span className="flex-1 truncate">{roomId}</span>
                </div>
              </div>

              <div>
                <p className="text-xs text-[#6A5E8E] font-semibold uppercase tracking-wider mb-1">
                  Đường dẫn tham gia (Link)
                </p>
                <div className="flex items-center gap-2 bg-white px-3 py-2 rounded-[12px] text-xs text-[#2B1F4B] font-mono border border-[#D8C6FF]">
                  <span className="flex-1 truncate">{window.location.href}</span>
                  <button
                    onClick={handleCopyLink}
                    className="p-1.5 text-[#5F34C7] rounded-lg bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] shrink-0 transition-colors"
                    title="Sao chép liên kết"
                  >
                    {copiedLink ? (
                      <Check className="w-4 h-4 text-[#10B981]" />
                    ) : (
                      <Link className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs text-[#6A5E8E] border-t border-[#D8C6FF]/50">
                <span>
                  Số người tham gia:{' '}
                  <strong className="text-[#2B1F4B]">{participants.length}</strong>
                </span>
                <span>
                  Thời gian:{' '}
                  <strong className="text-[#2B1F4B]">{formatDuration(elapsedSeconds)}</strong>
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsInfoModalOpen(false)}
                className="px-5 py-2.5 bg-[#8B5CF6] hover:bg-[#7544E6] text-white rounded-[12px] text-xs font-semibold shadow-[0px_8px_16px_0px_rgba(139,92,246,0.42)] transition-all"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Auto-record notification toast */}
      {showAutoRecordToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 bg-[rgba(255,255,255,0.92)] border border-[#D8C6FF] text-[#2B1F4B] px-4 py-2 rounded-full shadow-[0px_10px_32px_0px_rgba(139,92,246,0.22)] flex items-center gap-2.5 z-40 text-xs backdrop-blur-md transition-all">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EF4444] animate-ping" />
          <span className="font-bold text-[#EF4444]">REC</span>
          <span>Cuộc họp đang được tự động ghi hình để lưu trữ bản ghi bài học.</span>
        </div>
      )}

      {/* 6. Saving Recording Overlay with Percentage Progress (Figma D6 Modal 53:2989) */}
      {isSavingRecording && (
        <div className="fixed inset-0 bg-[#2B1F4B]/40 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-in fade-in duration-300">
          <div className="backdrop-blur-xl bg-[rgba(255,255,255,0.92)] rounded-[24px] p-6 sm:p-8 max-w-md w-full shadow-[0px_16px_48px_0px_rgba(139,92,246,0.28)] border-[1.5px] border-white flex flex-col items-center text-[#2B1F4B]">
            <div className="relative mb-5">
              <div className="w-16 h-16 rounded-[18px] bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center text-white shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)]">
                <Film className="w-8 h-8 animate-pulse" />
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-[#10B981] border-2 border-white"></span>
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-display font-extrabold text-[#2B1F4B] mb-1">
              Đang lưu bản ghi cuộc họp
            </h3>
            <p className="text-xs text-[#6A5E8E] mb-5">
              Vui lòng không đóng tab trình duyệt trong quá trình đồng bộ dữ liệu.
            </p>

            <div className="w-full mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-[#5F34C7] truncate max-w-[230px]">
                {savingStatusText}
              </span>
              <span className="font-display font-extrabold text-[#7544E6] text-base">
                {savingProgress}%
              </span>
            </div>

            <div className="w-full h-3 bg-[rgba(139,92,246,0.14)] rounded-full overflow-hidden p-0.5 mb-3">
              <div
                className="h-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] rounded-full transition-all duration-300 ease-out"
                style={{ width: `${Math.max(5, savingProgress)}%` }}
              />
            </div>

            {savingBytes && savingBytes.total > 0 && (
              <div className="flex items-center justify-between w-full text-[11px] text-[#6A5E8E] font-mono mb-4 px-1">
                <span>{(savingBytes.loaded / (1024 * 1024)).toFixed(1)} MB</span>
                <span>/ {(savingBytes.total / (1024 * 1024)).toFixed(1)} MB</span>
              </div>
            )}

            <div className="w-full bg-[rgba(139,92,246,0.10)] rounded-[16px] p-3 border border-[#D8C6FF] text-[11px] text-[#6A5E8E] text-left flex items-start gap-2.5">
              <div className="w-2 h-2 rounded-full bg-[#8B5CF6] mt-1 shrink-0 animate-ping" />
              <span>
                Bản ghi video đang được lưu trữ kép an toàn trên máy chủ để xem lại trực tuyến, đồng thời tạo bản sao dự phòng trên trình duyệt.
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 7. Teacher Meet Session Summary Modal */}
      <MeetSessionModal
        isOpen={isMeetSessionModalOpen}
        meetingTitle={meetingTitle}
        classroomName={classroomName}
        durationSeconds={elapsedSeconds}
        participantCount={maxParticipantCountRef.current}
        onSaveAndLeave={handleSaveMeetSessionAndLeave}
        onLeaveOnly={handleLeaveOnly}
        onClose={() => setIsMeetSessionModalOpen(false)}
        isSaving={isSavingSession}
      />

      {/* 8. Device Settings Modal */}
      <DeviceSettingsModal
        isOpen={isDeviceSettingsModalOpen}
        onClose={() => setIsDeviceSettingsModalOpen(false)}
        selectedAudioInputId={selectedAudioInputId}
        selectedAudioOutputId={selectedAudioOutputId}
        selectedVideoInputId={selectedVideoInputId}
        micMode={micMode}
        onSelectAudioInput={switchMicrophone}
        onSelectAudioOutput={switchAudioOutput}
        onSelectVideoInput={switchCamera}
        onSelectMicMode={switchMicMode}
      />
    </div>
  );
};

export default OnlineClassroom;
