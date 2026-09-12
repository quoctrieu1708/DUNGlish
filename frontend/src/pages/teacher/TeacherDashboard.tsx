import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Presentation, Users, Calendar, CheckSquare, Video, BookOpen, Clock, ChevronRight } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { statisticsApi, TeacherStats } from '../../api/statisticsApi';
import { lessonApi } from '../../api/lessonApi';
import { Schedule } from '../../types';
import { formatDateTime } from '../../utils/formatters';

const StatCard = ({ title, value, icon: Icon, colorClass, gradientClass, onClick }: any) => (
  <Card hoverEffect className="relative overflow-hidden group cursor-pointer" onClick={onClick}>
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
      <div className="bg-gradient-to-r from-teal-600 to-emerald-600 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
        <h1 className="text-3xl font-bold mb-2 relative z-10">{t('dashboard.teacherTitle')}</h1>
        <p className="text-teal-100 relative z-10 opacity-90 max-w-xl">
          Chúc bạn một ngày làm việc hiệu quả. Dưới đây là thông tin các lớp học và lịch giảng dạy của bạn.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={t('sidebar.myClasses')}
          value={isLoading ? '...' : (stats?.totalClasses ?? 0)}
          icon={Presentation}
          colorClass="bg-teal-100 text-teal-600"
          gradientClass="bg-teal-500"
          onClick={() => navigate('/teacher/classes')}
        />
        <StatCard
          title={t('sidebar.myStudents')}
          value={isLoading ? '...' : (stats?.totalStudents ?? 0)}
          icon={Users}
          colorClass="bg-blue-100 text-blue-600"
          gradientClass="bg-blue-500"
          onClick={() => navigate('/teacher/classes')}
        />
        <StatCard
          title="Tổng bài học"
          value={isLoading ? '...' : (stats?.totalLessons ?? 0)}
          icon={BookOpen}
          colorClass="bg-amber-100 text-amber-600"
          gradientClass="bg-amber-500"
          onClick={() => navigate('/teacher/classes')}
        />
        <StatCard
          title={t('dashboard.pendingGrading')}
          value={isLoading ? '...' : (stats?.pendingGradingCount ?? 0)}
          icon={CheckSquare}
          colorClass="bg-red-100 text-red-600"
          gradientClass="bg-red-500"
          onClick={() => navigate('/teacher/exams')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Schedules */}
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Lịch dạy sắp tới</h3>}>
          {upcomingSchedules.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center text-slate-500">
              <Calendar className="w-12 h-12 text-slate-300 mb-3" />
              <p>Không có buổi học nào sắp diễn ra.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingSchedules.slice(0, 5).map(sched => (
                <div key={sched.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-800 text-sm">{sched.lessonTitle}</p>
                    <p className="text-xs text-slate-500">Lớp: {sched.classroomName}</p>
                    <div className="flex items-center gap-1 text-xs text-slate-600">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatDateTime(sched.startTime)}</span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => navigate(`/classroom/${sched.meetingRoomId}`)}
                    className="flex items-center gap-1.5"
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
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Thao tác nhanh</h3>}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-1">
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-1.5 border-slate-200 hover:border-teal-500 hover:bg-teal-50"
              onClick={() => navigate('/teacher/classes')}
            >
              <Presentation className="w-5 h-5 text-teal-600" />
              <span className="text-sm font-medium text-slate-800">Quản lý lớp học</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-1.5 border-slate-200 hover:border-blue-500 hover:bg-blue-50"
              onClick={() => navigate('/teacher/exams')}
            >
              <CheckSquare className="w-5 h-5 text-blue-600" />
              <span className="text-sm font-medium text-slate-800">Quản lý bài thi & chấm điểm</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-1.5 border-slate-200 hover:border-amber-500 hover:bg-amber-50"
              onClick={() => navigate('/teacher/recordings')}
            >
              <Video className="w-5 h-5 text-amber-600" />
              <span className="text-sm font-medium text-slate-800">Bản ghi bài giảng</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-1.5 border-slate-200 hover:border-indigo-500 hover:bg-indigo-50"
              onClick={() => navigate('/teacher/progress')}
            >
              <Users className="w-5 h-5 text-indigo-600" />
              <span className="text-sm font-medium text-slate-800">Tiến độ học sinh</span>
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default TeacherDashboard;
