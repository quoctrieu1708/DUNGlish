import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Users, GraduationCap, Presentation, BookOpen, ChevronRight, FileText, Video } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { statisticsApi, AdminStats } from '../../api/statisticsApi';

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
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-8 text-white shadow-lg relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2"></div>
        <h1 className="text-3xl font-bold mb-2 relative z-10">{t('dashboard.adminTitle')}</h1>
        <p className="text-indigo-100 relative z-10 opacity-90 max-w-xl">
          Chào mừng trở lại quản trị viên. Dưới đây là dữ liệu thời gian thực của toàn hệ thống hôm nay.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title={t('dashboard.totalUsers')}
          value={isLoading ? '...' : (stats?.totalUsers ?? 0)}
          icon={Users}
          colorClass="bg-blue-100 text-blue-600"
          gradientClass="bg-blue-500"
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title={t('dashboard.totalTeachers')}
          value={isLoading ? '...' : (stats?.totalTeachers ?? 0)}
          icon={Presentation}
          colorClass="bg-teal-100 text-teal-600"
          gradientClass="bg-teal-500"
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title={t('dashboard.totalStudents')}
          value={isLoading ? '...' : (stats?.totalStudents ?? 0)}
          icon={GraduationCap}
          colorClass="bg-sky-100 text-sky-600"
          gradientClass="bg-sky-500"
          onClick={() => navigate('/admin/users')}
        />
        <StatCard
          title={t('dashboard.activeClasses')}
          value={isLoading ? '...' : `${stats?.activeClasses ?? 0} / ${stats?.totalClasses ?? 0}`}
          icon={BookOpen}
          colorClass="bg-purple-100 text-purple-600"
          gradientClass="bg-purple-500"
          onClick={() => navigate('/admin/classes')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Truy cập nhanh</h3>}>
          <div className="grid grid-cols-2 gap-4 p-2">
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-primary-500 hover:bg-primary-50"
              onClick={() => navigate('/admin/users')}
            >
              <Users className="w-6 h-6 text-primary-600" />
              <span className="font-medium text-slate-800">Quản lý người dùng</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-primary-500 hover:bg-primary-50"
              onClick={() => navigate('/admin/classes')}
            >
              <BookOpen className="w-6 h-6 text-purple-600" />
              <span className="font-medium text-slate-800">Quản lý lớp học</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-primary-500 hover:bg-primary-50"
              onClick={() => navigate('/admin/stats')}
            >
              <GraduationCap className="w-6 h-6 text-teal-600" />
              <span className="font-medium text-slate-800">Thống kê hệ thống</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-primary-500 hover:bg-primary-50"
              onClick={() => navigate('/admin/settings')}
            >
              <Presentation className="w-6 h-6 text-amber-600" />
              <span className="font-medium text-slate-800">Cài đặt hệ thống</span>
            </Button>
          </div>
        </Card>

        <Card header={<h3 className="font-semibold text-lg text-slate-800">Học liệu & Thi cử</h3>}>
          <div className="grid grid-cols-2 gap-4 p-4">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-4">
              <div className="p-3 bg-amber-100 text-amber-600 rounded-lg">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Tổng bài kiểm tra</p>
                <p className="text-2xl font-bold text-slate-800">{stats?.totalExams ?? 0}</p>
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-center gap-4">
              <div className="p-3 bg-sky-100 text-sky-600 rounded-lg">
                <Video className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Bản ghi bài giảng</p>
                <p className="text-2xl font-bold text-slate-800">{stats?.totalRecordings ?? 0}</p>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
