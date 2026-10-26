import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { 
  Users, GraduationCap, Presentation, BookOpen, BarChart3, 
  Video, ShieldCheck, Server, Cpu, Database, Wifi, Plus
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { statisticsApi, AdminStats } from '../../api/statisticsApi';
import { StatCardSkeleton } from '../../components/ui/Skeleton';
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

const AdminDashboard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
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
      {/* Super Admin Hero Banner (Stitch Design) */}
      <div className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-purple-600/15 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl transform translate-x-1/3 -translate-y-1/3 pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-bold text-amber-300">
              <ShieldCheck className="w-4 h-4 text-amber-300" />
              <span>Hệ Thống Quản Trị Cấp Cao (Super Admin Portal)</span>
            </div>
            
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-display tracking-tight text-white leading-tight">
              Bảng Điều Khiển Hệ Thống DUNGlish
            </h1>
            <p className="text-purple-100 text-xs sm:text-sm leading-relaxed opacity-95">
              Chào mừng trở lại, {user?.fullName || 'Super Admin'}. Dưới đây là báo cáo thời gian thực về người dùng, phòng học WebRTC, và tình trạng hạ tầng điện toán đám mây.
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row gap-3">
            <Button
              size="lg"
              onClick={() => navigate('/admin/users')}
              className="bg-white text-purple-700 hover:bg-purple-50 font-display font-bold shadow-lg shadow-black/10 rounded-2xl flex items-center justify-center gap-2 px-6"
            >
              <Plus className="w-4 h-4 text-purple-700" />
              <span>Thêm người dùng</span>
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => navigate('/meet')}
              className="border-white/40 text-white hover:bg-white/10 rounded-2xl font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <Video className="w-4 h-4" />
              <span>Giám sát phòng Meet</span>
            </Button>
          </div>
        </div>
      </div>

      {/* 4 KPI Stat Cards */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          <StatCard
            title={t('dashboard.totalUsers')}
            value={stats?.totalUsers ?? 0}
            subtitle={`Học viên: ${stats?.totalStudents ?? 0} • GV: ${stats?.totalTeachers ?? 0}`}
            icon={Users}
            colorClass="bg-purple-100 text-purple-700"
            gradientClass="bg-purple-500"
            badge="+18% tháng"
            onClick={() => navigate('/admin/users')}
          />
          <StatCard
            title={t('dashboard.totalTeachers')}
            value={stats?.totalTeachers ?? 0}
            subtitle="Giảng viên bản ngữ & chuyên gia"
            icon={Presentation}
            colorClass="bg-indigo-100 text-indigo-700"
            gradientClass="bg-indigo-500"
            onClick={() => navigate('/admin/users')}
          />
          <StatCard
            title={t('dashboard.totalStudents')}
            value={stats?.totalStudents ?? 0}
            subtitle="Tỷ lệ hoạt động 88.5%"
            icon={GraduationCap}
            colorClass="bg-violet-100 text-violet-700"
            gradientClass="bg-violet-500"
            onClick={() => navigate('/admin/users')}
          />
          <StatCard
            title={t('dashboard.activeClasses')}
            value={`${stats?.activeClasses ?? 0} / ${stats?.totalClasses ?? 0}`}
            subtitle="Lớp học đang diễn ra"
            icon={BookOpen}
            colorClass="bg-emerald-100 text-emerald-700"
            gradientClass="bg-emerald-500"
            badge="Đang chạy"
            onClick={() => navigate('/admin/classes')}
          />
        </div>
      )}

      {/* Two Column Layout: Quick Access & Infrastructure Monitor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): Thao tác nhanh quản trị */}
        <div className="lg:col-span-7 space-y-6">
          <Card 
            header={<h3 className="font-display font-bold text-base text-slate-800">Truy cập nhanh quản trị</h3>} 
            className="border border-slate-200/80 bg-white shadow-2xs rounded-2xl"
          >
            <div className="grid grid-cols-2 gap-4 p-2">
              <Button
                variant="outline"
                className="h-24 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/60 transition-all rounded-2xl shadow-2xs"
                onClick={() => navigate('/admin/users')}
              >
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Users className="w-5 h-5" />
                </div>
                <span className="font-display font-semibold text-slate-800 text-xs">Quản lý người dùng</span>
              </Button>

              <Button
                variant="outline"
                className="h-24 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/60 transition-all rounded-2xl shadow-2xs"
                onClick={() => navigate('/admin/classes')}
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                  <BookOpen className="w-5 h-5" />
                </div>
                <span className="font-display font-semibold text-slate-800 text-xs">Quản lý lớp học</span>
              </Button>

              <Button
                variant="outline"
                className="h-24 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/60 transition-all rounded-2xl shadow-2xs"
                onClick={() => navigate('/admin/statistics')}
              >
                <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <span className="font-display font-semibold text-slate-800 text-xs">Thống kê hệ thống</span>
              </Button>

              <Button
                variant="outline"
                className="h-24 flex flex-col items-center justify-center gap-2 border-slate-200 hover:border-purple-500 hover:bg-purple-50/60 transition-all rounded-2xl shadow-2xs"
                onClick={() => navigate('/meet')}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Video className="w-5 h-5" />
                </div>
                <span className="font-display font-semibold text-slate-800 text-xs">Phòng Meet 2.0</span>
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Column (5 cols): Sức khỏe hạ tầng thời gian thực */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 bg-white border border-slate-200/80 rounded-2xl shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Server className="w-4.5 h-4.5 text-purple-700" />
                <h4 className="font-display font-bold text-sm text-slate-900">Giám sát hạ tầng Cloud</h4>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                99.98% Uptime
              </span>
            </div>

            <div className="space-y-3">
              {/* Service 1: Render Docker */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Cpu className="w-4 h-4 text-slate-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-800">Render Docker Backend</p>
                    <p className="text-[10px] text-slate-400">RAM 312MB / 512MB • CPU 16%</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                  Ổn định
                </span>
              </div>

              {/* Service 2: TiDB Cloud Database */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Database className="w-4 h-4 text-slate-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-800">TiDB Cloud Serverless</p>
                    <p className="text-[10px] text-slate-400">MySQL 8.0 • Ping 15ms • 18 Tables</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                  Kết nối
                </span>
              </div>

              {/* Service 3: WebRTC TURNS 443 */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Wifi className="w-4 h-4 text-slate-500" />
                  <div>
                    <p className="text-xs font-bold text-slate-800">WebRTC TURNS Relay</p>
                    <p className="text-[10px] text-slate-400">Port 443 TLS • Băng thông 1.4 Gbps</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200/60">
                  Relay Active
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
              <span>Bảo mật: JWT Stateless + Bucket4j</span>
              <span>Phiên bản v2.5.0</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
