import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Presentation, Users, Calendar, CheckSquare, Video, BookOpen, Clock, ChevronRight, Plus, History } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { statisticsApi, TeacherStats } from '../../api/statisticsApi';
import { lessonApi } from '../../api/lessonApi';
import { Schedule } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { StatCardSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';

const StatCard = ({ title, value, icon: Icon, colorClass, gradientClass, onClick }: any) => (
  <Card hoverEffect className="relative overflow-hidden group cursor-pointer border border-slate-200/80 bg-white" onClick={onClick}>
    <div className={`absolute top-0 right-0 w-32 h-32 -mr-8 -mt-8 rounded-full opacity-10 transition-transform group-hover:scale-150 duration-500 ${gradientClass}`} />
    <div className="flex items-center gap-4">
      <div className={`p-4 rounded-2xl ${colorClass}`}>
        <Icon className="w-8 h-8" />
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500 mb-1">{title}</p>
        <h3 className="text-3xl font-bold text-slate-800">{value}</h3>
      </div>
    </div>
  </Card>
);

const TeacherDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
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
      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 rounded-3xl p-8 text-white shadow-lg shadow-purple-500/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
        <h1 className="text-3xl font-bold mb-2 relative z-10">{t('dashboard.teacherTitle')}</h1>
        <p className="text-purple-100 relative z-10 opacity-95 max-w-xl text-sm leading-relaxed">
          Chúc bạn một ngày làm việc hiệu quả. Dưới đây là thông tin các lớp học và lịch giảng dạy của bạn.
        </p>
      </div>

      {/* Stats Cards */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title={t('sidebar.myClasses')}
            value={stats?.totalClasses ?? 0}
            icon={Presentation}
            colorClass="bg-purple-100 text-purple-700"
            gradientClass="bg-purple-500"
            onClick={() => navigate('/teacher/classes')}
          />
          <StatCard
            title={t('sidebar.myStudents')}
            value={stats?.totalStudents ?? 0}
            icon={Users}
            colorClass="bg-indigo-100 text-indigo-700"
            gradientClass="bg-indigo-500"
            onClick={() => navigate('/teacher/classes')}
          />
          <StatCard
            title="Tổng bài học"
            value={stats?.totalLessons ?? 0}
            icon={BookOpen}
            colorClass="bg-violet-100 text-violet-700"
            gradientClass="bg-violet-500"
            onClick={() => navigate('/teacher/classes')}
          />
          <StatCard
            title={t('dashboard.pendingGrading')}
            value={stats?.pendingGradingCount ?? 0}
            icon={CheckSquare}
            colorClass="bg-fuchsia-100 text-fuchsia-700"
            gradientClass="bg-fuchsia-500"
            onClick={() => navigate('/teacher/exams')}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Schedules */}
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Lịch dạy sắp tới</h3>} className="border border-slate-200/80 bg-white">
          {upcomingSchedules.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Không có buổi học nào sắp tới"
              description="Hiện chưa có lịch học nào được lên kế hoạch trong thời gian gần."
              className="py-8 border-none"
            />
          ) : (
            <div className="space-y-3 p-1">
              {upcomingSchedules.slice(0, 5).map(sched => (
                <div key={sched.id} className="p-3.5 bg-purple-50/40 border border-purple-100/70 rounded-2xl flex items-center justify-between hover:bg-purple-50/70 transition-colors">
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-800 text-sm">{sched.lessonTitle}</p>
                    <p className="text-xs text-slate-500">Lớp: {sched.classroomName}</p>
                    <div className="flex items-center gap-1 text-xs text-purple-700 font-medium">
                      <Clock className="w-3.5 h-3.5 text-purple-500" />
                      <span>{formatDateTime(sched.startTime)}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/classroom/${sched.meetingRoomId}`)}
                    className="flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white shadow-xs"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Vào lớp
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Quick Actions */}
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Thao tác nhanh</h3>} className="border border-slate-200/80 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-1">
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-1.5 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all rounded-xl"
              onClick={() => navigate('/teacher/classes')}
            >
              <Presentation className="w-5 h-5 text-purple-600" />
              <span className="text-xs font-semibold text-slate-800">Quản lý lớp học</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-1.5 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all rounded-xl"
              onClick={() => navigate('/meet')}
            >
              <Video className="w-5 h-5 text-purple-600" />
              <span className="text-xs font-semibold text-slate-800">Tạo phòng Meet ngay</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-1.5 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all rounded-xl"
              onClick={() => navigate('/teacher/exams')}
            >
              <CheckSquare className="w-5 h-5 text-purple-600" />
              <span className="text-xs font-semibold text-slate-800">Chấm điểm bài thi</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-1.5 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all rounded-xl"
              onClick={() => navigate('/teacher/meet-history')}
            >
              <History className="w-5 h-5 text-purple-600" />
              <span className="text-xs font-semibold text-slate-800">Lịch sử buổi Meet</span>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default TeacherDashboard;
