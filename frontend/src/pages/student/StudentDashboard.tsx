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
      <div className="bg-gradient-to-r from-sky-600 to-blue-600 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
        <h1 className="text-3xl font-bold mb-2 relative z-10">{t('dashboard.studentTitle')}</h1>
        <p className="text-sky-100 relative z-10 opacity-90 max-w-xl">
          Chào mừng bạn quay lại. Hãy tiếp tục học tập và đạt kết quả tốt nhé!
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={t('sidebar.myClasses')}
          value={isLoading ? '...' : (stats?.enrolledClassesCount ?? 0)}
          icon={Presentation}
          colorClass="bg-sky-100 text-sky-600"
          gradientClass="bg-sky-500"
          onClick={() => navigate('/student/classes')}
        />
        <StatCard
          title="Bài học đã học"
          value={isLoading ? '...' : (stats?.completedLessonsCount ?? 0)}
          icon={Calendar}
          colorClass="bg-indigo-100 text-indigo-600"
          gradientClass="bg-indigo-500"
          onClick={() => navigate('/student/classes')}
        />
        <StatCard
          title="Bài thi đã nộp"
          value={isLoading ? '...' : (stats?.examsTakenCount ?? 0)}
          icon={FileText}
          colorClass="bg-amber-100 text-amber-600"
          gradientClass="bg-amber-500"
          onClick={() => navigate('/student/exams')}
        />
        <StatCard
          title={t('dashboard.averageScore')}
          value={isLoading ? '...' : (stats?.averageScore ? stats.averageScore.toFixed(1) : '--')}
          icon={TrendingUp}
          colorClass="bg-emerald-100 text-emerald-600"
          gradientClass="bg-emerald-500"
          onClick={() => navigate('/student/progress')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Live Schedules */}
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Lịch học trực tuyến sắp tới</h3>}>
          {upcomingSchedules.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center text-slate-500">
              <Calendar className="w-12 h-12 text-slate-300 mb-3" />
              <p>Hôm nay bạn không có lịch học.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingSchedules.slice(0, 4).map(sched => (
                <div key={sched.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{sched.lessonTitle}</p>
                    <p className="text-xs text-slate-500">Lớp: {sched.classroomName}</p>
                    <div className="flex items-center gap-1 text-xs text-slate-600 mt-1">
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
                    Vào lớp ngay
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Exam Submissions */}
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Kết quả bài thi gần đây</h3>}>
          {recentSubmissions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center text-slate-500">
              <FileText className="w-12 h-12 text-slate-300 mb-3" />
              <p>Bạn chưa hoàn thành bài kiểm tra nào.</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => navigate('/student/exams')}>
                Xem danh sách bài thi
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentSubmissions.map(sub => (
                <div key={sub.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-slate-800 text-sm">{sub.examTitle || 'Bài kiểm tra'}</p>
                    <p className="text-xs text-slate-500">
                      Nộp lúc: {sub.submittedAt ? new Date(sub.submittedAt).toLocaleDateString('vi-VN') : 'Đang làm'}
                    </p>
                    <div className="mt-1">
                      <Badge variant={sub.status === 'GRADED' ? 'success' : 'info'} size="sm">
                        {sub.status === 'GRADED' ? `Điểm: ${sub.totalScore}/${sub.maxScore}` : 'Chờ chấm'}
                      </Badge>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/student/exams/results/${sub.id}`)}
                  >
                    Xem chi tiết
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
