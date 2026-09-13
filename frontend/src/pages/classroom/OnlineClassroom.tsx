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
  Palette, LayoutGrid, Maximize2, Shield, Info, X 
} from 'lucide-react';
import { attendanceApi } from '../../api/attendanceApi';
import { recordingApi } from '../../api/recordingApi';
import axiosInstance from '../../api/axiosConfig';

const OnlineClassroom = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'TEACHER';

  const {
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
    toggleScreenShare
  } = useWebRTC(roomId!, user!.id.toString(), user?.fullName, user?.role);

  const [activeSidebar, setActiveSidebar] = useState<'chat' | 'participants' | null>(null);
  const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [scheduleId, setScheduleId] = useState<number | null>(null);
  const [meetingTitle, setMeetingTitle] = useState<string>('Phòng học trực tuyến');
  const [classroomName, setClassroomName] = useState<string>('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'focus'>('grid');
  const [focusPeerId, setFocusPeerId] = useState<string | null>(null);
  const [unreadChatCount, setUnreadChatCount] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // 1. Duration Timer
  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds(prev => prev + 1);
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

    axiosInstance.get(`/schedules/room/${roomId}`)
      .then(res => {
        if (res.data) {
          if (res.data.id) setScheduleId(res.data.id);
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

  // 3. Chat History
  useEffect(() => {
    if (!roomId) return;

    axiosInstance.get(`/chat/${roomId}/history`)
      .then(res => {
        if (Array.isArray(res.data)) {
          const history = [...res.data].reverse().map((m: any) => ({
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
  const { sendMessage: sendChatMessage } = useWebSocket(`/topic/chat/${roomId}`, (chatMsg: any) => {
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

  const handleSendMessage = (content: string) => {
    sendChatMessage(`/app/chat/send/${roomId}`, { content });
  };

  const handleCopyLink = () => {
    const inviteUrl = window.location.href;
    navigator.clipboard.writeText(inviteUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  // 5. MediaRecorder Recording
  const handleToggleRecord = async () => {
    if (!isRecording) {
      try {
        const streamToRecord = screenStream || localStream;
        if (!streamToRecord) {
          alert('Không có luồng video để ghi hình!');
          return;
        }

        recordedChunksRef.current = [];
        const recorder = new MediaRecorder(streamToRecord, { mimeType: 'video/webm' });

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            recordedChunksRef.current.push(event.data);
          }
        };

        recorder.onstop = async () => {
          const recordedBlob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
          if (recordedBlob.size === 0) return;

          const fileName = `buoi-hoc-${roomId}-${Date.now()}.webm`;
          const file = new File([recordedBlob], fileName, { type: 'video/webm' });

          if (scheduleId) {
            try {
              await recordingApi.uploadRecording({
                scheduleId,
                file,
                title: `Bản ghi buổi học ${meetingTitle} - ${new Date().toLocaleDateString('vi-VN')}`,
                durationSeconds: elapsedSeconds
              });
              alert('Bản ghi buổi học đã được lưu thành công vào hệ thống!');
            } catch (err: any) {
              console.error('Failed to upload recording', err);
              const url = URL.createObjectURL(recordedBlob);
              const a = document.createElement('a');
              a.href = url;
              a.download = fileName;
              a.click();
            }
          } else {
            const url = URL.createObjectURL(recordedBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            a.click();
            alert('Bản ghi buổi học đã được tải về máy tính.');
          }
        };

        recorder.start(1000);
        mediaRecorderRef.current = recorder;
        setIsRecording(true);
      } catch (err: any) {
        console.error('Recording start error', err);
        alert('Không thể bắt đầu ghi hình: ' + err.message);
      }
    } else {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
    }
  };

  const handleLeave = () => {
    navigate('/meet');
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
    ...Object.keys(peers).map(peerId => {
      const details = peerDetails[peerId];
      return {
        id: peerId,
        name: details?.name || `Học viên (${peerId.substring(0, 4)})`,
        isTeacher: details?.role === 'TEACHER',
        isMicOn: details?.isMicOn ?? true,
        isCamOn: details?.isCamOn ?? true,
        isHandRaised: details?.isHandRaised ?? false
      };
    })
  ];

  const totalVideos = 1 + Object.keys(peers).length;

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col z-50 overflow-hidden font-sans">
      
      {/* 1. Modern Meet Header Bar */}
      <header className="h-14 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 flex items-center justify-between px-4 z-30 shrink-0 text-white">
        {/* Left: Branding & Status */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-rose-500/10 border border-rose-500/30 px-2.5 py-1 rounded-full">
            <Radio className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
            <span className="text-[11px] font-bold text-rose-400 uppercase tracking-wider">Trực tiếp</span>
          </div>

          <div className="hidden sm:block h-4 w-px bg-slate-800"></div>

          <div>
            <h1 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <span className="truncate max-w-[200px] md:max-w-[320px]">{classroomName ? `${classroomName} - ${meetingTitle}` : meetingTitle}</span>
              <span className="text-xs font-normal text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                Mã: {roomId}
              </span>
            </h1>
          </div>
        </div>

        {/* Center: Meeting Duration */}
        <div className="hidden md:flex items-center gap-2 bg-slate-800/80 px-3 py-1 rounded-full border border-slate-700/60 text-xs font-medium text-slate-300">
          <Clock className="w-3.5 h-3.5 text-sky-400" />
          <span>{formatDuration(elapsedSeconds)}</span>
        </div>

        {/* Right: Quick Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Copy Invite Link */}
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600/20 hover:bg-primary-600/30 text-primary-300 border border-primary-500/30 rounded-lg text-xs font-medium transition-all"
            title="Sao chép link mời tham gia"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Link className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copiedLink ? 'Đã chép link!' : 'Chép link mời'}</span>
          </button>

          {/* Whiteboard Toggle */}
          <button
            onClick={() => setIsWhiteboardOpen(!isWhiteboardOpen)}
            className={`p-2 rounded-lg transition-colors ${isWhiteboardOpen ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'}`}
            title="Bảng trắng tương tác"
          >
            <Palette className="w-4 h-4" />
          </button>

          {/* Participants */}
          <button 
            className={`relative p-2 rounded-lg transition-colors ${activeSidebar === 'participants' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'}`}
            onClick={() => setActiveSidebar(activeSidebar === 'participants' ? null : 'participants')}
            title="Danh sách người tham gia"
          >
            <Users className="w-4 h-4" />
            <span className="absolute -top-1 -right-1 bg-sky-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
              {participants.length}
            </span>
          </button>

          {/* Chat */}
          <button 
            className={`relative p-2 rounded-lg transition-colors ${activeSidebar === 'chat' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'}`}
            onClick={() => {
              setActiveSidebar(activeSidebar === 'chat' ? null : 'chat');
              setUnreadChatCount(0);
            }}
            title="Trò chuyện trong phòng"
          >
            <MessageSquare className="w-4 h-4" />
            {unreadChatCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-bounce">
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
          
          {/* Active Mode 1: Interactive Whiteboard */}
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
                {Object.entries(peers).map(([id, stream]) => {
                  const p = peerDetails[id];
                  return (
                    <div key={id} className="w-48 h-full shrink-0">
                      <VideoPlayer 
                        stream={stream} 
                        name={p?.name || `Thành viên ${id.substring(0, 4)}`}
                        isHandRaised={p?.isHandRaised}
                        role={p?.role}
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
                  {Object.entries(peers).map(([id, stream]) => {
                    const p = peerDetails[id];
                    return (
                      <VideoPlayer 
                        key={id} 
                        stream={stream} 
                        name={p?.name || `Thành viên ${id.substring(0, 4)}`} 
                        isHandRaised={p?.isHandRaised}
                        role={p?.role}
                      />
                    );
                  })}
                </VideoGrid>
              </div>
            </div>
          ) : (
            /* Active Mode 3: Standard Video Grid */
            <div className="flex-1 min-h-0">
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
                {Object.entries(peers).map(([id, stream]) => {
                  const p = peerDetails[id];
                  return (
                    <VideoPlayer 
                      key={id} 
                      stream={stream} 
                      name={p?.name || `Thành viên ${id.substring(0, 4)}`} 
                      isHandRaised={p?.isHandRaised}
                      role={p?.role}
                    />
                  );
                })}
              </VideoGrid>
            </div>
          )}
        </div>

        {/* Sidebar: Chat */}
        {activeSidebar === 'chat' && (
          <div className="w-80 border-l border-slate-800 bg-slate-900 flex flex-col z-30 shadow-2xl">
            <ChatPanel messages={messages} onSendMessage={handleSendMessage} />
          </div>
        )}

        {/* Sidebar: Participant List */}
        {activeSidebar === 'participants' && (
          <ParticipantList 
            participants={participants} 
            isCurrentUserTeacher={isTeacher}
            onLowerAllHands={lowerAllHands}
            onCopyInviteLink={handleCopyLink}
            copied={copiedLink}
          />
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
        onLeave={handleLeave}
      />

      {/* 4. Room Info Modal */}
      {isInfoModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-primary-400" />
                <h3 className="font-semibold text-lg">Chi tiết phòng Meet</h3>
              </div>
              <button 
                onClick={() => setIsInfoModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-sm">
              <div>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Tên phòng / Bài học</p>
                <p className="font-semibold text-slate-100">{meetingTitle}</p>
                {classroomName && <p className="text-xs text-slate-400">Lớp học: {classroomName}</p>}
              </div>

              <div>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Mã phòng Meet</p>
                <div className="flex items-center gap-2 bg-slate-800 px-3 py-2 rounded-lg font-mono text-primary-300 font-semibold">
                  <span className="flex-1 truncate">{roomId}</span>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Đường dẫn tham gia (Link)</p>
                <div className="flex items-center gap-2 bg-slate-800 px-3 py-2 rounded-lg text-xs text-slate-300 font-mono">
                  <span className="flex-1 truncate">{window.location.href}</span>
                  <button
                    onClick={handleCopyLink}
                    className="p-1.5 text-primary-400 hover:text-white rounded bg-primary-600/20 hover:bg-primary-600/40 shrink-0"
                    title="Sao chép liên kết"
                  >
                    {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Link className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
                <span>Số người tham gia: <strong className="text-white">{participants.length}</strong></span>
                <span>Thời gian: <strong className="text-white">{formatDuration(elapsedSeconds)}</strong></span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsInfoModalOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-sm font-medium transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OnlineClassroom;
