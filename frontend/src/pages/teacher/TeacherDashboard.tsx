import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { 
  Presentation, Users, Calendar, CheckSquare, Video, 
  BookOpen, Clock, Plus, History, ArrowRight, Award, FileText
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { statisticsApi, TeacherStats } from '../../api/statisticsApi';
import { lessonApi } from '../../api/lessonApi';
import { Schedule } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { StatCardSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { useAuth } from '../../hooks/useAuth';

const StatCard = ({ title, value, subtitle, icon: Icon, colorClass, gradientClass, badge, badgeColor, onClick }: any) => (
  <Card hoverEffect className="relative overflow-hidden group cursor-pointer border border-slate-200/80 bg-white shadow-2xs hover:shadow-md transition-all rounded-2xl" onClick={onClick}>
    <div className={`absolute top-0 right-0 w-28 h-28 -mr-6 -mt-6 rounded-full opacity-10 transition-transform group-hover:scale-150 duration-500 ${gradientClass}`} />
    <div className="flex items-start justify-between">
      <div className="flex items-center gap-3.5">
        <div className={`p-3.5 rounded-2xl ${colorClass} shrink-0 shadow-2xs`}>
          <Icon className="w-6 h-6" />
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-500 mb-0.5">{title}</p>
          <h3 className="text-2xl font-black font-display text-slate-900 tracking-tight">{value}</h3>
          {subtitle && <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>}
        </div>
      </div>
      {badge && (
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badgeColor || 'bg-purple-100 text-purple-700'}`}>
          {badge}
        </span>
      )}
    </div>
  </Card>
);

const TeacherDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<TeacherStats | null>(null);
  const [upcomingSchedules, setUpcomingSchedules] = useState<Schedule[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsData, schedData] = await Promise.all([
        statisticsApi.getTeacherStats().catch(() => null),
        lessonApi.getUpcomingSchedules().catch(() => [])
      ]);
      setStats(statsData);
      setUpcomingSchedules(schedData || []);
    } catch (err) {
      console.error('Failed to load teacher dashboard data', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Teacher Hero Banner (Stitch Design) */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-purple-600/15 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3 pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold text-amber-300">
              <Award className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>Cổng Quản Lý Giảng Viên DUNGlish</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display tracking-tight text-white leading-tight">
              Xin chào, {user?.fullName || 'Giảng viên'}! 🌟
            </h1>
            <p className="text-purple-100 text-xs sm:text-sm leading-relaxed opacity-95">
              Chúc cô một ngày làm việc hiệu quả. Hôm nay hệ thống có {upcomingSchedules.length} lịch giảng dạy WebRTC trực tuyến và {stats?.pendingGradingCount ?? 0} bài tập cần chấm điểm.
            </p>
          </div>

          {/* Quick CTA Actions */}
          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            <Button
              size="lg"
              onClick={() => navigate('/meet')}
              className="bg-white text-purple-700 hover:bg-purple-50 font-display font-bold shadow-lg shadow-black/10 rounded-2xl flex items-center justify-center gap-2 px-6"
            >
              <Video className="w-5 h-5 text-purple-700" />
              <span>Mở phòng Meet 2.0</span>
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/teacher/classes')}
              className="border-white/40 text-white hover:bg-white/10 rounded-2xl font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Quản lý lớp học</span>
            </Button>
          </div>
        </div>
      </div>

      {/* 4 Stat Cards */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <StatCard
            title={t('sidebar.myClasses')}
            value={stats?.totalClasses ?? 0}
            subtitle="Lớp đang phụ trách"
            icon={Presentation}
            colorClass="bg-purple-100 text-purple-700"
            gradientClass="bg-purple-500"
            badge="Hoạt động"
            onClick={() => navigate('/teacher/classes')}
          />
          <StatCard
            title={t('sidebar.myStudents')}
            value={stats?.totalStudents ?? 0}
            subtitle="Học viên đang theo học"
            icon={Users}
            colorClass="bg-indigo-100 text-indigo-700"
            gradientClass="bg-indigo-500"
            onClick={() => navigate('/teacher/classes')}
          />
          <StatCard
            title="Tổng bài học"
            value={stats?.totalLessons ?? 0}
            subtitle="Đã số hóa trên hệ thống"
            icon={BookOpen}
            colorClass="bg-violet-100 text-violet-700"
            gradientClass="bg-violet-500"
            onClick={() => navigate('/teacher/classes')}
          />
          <StatCard
            title={t('dashboard.pendingGrading')}
            value={stats?.pendingGradingCount ?? 0}
            subtitle="Bài nộp tự luận cần chấm"
            icon={CheckSquare}
            colorClass="bg-amber-100 text-amber-700"
            gradientClass="bg-amber-500"
            badge={stats?.pendingGradingCount ? "Cần xử lý" : "Đã xong"}
            badgeColor={stats?.pendingGradingCount ? "bg-amber-100 text-amber-800 animate-pulse" : "bg-emerald-100 text-emerald-700"}
            onClick={() => navigate('/teacher/exams')}
          />
        </div>
      )}

      {/* Two Column Layout: Upcoming Schedules & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Lịch dạy sắp tới */}
        <div className="lg:col-span-8">
          <Card 
            header={
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span>
                  <h3 className="font-display font-bold text-base text-slate-800">Lịch giảng dạy trực tuyến sắp tới</h3>
                </div>
                <button 
                  onClick={() => navigate('/meet')} 
                  className="text-xs font-semibold text-purple-700 hover:text-purple-800 hover:underline"
                >
                  Trung tâm Meet ➔
                </button>
              </div>
            } 
            className="border border-slate-200/80 bg-white shadow-2xs rounded-2xl"
          >
            {upcomingSchedules.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="Không có buổi học nào sắp tới"
                description="Hiện chưa có lịch học nào được lên kế hoạch trong thời gian gần."
                actionText="Tạo phòng Meet dạy ngay"
                onAction={() => navigate('/meet')}
                className="py-8 border-none"
              />
            ) : (
              <div className="space-y-3 p-1">
                {upcomingSchedules.slice(0, 5).map(sched => (
                  <div key={sched.id} className="p-4 bg-purple-50/40 border border-purple-100/70 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-purple-50/70 transition-all">
                    <div className="space-y-1">
                      <p className="font-display font-bold text-slate-900 text-sm">{sched.lessonTitle}</p>
                      <p className="text-xs text-slate-500">Lớp: {sched.classroomName}</p>
                      <div className="flex items-center gap-1.5 text-xs text-purple-700 font-medium mt-1">
                        <Clock className="w-3.5 h-3.5 text-purple-600" />
                        <span>{formatDateTime(sched.startTime)}</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => navigate(`/classroom/${sched.meetingRoomId}`)}
                      className="shrink-0 flex items-center justify-center gap-1.5 bg-gradient-to-r from-purple-700 to-indigo-600 hover:from-purple-800 hover:to-indigo-700 text-white shadow-xs rounded-xl text-xs font-semibold px-4 py-2"
                    >
                      <Video className="w-3.5 h-3.5" />
                      Vào lớp giảng dạy
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (4 cols): Thao tác nhanh & Giám sát */}
        <div className="lg:col-span-4 space-y-6">
          <Card 
            header={<h3 className="font-display font-bold text-base text-slate-800">Thao tác nhanh</h3>} 
            className="border border-slate-200/80 bg-white shadow-2xs rounded-2xl"
          >
            <div className="grid grid-cols-2 gap-3 p-1">
              <Button
                variant="outline"
                className="h-24 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/60 transition-all rounded-2xl shadow-2xs"
                onClick={() => navigate('/teacher/classes')}
              >
                <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Presentation className="w-4.5 h-4.5" />
                </div>
                <span className="text-xs font-semibold text-slate-800">Lớp học của tôi</span>
              </Button>

              <Button
                variant="outline"
                className="h-24 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/60 transition-all rounded-2xl shadow-2xs"
                onClick={() => navigate('/meet')}
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <Video className="w-4.5 h-4.5" />
                </div>
                <span className="text-xs font-semibold text-slate-800">Phòng Meet 2.0</span>
              </Button>

              <Button
                variant="outline"
                className="h-24 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/60 transition-all rounded-2xl shadow-2xs"
                onClick={() => navigate('/teacher/exams')}
              >
                <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <CheckSquare className="w-4.5 h-4.5" />
                </div>
                <span className="text-xs font-semibold text-slate-800">Chấm điểm thi</span>
              </Button>

              <Button
                variant="outline"
                className="h-24 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/60 transition-all rounded-2xl shadow-2xs"
                onClick={() => navigate('/teacher/meet-history')}
              >
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                  <History className="w-4.5 h-4.5" />
                </div>
                <span className="text-xs font-semibold text-slate-800">Lịch sử Meet</span>
              </Button>
            </div>
          </Card>

          {/* Quick Grading Alert Banner */}
          {stats && stats.pendingGradingCount > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-200/80 shadow-2xs space-y-2">
              <div className="flex items-center gap-2 text-amber-800 text-xs font-bold uppercase tracking-wider">
                <FileText className="w-4 h-4 text-amber-600" />
                <span>Nhắc nhở chấm thi</span>
              </div>
              <p className="text-xs text-amber-900 leading-relaxed">
                Có <strong className="font-bold">{stats.pendingGradingCount} bài làm tự luận</strong> đang chờ bạn đánh giá và gửi nhận xét.
              </p>
              <Button
                size="sm"
                onClick={() => navigate('/teacher/exams')}
                className="w-full bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl"
              >
                Chấm điểm bài nộp ngay
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
