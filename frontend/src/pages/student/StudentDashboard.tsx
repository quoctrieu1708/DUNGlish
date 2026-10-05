import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Presentation, Calendar, FileText, TrendingUp, Video, Clock, Award, ChevronRight } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { statisticsApi, StudentStats } from '../../api/statisticsApi';
import { lessonApi } from '../../api/lessonApi';
import { examApi } from '../../api/examApi';
import { Schedule, Submission } from '../../types';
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

const StudentDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [upcomingSchedules, setUpcomingSchedules] = useState<Schedule[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsData, schedData, subsData] = await Promise.all([
        statisticsApi.getStudentStats().catch(() => null),
        lessonApi.getUpcomingSchedules().catch(() => []),
        examApi.getMySubmissions({ size: 5 }).catch(() => ({ content: [] }))
      ]);
      setStats(statsData);
      setUpcomingSchedules(schedData || []);
      setRecentSubmissions(subsData.content || []);
    } catch (err) {
      console.error('Failed to load student dashboard data', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 rounded-3xl p-8 text-white shadow-lg shadow-purple-500/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
        <h1 className="text-3xl font-bold mb-2 relative z-10">{t('dashboard.studentTitle')}</h1>
        <p className="text-purple-100 relative z-10 opacity-95 max-w-xl text-sm leading-relaxed">
          Chào mừng bạn quay lại. Hãy tiếp tục học tập và đạt kết quả tốt nhé!
        </p>
      </div>

      {/* Stats Cards */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title={t('sidebar.myClasses')}
            value={stats?.enrolledClassesCount ?? 0}
            icon={Presentation}
            colorClass="bg-purple-100 text-purple-700"
            gradientClass="bg-purple-500"
            onClick={() => navigate('/student/classes')}
          />
          <StatCard
            title="Bài học đã học"
            value={stats?.completedLessonsCount ?? 0}
            icon={Calendar}
            colorClass="bg-indigo-100 text-indigo-700"
            gradientClass="bg-indigo-500"
            onClick={() => navigate('/student/classes')}
          />
          <StatCard
            title="Bài thi đã nộp"
            value={stats?.examsTakenCount ?? 0}
            icon={FileText}
            colorClass="bg-violet-100 text-violet-700"
            gradientClass="bg-violet-500"
            onClick={() => navigate('/student/exams')}
          />
          <StatCard
            title={t('dashboard.averageScore')}
            value={stats?.averageScore ? stats.averageScore.toFixed(1) : '--'}
            icon={TrendingUp}
            colorClass="bg-fuchsia-100 text-fuchsia-700"
            gradientClass="bg-fuchsia-500"
            onClick={() => navigate('/student/progress')}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Live Schedules */}
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Lịch học trực tuyến sắp tới</h3>} className="border border-slate-200/80 bg-white">
          {upcomingSchedules.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="Hôm nay bạn không có lịch học"
              description="Hiện chưa có buổi học trực tuyến nào được lên lịch cho bạn."
              className="py-8 border-none"
            />
          ) : (
            <div className="space-y-3 p-1">
              {upcomingSchedules.slice(0, 4).map(sched => (
                <div key={sched.id} className="p-3.5 bg-purple-50/40 border border-purple-100/70 rounded-2xl flex items-center justify-between hover:bg-purple-50/70 transition-colors">
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{sched.lessonTitle}</p>
                    <p className="text-xs text-slate-500">Lớp: {sched.classroomName}</p>
                    <div className="flex items-center gap-1 text-xs text-purple-700 font-medium mt-1">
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
                    Vào lớp ngay
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Exam Submissions */}
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Kết quả bài thi gần đây</h3>} className="border border-slate-200/80 bg-white">
          {recentSubmissions.length === 0 ? (
            <EmptyState
              icon={Award}
              title="Chưa có bài thi nào"
              description="Bạn chưa nộp bài kiểm tra nào gần đây."
              actionText="Xem danh sách bài thi"
              onAction={() => navigate('/student/exams')}
              className="py-8 border-none"
            />
          ) : (
            <div className="space-y-3 p-1">
              {recentSubmissions.map(sub => (
                <div key={sub.id} className="p-3.5 bg-purple-50/30 border border-purple-100/60 rounded-2xl flex items-center justify-between hover:bg-purple-50/60 transition-colors">
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{sub.examTitle}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant={sub.status === 'GRADED' ? 'success' : 'default'} className="text-[11px]">
                        {sub.status === 'GRADED' ? 'Đã chấm điểm' : 'Đã nộp bài'}
                      </Badge>
                      {sub.status === 'GRADED' && (
                        <span className="text-xs font-bold text-purple-700">
                          {sub.totalScore} / {sub.maxScore} điểm
                        </span>
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => navigate(`/student/submissions/${sub.id}`)}
                    className="text-purple-600 hover:bg-purple-100/60"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default StudentDashboard;
