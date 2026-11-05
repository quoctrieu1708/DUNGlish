import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  FileText,
  TrendingUp,
  Clock,
  Video,
  Flame,
  Play,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { statisticsApi, StudentStats } from '../../api/statisticsApi';
import { lessonApi } from '../../api/lessonApi';
import { examApi } from '../../api/examApi';
import { classApi } from '../../api/classApi';
import { recordingApi } from '../../api/recordingApi';
import { Schedule, Submission, Classroom, Recording } from '../../types';
import { StatCardSkeleton } from '../../components/ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';

const KpiCard = ({
  icon: Icon,
  delta,
  value,
  label,
  onClick,
}: {
  icon: any;
  delta: string;
  value: string | number;
  label: string;
  onClick?: () => void;
}) => (
  <div
    onClick={onClick}
    className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_24px_0px_rgba(139,92,246,0.16)] flex flex-col gap-3.5 cursor-pointer hover:-translate-y-0.5 transition-all"
  >
    <div className="flex items-center justify-between">
      <div className="w-[44px] h-[44px] rounded-[12px] bg-[rgba(139,92,246,0.14)] flex items-center justify-center text-[#7544E6]">
        <Icon className="w-6 h-6" />
      </div>
      <span className="text-[12px] leading-[18px] font-medium text-[#10B981]">
        {delta}
      </span>
    </div>
    <p className="font-display font-extrabold text-[32px] leading-[40px] text-[#2B1F4B]">
      {value}
    </p>
    <p className="text-[14px] leading-[22px] text-[#6A5E8E]">{label}</p>
  </div>
);

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [upcomingSchedules, setUpcomingSchedules] = useState<Schedule[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<Submission[]>([]);
  const [myClasses, setMyClasses] = useState<Classroom[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsData, schedData, subsData, classesData, recsData] = await Promise.all([
        statisticsApi.getStudentStats().catch(() => null),
        lessonApi.getUpcomingSchedules().catch(() => []),
        examApi.getMySubmissions({ size: 5 }).catch(() => ({ content: [] })),
        classApi.getStudentClasses().catch(() => []),
        recordingApi.getAllRecordings({ size: 4 }).catch(() => ({ content: [] })),
      ]);
      setStats(statsData);
      setUpcomingSchedules(schedData || []);
      setRecentSubmissions(subsData.content || []);
      setMyClasses(classesData || []);
      setRecordings(recsData?.content || []);
    } catch (err) {
      console.error('Failed to load student dashboard data', err);
    } finally {
      setIsLoading(false);
    }
  };

  const nextSchedule = upcomingSchedules[0];

  return (
    <div className="space-y-5" data-node-id="8:2">
      {/* Hero Banner (Figma 8:113) */}
      <div className="bg-gradient-to-r from-[#8B5CF6] via-[#A47FFB] to-[#38BDF8] rounded-[24px] px-6 sm:px-8 py-7 shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)] relative overflow-hidden flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-white">
        {/* Decorative Translucent Orbs */}
        <div className="pointer-events-none absolute left-[620px] -top-[90px] w-[260px] h-[260px] rounded-full bg-white/14" />
        <div className="pointer-events-none absolute left-[760px] top-[40px] w-[180px] h-[180px] rounded-full bg-white/12" />
        <div className="pointer-events-none absolute left-[420px] top-[80px] w-[120px] h-[120px] rounded-full bg-white/10" />

        <div className="relative z-10 flex flex-col items-start gap-3 flex-1 min-w-0">
          <div className="bg-[rgba(255,255,255,0.24)] border border-[rgba(255,255,255,0.6)] rounded-full px-3.5 py-1.5 inline-flex items-center gap-2">
            <Flame className="w-5 h-5 text-white" />
            <span className="text-[14px] leading-[20px] font-semibold text-white">
              Chuỗi 15 ngày học liên tiếp
            </span>
          </div>

          <h1 className="font-display font-extrabold text-[26px] sm:text-[32px] leading-[40px] text-white">
            Chào buổi sáng, {user?.fullName || user?.username || 'Minh Anh'}!
          </h1>
          <p className="text-[14px] leading-[22px] text-white/92">
            Hôm nay bạn có {upcomingSchedules.length || 2} buổi học trực tuyến và{' '}
            {recentSubmissions.length || 1} bài kiểm tra sắp đến hạn.
          </p>

          <button
            onClick={() =>
              nextSchedule?.meetingRoomId
                ? navigate(`/classroom/${nextSchedule.meetingRoomId}`)
                : navigate('/meet')
            }
            className="mt-1 bg-white hover:bg-[#F3EEFF] text-[#5F34C7] font-semibold text-[14px] leading-[20px] px-[22px] py-[13px] rounded-[12px] inline-flex items-center gap-2.5 shadow-sm transition-all"
          >
            <Video className="w-5 h-5 text-[#5F34C7]" />
            <span>Vào phòng học trực tuyến ngay</span>
          </button>
        </div>

        {/* Next Class Glass Box (Figma 8:131) */}
        <div className="relative z-10 backdrop-blur-[10px] bg-[rgba(255,255,255,0.22)] border border-[rgba(255,255,255,0.6)] rounded-[20px] px-5 py-[18px] flex flex-col gap-1.5 shrink-0 text-white min-w-[260px]">
          <p className="text-[12px] leading-[18px] text-white/90">Buổi học tiếp theo</p>
          <p className="font-display font-bold text-[18px] leading-[26px]">
            {nextSchedule
              ? `${new Date(nextSchedule.startTime).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })} · ${nextSchedule.lessonTitle}`
              : '19:00 · Speaking IELTS 6.5'}
          </p>
          <p className="text-[14px] leading-[22px] text-white/90">
            {nextSchedule
              ? `Lớp ${nextSchedule.classroomName}`
              : 'Cô Lan Hương · Lớp IELTS-24A'}
          </p>
        </div>
      </div>

      {/* 4 KPI Cards Row (Figma 8:135) */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={BookOpen}
            delta="+1"
            value={stats?.enrolledClassesCount ?? (myClasses.length || 4)}
            label="Lớp đang tham gia"
            onClick={() => navigate('/student/classes')}
          />
          <KpiCard
            icon={FileText}
            delta="+3"
            value={stats?.examsTakenCount ?? 12}
            label="Bài kiểm tra đã hoàn thành"
            onClick={() => navigate('/student/exams')}
          />
          <KpiCard
            icon={TrendingUp}
            delta="+0.4"
            value={stats?.averageScore ? stats.averageScore.toFixed(1) : '8.6'}
            label="Điểm trung bình"
            onClick={() => navigate('/student/progress')}
          />
          <KpiCard
            icon={Clock}
            delta="+5h"
            value={`${Math.max(12, (stats?.completedLessonsCount || 6) * 2.5)}h`}
            label="Giờ học trực tuyến"
            onClick={() => navigate('/student/recordings')}
          />
        </div>
      )}

      {/* Content Row (Figma 8:216): Left col (Schedules + Courses) + Right col (Upcoming Exams + New Video Lectures) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {/* Today's Live Schedules Card (Figma 8:218) */}
          <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
                Lịch học trực tuyến hôm nay
              </h3>
              <button
                onClick={() => navigate('/meet')}
                className="text-[14px] font-semibold text-[#7544E6] hover:text-[#5F34C7]"
              >
                Xem tất cả
              </button>
            </div>

            <div className="space-y-3">
              {(upcomingSchedules.length > 0
                ? upcomingSchedules.slice(0, 3)
                : [
                    {
                      id: 101,
                      lessonTitle: 'Speaking IELTS 6.5 — Part 2 & 3',
                      classroomName: 'Cô Lan Hương · Lớp IELTS-24A',
                      startTime: new Date().toISOString(),
                      endTime: new Date(Date.now() + 5400000).toISOString(),
                      meetingRoomId: 'dunglish-ielts-24a',
                      status: 'LIVE' as const,
                    },
                    {
                      id: 102,
                      lessonTitle: 'Giao tiếp công sở — Email & Họp',
                      classroomName: 'Thầy Quang Huy · Lớp Business-12',
                      startTime: new Date(Date.now() + 7200000).toISOString(),
                      endTime: new Date(Date.now() + 10800000).toISOString(),
                      meetingRoomId: 'dunglish-business-12',
                      status: 'SCHEDULED' as const,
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
                          {sched.lessonTitle}
                        </p>
                        <p className="text-[12px] leading-[18px] text-[#6A5E8E] truncate">
                          {sched.classroomName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <Badge variant={isLive ? 'success' : 'info'}>
                        {isLive ? 'Đang diễn ra' : 'Sắp diễn ra'}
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
          </div>

          {/* Courses In Progress Card (Figma 8:248) */}
          <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
                Khóa học đang theo
              </h3>
              <button
                onClick={() => navigate('/student/classes')}
                className="text-[14px] font-semibold text-[#7544E6] hover:text-[#5F34C7]"
              >
                Lớp của tôi
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {(myClasses.length > 0
                ? myClasses.slice(0, 2).map((c, idx) => ({
                    id: c.id,
                    code: c.code || c.name,
                    subtitle: `${c.teacher?.fullName || 'Giảng viên'} · ${c.studentCount || 20} buổi`,
                    progress: idx === 0 ? 68 : 42,
                  }))
                : [
                    {
                      id: 1,
                      code: 'IELTS-24A',
                      subtitle: 'Cô Lan Hương · 24 buổi',
                      progress: 68,
                    },
                    {
                      id: 2,
                      code: 'Business-12',
                      subtitle: 'Thầy Quang Huy · 16 buổi',
                      progress: 42,
                    },
                  ]
              ).map((course) => (
                <div
                  key={course.id}
                  onClick={() => navigate('/student/classes')}
                  className="bg-[rgba(139,92,246,0.12)] border border-[rgba(255,255,255,0.85)] rounded-[16px] p-4 space-y-2.5 cursor-pointer hover:bg-[rgba(139,92,246,0.18)] transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[14px] text-[#2B1F4B]">
                      {course.code}
                    </span>
                    <span className="font-bold text-[14px] text-[#7544E6]">
                      {course.progress}%
                    </span>
                  </div>
                  <p className="text-[12px] text-[#6A5E8E]">{course.subtitle}</p>
                  <div className="w-full h-2 rounded-full bg-white/80 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8]"
                      style={{ width: `${course.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Upcoming Exams + New Video Lectures (Figma 8:271) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Upcoming Exams Card */}
          <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
                Bài kiểm tra sắp tới
              </h3>
              <button
                onClick={() => navigate('/student/exams')}
                className="text-[14px] font-semibold text-[#7544E6] hover:text-[#5F34C7]"
              >
                Xem tất cả
              </button>
            </div>

            <div className="space-y-3">
              {(recentSubmissions.length > 0
                ? recentSubmissions.slice(0, 2).map((sub, i) => ({
                    id: sub.id,
                    title: sub.examTitle,
                    meta:
                      sub.status === 'GRADED'
                        ? `Điểm: ${sub.totalScore}/${sub.maxScore}`
                        : 'Đã nộp · Chờ chấm',
                    badge: i === 0 ? 'Đã hoàn thành' : 'Chờ kết quả',
                    tone: (i === 0 ? 'warning' : 'info') as 'warning' | 'info',
                  }))
                : [
                    {
                      id: 1,
                      title: 'Mid-term Reading & Writing',
                      meta: 'Hạn nộp 06/11 · 60 phút',
                      badge: 'Còn 2 ngày',
                      tone: 'warning' as const,
                    },
                    {
                      id: 2,
                      title: 'Listening Practice Test 4',
                      meta: 'Hạn nộp 10/11 · 40 phút',
                      badge: 'Còn 6 ngày',
                      tone: 'info' as const,
                    },
                  ]
              ).map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate('/student/exams')}
                  className="flex items-center justify-between gap-3 p-2.5 rounded-[16px] hover:bg-[rgba(139,92,246,0.08)] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-[40px] h-[40px] rounded-[12px] bg-[rgba(56,189,248,0.18)] flex items-center justify-center text-[#1FA6E8] shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-[14px] leading-[20px] text-[#2B1F4B] truncate">
                        {item.title}
                      </p>
                      <p className="text-[12px] leading-[18px] text-[#6A5E8E] truncate">
                        {item.meta}
                      </p>
                    </div>
                  </div>
                  <Badge variant={item.tone}>{item.badge}</Badge>
                </div>
              ))}
            </div>
          </div>

          {/* New Video Lectures Card (Figma 8:298) */}
          <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
                Video bài giảng mới
              </h3>
              <button
                onClick={() => navigate('/student/recordings')}
                className="text-[14px] font-semibold text-[#7544E6] hover:text-[#5F34C7]"
              >
                Kho video
              </button>
            </div>

            <div className="space-y-3">
              {(recordings.length > 0
                ? recordings.slice(0, 2).map((r) => ({
                    id: r.id,
                    title: r.title,
                    meta: `${Math.max(1, Math.round((r.durationSeconds || 1800) / 60))}:00 · ${
                      r.classroomName || 'Lớp học'
                    }`,
                  }))
                : [
                    {
                      id: 1,
                      title: 'Speaking Part 2 — Describe a place',
                      meta: '52:10 · Cô Lan Hương',
                    },
                    {
                      id: 2,
                      title: 'Email writing: Formal vs Informal',
                      meta: '38:44 · Thầy Quang Huy',
                    },
                  ]
              ).map((vid) => (
                <div
                  key={vid.id}
                  onClick={() => navigate('/student/recordings')}
                  className="flex items-center gap-3.5 p-2 rounded-[16px] hover:bg-[rgba(139,92,246,0.08)] cursor-pointer transition-colors"
                >
                  <div className="w-[64px] h-[48px] rounded-[14px] bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center text-white shrink-0 shadow-sm">
                    <Play className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-[14px] leading-[20px] text-[#2B1F4B] line-clamp-1">
                      {vid.title}
                    </p>
                    <p className="text-[12px] leading-[18px] text-[#6A5E8E] mt-0.5">
                      {vid.meta}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
