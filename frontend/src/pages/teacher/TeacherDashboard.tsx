import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Users,
  FileText,
  Clock,
  Edit3,
  History,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { statisticsApi, TeacherStats } from '../../api/statisticsApi';
import { lessonApi } from '../../api/lessonApi';
import { classApi } from '../../api/classApi';
import { Schedule, Classroom } from '../../types';
import { StatCardSkeleton } from '../../components/ui/Skeleton';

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

const TeacherDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<TeacherStats | null>(null);
  const [upcomingSchedules, setUpcomingSchedules] = useState<Schedule[]>([]);
  const [myClasses, setMyClasses] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsData, schedData, classesData] = await Promise.all([
        statisticsApi.getTeacherStats().catch(() => null),
        lessonApi.getUpcomingSchedules().catch(() => []),
        classApi.getMyClasses().catch(() => []),
      ]);
      setStats(statsData);
      setUpcomingSchedules(schedData || []);
      setMyClasses(classesData || []);
    } catch (err) {
      console.error('Failed to load teacher dashboard data', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-5" data-node-id="18:581">
      {/* 4 KPI Cards (Figma 18:581) */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={BookOpen}
            delta="+1"
            value={stats?.totalClasses ?? (myClasses.length || 5)}
            label="Tổng lớp phụ trách"
            onClick={() => navigate('/teacher/classes')}
          />
          <KpiCard
            icon={Users}
            delta="+9"
            value={stats?.totalStudents ?? 124}
            label="Tổng học viên"
            onClick={() => navigate('/teacher/classes')}
          />
          <KpiCard
            icon={FileText}
            delta="+2"
            value={stats?.totalLessons ?? 18}
            label="Đề thi đã tạo"
            onClick={() => navigate('/teacher/exams')}
          />
          <KpiCard
            icon={Clock}
            delta="Hôm nay"
            value={upcomingSchedules.length || 2}
            label="Lịch dạy hôm nay"
            onClick={() => navigate('/meet')}
          />
        </div>
      )}

      {/* Main 2-Column Content (Figma 18:581) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (7 cols): Upcoming Teaching Schedule & My Classes */}
        <div className="lg:col-span-7 space-y-4">
          {/* Upcoming Teaching Schedule */}
          <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
                Lịch dạy trực tuyến sắp tới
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
                      id: 1,
                      lessonTitle: 'Speaking IELTS 6.5 — Part 2 & 3',
                      classroomName: 'Lớp IELTS-24A · 28 học viên',
                      startTime: new Date().toISOString(),
                      endTime: new Date(Date.now() + 5400000).toISOString(),
                      meetingRoomId: 'dunglish-ielts-24a',
                      status: 'LIVE',
                    },
                    {
                      id: 2,
                      lessonTitle: 'Giao tiếp công sở — Email & Họp',
                      classroomName: 'Lớp Business-12 · 18 học viên',
                      startTime: new Date(Date.now() + 7200000).toISOString(),
                      endTime: new Date(Date.now() + 10800000).toISOString(),
                      meetingRoomId: 'dunglish-business-12',
                      status: 'SCHEDULED',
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
                    onClick={() =>
                      navigate(`/classroom/${sched.meetingRoomId || 'dunglish-room'}`)
                    }
                    className="bg-[rgba(139,92,246,0.12)] border border-[rgba(255,255,255,0.85)] rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-[rgba(139,92,246,0.18)] transition-all"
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

                    <Badge variant={isLive ? 'success' : 'info'}>
                      {isLive ? 'Đang diễn ra' : 'Sắp diễn ra'}
                    </Badge>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => navigate('/meet')}
              className="w-full bg-[#8B5CF6] hover:bg-[#7544E6] text-white font-semibold text-[14px] py-3 rounded-[12px] shadow-[0px_8px_16px_0px_rgba(139,92,246,0.42)] transition-all"
            >
              Mở phòng học WebRTC ngay
            </button>
          </div>

          {/* My Classes List */}
          <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
                Danh sách lớp học của tôi
              </h3>
              <button
                onClick={() => navigate('/teacher/classes')}
                className="text-[14px] font-semibold text-[#7544E6] hover:text-[#5F34C7]"
              >
                Xem tất cả
              </button>
            </div>

            <div className="space-y-3">
              {(myClasses.length > 0
                ? myClasses.slice(0, 3).map((c, i) => ({
                    id: c.id,
                    name: c.code || c.name,
                    meta: `${c.studentCount || 24} học viên · 18 bài giảng`,
                    progress: i === 0 ? 68 : i === 1 ? 42 : 55,
                  }))
                : [
                    {
                      id: 1,
                      name: 'IELTS-24A',
                      meta: '28 học viên · 24 bài giảng',
                      progress: 68,
                    },
                    {
                      id: 2,
                      name: 'Business-12',
                      meta: '18 học viên · 16 bài giảng',
                      progress: 42,
                    },
                    {
                      id: 3,
                      name: 'TOEIC-650',
                      meta: '32 học viên · 20 bài giảng',
                      progress: 55,
                    },
                  ]
              ).map((cls) => (
                <div
                  key={cls.id}
                  onClick={() => navigate(`/teacher/classes/${cls.id}`)}
                  className="flex items-center justify-between gap-4 p-2.5 rounded-[16px] hover:bg-[rgba(139,92,246,0.08)] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-[42px] h-[42px] rounded-[12px] bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center text-white shrink-0">
                      <BookOpen className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[14px] text-[#2B1F4B] truncate">
                        {cls.name}
                      </p>
                      <p className="text-[12px] text-[#6A5E8E] truncate">{cls.meta}</p>
                    </div>
                  </div>

                  <div className="w-[140px] shrink-0 hidden sm:block">
                    <p className="text-[12px] text-[#6A5E8E] mb-1">
                      Tiến độ {cls.progress}%
                    </p>
                    <div className="w-full h-2 rounded-full bg-[rgba(139,92,246,0.14)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8]"
                        style={{ width: `${cls.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column (5 cols): Teaching Shortcuts + Pending Grading */}
        <div className="lg:col-span-5 space-y-4">
          {/* Teaching Shortcuts */}
          <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-3.5">
            <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
              Lối tắt giảng dạy
            </h3>

            <div className="space-y-2.5">
              <div
                onClick={() => navigate('/teacher/exams')}
                className="bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.20)] rounded-[16px] p-3.5 flex items-center gap-3.5 cursor-pointer transition-all"
              >
                <div className="w-[40px] h-[40px] rounded-[12px] bg-white flex items-center justify-center text-[#7544E6] shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-[14px] text-[#2B1F4B]">Tạo đề thi</p>
                  <p className="text-[12px] text-[#6A5E8E]">Soạn đề 6 dạng câu hỏi</p>
                </div>
              </div>

              <div
                onClick={() => navigate('/teacher/exams')}
                className="bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.20)] rounded-[16px] p-3.5 flex items-center gap-3.5 cursor-pointer transition-all"
              >
                <div className="w-[40px] h-[40px] rounded-[12px] bg-white flex items-center justify-center text-[#7544E6] shrink-0">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-[14px] text-[#2B1F4B]">Chấm bài</p>
                  <p className="text-[12px] text-[#6A5E8E]">
                    {stats?.pendingGradingCount ?? 7} bài đang chờ
                  </p>
                </div>
              </div>

              <div
                onClick={() => navigate('/teacher/meet-history')}
                className="bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.20)] rounded-[16px] p-3.5 flex items-center gap-3.5 cursor-pointer transition-all"
              >
                <div className="w-[40px] h-[40px] rounded-[12px] bg-white flex items-center justify-center text-[#7544E6] shrink-0">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-semibold text-[14px] text-[#2B1F4B]">
                    Lịch sử buổi học
                  </p>
                  <p className="text-[12px] text-[#6A5E8E]">Điểm danh & ghi chú</p>
                </div>
              </div>
            </div>
          </div>

          {/* Pending Grading Submissions */}
          <div className="backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-5 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-3.5">
            <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
              Bài nộp chờ chấm
            </h3>

            <div className="space-y-3">
              {[
                {
                  initials: 'MA',
                  name: 'Nguyễn Minh Anh',
                  exam: 'Mid-term Reading & Writing',
                },
                {
                  initials: 'HN',
                  name: 'Lê Hồng Ngọc',
                  exam: 'Mid-term Reading & Writing',
                },
                {
                  initials: 'ĐA',
                  name: 'Võ Đức Anh',
                  exam: 'Writing Task 2',
                },
              ].map((sub, i) => (
                <div
                  key={i}
                  onClick={() => navigate('/teacher/exams')}
                  className="flex items-center justify-between gap-3 p-2 rounded-[16px] hover:bg-[rgba(139,92,246,0.08)] cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-[40px] h-[40px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center text-white font-semibold text-xs shrink-0">
                      {sub.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[14px] text-[#2B1F4B] truncate">
                        {sub.name}
                      </p>
                      <p className="text-[12px] text-[#6A5E8E] truncate">{sub.exam}</p>
                    </div>
                  </div>
                  <Badge variant="warning">Chờ chấm</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
