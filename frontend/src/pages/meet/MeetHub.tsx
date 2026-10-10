import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { lessonApi } from '../../api/lessonApi';
import { classApi } from '../../api/classApi';
import { recordingApi } from '../../api/recordingApi';
import { Schedule, Classroom, Recording } from '../../types';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { RecordingPlayerModal } from '../../components/recording/RecordingPlayerModal';
import { 
  Video, Plus, Keyboard, Calendar, Link, Check, 
  Users, Clock, Radio, Copy, ExternalLink, Mic, 
  MicOff, VideoOff, Play, Presentation, Sparkles, 
  ArrowRight, Shield, Zap, Trash2
} from 'lucide-react';
import { toast } from '../../store/toastStore';
import { useConfirmStore } from '../../store/confirmStore';

const MeetHub = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const confirm = useConfirmStore((s) => s.confirm);
  const isTeacher = user?.role === 'TEACHER';
  const isAdmin = user?.role === 'ADMIN';

  // Tabs
  const [activeTab, setActiveTab] = useState<'schedules' | 'classes' | 'recordings'>('schedules');

  // Data
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);

  // Join Room by Code / URL Input
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');

  // New Meeting Modals
  const [isInstantMeetingModalOpen, setIsInstantMeetingModalOpen] = useState(false);
  const [isLaterMeetingModalOpen, setIsLaterMeetingModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [generatedMeetingId, setGeneratedMeetingId] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Schedule Modal Form
  const [selectedClassId, setSelectedClassId] = useState<number | ''>('');
  const [scheduleTitle, setScheduleTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [scheduleSubmitting, setScheduleSubmitting] = useState(false);

  // Recordings Video Modal
  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null);

  // Device Test Preview
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const [previewStream, setPreviewStream] = useState<MediaStream | null>(null);
  const [previewMicOn, setPreviewMicOn] = useState(true);
  const [previewCamOn, setPreviewCamOn] = useState(true);

  // Fetch initial data
  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // 1. Schedules - only keep active and unexpired meetings
      const schedRes = await lessonApi.getUpcomingSchedules().catch(() => []);
      const now = new Date();
      const activeSchedules = (schedRes || []).filter((s: any) => {
        if (s.status && s.status !== 'SCHEDULED') return false;
        if (s.endTime && new Date(s.endTime) <= now) return false;
        return true;
      });
      setSchedules(activeSchedules);

      // 2. Classes
      let classList: Classroom[] = [];
      if (isAdmin) {
        const res = await classApi.getClasses({ size: 50 }).catch(() => ({ content: [] }));
        classList = res.content || [];
      } else if (isTeacher) {
        classList = await classApi.getMyClasses().catch(() => []);
      } else {
        classList = await classApi.getStudentClasses().catch(() => []);
      }
      setClasses(classList);

      // 3. Recordings - Load all meet and classroom recordings
      try {
        const recRes = await recordingApi.getAllRecordings({ size: 50 });
        if (recRes && recRes.content) {
          setRecordings(recRes.content);
        } else {
          setRecordings([]);
        }
      } catch (err) {
        console.warn('Could not load all recordings, falling back to class recordings', err);
        const recList: Recording[] = [];
        for (const c of classList.slice(0, 5)) {
          const r = await recordingApi.getRecordingsByClass(c.id, { size: 10 }).catch(() => null);
          if (r?.content) recList.push(...r.content);
        }
        setRecordings(recList);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Device Camera Preview
  useEffect(() => {
    let stream: MediaStream | null = null;
    navigator.mediaDevices?.getUserMedia({ video: true, audio: true })
      .then(s => {
        stream = s;
        setPreviewStream(s);
        if (videoPreviewRef.current) {
          videoPreviewRef.current.srcObject = s;
        }
      })
      .catch(err => {
        console.warn('Preview media access not available', err);
        setPreviewCamOn(false);
        setPreviewMicOn(false);
      });

    return () => {
      stream?.getTracks().forEach(t => t.stop());
    };
  }, []);

  const togglePreviewCam = () => {
    if (previewStream) {
      const next = !previewCamOn;
      previewStream.getVideoTracks().forEach(t => t.enabled = next);
      setPreviewCamOn(next);
    }
  };

  const togglePreviewMic = () => {
    if (previewStream) {
      const next = !previewMicOn;
      previewStream.getAudioTracks().forEach(t => t.enabled = next);
      setPreviewMicOn(next);
    }
  };

  // Join by Code or URL
  const handleJoinByCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setJoinError('');

    const input = joinCodeInput.trim();
    if (!input) {
      setJoinError('Vui lòng nhập mã phòng hoặc đường dẫn cuộc họp');
      return;
    }

    let cleanCode = input;
    if (cleanCode.includes('.daily.co/')) {
      const parts = cleanCode.split('.daily.co/');
      const domainPart = cleanCode.split('.daily.co/')[0].replace(/^https?:\/\//, '').trim();
      if (domainPart) {
        localStorage.setItem('dunglish_daily_domain', domainPart);
      }
      cleanCode = parts[parts.length - 1];
    } else if (cleanCode.includes('/classroom/')) {
      const parts = cleanCode.split('/classroom/');
      cleanCode = parts[parts.length - 1];
    }
    if (cleanCode.includes('?')) {
      cleanCode = cleanCode.split('?')[0];
    }
    cleanCode = cleanCode.replace(/[^a-zA-Z0-9-_]/g, '');

    if (!cleanCode) {
      setJoinError('Mã phòng họp không hợp lệ');
      return;
    }

    navigate(`/classroom/${cleanCode}`);
  };

  // Create Instant Meeting
  const handleStartInstantMeeting = () => {
    const randomCode = `dunglish-${Math.random().toString(36).substring(2, 8)}-${Date.now().toString(36).substring(4)}`;
    navigate(`/classroom/${randomCode}`);
  };

  // Create Meeting For Later
  const handleOpenCreateForLater = () => {
    const randomCode = `dunglish-${Math.random().toString(36).substring(2, 8)}-${Date.now().toString(36).substring(4)}`;
    setGeneratedMeetingId(randomCode);
    setIsLaterMeetingModalOpen(true);
  };

  const handleCopyGeneratedId = () => {
    navigator.clipboard.writeText(generatedMeetingId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2500);
  };

  const handleCopyGeneratedUrl = () => {
    const fullUrl = `${window.location.origin}/classroom/${generatedMeetingId}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  // Schedule Meeting for a Classroom
  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !startTime || !endTime) {
      toast.warning('Vui lòng điền đầy đủ thông tin buổi học');
      return;
    }

    setScheduleSubmitting(true);
    try {
      const lessonsRes = await lessonApi.getLessons(Number(selectedClassId), { size: 1 });
      let lessonId: number;
      if (lessonsRes.content && lessonsRes.content.length > 0) {
        lessonId = lessonsRes.content[0].id;
      } else {
        const newLesson = await lessonApi.createLesson(Number(selectedClassId), {
          title: scheduleTitle || 'Buổi học trực tuyến',
          orderIndex: 1
        });
        lessonId = newLesson.id;
      }

      await lessonApi.createSchedule({
        lessonId,
        startTime,
        endTime
      });

      toast.success('Lên lịch phòng Meet thành công!');
      setIsScheduleModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error(err);
      toast.error('Lỗi lên lịch buổi học: ' + (err.response?.data?.message || err.message));
    } finally {
      setScheduleSubmitting(false);
    }
  };

  // Delete a recording
  const handleDeleteRecording = async (recId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await confirm({
      title: 'Xóa bản ghi bài học',
      message: 'Bạn có chắc chắn muốn xóa bản ghi này? Bản ghi sẽ bị gỡ bỏ khỏi hệ thống.',
      confirmText: 'Xóa bản ghi',
      type: 'danger'
    });
    if (!ok) return;

    try {
      await recordingApi.deleteRecording(recId);
      setRecordings((prev) => prev.filter((r) => r.id !== recId));
      toast.success('Đã xóa bản ghi thành công');
    } catch (err: any) {
      console.error(err);
      toast.error('Không thể xóa bản ghi: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      
      {/* 1. Hero Section - DUNGlish Signature Brand Purple/Indigo Gradient Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 rounded-3xl p-6 sm:p-8 lg:p-10 text-white shadow-xl shadow-purple-600/15 relative overflow-hidden">
        {/* Soft glowing ambient orbs (contained, no negative-margin scroll clipping) */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl pointer-events-none transform translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-1/4 w-60 h-60 bg-indigo-400/20 rounded-full blur-2xl pointer-events-none transform -translate-x-1/2 translate-y-1/2" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Column: Heading & Actions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-white text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-purple-200" />
              <span>DUNGlish Meet 2.0</span>
            </div>

            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                Phòng Học Trực Tuyến <br />
                <span className="text-purple-100 font-bold">
                  Âm Thanh & Hình Ảnh Chuẩn HD
                </span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-purple-100/90 max-w-xl leading-relaxed">
                Tham gia hoặc tạo lớp học trực tiếp với WebRTC độ trễ siêu thấp, chia sẻ màn hình, bảng trắng tương tác, giơ tay phát biểu và lưu trữ bản ghi bài giảng.
              </p>
            </div>

            {/* Main Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleStartInstantMeeting}
                className="h-12 px-6 rounded-2xl bg-white text-purple-700 hover:bg-purple-50 font-semibold shadow-lg shadow-purple-900/20 flex items-center gap-2.5 transition-all transform hover:-translate-y-0.5 cursor-pointer"
              >
                <Video className="w-5 h-5 text-purple-600" />
                <span>Bắt đầu họp ngay</span>
              </button>

              <button
                type="button"
                onClick={handleOpenCreateForLater}
                className="h-12 px-5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-medium backdrop-blur-md flex items-center gap-2 transition-all cursor-pointer"
              >
                <Link className="w-4 h-4 text-purple-200" />
                <span>Tạo link dùng sau</span>
              </button>

              {(isTeacher || isAdmin) && (
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(true)}
                  className="h-12 px-5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-medium backdrop-blur-md flex items-center gap-2 transition-all cursor-pointer"
                >
                  <Calendar className="w-4 h-4 text-purple-200" />
                  <span>Lên lịch lớp</span>
                </button>
              )}
            </div>

            {/* Quick Join Input */}
            <form onSubmit={handleJoinByCode} className="pt-2 max-w-lg">
              <div className="flex items-center gap-2 bg-white/15 backdrop-blur-md border border-white/30 rounded-2xl p-1.5 focus-within:border-white focus-within:ring-2 focus-within:ring-white/30 transition-all">
                <div className="pl-3 text-purple-200">
                  <Keyboard className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  placeholder="Nhập mã phòng hoặc dán link Meet..."
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  className="w-full bg-transparent border-none text-white placeholder-purple-200/70 text-sm focus:outline-none focus:ring-0 px-2"
                />
                <button
                  type="submit"
                  disabled={!joinCodeInput.trim()}
                  className="h-10 px-5 rounded-xl bg-white text-purple-700 hover:bg-purple-50 font-semibold text-sm transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm cursor-pointer"
                >
                  Tham gia
                </button>
              </div>
              {joinError && (
                <p className="text-xs text-rose-200 mt-1.5 pl-2 font-medium">{joinError}</p>
              )}
            </form>
          </div>

          {/* Right Column: Device Camera & Mic Preview Box */}
          <div className="lg:col-span-5">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-4 shadow-xl">
              <div className="flex items-center justify-between mb-3 text-xs text-purple-100 font-medium">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-300 animate-ping"></span>
                  Xem trước thiết bị
                </span>
                <span className="truncate max-w-[140px]">{user?.fullName}</span>
              </div>

              {/* Video Preview Box */}
              <div className="relative aspect-video rounded-xl bg-slate-950/70 border border-white/10 overflow-hidden flex items-center justify-center">
                {previewCamOn && previewStream ? (
                  <video
                    ref={videoPreviewRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-purple-200">
                    <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center font-bold text-xl text-white">
                      {user?.fullName?.substring(0, 2).toUpperCase()}
                    </div>
                    <span className="text-xs">Camera đang tắt</span>
                  </div>
                )}

                {/* Status Indicator */}
                <div className="absolute bottom-2.5 left-2.5 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-lg text-white text-[11px] flex items-center gap-1.5">
                  <span className="truncate max-w-[120px]">{user?.fullName}</span>
                  {!previewMicOn && <MicOff className="w-3 h-3 text-rose-400" />}
                </div>
              </div>

              {/* Quick Preview Controls */}
              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={togglePreviewMic}
                  className={`p-2.5 rounded-full transition-all cursor-pointer ${previewMicOn ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-rose-600 text-white shadow-md'}`}
                  title={previewMicOn ? 'Tắt micro xem trước' : 'Bật micro xem trước'}
                >
                  {previewMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={togglePreviewCam}
                  className={`p-2.5 rounded-full transition-all cursor-pointer ${previewCamOn ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-rose-600 text-white shadow-md'}`}
                  title={previewCamOn ? 'Tắt camera xem trước' : 'Bật camera xem trước'}
                >
                  {previewCamOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* 2. Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-purple-100 overflow-x-auto scrollbar-hide whitespace-nowrap pb-px">
        <button
          onClick={() => setActiveTab('schedules')}
          className={`pb-3.5 px-4 text-sm font-semibold border-b-2 transition-all shrink-0 flex items-center gap-2 cursor-pointer ${activeTab === 'schedules' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Calendar className="w-4 h-4" />
          <span>Lịch học trực tuyến</span>
          {schedules.length > 0 && (
            <span className="bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full font-bold">
              {schedules.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('classes')}
          className={`pb-3.5 px-4 text-sm font-semibold border-b-2 transition-all shrink-0 flex items-center gap-2 cursor-pointer ${activeTab === 'classes' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Presentation className="w-4 h-4" />
          <span>Phòng Meet theo lớp ({classes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('recordings')}
          className={`pb-3.5 px-4 text-sm font-semibold border-b-2 transition-all shrink-0 flex items-center gap-2 cursor-pointer ${activeTab === 'recordings' ? 'border-purple-600 text-purple-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Play className="w-4 h-4" />
          <span>Bản ghi bài học</span>
          {recordings.length > 0 && (
            <span className="bg-purple-100 text-purple-700 text-xs px-2 py-0.5 rounded-full font-bold">
              {recordings.length}
            </span>
          )}
        </button>
      </div>

      {/* 3. Tab Contents */}

      {/* Tab 1: Scheduled Meetings */}
      {activeTab === 'schedules' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-purple-600" />
              <span>Các buổi học trực tuyến sắp tới</span>
            </h2>
            {(isTeacher || isAdmin) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsScheduleModalOpen(true)}
                className="gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm lịch học mới</span>
              </Button>
            )}
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-500">Đang tải lịch học...</div>
          ) : schedules.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
              <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 mx-auto mb-4">
                <Calendar className="w-7 h-7" />
              </div>
              <h3 className="text-base font-semibold text-slate-800 mb-1">Chưa có lịch học nào sắp diễn ra</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-4">
                Các buổi học có lịch trực tuyến sẽ xuất hiện ở đây. Bạn cũng có thể bắt đầu cuộc họp tức thì bất cứ lúc nào!
              </p>
              <Button
                onClick={handleStartInstantMeeting}
                className="gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-sm"
              >
                <Video className="w-4 h-4" />
                <span>Bắt đầu cuộc họp tức thì</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {schedules.map((sched) => {
                const isLive = sched.status === 'LIVE';
                const startTimeFormatted = new Date(sched.startTime).toLocaleString('vi-VN', {
                  dateStyle: 'short',
                  timeStyle: 'short'
                });
                const endTimeFormatted = new Date(sched.endTime).toLocaleTimeString('vi-VN', {
                  timeStyle: 'short'
                });

                return (
                  <Card key={sched.id} className="p-5 flex flex-col justify-between hover:shadow-lg transition-all border-slate-200">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <Badge variant={isLive ? 'danger' : 'default'} className="flex items-center gap-1">
                          {isLive ? (
                            <>
                              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping"></span>
                              <span>Đang diễn ra</span>
                            </>
                          ) : (
                            <span>Đã lên lịch</span>
                          )}
                        </Badge>
                        <span className="text-xs font-mono text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                          {sched.meetingRoomId ? `Mã: ${sched.meetingRoomId.substring(0, 8)}...` : ''}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-900 text-base line-clamp-1">
                          {sched.lessonTitle || 'Buổi học trực tuyến'}
                        </h3>
                        <p className="text-xs text-purple-600 font-medium mt-0.5">
                          Lớp: {sched.classroomName}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl">
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{startTimeFormatted} - {endTimeFormatted}</span>
                      </div>
                    </div>

                    <div className="pt-4 mt-2 border-t border-slate-100 flex items-center gap-2">
                      <Button
                        className={`flex-1 rounded-xl font-semibold gap-2 ${isLive ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse' : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-sm'}`}
                        onClick={() => navigate(`/classroom/${sched.meetingRoomId}`)}
                      >
                        <Video className="w-4 h-4" />
                        <span>{isLive ? 'Vào phòng ngay' : 'Vào phòng Meet'}</span>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        className="px-3 rounded-xl text-slate-600 hover:text-slate-900"
                        title="Sao chép link mời"
                        onClick={() => {
                          const url = `${window.location.origin}/classroom/${sched.meetingRoomId}`;
                          navigator.clipboard.writeText(url);
                          toast.success('Đã sao chép liên kết phòng Meet!');
                        }}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Classroom Dedicated Quick Meet Rooms */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Presentation className="w-5 h-5 text-purple-600" />
              <span>Phòng Meet cố định cho từng lớp học</span>
            </h2>
          </div>

          {classes.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
              Bạn chưa tham gia lớp học nào.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {classes.map((cls) => {
                const roomCode = `class-${cls.id}`;
                return (
                  <Card key={cls.id} className="p-5 flex flex-col justify-between hover:shadow-lg transition-all border-slate-200">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-200">
                          {cls.code}
                        </span>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          <span>{cls.studentCount || 0} học viên</span>
                        </span>
                      </div>

                      <div>
                        <h3 className="font-bold text-slate-900 text-base">{cls.name}</h3>
                        {cls.description && (
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1">{cls.description}</p>
                        )}
                        <p className="text-xs text-slate-400 mt-2">
                          Giáo viên: <strong className="text-slate-600">{cls.teacher?.fullName || 'Chưa phân công'}</strong>
                        </p>
                      </div>

                      <div className="bg-purple-50/50 p-2.5 rounded-xl text-xs font-mono text-slate-600 flex items-center justify-between border border-purple-100">
                        <span>Mã phòng: <strong>{roomCode}</strong></span>
                        <span className="text-[10px] text-purple-700 bg-purple-100 px-1.5 py-0.5 rounded font-bold">24/7</span>
                      </div>
                    </div>

                    <div className="pt-4 mt-2 border-t border-slate-100 flex items-center gap-2">
                      <Button
                        className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold gap-2 shadow-sm"
                        onClick={() => navigate(`/classroom/${roomCode}`)}
                      >
                        <Video className="w-4 h-4" />
                        <span>Vào phòng lớp</span>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        className="px-3 rounded-xl text-slate-600 hover:text-slate-900 border-slate-200 hover:bg-slate-50"
                        title="Sao chép link mời học viên"
                        onClick={() => {
                          const url = `${window.location.origin}/classroom/${roomCode}`;
                          navigator.clipboard.writeText(url);
                          toast.success(`Đã sao chép link phòng lớp ${cls.name}!`);
                        }}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Recordings */}
      {activeTab === 'recordings' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Play className="w-5 h-5 text-purple-600" />
              <span>Bản ghi bài học đã hoàn thành</span>
            </h2>
          </div>

          {recordings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-500">
              Chưa có bản ghi bài học nào được lưu trữ.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {recordings.map((rec) => (
                <Card key={rec.id} className="p-5 flex flex-col justify-between hover:shadow-lg transition-all border-slate-200">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700">
                        {rec.classroomName || 'Lớp học'}
                      </span>
                      <span className="text-xs text-slate-400">
                        {new Date(rec.recordedAt || rec.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-sm line-clamp-2">{rec.title}</h3>
                    <p className="text-xs text-slate-500">
                      Thời lượng: {Math.round((rec.durationSeconds || 0) / 60)} phút • {rec.lessonTitle || 'Bài giảng'}
                    </p>
                  </div>

                  <div className="pt-4 mt-2 border-t border-slate-100 flex items-center gap-2">
                    <Button
                      size="sm"
                      className="flex-1 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white gap-2 shadow-sm"
                      onClick={() => setSelectedRecording(rec)}
                    >
                      <Play className="w-4 h-4" />
                      <span>Xem lại video</span>
                    </Button>

                    {(isTeacher || isAdmin) && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="px-2.5 rounded-xl text-rose-500 hover:text-rose-700 border-rose-200 hover:bg-rose-50"
                        title="Xóa bản ghi này"
                        onClick={(e) => handleDeleteRecording(rec.id, e)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: Create Meeting For Later */}
      <Modal
        isOpen={isLaterMeetingModalOpen}
        onClose={() => setIsLaterMeetingModalOpen(false)}
        title="Thông tin cuộc họp để dùng sau"
      >
        <div className="space-y-4 py-2">
          <p className="text-sm text-slate-600">
            Dưới đây là thông tin phòng Meet được tạo cho bạn. Hãy sao chép liên kết này và gửi cho học sinh hoặc đồng nghiệp để họ tham gia.
          </p>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Mã phòng họp</label>
            <div className="flex items-center gap-2 bg-slate-100 p-2.5 rounded-xl border border-slate-200">
              <span className="font-mono text-sm font-bold text-slate-800 flex-1 truncate">{generatedMeetingId}</span>
              <button
                type="button"
                onClick={handleCopyGeneratedId}
                className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedId ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                <span>{copiedId ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">Đường link cuộc họp</label>
            <div className="flex items-center gap-2 bg-slate-100 p-2.5 rounded-xl border border-slate-200">
              <span className="font-mono text-xs text-slate-600 flex-1 truncate">
                {`${window.location.origin}/classroom/${generatedMeetingId}`}
              </span>
              <button
                type="button"
                onClick={handleCopyGeneratedUrl}
                className="p-1.5 text-purple-600 hover:bg-purple-50 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-emerald-600" /> : <Link className="w-4 h-4" />}
                <span>{copiedUrl ? 'Đã chép' : 'Sao chép link'}</span>
              </button>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => setIsLaterMeetingModalOpen(false)}
            >
              Đóng
            </Button>
            <Button
              onClick={() => navigate(`/classroom/${generatedMeetingId}`)}
              className="gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-sm"
            >
              <Video className="w-4 h-4" />
              <span>Vào phòng ngay</span>
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: Schedule Meeting For Class */}
      <Modal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title="Lên lịch buổi học Meet cho lớp"
      >
        <form onSubmit={handleCreateSchedule} className="space-y-4 py-2">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Chọn lớp học <span className="text-rose-500">*</span>
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value ? Number(e.target.value) : '')}
              required
              className="w-full rounded-xl border-slate-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 text-sm py-2.5 px-3"
            >
              <option value="">-- Chọn lớp học --</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Chủ đề buổi học
            </label>
            <input
              type="text"
              placeholder="VD: Lesson 1 - Introduction to English Tenses"
              value={scheduleTitle}
              onChange={(e) => setScheduleTitle(e.target.value)}
              className="w-full rounded-xl border-slate-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 text-sm py-2.5 px-3"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Thời gian bắt đầu <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full rounded-xl border-slate-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 text-sm py-2 px-3"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Thời gian kết thúc <span className="text-rose-500">*</span>
              </label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full rounded-xl border-slate-300 shadow-sm focus:border-purple-500 focus:ring-purple-500 text-sm py-2 px-3"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsScheduleModalOpen(false)}
            >
              Hủy
            </Button>
            <Button
              type="submit"
              disabled={scheduleSubmitting}
              className="gap-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-sm"
            >
              <Calendar className="w-4 h-4" />
              <span>{scheduleSubmitting ? 'Đang lên lịch...' : 'Tạo lịch buổi học'}</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Video Player for Recordings */}
      <RecordingPlayerModal
        isOpen={!!selectedRecording}
        recording={selectedRecording}
        onClose={() => setSelectedRecording(null)}
        onDeleted={(deletedId) => {
          setRecordings((prev) => prev.filter((r) => r.id !== deletedId));
          setSelectedRecording(null);
        }}
        onUploaded={() => {
          fetchData();
        }}
      />

    </div>
  );
};

export default MeetHub;
