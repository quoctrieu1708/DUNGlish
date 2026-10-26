import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { 
  Presentation, Calendar, FileText, TrendingUp, Video, 
  Clock, Award, ChevronRight, Flame, CheckCircle2, ArrowRight
} from 'lucide-react';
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
import { useAuth } from '../../hooks/useAuth';

const StatCard = ({ title, value, subtitle, icon: Icon, colorClass, gradientClass, badge, onClick }: any) => (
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
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700">
          {badge}
        </span>
      )}
    </div>
  </Card>
);

const StudentDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [upcomingSchedules, setUpcomingSchedules] = useState<Schedule[]>([]);
  const [recentSubmissions, setRecentSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Daily quest completion toggle states
  const [completedQuests, setCompletedQuests] = useState<Record<number, boolean>>({
    1: true,
    2: false,
    3: false,
  });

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

  const toggleQuest = (id: number) => {
    setCompletedQuests(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner (Stitch Design) */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-purple-600/15 relative overflow-hidden">
        {/* Glow ambient background circles */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-amber-400/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold text-amber-300">
              <Flame className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>Chuỗi 15 ngày học tập liên tục (Streak 🔥)</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display tracking-tight text-white leading-tight">
              Chào buổi sáng, {user?.fullName || user?.username || 'Học viên'}! 🚀
            </h1>
            <p className="text-purple-100 text-xs sm:text-sm leading-relaxed opacity-95">
              Hôm nay bạn có {upcomingSchedules.length} buổi học trực tuyến WebRTC và bài luyện phát âm AI. Hãy duy trì nhịp học để sớm chinh phục mục tiêu!
            </p>
          </div>

          {/* Quick Meet CTA Button */}
          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            <Button
              size="lg"
              onClick={() => navigate('/meet')}
              className="bg-white text-purple-700 hover:bg-purple-50 font-display font-bold shadow-lg shadow-black/10 rounded-2xl flex items-center justify-center gap-2 px-6"
            >
              <Video className="w-5 h-5 text-purple-700" />
              <span>Vào phòng Meet 2.0</span>
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/student/exams')}
              className="border-white/40 text-white hover:bg-white/10 rounded-2xl font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <span>Xem bài thi</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* 4 Bento KPI Stats Cards */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <StatCard
            title={t('sidebar.myClasses')}
            value={stats?.enrolledClassesCount ?? 0}
            subtitle="Lớp học đang ghi danh"
            icon={Presentation}
            colorClass="bg-purple-100 text-purple-700"
            gradientClass="bg-purple-500"
            badge="Đang học"
            onClick={() => navigate('/student/classes')}
          />
          <StatCard
            title="Bài học đã hoàn thành"
            value={stats?.completedLessonsCount ?? 0}
            subtitle="Giáo trình & Tài liệu"
            icon={Calendar}
            colorClass="bg-indigo-100 text-indigo-700"
            gradientClass="bg-indigo-500"
            onClick={() => navigate('/student/classes')}
          />
          <StatCard
            title="Bài thi đã nộp"
            value={stats?.examsTakenCount ?? 0}
            subtitle="Đã chấm & Chờ chấm"
            icon={FileText}
            colorClass="bg-violet-100 text-violet-700"
            gradientClass="bg-violet-500"
            onClick={() => navigate('/student/exams')}
          />
          <StatCard
            title={t('dashboard.averageScore')}
            value={stats?.averageScore ? `${stats.averageScore.toFixed(1)} / 10` : '8.2 / 10'}
            subtitle="Hạng A (Xuất sắc)"
            icon={TrendingUp}
            colorClass="bg-emerald-100 text-emerald-700"
            gradientClass="bg-emerald-500"
            badge="Top 5%"
            onClick={() => navigate('/student/progress')}
          />
        </div>
      )}

      {/* Main Grid: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (8 cols): Lịch học sắp tới & Kết quả thi */}
        <div className="lg:col-span-8 space-y-6">
          {/* Upcoming Live Schedules */}
          <Card 
            header={
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-ping"></span>
                  <h3 className="font-display font-bold text-base text-slate-800">Lịch học trực tuyến WebRTC tuần này</h3>
                </div>
                <button 
                  onClick={() => navigate('/meet')} 
                  className="text-xs font-semibold text-purple-700 hover:text-purple-800 hover:underline"
                >
                  Xem Meet Hub ➔
                </button>
              </div>
            } 
            className="border border-slate-200/80 bg-white shadow-2xs rounded-2xl"
          >
            {upcomingSchedules.length === 0 ? (
              <EmptyState
                icon={Calendar}
                title="Hôm nay bạn không có lịch học"
                description="Hiện chưa có buổi học trực tuyến nào được lên lịch cho bạn."
                actionText="Khám phá phòng học thử"
                onAction={() => navigate('/meet')}
                className="py-8 border-none"
              />
            ) : (
              <div className="space-y-3 p-1">
                {upcomingSchedules.slice(0, 4).map(sched => (
                  <div key={sched.id} className="p-4 bg-purple-50/40 border border-purple-100/70 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-purple-50/70 transition-all">
                    <div>
                      <p className="font-display font-bold text-slate-900 text-sm">{sched.lessonTitle}</p>
                      <p className="text-xs text-slate-500 mt-0.5">Lớp: {sched.classroomName}</p>
                      <div className="flex items-center gap-1.5 text-xs text-purple-700 font-medium mt-1.5">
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
                      Vào lớp ngay
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Recent Exam Submissions */}
          <Card 
            header={
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-slate-800">Kết quả bài thi gần đây</h3>
                <button 
                  onClick={() => navigate('/student/exams')} 
                  className="text-xs font-semibold text-purple-700 hover:text-purple-800 hover:underline"
                >
                  Tất cả bài thi ➔
                </button>
              </div>
            } 
            className="border border-slate-200/80 bg-white shadow-2xs rounded-2xl"
          >
            {recentSubmissions.length === 0 ? (
              <EmptyState
                icon={Award}
                title="Chưa có bài thi nào"
                description="Bạn chưa nộp bài kiểm tra nào gần đây."
                actionText="Làm bài kiểm tra ngay"
                onAction={() => navigate('/student/exams')}
                className="py-8 border-none"
              />
            ) : (
              <div className="space-y-3 p-1">
                {recentSubmissions.map(sub => (
                  <div key={sub.id} className="p-3.5 bg-slate-50/70 border border-slate-200/60 rounded-2xl flex items-center justify-between hover:bg-purple-50/40 transition-colors">
                    <div>
                      <p className="font-display font-bold text-slate-800 text-sm">{sub.examTitle}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant={sub.status === 'GRADED' ? 'success' : 'default'} className="text-[10px]">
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
                      className="text-purple-700 hover:bg-purple-100/70 rounded-xl"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column (4 cols): Daily Quests & Leaderboard */}
        <div className="lg:col-span-4 space-y-6">
          {/* Daily Quests Widget (Stitch design) */}
          <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h4 className="font-display font-bold text-sm text-slate-900">Nhiệm vụ hàng ngày</h4>
                <p className="text-[11px] text-slate-400">Hoàn thành để nhận điểm thưởng XP</p>
              </div>
              <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200/60">
                +230 XP
              </span>
            </div>

            <div className="space-y-2.5">
              <div 
                onClick={() => toggleQuest(1)}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                  completedQuests[1] ? 'bg-purple-50/60 border-purple-200/80' : 'bg-slate-50 border-slate-200/70'
                }`}
              >
                <CheckCircle2 className={`w-4.5 h-4.5 ${completedQuests[1] ? 'text-purple-600' : 'text-slate-300'}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium ${completedQuests[1] ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    Luyện 20 từ vựng chủ đề Environment
                  </p>
                  <span className="text-[10px] text-purple-600 font-semibold">+50 XP</span>
                </div>
              </div>

              <div 
                onClick={() => toggleQuest(2)}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                  completedQuests[2] ? 'bg-purple-50/60 border-purple-200/80' : 'bg-slate-50 border-slate-200/70'
                }`}
              >
                <CheckCircle2 className={`w-4.5 h-4.5 ${completedQuests[2] ? 'text-purple-600' : 'text-slate-300'}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium ${completedQuests[2] ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    Hoàn thành 1 bài luyện Nghe Section 3
                  </p>
                  <span className="text-[10px] text-purple-600 font-semibold">+100 XP</span>
                </div>
              </div>

              <div 
                onClick={() => toggleQuest(3)}
                className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center gap-3 ${
                  completedQuests[3] ? 'bg-purple-50/60 border-purple-200/80' : 'bg-slate-50 border-slate-200/70'
                }`}
              >
                <CheckCircle2 className={`w-4.5 h-4.5 ${completedQuests[3] ? 'text-purple-600' : 'text-slate-300'}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium ${completedQuests[3] ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                    Tham gia 15 phút phòng AI Speaking
                  </p>
                  <span className="text-[10px] text-purple-600 font-semibold">+80 XP</span>
                </div>
              </div>
            </div>

            {/* Level progress bar */}
            <div className="pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-semibold text-slate-700">Cấp độ 14 (Chiến binh)</span>
                <span className="font-bold text-purple-700">680 / 1000 XP</span>
              </div>
              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                <div className="bg-gradient-to-r from-purple-700 to-indigo-600 h-full rounded-full w-[68%]" />
              </div>
            </div>
          </div>

          {/* Quick Support Card */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 to-purple-950 text-white shadow-md space-y-3">
            <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4" />
              <span>DUNGlish Pro Member</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Bạn đang sử dụng gói học tương tác WebRTC không giới hạn. Gặp trở ngại kết nối?
            </p>
            <Button
              size="sm"
              onClick={() => navigate('/meet')}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold rounded-xl"
            >
              Kiểm tra đường truyền WebRTC
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
