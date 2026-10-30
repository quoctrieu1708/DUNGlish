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

  const [activeSidebar, setActiveSidebar] = useState<'chat' | 'participants' | null>(null);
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
    <div className="fixed inset-0 bg-slate-50 flex flex-col z-50 overflow-hidden font-sans text-slate-800">
      
      {/* Insecure Context (HTTP across different machines) Warning Banner */}
      {isInsecureContext && (
        <div className="bg-amber-500 text-white text-xs px-4 py-2 flex items-center justify-between z-40 shrink-0 shadow-sm">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 animate-bounce" />
            <span>
              <strong>Lưu ý kết nối:</strong> Trình duyệt đang mở phòng học qua HTTP không mã hóa ({window.location.hostname}). Chrome/Safari có thể chặn camera & micro trên thiết bị từ xa. Vui lòng truy cập qua HTTPS hoặc cấu hình cờ <code className="bg-amber-600 px-1 py-0.5 rounded text-[11px]">chrome://flags/#unsafely-treat-insecure-origin-as-secure</code>.
            </span>
          </div>
        </div>
      )}

      {/* 1. Modern Meet Header Bar - Light Pastel Theme */}
      <header className="h-14 bg-white/95 backdrop-blur-md border-b border-rose-100 flex items-center justify-between px-2 sm:px-4 z-30 shrink-0 text-slate-800 shadow-xs">
        {/* Left: Branding & Status */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <div className="flex items-center gap-1 sm:gap-1.5 bg-rose-50 border border-rose-200/80 px-2 sm:px-2.5 py-1 rounded-full shrink-0">
            <Radio className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-500 animate-pulse" />
            <span className="text-[10px] sm:text-[11px] font-bold text-rose-600 uppercase tracking-wider">Trực tiếp</span>
          </div>

          {isRecording && (
            <div className="flex items-center gap-1 sm:gap-1.5 bg-rose-100/80 border border-rose-300 px-2 sm:px-2.5 py-1 rounded-full animate-pulse shrink-0" title="Đang tự động ghi hình cuộc họp">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full bg-rose-500" />
              <span className="text-[10px] sm:text-[11px] font-bold text-rose-700 tracking-wider">REC</span>
            </div>
          )}

          <div className="hidden sm:block h-4 w-px bg-rose-100"></div>

          <div className="min-w-0">
            <h1 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1 sm:gap-2">
              <span className="truncate max-w-[100px] xs:max-w-[140px] sm:max-w-[220px] md:max-w-[320px]">{classroomName ? `${classroomName} - ${meetingTitle}` : meetingTitle}</span>
              <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-lg hidden md:inline">
                Mã: {roomId}
              </span>
            </h1>
          </div>
        </div>

        {/* Center: Meeting Duration */}
        <div className="hidden sm:flex items-center gap-2 bg-rose-50/70 px-2.5 sm:px-3 py-1 rounded-full border border-rose-100 text-[11px] sm:text-xs font-semibold text-rose-700 shrink-0">
          <Clock className="w-3.5 h-3.5 text-rose-500" />
          <span>{formatDuration(elapsedSeconds)}</span>
        </div>

        {/* Center-Right: Connection Mode Indicator & Method 2 Force Relay Toggle */}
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
              ? 'Đang bật Phương pháp 2: Ép Relay qua cổng 443 (Vượt tường lửa chặn luồng trực tiếp). Nhấn để chuyển sang Tự động.'
              : 'Đang dùng chế độ Tự động (P2P + Relay). Nhấn để bật Ép Relay qua cổng 443.'
          }
          className={`flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-full border text-[10px] sm:text-xs font-semibold shrink-0 transition-all cursor-pointer ${
            isForceRelay
              ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
          }`}
        >
          <span className="flex h-1.5 w-1.5 sm:h-2 sm:w-2 relative">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isForceRelay ? 'bg-purple-400' : 'bg-emerald-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-1.5 w-1.5 sm:h-2 sm:w-2 ${isForceRelay ? 'bg-purple-600' : 'bg-emerald-500'}`}></span>
          </span>
          <ShieldCheck className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${isForceRelay ? 'text-purple-600' : 'text-emerald-600'}`} />
          <span className="hidden sm:inline">
            {isForceRelay ? 'Ép Relay (Port 443)' : 'WebRTC P2P & Relay'}
          </span>
          <span className="sm:hidden font-mono font-bold">
            {isForceRelay ? 'Relay 443' : 'P2P'}
          </span>
        </button>

        {/* Right: Quick Action Buttons */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Copy Invite Link */}
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 p-1.5 sm:px-3 sm:py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer"
            title="Sao chép link mời tham gia"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{copiedLink ? 'Đã chép link!' : 'Chép link mời'}</span>
          </button>

          {/* Whiteboard Toggle */}
          <button
            onClick={() => setIsWhiteboardOpen(!isWhiteboardOpen)}
            className={`p-1.5 sm:p-2 rounded-xl transition-all border ${
              isWhiteboardOpen 
                ? 'bg-rose-500 text-white border-rose-500 shadow-sm shadow-rose-500/20' 
                : 'bg-white text-slate-600 hover:text-rose-600 hover:bg-rose-50 border-rose-100'
            }`}
            title="Bảng trắng tương tác"
          >
            <Palette className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Participants */}
          <button 
            className={`relative p-1.5 sm:p-2 rounded-xl transition-all border ${
              activeSidebar === 'participants' 
                ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-600/20' 
                : 'bg-white text-slate-600 hover:text-purple-600 hover:bg-purple-50 border-slate-200'
            }`}
            onClick={() => setActiveSidebar(activeSidebar === 'participants' ? null : 'participants')}
            title="Danh sách người tham gia"
          >
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="absolute -top-1 -right-1 bg-purple-600 text-white text-[9px] sm:text-[10px] font-bold w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center shadow-xs">
              {participants.length}
            </span>
          </button>

          {/* Chat */}
          <button 
            className={`relative p-1.5 sm:p-2 rounded-xl transition-all border ${
              activeSidebar === 'chat' 
                ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-600/20' 
                : 'bg-white text-slate-600 hover:text-purple-600 hover:bg-purple-50 border-slate-200'
            }`}
            onClick={() => {
              setActiveSidebar(activeSidebar === 'chat' ? null : 'chat');
              setUnreadChatCount(0);
            }}
            title="Trò chuyện trong phòng"
          >
            <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            {unreadChatCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-purple-600 text-white text-[9px] sm:text-[10px] font-bold w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center animate-bounce shadow-xs">
                {unreadChatCount}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* 2. Main Stage & Sidebars */}
      <div className="flex-1 flex overflow-hidden relative">
        
        {/* Main Video & Content Stage */}
        <div className="flex-1 flex flex-col relative p-3 sm:p-4 overflow-hidden">
          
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

        {/* Sidebar: Chat */}
        {activeSidebar === 'chat' && (
          <div className="fixed inset-0 z-40 sm:static sm:z-30 w-full sm:w-80 md:w-88 border-l border-rose-100 bg-white flex flex-col shadow-2xl sm:shadow-xl animate-in slide-in-from-right duration-200">
            <ChatPanel 
              messages={messages} 
              onSendMessage={handleSendMessage} 
              onClose={() => setActiveSidebar(null)}
            />
          </div>
        )}

        {/* Sidebar: Participant List */}
        {activeSidebar === 'participants' && (
          <div className="fixed inset-0 z-40 sm:static sm:z-30 w-full sm:w-80 md:w-88 border-l border-rose-100 bg-white flex flex-col shadow-2xl sm:shadow-xl animate-in slide-in-from-right duration-200">
            <ParticipantList 
              participants={participants} 
              isCurrentUserTeacher={isTeacher}
              onLowerAllHands={lowerAllHands}
              onCopyInviteLink={handleCopyLink}
              onClose={() => setActiveSidebar(null)}
              copied={copiedLink}
            />
          </div>
        )}
      </div>

      {/* 3. Bottom Meeting Control Bar */}
      <ControlBar
        isMicOn={isMicOn}
        isCamOn={isCamOn}
        isScreenSharing={isScreenSharing}
        isRecording={isRecording}
        isTeacher={isTeacher}
        isHandRaised={isHandRaised}
        isWhiteboardOpen={isWhiteboardOpen}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleScreenShare={toggleScreenShare}
        onToggleRecord={handleToggleRecord}
        onToggleRaiseHand={toggleRaiseHand}
        onToggleWhiteboard={() => setIsWhiteboardOpen(!isWhiteboardOpen)}
        onOpenInfo={() => setIsInfoModalOpen(true)}
        onOpenSettings={() => setIsDeviceSettingsModalOpen(true)}
        onLeave={handleLeave}
      />

      {/* 4. Room Info Modal */}
      {isInfoModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-rose-100 rounded-3xl w-full max-w-md p-6 text-slate-800 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-rose-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-rose-50 text-rose-500 rounded-xl border border-rose-100">
                  <Info className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg text-slate-900">Chi tiết phòng Meet</h3>
              </div>
              <button 
                onClick={() => setIsInfoModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-sm">
              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Tên phòng / Bài học</p>
                <p className="font-bold text-slate-800">{meetingTitle}</p>
                {classroomName && <p className="text-xs text-rose-600 font-medium mt-0.5">Lớp học: {classroomName}</p>}
              </div>

              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Mã phòng Meet</p>
                <div className="flex items-center gap-2 bg-rose-50/80 px-3 py-2 rounded-xl font-mono text-rose-600 font-bold border border-rose-100">
                  <span className="flex-1 truncate">{roomId}</span>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider mb-1">Đường dẫn tham gia (Link)</p>
                <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl text-xs text-slate-700 font-mono border border-slate-200">
                  <span className="flex-1 truncate">{window.location.href}</span>
                  <button
                    onClick={handleCopyLink}
                    className="p-1.5 text-rose-600 hover:text-rose-700 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 shrink-0 transition-colors"
                    title="Sao chép liên kết"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-emerald-600" /> : <Link className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-500 border-t border-slate-100">
                <span>Số người tham gia: <strong className="text-slate-800">{participants.length}</strong></span>
                <span>Thời gian: <strong className="text-slate-800">{formatDuration(elapsedSeconds)}</strong></span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsInfoModalOpen(false)}
                className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-purple-600/20 transition-all"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Auto-record notification toast */}
      {showAutoRecordToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 bg-white/95 border border-purple-200 text-slate-800 px-4 py-2 rounded-full shadow-xl flex items-center gap-2.5 z-40 text-xs backdrop-blur-md transition-all">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping" />
          <span className="font-bold text-rose-600">REC</span>
          <span>Cuộc họp đang được tự động ghi hình để lưu trữ bản ghi bài học.</span>
        </div>
      )}

      {/* 6. Saving Recording Overlay with Percentage Progress */}
      {isSavingRecording && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-50 flex flex-col items-center justify-center p-4 sm:p-6 text-center animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-purple-100 flex flex-col items-center text-slate-800">
            {/* Animated Icon */}
            <div className="relative mb-5">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-purple-600/30">
                <Film className="w-8 h-8 animate-pulse" />
              </div>
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white"></span>
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-display font-black text-slate-900 mb-1">
              Đang lưu bản ghi cuộc họp
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Vui lòng không đóng tab trình duyệt trong quá trình đồng bộ dữ liệu.
            </p>

            {/* Progress Percentage Display */}
            <div className="w-full mb-2 flex items-center justify-between text-xs">
              <span className="font-semibold text-purple-700 truncate max-w-[220px]">
                {savingStatusText}
              </span>
              <span className="font-mono font-black text-purple-900 text-sm">
                {savingProgress}%
              </span>
            </div>

            {/* Modern Animated Progress Bar */}
            <div className="w-full h-3 bg-purple-100 rounded-full overflow-hidden p-0.5 shadow-inner mb-3">
              <div 
                className="h-full bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-500 rounded-full transition-all duration-300 ease-out shadow-xs"
                style={{ width: `${Math.max(5, savingProgress)}%` }}
              />
            </div>

            {/* Transferred Bytes info */}
            {savingBytes && savingBytes.total > 0 && (
              <div className="flex items-center justify-between w-full text-[11px] text-slate-400 font-mono mb-4 px-1">
                <span>{(savingBytes.loaded / (1024 * 1024)).toFixed(1)} MB</span>
                <span>/ {(savingBytes.total / (1024 * 1024)).toFixed(1)} MB</span>
              </div>
            )}

            <div className="w-full bg-purple-50/60 rounded-2xl p-3 border border-purple-100/80 text-[11px] text-slate-600 text-left flex items-start gap-2.5">
              <div className="w-2 h-2 rounded-full bg-purple-600 mt-1 shrink-0 animate-ping" />
              <span>Bản ghi video đang được lưu trữ kép an toàn trên máy chủ để xem lại trực tuyến, đồng thời tạo bản sao dự phòng trên trình duyệt.</span>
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
