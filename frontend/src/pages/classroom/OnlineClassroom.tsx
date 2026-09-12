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
import { MessageSquare, Users } from 'lucide-react';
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
    isMicOn,
    isCamOn,
    isScreenSharing,
    toggleMic,
    toggleCam,
    toggleScreenShare
  } = useWebRTC(roomId!, user!.id.toString());

  const [activeSidebar, setActiveSidebar] = useState<'chat' | 'participants' | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [scheduleId, setScheduleId] = useState<number | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  // 1. Attendance & Schedule info
  useEffect(() => {
    if (!roomId) return;

    // Try to resolve schedule by room ID
    axiosInstance.get(`/schedules/room/${roomId}`)
      .then(res => {
        if (res.data?.id) {
          setScheduleId(res.data.id);
        }
      })
      .catch(() => {
        // If roomId is already a number
        const numericId = parseInt(roomId);
        if (!isNaN(numericId)) {
          setScheduleId(numericId);
        }
      });

    // Record attendance join
    attendanceApi.joinRoom({ roomId }).catch(console.error);

    return () => {
      // Record attendance leave
      attendanceApi.leaveRoom({ roomId }).catch(console.error);
    };
  }, [roomId]);

  // 2. Chat history & WebSocket subscription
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
  });

  const handleSendMessage = (content: string) => {
    sendChatMessage(`/app/chat/send/${roomId}`, { content });
  };

  // 3. MediaRecorder for Teacher Recording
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
                title: `Bản ghi buổi học ngày ${new Date().toLocaleDateString('vi-VN')}`,
                durationSeconds: 1800
              });
              alert('Bản ghi buổi học đã được lưu thành công vào hệ thống!');
            } catch (err: any) {
              console.error('Failed to upload recording', err);
              // Fallback download to local
              const url = URL.createObjectURL(recordedBlob);
              const a = document.createElement('a');
              a.href = url;
              a.download = fileName;
              a.click();
            }
          } else {
            // Download locally
            const url = URL.createObjectURL(recordedBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = fileName;
            a.click();
            alert('Bản ghi buổi học đã được tải về máy của bạn.');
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
    navigate(-1);
  };

  // Mock participants list based on connected peers
  const participants = [
    { id: user!.id.toString(), name: user!.fullName, isTeacher, isMicOn, isCamOn },
    ...Object.keys(peers).map(peerId => ({
      id: peerId,
      name: `Học sinh (${peerId.substring(0, 4)})`,
      isTeacher: false,
      isMicOn: true,
      isCamOn: true
    }))
  ];

  const totalVideos = 1 + Object.keys(peers).length;

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col z-50">
      <div className="flex-1 flex overflow-hidden">
        
        {/* Main Video Area */}
        <div className="flex-1 flex flex-col relative p-4">
          
          <div className="absolute top-6 right-6 z-10 flex gap-2">
            <button 
              className={`p-2 rounded-lg transition-colors ${activeSidebar === 'participants' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
              onClick={() => setActiveSidebar(activeSidebar === 'participants' ? null : 'participants')}
              title="Danh sách người tham gia"
            >
              <Users className="w-5 h-5" />
            </button>
            <button 
              className={`p-2 rounded-lg transition-colors ${activeSidebar === 'chat' ? 'bg-primary-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
              onClick={() => setActiveSidebar(activeSidebar === 'chat' ? null : 'chat')}
              title="Trò chuyện"
            >
              <MessageSquare className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 min-h-0">
            {isScreenSharing && screenStream ? (
              <div className="h-full flex flex-col">
                <div className="flex-1 min-h-0 mb-4">
                  <ScreenShare stream={screenStream} />
                </div>
                <div className="h-40 shrink-0">
                  <VideoGrid count={totalVideos}>
                    <VideoPlayer stream={localStream} name={user!.fullName} isMuted={!isMicOn} isVideoOff={!isCamOn} isLocal />
                    {Object.entries(peers).map(([id, stream]) => (
                      <VideoPlayer key={id} stream={stream} name={`Thành viên ${id.substring(0, 4)}`} />
                    ))}
                  </VideoGrid>
                </div>
              </div>
            ) : (
              <VideoGrid count={totalVideos}>
                <VideoPlayer stream={localStream} name={user!.fullName} isMuted={!isMicOn} isVideoOff={!isCamOn} isLocal />
                {Object.entries(peers).map(([id, stream]) => (
                  <VideoPlayer key={id} stream={stream} name={`Thành viên ${id.substring(0, 4)}`} />
                ))}
              </VideoGrid>
            )}
          </div>
        </div>

        {/* Sidebar */}
        {activeSidebar === 'chat' && (
          <ChatPanel messages={messages} onSendMessage={handleSendMessage} />
        )}
        {activeSidebar === 'participants' && (
          <ParticipantList participants={participants} />
        )}
      </div>

      <ControlBar
        isMicOn={isMicOn}
        isCamOn={isCamOn}
        isScreenSharing={isScreenSharing}
        isRecording={isRecording}
        isTeacher={isTeacher}
        onToggleMic={toggleMic}
        onToggleCam={toggleCam}
        onToggleScreenShare={toggleScreenShare}
        onToggleRecord={handleToggleRecord}
        onLeave={handleLeave}
      />
    </div>
  );
};

export default OnlineClassroom;
