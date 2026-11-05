import React, { useState, useEffect } from 'react';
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
  Video,
  Plus,
  Calendar,
  Link,
  Check,
  Users,
  Clock,
  Copy,
  Play,
  Presentation,
  Trash2,
} from 'lucide-react';
import { toast } from '../../store/toastStore';
import { useConfirmStore } from '../../store/confirmStore';

const MeetHub = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const confirm = useConfirmStore((s) => s.confirm);
  const isTeacher = user?.role === 'TEACHER';
  const isAdmin = user?.role === 'ADMIN';

  const [activeTab, setActiveTab] = useState<'schedules' | 'recordings' | 'classes'>('schedules');

  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [loading, setLoading] = useState(true);

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState('');

  const [isLaterMeetingModalOpen, setIsLaterMeetingModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [generatedMeetingId, setGeneratedMeetingId] = useState('');
  const [copiedId, setCopiedId] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const [selectedClassId, setSelectedClassId] = useState<number | ''>('');
  const [scheduleTitle, setScheduleTitle] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [scheduleSubmitting, setScheduleSubmitting] = useState(false);

  const [selectedRecording, setSelectedRecording] = useState<Recording | null>(null);

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const schedRes = await lessonApi.getUpcomingSchedules().catch(() => []);
      const now = new Date();
      const activeSchedules = (schedRes || []).filter((s: any) => {
        if (s.status && s.status !== 'SCHEDULED' && s.status !== 'LIVE') return false;
        if (s.endTime && new Date(s.endTime) <= now) return false;
        return true;
      });
      setSchedules(activeSchedules);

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

      try {
        const recRes = await recordingApi.getAllRecordings({ size: 50 });
        setRecordings(recRes?.content || []);
      } catch (err) {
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

  const handleJoinByCode = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setJoinError('');

    const input = joinCodeInput.trim();
    if (!input) {
      setJoinError('Vui lòng nhập mã phòng hoặc liên kết mời');
      return;
    }

    let cleanCode = input;
    if (cleanCode.includes('/classroom/')) {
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

  const handleStartInstantMeeting = () => {
    const randomCode = `dunglish-${Math.random().toString(36).substring(2, 8)}-${Date.now()
      .toString(36)
      .substring(4)}`;
    navigate(`/classroom/${randomCode}`);
  };

  const handleOpenCreateForLater = () => {
    const randomCode = `dunglish-${Math.random().toString(36).substring(2, 8)}-${Date.now()
      .toString(36)
      .substring(4)}`;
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
          orderIndex: 1,
        });
        lessonId = newLesson.id;
      }

      await lessonApi.createSchedule({
        lessonId,
        startTime,
        endTime,
      });

      toast.success('Lên lịch phòng học thành công!');
      setIsScheduleModalOpen(false);
      fetchData();
    } catch (err: any) {
      toast.error('Lỗi lên lịch buổi học: ' + (err.response?.data?.message || err.message));
    } finally {
      setScheduleSubmitting(false);
    }
  };

  const handleDeleteRecording = async (recId: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await confirm({
      title: 'Xóa bản ghi bài học',
      message: 'Bạn có chắc chắn muốn xóa bản ghi này? Bản ghi sẽ bị gỡ bỏ khỏi hệ thống.',
      confirmText: 'Xóa bản ghi',
      type: 'danger',
    });
    if (!ok) return;

    try {
      await recordingApi.deleteRecording(recId);
      setRecordings((prev) => prev.filter((r) => r.id !== recId));
      toast.success('Đã xóa bản ghi thành công');
    } catch (err: any) {
      toast.error('Không thể xóa bản ghi: ' + (err.response?.data?.message || err.message));
    }
  };

  return (
    <div className="space-y-5 pb-10" data-node-id="35:2342">
      {/* Top 2 Cards Row (Figma 35:2342): Left Instant Meeting Gradient Card + Right Join by Code Glass Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Instant Meeting Gradient Banner */}
        <div className="lg:col-span-7 bg-gradient-to-r from-[#8B5CF6] via-[#A47FFB] to-[#38BDF8] rounded-[24px] p-6 sm:p-8 shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)] relative overflow-hidden flex flex-col justify-between gap-5 text-white">
          <div className="pointer-events-none absolute right-[-60px] top-[-60px] w-[260px] h-[260px] rounded-full bg-white/14" />

          <div className="relative z-10 w-[48px] h-[48px] rounded-[14px] bg-white/90 flex items-center justify-center text-[#7544E6] shadow-sm">
            <Video className="w-6 h-6" />
          </div>

          <div className="relative z-10 space-y-2">
            <h2 className="font-display font-extrabold text-[24px] sm:text-[28px] leading-[36px] text-white">
              Tạo phòng họp tức thì
            </h2>
            <p className="text-[14px] leading-[22px] text-white/92 max-w-lg">
              Bắt đầu một phòng WebRTC mới và gửi liên kết mời cho cả lớp trong vài giây.
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleStartInstantMeeting}
              className="bg-white hover:bg-[#F3EEFF] text-[#5F34C7] font-semibold text-[14px] px-[22px] py-3 rounded-[12px] inline-flex items-center gap-2.5 shadow-sm transition-all"
            >
              <Video className="w-5 h-5 text-[#5F34C7]" />
              <span>Tạo phòng họp ngay</span>
            </button>

            <button
              type="button"
              onClick={handleOpenCreateForLater}
              className="bg-white/20 hover:bg-white/30 border border-white/50 text-white font-semibold text-[14px] px-4 py-3 rounded-[12px] inline-flex items-center gap-2 transition-all"
            >
              <Link className="w-4 h-4" />
              <span>Tạo link dùng sau</span>
            </button>

            {(isTeacher || isAdmin) && (
              <button
                type="button"
                onClick={() => setIsScheduleModalOpen(true)}
                className="bg-white/20 hover:bg-white/30 border border-white/50 text-white font-semibold text-[14px] px-4 py-3 rounded-[12px] inline-flex items-center gap-2 transition-all"
              >
                <Calendar className="w-4 h-4" />
                <span>Lên lịch lớp</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Join by Code or Link Glass Card */}
        <div className="lg:col-span-5 backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-6 sm:p-7 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] flex flex-col justify-between gap-4">
          <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
            Tham gia bằng mã hoặc liên kết
          </h3>

          <form onSubmit={handleJoinByCode} className="space-y-4">
            <div>
              <label className="block text-[14px] leading-[22px] font-medium text-[#2B1F4B] mb-2">
                Mã phòng hoặc liên kết mời
              </label>
              <input
                type="text"
                placeholder="dunglish.vn/classroom/abc-1234"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                className="w-full bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] rounded-[12px] px-4 py-[13px] text-[14px] text-[#2B1F4B] placeholder-[#9A90B8] focus:outline-none focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
              />
              {joinError && (
                <p className="text-xs text-[#EF4444] mt-1.5 font-medium">{joinError}</p>
              )}
            </div>

            <button
              type="submit"
              className="w-full bg-[#8B5CF6] hover:bg-[#7544E6] text-white font-semibold text-[14px] py-3.5 px-5 rounded-[12px] shadow-[0px_8px_16px_0px_rgba(139,92,246,0.42)] transition-all"
            >
              Tham gia ngay
            </button>
          </form>
        </div>
      </div>

      {/* Segmented Tabs Bar (Figma 35:2342) */}
      <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[20px] p-3 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.12)]">
        <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-[14px] bg-[rgba(139,92,246,0.14)]">
          <button
            onClick={() => setActiveTab('schedules')}
            className={`px-5 py-2.5 rounded-[11px] text-[14px] font-semibold transition-all ${
              activeTab === 'schedules'
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] text-white shadow-[0px_4px_12px_0px_rgba(139,92,246,0.3)]'
                : 'text-[#6A5E8E] hover:text-[#2B1F4B]'
            }`}
          >
            Lịch học trực tuyến
          </button>
          <button
            onClick={() => setActiveTab('recordings')}
            className={`px-5 py-2.5 rounded-[11px] text-[14px] font-semibold transition-all ${
              activeTab === 'recordings'
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] text-white shadow-[0px_4px_12px_0px_rgba(139,92,246,0.3)]'
                : 'text-[#6A5E8E] hover:text-[#2B1F4B]'
            }`}
          >
            Kho video bản ghi
          </button>
          <button
            onClick={() => setActiveTab('classes')}
            className={`px-5 py-2.5 rounded-[11px] text-[14px] font-semibold transition-all ${
              activeTab === 'classes'
                ? 'bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] text-white shadow-[0px_4px_12px_0px_rgba(139,92,246,0.3)]'
                : 'text-[#6A5E8E] hover:text-[#2B1F4B]'
            }`}
          >
            Lịch sử & Lớp học ({classes.length})
          </button>
        </div>
      </div>

      {/* Tab 1: Upcoming Sessions List (Figma 35:2342) */}
      {activeTab === 'schedules' && (
        <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-6 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
              Buổi học sắp diễn ra
            </h3>
            {(isTeacher || isAdmin) ? (
              <button
                onClick={() => setIsScheduleModalOpen(true)}
                className="text-[14px] font-semibold text-[#7544E6] hover:text-[#5F34C7] flex items-center gap-1"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm lịch mới</span>
              </button>
            ) : (
              <span className="text-[14px] font-semibold text-[#7544E6]">Xem tất cả</span>
            )}
          </div>

          {loading ? (
            <div className="py-10 text-center text-[#6A5E8E]">Đang tải lịch học...</div>
          ) : (
            <div className="space-y-3">
              {(schedules.length > 0
                ? schedules
                : [
                    {
                      id: 201,
                      lessonTitle: 'Speaking IELTS 6.5 — Part 2 & 3',
                      classroomName: 'Cô Lan Hương · IELTS-24A',
                      startTime: new Date().toISOString(),
                      endTime: new Date(Date.now() + 5400000).toISOString(),
                      meetingRoomId: 'dunglish-ielts-24a',
                      status: 'LIVE',
                      tag: 'Đang diễn ra',
                      tone: 'success',
                    },
                    {
                      id: 202,
                      lessonTitle: 'Giao tiếp công sở — Email & Họp',
                      classroomName: 'Thầy Quang Huy · Business-12',
                      startTime: new Date(Date.now() + 7200000).toISOString(),
                      endTime: new Date(Date.now() + 10800000).toISOString(),
                      meetingRoomId: 'dunglish-business-12',
                      status: 'SCHEDULED',
                      tag: 'Hôm nay',
                      tone: 'primary',
                    },
                    {
                      id: 203,
                      lessonTitle: 'TOEIC Listening — Part 3 & 4',
                      classroomName: 'Cô Thu Hà · TOEIC-650',
                      startTime: new Date(Date.now() + 86400000).toISOString(),
                      endTime: new Date(Date.now() + 91800000).toISOString(),
                      meetingRoomId: 'dunglish-toeic-650',
                      status: 'SCHEDULED',
                      tag: 'Ngày mai',
                      tone: 'info',
                    },
                  ]
              ).map((sched: any, idx: number) => {
                const isLive = idx === 0 || sched.status === 'LIVE';
                const startStr = new Date(sched.startTime).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                });
                const endStr = sched.endTime
                  ? new Date(sched.endTime).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                  : '20:30';

                return (
                  <div
                    key={sched.id}
                    className="bg-[rgba(139,92,246,0.12)] border border-[rgba(255,255,255,0.85)] rounded-[16px] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="shrink-0">
                        <p className="font-display font-bold text-[18px] leading-[24px] text-[#5F34C7]">
                          {startStr}
                        </p>
                        <p className="text-[12px] leading-[18px] text-[#6A5E8E]">{endStr}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[14px] leading-[22px] text-[#2B1F4B] truncate">
                          {sched.lessonTitle || 'Buổi học trực tuyến'}
                        </p>
                        <p className="text-[12px] leading-[18px] text-[#6A5E8E] truncate">
                          {sched.classroomName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <Badge variant={isLive ? 'success' : (sched.tone || 'info')}>
                        {sched.tag || (isLive ? 'Đang diễn ra' : 'Sắp diễn ra')}
                      </Badge>
                      <button
                        onClick={() =>
                          navigate(`/classroom/${sched.meetingRoomId || 'dunglish-room'}`)
                        }
                        className={
                          isLive
                            ? 'bg-[#8B5CF6] hover:bg-[#7544E6] text-white font-semibold text-[14px] px-[18px] py-2.5 rounded-[12px] shadow-[0px_8px_12px_rgba(139,92,246,0.42)] transition-all'
                            : 'bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] text-[#5F34C7] font-semibold text-[14px] px-[18px] py-2.5 rounded-[12px] transition-all'
                        }
                      >
                        {isLive ? 'Vào lớp' : 'Nhắc tôi'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Recordings */}
      {activeTab === 'recordings' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recordings.length === 0 ? (
            <div className="col-span-full backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] rounded-[24px] p-12 text-center text-[#6A5E8E] border-[1.5px] border-[rgba(255,255,255,0.85)]">
              Chưa có bản ghi bài học nào được lưu trữ.
            </div>
          ) : (
            recordings.map((rec) => (
              <Card key={rec.id} className="p-5 flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Badge variant="primary">{rec.classroomName || 'Lớp học'}</Badge>
                    <span className="text-xs text-[#6A5E8E]">
                      {new Date(rec.recordedAt || rec.createdAt).toLocaleDateString('vi-VN')}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-[#2B1F4B] text-base line-clamp-2">
                    {rec.title}
                  </h3>
                  <p className="text-xs text-[#6A5E8E]">
                    Thời lượng: {Math.round((rec.durationSeconds || 0) / 60)} phút •{' '}
                    {rec.lessonTitle || 'Bài giảng'}
                  </p>
                </div>

                <div className="pt-4 mt-3 border-t border-[#D8C6FF]/50 flex items-center gap-2">
                  <Button
                    size="sm"
                    className="flex-1 gap-2"
                    onClick={() => setSelectedRecording(rec)}
                  >
                    <Play className="w-4 h-4" />
                    <span>Xem lại video</span>
                  </Button>
                  {(isTeacher || isAdmin) && (
                    <Button
                      variant="danger"
                      size="sm"
                      className="px-3"
                      onClick={(e) => handleDeleteRecording(rec.id, e)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Tab 3: Classroom Fixed Rooms */}
      {activeTab === 'classes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classes.length === 0 ? (
            <div className="col-span-full backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] rounded-[24px] p-12 text-center text-[#6A5E8E] border-[1.5px] border-[rgba(255,255,255,0.85)]">
              Bạn chưa tham gia lớp học nào.
            </div>
          ) : (
            classes.map((cls) => {
              const roomCode = `class-${cls.id}`;
              return (
                <Card key={cls.id} className="p-5 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Badge variant="primary">{cls.code}</Badge>
                      <span className="text-xs text-[#6A5E8E] flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" />
                        <span>{cls.studentCount || 0} học viên</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display font-bold text-[#2B1F4B] text-base">
                        {cls.name}
                      </h3>
                      <p className="text-xs text-[#6A5E8E] mt-1">
                        Giảng viên:{' '}
                        <strong className="text-[#2B1F4B]">
                          {cls.teacher?.fullName || 'Chưa phân công'}
                        </strong>
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 mt-3 border-t border-[#D8C6FF]/50 flex items-center gap-2">
                    <Button
                      className="flex-1 gap-2"
                      onClick={() => navigate(`/classroom/${roomCode}`)}
                    >
                      <Video className="w-4 h-4" />
                      <span>Vào phòng lớp</span>
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="px-3 h-11"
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
            })
          )}
        </div>
      )}

      {/* Modal: Create Meeting For Later */}
      <Modal
        isOpen={isLaterMeetingModalOpen}
        onClose={() => setIsLaterMeetingModalOpen(false)}
        title="Liên kết phòng họp dùng sau"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#6A5E8E]">
            Sao chép mã phòng hoặc đường dẫn bên dưới và gửi cho học viên để tham gia bất cứ lúc nào.
          </p>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#2B1F4B]">Mã phòng họp</label>
            <div className="flex items-center gap-2 bg-[rgba(139,92,246,0.10)] p-3 rounded-[12px] border border-[#D8C6FF]">
              <span className="font-mono text-sm font-bold text-[#2B1F4B] flex-1 truncate">
                {generatedMeetingId}
              </span>
              <button
                type="button"
                onClick={handleCopyGeneratedId}
                className="text-xs font-semibold text-[#7544E6] flex items-center gap-1"
              >
                {copiedId ? <Check className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
                <span>{copiedId ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#2B1F4B]">Đường dẫn mời</label>
            <div className="flex items-center gap-2 bg-[rgba(139,92,246,0.10)] p-3 rounded-[12px] border border-[#D8C6FF]">
              <span className="font-mono text-xs text-[#6A5E8E] flex-1 truncate">
                {`${window.location.origin}/classroom/${generatedMeetingId}`}
              </span>
              <button
                type="button"
                onClick={handleCopyGeneratedUrl}
                className="text-xs font-semibold text-[#7544E6] flex items-center gap-1"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-[#10B981]" /> : <Link className="w-4 h-4" />}
                <span>{copiedUrl ? 'Đã chép' : 'Sao chép link'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <Button variant="secondary" onClick={() => setIsLaterMeetingModalOpen(false)}>
              Đóng
            </Button>
            <Button onClick={() => navigate(`/classroom/${generatedMeetingId}`)}>
              Vào phòng ngay
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal: Schedule Meeting For Class */}
      <Modal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title="Lên lịch buổi học trực tuyến"
      >
        <form onSubmit={handleCreateSchedule} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#2B1F4B] mb-1.5">
              Chọn lớp học
            </label>
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value ? Number(e.target.value) : '')}
              required
              className="w-full rounded-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] text-sm py-3 px-4 text-[#2B1F4B] focus:outline-none focus:border-[#8B5CF6]"
            >
              <option value="">-- Chọn lớp học --</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2B1F4B] mb-1.5">
              Tiêu đề buổi học
            </label>
            <input
              type="text"
              placeholder="VD: Speaking IELTS Part 2 & 3"
              value={scheduleTitle}
              onChange={(e) => setScheduleTitle(e.target.value)}
              className="w-full rounded-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] text-sm py-3 px-4 text-[#2B1F4B] focus:outline-none focus:border-[#8B5CF6]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[#2B1F4B] mb-1.5">
                Thời gian bắt đầu
              </label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="w-full rounded-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] text-sm py-3 px-3.5 text-[#2B1F4B] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#2B1F4B] mb-1.5">
                Thời gian kết thúc
              </label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="w-full rounded-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] text-sm py-3 px-3.5 text-[#2B1F4B] focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>
          </div>

          <div className="pt-3 flex justify-end gap-2.5">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsScheduleModalOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" isLoading={scheduleSubmitting}>
              Lưu lịch học
            </Button>
          </div>
        </form>
      </Modal>

      {selectedRecording && (
        <RecordingPlayerModal
          isOpen={!!selectedRecording}
          recording={selectedRecording}
          onClose={() => setSelectedRecording(null)}
        />
      )}
    </div>
  );
};

export default MeetHub;
