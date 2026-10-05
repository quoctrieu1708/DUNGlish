import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Users, GraduationCap, Presentation, BookOpen, ChevronRight, BarChart3, Video, Settings } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { statisticsApi, AdminStats } from '../../api/statisticsApi';
import { StatCardSkeleton } from '../../components/ui/Skeleton';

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

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setIsLoading(true);
      const data = await statisticsApi.getAdminStats();
      setStats(data);
    } catch (err) {
      console.error('Failed to load admin stats', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 rounded-3xl p-8 text-white shadow-lg shadow-purple-500/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
        <h1 className="text-3xl font-bold mb-2 relative z-10">{t('dashboard.adminTitle')}</h1>
        <p className="text-purple-100 relative z-10 opacity-95 max-w-xl text-sm leading-relaxed">
          Chào mừng trở lại quản trị viên. Dưới đây là dữ liệu thời gian thực của toàn hệ thống hôm nay.
        </p>
      </div>

      {/* Stats Cards */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title={t('dashboard.totalUsers')}
            value={stats?.totalUsers ?? 0}
            icon={Users}
            colorClass="bg-purple-100 text-purple-700"
            gradientClass="bg-purple-500"
            onClick={() => navigate('/admin/users')}
          />
          <StatCard
            title={t('dashboard.totalTeachers')}
            value={stats?.totalTeachers ?? 0}
            icon={Presentation}
            colorClass="bg-indigo-100 text-indigo-700"
            gradientClass="bg-indigo-500"
            onClick={() => navigate('/admin/users')}
          />
          <StatCard
            title={t('dashboard.totalStudents')}
            value={stats?.totalStudents ?? 0}
            icon={GraduationCap}
            colorClass="bg-violet-100 text-violet-700"
            gradientClass="bg-violet-500"
            onClick={() => navigate('/admin/users')}
          />
          <StatCard
            title={t('dashboard.activeClasses')}
            value={`${stats?.activeClasses ?? 0} / ${stats?.totalClasses ?? 0}`}
            icon={BookOpen}
            colorClass="bg-fuchsia-100 text-fuchsia-700"
            gradientClass="bg-fuchsia-500"
            onClick={() => navigate('/admin/classes')}
          />
        </div>
      )}

      {/* Quick Access */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Truy cập nhanh</h3>} className="border border-slate-200/80 bg-white">
          <div className="grid grid-cols-2 gap-4 p-2">
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all rounded-xl"
              onClick={() => navigate('/admin/users')}
            >
              <Users className="w-6 h-6 text-purple-600" />
              <span className="font-medium text-slate-800 text-sm">Quản lý người dùng</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all rounded-xl"
              onClick={() => navigate('/admin/classes')}
            >
              <BookOpen className="w-6 h-6 text-purple-600" />
              <span className="font-medium text-slate-800 text-sm">Quản lý lớp học</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all rounded-xl"
              onClick={() => navigate('/admin/statistics')}
            >
              <BarChart3 className="w-6 h-6 text-purple-600" />
              <span className="font-medium text-slate-800 text-sm">Thống kê hệ thống</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/50 transition-all rounded-xl"
              onClick={() => navigate('/meet')}
            >
              <Video className="w-6 h-6 text-purple-600" />
              <span className="font-medium text-slate-800 text-sm">Phòng Meet</span>
            </Button>
          </div>
        </Card>

        <Card header={<h3 className="font-semibold text-lg text-slate-800">Thông tin vận hành</h3>} className="border border-slate-200/80 bg-white">
          <div className="p-4 space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-50/60 border border-purple-100/60">
              <span className="text-sm text-slate-600">Trạng thái máy chủ:</span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">Hoạt động bình thường</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-50/60 border border-purple-100/60">
              <span className="text-sm text-slate-600">Môi trường:</span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-purple-100 text-purple-700">Production Free-Tier</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-purple-50/60 border border-purple-100/60">
              <span className="text-sm text-slate-600">Bảo mật:</span>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">Rate Limiting + JWT</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
