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
import { 
  Video, Plus, Keyboard, Calendar, Link, Check, 
  Users, Clock, Radio, Copy, ExternalLink, Mic, 
  MicOff, VideoOff, Play, Presentation, Sparkles, 
  ArrowRight, Shield, Zap
} from 'lucide-react';
import { toast } from '../../store/toastStore';

const MeetHub = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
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
    if (cleanCode.includes('/classroom/')) {
      const parts = cleanCode.split('/classroom/');
      cleanCode = parts[parts.length - 1];
    } else if (cleanCode.includes('?')) {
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

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      
      {/* 1. Hero Section (Google Meet / Zoom Style) */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-10 border border-slate-800 shadow-2xl">
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-96 h-96 bg-primary-600/20 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-1/3 -mb-20 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Column: Heading & Actions */}
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary-500/20 border border-primary-500/30 text-primary-300 text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-primary-400" />
              <span>DUNGlish Meet 2.0</span>
            </div>

            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                Phòng Học Trực Tuyến <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-400 via-sky-300 to-teal-300">
                  Âm Thanh & Hình Ảnh Chuẩn HD
                </span>
              </h1>
              <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
                Tham gia hoặc tạo lớp học trực tiếp với WebRTC độ trễ siêu thấp, chia sẻ màn hình, bảng trắng tương tác, giơ tay phát biểu và lưu trữ bản ghi bài giảng.
              </p>
            </div>

            {/* Main Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button
                onClick={handleStartInstantMeeting}
                className="h-12 px-6 rounded-2xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 text-white font-semibold shadow-lg shadow-primary-600/30 flex items-center gap-2.5 transition-all"
              >
                <Video className="w-5 h-5" />
                <span>Bắt đầu họp ngay</span>
              </Button>

              <Button
                variant="outline"
                onClick={handleOpenCreateForLater}
                className="h-12 px-5 rounded-2xl border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-medium flex items-center gap-2 transition-all"
              >
                <Link className="w-4 h-4 text-primary-400" />
                <span>Tạo link dùng sau</span>
              </Button>

              {(isTeacher || isAdmin) && (
                <Button
                  variant="outline"
                  onClick={() => setIsScheduleModalOpen(true)}
                  className="h-12 px-5 rounded-2xl border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-medium flex items-center gap-2 transition-all"
                >
                  <Calendar className="w-4 h-4 text-teal-400" />
                  <span>Lên lịch lớp</span>
                </Button>
              )}
            </div>

            {/* Quick Join Input */}
            <form onSubmit={handleJoinByCode} className="pt-2 max-w-lg">
              <div className="flex items-center gap-2 bg-slate-800/90 border border-slate-700 rounded-2xl p-1.5 focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/20 transition-all">
                <div className="pl-3 text-slate-400">
                  <Keyboard className="w-5 h-5" />
                </div>
                <input
                  type="text"
                  placeholder="Nhập mã phòng hoặc dán link Meet..."
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  className="w-full bg-transparent border-none text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-0 px-2"
                />
                <Button
                  type="submit"
                  disabled={!joinCodeInput.trim()}
                  className="h-10 px-5 rounded-xl bg-slate-700 hover:bg-primary-600 text-white text-sm font-semibold transition-colors shrink-0 disabled:opacity-50"
                >
                  Tham gia
                </Button>
              </div>
              {joinError && (
                <p className="text-xs text-rose-400 mt-1.5 pl-2">{joinError}</p>
              )}
            </form>
          </div>

          {/* Right Column: Device Camera & Mic Preview Box */}
          <div className="lg:col-span-5">
            <div className="bg-slate-950/80 backdrop-blur-md rounded-2xl border border-slate-800 p-4 shadow-xl">
              <div className="flex items-center justify-between mb-3 text-xs text-slate-400 font-medium">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
                  Xem trước thiết bị
                </span>
                <span>{user?.fullName}</span>
              </div>

              {/* Video Preview Box */}
              <div className="relative aspect-video rounded-xl bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center">
                {previewCamOn && previewStream ? (
                  <video
                    ref={videoPreviewRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover scale-x-[-1]"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-slate-400">
                    <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center font-bold text-xl text-white">
                      {user?.fullName?.substring(0, 2).toUpperCase()}
                    </div>
                    <span className="text-xs">Camera đang tắt</span>
                  </div>
                )}

                {/* Status Indicator */}
                <div className="absolute bottom-2.5 left-2.5 bg-black/60 backdrop-blur-sm px-2.5 py-1 rounded-lg text-white text-[11px] flex items-center gap-1.5">
                  <span>{user?.fullName}</span>
                  {!previewMicOn && <MicOff className="w-3 h-3 text-rose-400" />}
                </div>
              </div>

              {/* Quick Preview Controls */}
              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  onClick={togglePreviewMic}
                  className={`p-2.5 rounded-full transition-colors ${previewMicOn ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-rose-600 text-white'}`}
                  title={previewMicOn ? 'Tắt micro xem trước' : 'Bật micro xem trước'}
                >
                  {previewMicOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
                </button>
                <button
                  onClick={togglePreviewCam}
                  className={`p-2.5 rounded-full transition-colors ${previewCamOn ? 'bg-slate-800 hover:bg-slate-700 text-white' : 'bg-rose-600 text-white'}`}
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
      <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto scrollbar-hide whitespace-nowrap pb-px">
        <button
          onClick={() => setActiveTab('schedules')}
          className={`pb-3.5 px-4 text-sm font-semibold border-b-2 transition-all shrink-0 flex items-center gap-2 ${activeTab === 'schedules' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Calendar className="w-4 h-4" />
          <span>Lịch học trực tuyến</span>
          {schedules.length > 0 && (
            <span className="bg-primary-100 text-primary-700 text-xs px-2 py-0.5 rounded-full font-bold">
              {schedules.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('classes')}
          className={`pb-3.5 px-4 text-sm font-semibold border-b-2 transition-all shrink-0 flex items-center gap-2 ${activeTab === 'classes' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Presentation className="w-4 h-4" />
          <span>Phòng Meet theo lớp ({classes.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('recordings')}
          className={`pb-3.5 px-4 text-sm font-semibold border-b-2 transition-all shrink-0 flex items-center gap-2 ${activeTab === 'recordings' ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
        >
          <Play className="w-4 h-4" />
          <span>Bản ghi bài học</span>
        </button>
      </div>

      {/* 3. Tab Contents */}

      {/* Tab 1: Scheduled Meetings */}
      {activeTab === 'schedules' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-600" />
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
              <Button onClick={handleStartInstantMeeting} className="gap-2">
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
                        <p className="text-xs text-primary-600 font-medium mt-0.5">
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
                        className={`flex-1 rounded-xl font-semibold gap-2 ${isLive ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse' : ''}`}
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
              <Presentation className="w-5 h-5 text-teal-600" />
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
                        <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                          {cls.code}
                        </span>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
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

                      <div className="bg-slate-50 p-2.5 rounded-xl text-xs font-mono text-slate-600 flex items-center justify-between">
                        <span>Mã phòng: <strong>{roomCode}</strong></span>
                        <span className="text-[10px] text-teal-600 bg-teal-100 px-1.5 py-0.5 rounded font-bold">24/7</span>
                      </div>
                    </div>

                    <div className="pt-4 mt-2 border-t border-slate-100 flex items-center gap-2">
                      <Button
                        className="flex-1 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold gap-2"
                        onClick={() => navigate(`/classroom/${roomCode}`)}
                      >
                        <Video className="w-4 h-4" />
                        <span>Vào phòng lớp</span>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        className="px-3 rounded-xl text-slate-600 hover:text-slate-900"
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
              <Play className="w-5 h-5 text-indigo-600" />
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
                      <Badge variant="default" className="text-xs">
                        {rec.classroomName || 'Lớp học'}
                      </Badge>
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
                      className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white gap-2"
                      onClick={() => setSelectedRecording(rec)}
                    >
                      <Play className="w-4 h-4" />
                      <span>Xem lại video</span>
                    </Button>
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
                onClick={handleCopyGeneratedId}
                className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg text-xs font-medium flex items-center gap-1"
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
                onClick={handleCopyGeneratedUrl}
                className="p-1.5 text-primary-600 hover:bg-primary-50 rounded-lg text-xs font-medium flex items-center gap-1"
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
              className="gap-2"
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
              className="w-full rounded-xl border-slate-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm py-2.5 px-3"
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
              className="w-full rounded-xl border-slate-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm py-2.5 px-3"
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
                className="w-full rounded-xl border-slate-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm py-2 px-3"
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
                className="w-full rounded-xl border-slate-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm py-2 px-3"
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
              className="gap-2"
            >
              <Calendar className="w-4 h-4" />
              <span>{scheduleSubmitting ? 'Đang lên lịch...' : 'Tạo lịch buổi học'}</span>
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: Video Player for Recordings */}
      {selectedRecording && (
        <Modal
          isOpen={true}
          onClose={() => setSelectedRecording(null)}
          title={selectedRecording.title}
          size="lg"
        >
          <div className="space-y-4">
            <div className="aspect-video bg-black rounded-xl overflow-hidden shadow-inner flex items-center justify-center">
              <video
                controls
                autoPlay
                preload="metadata"
                playsInline
                className="w-full h-full"
                src={recordingApi.getRecordingStreamUrl(selectedRecording.id)}
              >
                Trình duyệt không hỗ trợ phát video.
              </video>
            </div>
            <div className="text-xs text-slate-500 flex items-center justify-between pt-1">
              <span>Lớp: {selectedRecording.classroomName || 'Phòng Meet'} • Ngày ghi: {new Date(selectedRecording.recordedAt || selectedRecording.createdAt).toLocaleString('vi-VN')}</span>
              <a
                href={recordingApi.getRecordingStreamUrl(selectedRecording.id)}
                download={`recording-${selectedRecording.id}.webm`}
                target="_blank"
                rel="noreferrer"
                className="text-primary-600 hover:text-primary-700 font-semibold underline shrink-0"
              >
                Tải video xuống
              </a>
            </div>
          </div>
        </Modal>
      )}

    </div>
  );
};

export default MeetHub;
