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
import { DailyClassroom } from '../../components/classroom/DailyClassroom';
import { 
  MessageSquare, Users, Link, Check, Radio, Clock, 
  Palette, LayoutGrid, Maximize2, Shield, Info, X, AlertTriangle,
  Zap, Settings2, Sparkles, ShieldCheck, ExternalLink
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

  // Engine Mode: 'daily' (SFU Cloud - Default) vs 'webrtc' (P2P + Coturn Relay)
  const [engineMode, setEngineMode] = useState<'daily' | 'webrtc'>(() => {
    const saved = localStorage.getItem('dunglish_meet_engine');
    return saved === 'webrtc' ? 'webrtc' : 'daily';
  });
  const [dailyRoomUrl, setDailyRoomUrl] = useState<string>('');
  const [dailyDomain, setDailyDomain] = useState<string>(() => {
    const saved = localStorage.getItem('dunglish_daily_domain');
    if (!saved || saved === 'dunglish') {
      localStorage.setItem('dunglish_daily_domain', 'dunglishclass');
      return 'dunglishclass';
    }
    return saved;
  });
  const [isDailyLoading, setIsDailyLoading] = useState<boolean>(true);
  const [isDailySettingsOpen, setIsDailySettingsOpen] = useState<boolean>(false);
  const [dailyCustomInput, setDailyCustomInput] = useState<string>('');
  const [dailyParticipantCount, setDailyParticipantCount] = useState<number>(1);

  const isWebRTCActive = engineMode === 'webrtc';

  const {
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
    toggleScreenShare
  } = useWebRTC(roomId!, user!.id.toString(), user?.fullName, user?.role, isWebRTCActive);

  const [activeSidebar, setActiveSidebar] = useState<'chat' | 'participants' | null>(null);
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [isDeviceSettingsModalOpen, setIsDeviceSettingsModalOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [showAutoRecordToast, setShowAutoRecordToast] = useState(false);
  const [isSavingRecording, setIsSavingRecording] = useState(false);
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

  // Discover all remote peers (via signaling info or media tracks)
  const allRemotePeerIds = Array.from(new Set([...Object.keys(peerDetails), ...Object.keys(peers)]));
  const isInsecureContext = !window.isSecureContext && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1';

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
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

  // Track max participant count (both WebRTC and Daily)
  useEffect(() => {
    const count = engineMode === 'daily' ? dailyParticipantCount : (1 + allRemotePeerIds.length);
    if (count > maxParticipantCountRef.current) {
      maxParticipantCountRef.current = count;
    }
  }, [engineMode, dailyParticipantCount, allRemotePeerIds.length]);

  // Daily Room URL Resolver
  useEffect(() => {
    if (!roomId) return;
    let isCancelled = false;
    setIsDailyLoading(true);

    axiosInstance.get(`/meet/daily/room?roomId=${roomId}`)
      .then(res => {
        if (isCancelled) return;
        if (res.data?.success && res.data?.url) {
          setDailyRoomUrl(res.data.url);
        } else {
          let domain = localStorage.getItem('dunglish_daily_domain') || 'dunglishclass';
          if (domain === 'dunglish') domain = 'dunglishclass';
          const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\.daily\.co.*$/, '').trim();
          const cleanName = roomId.toLowerCase().replace(/[^a-z0-9-]/g, '-');
          setDailyRoomUrl(`https://${cleanDomain}.daily.co/${cleanName}`);
        }
      })
      .catch(err => {
        console.warn('[OnlineClassroom] Daily room API fallback:', err);
        if (isCancelled) return;
        let domain = localStorage.getItem('dunglish_daily_domain') || 'dunglishclass';
        if (domain === 'dunglish') domain = 'dunglishclass';
        const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/\.daily\.co.*$/, '').trim();
        const cleanName = roomId.toLowerCase().replace(/[^a-z0-9-]/g, '-');
        setDailyRoomUrl(`https://${cleanDomain}.daily.co/${cleanName}`);
      })
      .finally(() => {
        if (!isCancelled) setIsDailyLoading(false);
      });

    return () => { isCancelled = true; };
  }, [roomId, dailyDomain]);

  const handleSwitchEngine = (newEngine: 'daily' | 'webrtc') => {
    setEngineMode(newEngine);
    localStorage.setItem('dunglish_meet_engine', newEngine);
    toast.success(
      newEngine === 'daily'
        ? 'Đã bật Daily.co SFU Cloud (Kết nối ổn định 100% xuyên Firewall)'
        : 'Đã chuyển sang WebRTC Relay Dự phòng'
    );
  };

  const handleSaveDailyDomain = (input: string) => {
    let clean = input.trim();
    if (clean.includes('.daily.co/')) {
      // Direct full URL provided
      setDailyRoomUrl(clean);
      const domainPart = clean.split('.daily.co/')[0].replace(/^https?:\/\//, '').trim();
      if (domainPart) {
        localStorage.setItem('dunglish_daily_domain', domainPart);
        setDailyDomain(domainPart);
      }
      setIsDailySettingsOpen(false);
      toast.success('Đã lưu URL phòng Daily.co thành công!');
      return;
    }

    const cleanDomain = clean.replace(/^https?:\/\//, '').replace(/\.daily\.co.*$/, '').trim();
    if (!cleanDomain) {
      toast.error('Vui lòng nhập tên subdomain hợp lệ');
      return;
    }
    localStorage.setItem('dunglish_daily_domain', cleanDomain);
    setDailyDomain(cleanDomain);
    const cleanName = roomId!.toLowerCase().replace(/[^a-z0-9-]/g, '-');
    setDailyRoomUrl(`https://${cleanDomain}.daily.co/${cleanName}`);
    setIsDailySettingsOpen(false);
    toast.success(`Đã cập nhật Daily domain: ${cleanDomain}.daily.co`);
  };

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
      const audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(console.warn);
      }
      const dest = audioCtx.createMediaStreamDestination();
      let hasAudio = false;

      audioStreams.forEach(s => {
        if (s && s.getAudioTracks().length > 0) {
          try {
            const src = audioCtx.createMediaStreamSource(s);
            src.connect(dest);
            hasAudio = true;
          } catch (e) {
            // ignore
          }
        }
      });

      if (!hasAudio) return videoStream;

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
      let mimeType = 'video/webm;codecs=vp9,opus';
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm;codecs=vp8,opus';
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = 'video/webm';
      }
      if (!MediaRecorder.isTypeSupported(mimeType)) {
        mimeType = '';
      }

      const options = mimeType ? { mimeType } : undefined;
      const recorder = new MediaRecorder(streamToRecord, options);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const recordedBlob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        if (recordedBlob.size === 0) {
          setIsSavingRecording(false);
          if (isLeavingRef.current) navigate('/meet');
          return;
        }

        const fileName = `meet-${roomId}-${Date.now()}.webm`;
        const file = new File([recordedBlob], fileName, { type: 'video/webm' });

        // Save local copy to IndexedDB immediately for offline / persistent recovery
        if (roomId) {
          await saveLocalRecording(`room-${roomId}`, recordedBlob, meetingTitle);
        }

        try {
          const res = await recordingApi.uploadRecording({
            scheduleId: scheduleId || undefined,
            roomId: roomId,
            file: file,
            title: `Bản ghi phòng meet ${meetingTitle || roomId} - ${new Date().toLocaleDateString('vi-VN')} ${new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`,
            durationSeconds: Math.max(elapsedSecondsRef.current, 1)
          });
          if (res?.id) {
            await saveLocalRecording(res.id, recordedBlob, res.title);
          }
          toast.success('Bản ghi cuộc họp đã được lưu trữ thành công!');
        } catch (err: any) {
          console.error('Failed to upload recording to backend, downloading locally', err);
          toast.warning('Không thể lưu lên máy chủ, đã tự động tải bản ghi về máy để bảo toàn video.');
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
        notes: notes.trim() ? notes.trim() : undefined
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
    // Auto-save basic session without extra notes in background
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
      <header className="h-14 bg-white/95 backdrop-blur-md border-b border-rose-100 flex items-center justify-between px-3 sm:px-4 z-30 shrink-0 text-slate-800 shadow-xs">
        {/* Left: Branding & Status */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200/80 px-2.5 py-1 rounded-full">
            <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
            <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">Trực tiếp</span>
          </div>

          {isRecording && (
            <div className="flex items-center gap-1.5 bg-rose-100/80 border border-rose-300 px-2.5 py-1 rounded-full animate-pulse" title="Đang tự động ghi hình cuộc họp">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span className="text-[11px] font-bold text-rose-700 tracking-wider">REC</span>
            </div>
          )}

          <div className="hidden sm:block h-4 w-px bg-rose-100"></div>

          <div>
            <h1 className="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-2">
              <span className="truncate max-w-[150px] sm:max-w-[220px] md:max-w-[320px]">{classroomName ? `${classroomName} - ${meetingTitle}` : meetingTitle}</span>
              <span className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-lg hidden sm:inline">
                Mã: {roomId}
              </span>
            </h1>
          </div>
        </div>

        {/* Center: Meeting Duration */}
        <div className="hidden md:flex items-center gap-2 bg-rose-50/70 px-3 py-1 rounded-full border border-rose-100 text-xs font-semibold text-rose-700">
          <Clock className="w-3.5 h-3.5 text-rose-500" />
          <span>{formatDuration(elapsedSeconds)}</span>
        </div>

        {/* Center-Right: Engine Switcher */}
        <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-2xl border border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => handleSwitchEngine('daily')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-xl font-bold transition-all cursor-pointer ${
              engineMode === 'daily'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-purple-700 hover:bg-white/80'
            }`}
            title="Công nghệ SFU Đám mây Daily.co - Kết nối 100% xuyên Firewall/NAT"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Daily SFU</span>
            <span className="sm:hidden">Daily</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitchEngine('webrtc')}
            className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-xl font-semibold transition-all cursor-pointer ${
              engineMode === 'webrtc'
                ? 'bg-rose-500 text-white shadow-xs'
                : 'text-slate-600 hover:text-rose-600 hover:bg-white/80'
            }`}
            title="WebRTC Relay Dự phòng"
          >
            <span className="hidden sm:inline">WebRTC Relay</span>
            <span className="sm:hidden">Relay</span>
          </button>

          {engineMode === 'daily' && (
            <button
              type="button"
              onClick={() => {
                setDailyCustomInput(dailyDomain);
                setIsDailySettingsOpen(true);
              }}
              className="p-1 text-slate-500 hover:text-purple-600 hover:bg-white rounded-lg transition-colors cursor-pointer"
              title="Cấu hình Daily Domain"
            >
              <Settings2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Copy Invite Link */}
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-all shadow-2xs cursor-pointer"
            title="Sao chép link mời tham gia"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copiedLink ? 'Đã chép link!' : 'Chép link mời'}</span>
          </button>

          {/* Quick Leave Button for Daily Mode */}
          {engineMode === 'daily' && (
            <button
              type="button"
              onClick={handleLeave}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
              title="Rời khỏi phòng học"
            >
              <span>Rời phòng</span>
            </button>
          )}

          {/* Whiteboard Toggle */}
          <button
            onClick={() => setIsWhiteboardOpen(!isWhiteboardOpen)}
            className={`p-2 rounded-xl transition-all border ${
              isWhiteboardOpen 
                ? 'bg-rose-500 text-white border-rose-500 shadow-sm shadow-rose-500/20' 
                : 'bg-white text-slate-600 hover:text-rose-600 hover:bg-rose-50 border-rose-100'
            }`}
            title="Bảng trắng tương tác"
          >
            <Palette className="w-4 h-4" />
          </button>

          {/* Participants */}
          <button 
            className={`relative p-2 rounded-xl transition-all border ${
              activeSidebar === 'participants' 
                ? 'bg-purple-600 text-white border-purple-600 shadow-sm shadow-purple-600/20' 
                : 'bg-white text-slate-600 hover:text-purple-600 hover:bg-purple-50 border-slate-200'
            }`}
            onClick={() => setActiveSidebar(activeSidebar === 'participants' ? null : 'participants')}
            title="Danh sách người tham gia"
          >
            <Users className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 bg-purple-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
              {participants.length}
            </span>
          </button>

          {/* Chat */}
          <button 
            className={`relative p-2 rounded-xl transition-all border ${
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
            <MessageSquare className="w-4 h-4" />
            {unreadChatCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-purple-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-bounce shadow-xs">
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
          
          {/* Active Engine 1: Daily SFU Cloud (100% NAT/Firewall Traversal) */}
          {engineMode === 'daily' ? (
            <div className="h-full flex flex-col">
              {isWhiteboardOpen ? (
                <div className="h-full flex flex-col gap-3">
                  <div className="flex-1 min-h-0">
                    <Whiteboard 
                      onClose={() => setIsWhiteboardOpen(false)}
                      onDrawSignal={sendWhiteboardSignal}
                      remoteDrawData={remoteWhiteboardData}
                    />
                  </div>
                </div>
              ) : isDailyLoading ? (
                <div className="h-full flex flex-col items-center justify-center bg-slate-950 rounded-2xl text-white p-6 space-y-4">
                  <div className="w-12 h-12 rounded-full border-4 border-purple-500/20 border-t-purple-500 animate-spin" />
                  <p className="text-sm font-semibold text-slate-300">Đang khởi tạo phòng học Daily SFU Cloud...</p>
                </div>
              ) : dailyRoomUrl ? (
                <DailyClassroom
                  roomUrl={dailyRoomUrl}
                  userName={user?.fullName || 'Người tham gia'}
                  userRole={user?.role}
                  onLeave={handleLeave}
                  onParticipantCountChange={(count) => setDailyParticipantCount(count)}
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center bg-slate-900 rounded-2xl text-white p-6 text-center space-y-4">
                  <AlertTriangle className="w-10 h-10 text-amber-400" />
                  <h3 className="text-base font-bold">Chưa cấu hình URL phòng Daily</h3>
                  <p className="text-xs text-slate-400 max-w-md">
                    Không tìm thấy đường dẫn phòng Daily.co. Bạn có thể nhập Subdomain hoặc chuyển sang chế độ WebRTC Relay Dự phòng.
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setIsDailySettingsOpen(true)}
                      className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Nhập Daily Domain
                    </button>
                    <button
                      onClick={() => handleSwitchEngine('webrtc')}
                      className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Dùng WebRTC Relay
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : isWhiteboardOpen ? (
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
          ) : isScreenSharing && screenStream ? (
            /* Active Mode 2: Screen Sharing */
            <div className="h-full flex flex-col">
              <div className="flex-1 min-h-0 mb-3">
                <ScreenShare stream={screenStream} />
              </div>
              <div className="h-36 shrink-0">
                <VideoGrid count={totalVideos}>
                  <VideoPlayer 
                    stream={localStream} 
                    name={user!.fullName} 
                    isMuted={!isMicOn} 
                    isVideoOff={!isCamOn} 
                    isLocal 
                    isHandRaised={isHandRaised}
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
                        role={p?.role}
                        connectionState={peerConnectionStates[id]}
                        onReconnect={() => reconnectPeer(id)}
                      />
                    );
                  })}
                </VideoGrid>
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
          <div className="w-80 sm:w-88 border-l border-rose-100 bg-white flex flex-col z-30 shadow-xl">
            <ChatPanel 
              messages={messages} 
              onSendMessage={handleSendMessage} 
              onClose={() => setActiveSidebar(null)}
            />
          </div>
        )}

        {/* Sidebar: Participant List */}
        {activeSidebar === 'participants' && (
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

      {/* 3. Bottom Meeting Control Bar (Only for WebRTC Relay mode; Daily has its own embedded controls) */}
      {engineMode === 'webrtc' && (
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
      )}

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

      {/* 6. Saving Recording Overlay */}
      {isSavingRecording && (
        <div className="fixed inset-0 bg-white/90 backdrop-blur-md z-50 flex flex-col items-center justify-center p-6 text-slate-800 text-center">
          <div className="w-14 h-14 rounded-full border-4 border-purple-200 border-t-purple-600 animate-spin mb-4" />
          <h3 className="text-lg font-bold mb-2 text-slate-900">Đang lưu bản ghi cuộc họp...</h3>
          <p className="text-xs text-slate-500 max-w-sm">
            Hệ thống đang tải bản ghi video lên máy chủ để học viên và giáo viên có thể xem lại trong mục Bản ghi bài học.
          </p>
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

      {/* 9. Daily Domain Configuration Modal */}
      {isDailySettingsOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-purple-100 rounded-3xl w-full max-w-md p-6 text-slate-800 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-purple-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-purple-50 text-purple-600 rounded-xl border border-purple-100">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Cấu hình Daily.co SFU</h3>
                  <p className="text-xs text-slate-500">Kết nối âm thanh & hình ảnh đám mây</p>
                </div>
              </div>
              <button 
                onClick={() => setIsDailySettingsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Daily Subdomain hoặc Đường dẫn phòng (URL)
                </label>
                <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-500/20">
                  <input
                    type="text"
                    value={dailyCustomInput}
                    onChange={(e) => setDailyCustomInput(e.target.value)}
                    placeholder="ví dụ: dunglishclass hoặc dán link https://dunglishclass.daily.co/..."
                    className="flex-1 bg-transparent border-none text-slate-800 font-medium focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1.5">
                  Mặc định: <code className="text-purple-600 font-semibold bg-purple-50 px-1 py-0.5 rounded">dunglishclass</code>. Bạn có thể nhập Subdomain hoặc dán trực tiếp link phòng từ Daily Dashboard.
                </p>
              </div>

              <div className="p-3 bg-purple-50/70 border border-purple-100 rounded-xl text-purple-900 text-[11px] space-y-1">
                <p className="font-semibold flex items-center gap-1 text-purple-700">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Ưu điểm của công nghệ SFU Daily.co:
                </p>
                <p>• 100% không bị ngắt kết nối bởi Firewall / NAT 2 chiều.</p>
                <p>• Chất lượng hình ảnh tự động cân bằng theo băng thông (Simulcast).</p>
                <p>• Tích hợp sẵn chia sẻ màn hình, mic lọc ồn và bảng danh sách người tham gia.</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsDailySettingsOpen(false)}
                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-medium cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => handleSaveDailyDomain(dailyCustomInput)}
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-purple-600/20 cursor-pointer"
              >
                Lưu & Áp dụng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OnlineClassroom;
