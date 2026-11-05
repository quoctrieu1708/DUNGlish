import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, BookOpen, FileText, Video } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { statisticsApi, AdminStats } from '../../api/statisticsApi';
import { userApi } from '../../api/userApi';
import { User } from '../../types';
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

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [recentUsers, setRecentUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      setIsLoading(true);
      const [data, usersRes] = await Promise.all([
        statisticsApi.getAdminStats().catch(() => null),
        userApi.getUsers({ page: 0, size: 5 }).catch(() => ({ content: [] })),
      ]);
      setStats(data);
      setRecentUsers(usersRes.content || []);
    } catch (err) {
      console.error('Failed to load admin stats', err);
    } finally {
      setIsLoading(false);
    }
  };

  const totalUsers = stats?.totalUsers || 1248;
  const totalStudents = stats?.totalStudents || 1096;
  const totalTeachers = stats?.totalTeachers || 142;
  const totalAdmins = Math.max(1, totalUsers - totalStudents - totalTeachers);

  return (
    <div className="space-y-5" data-node-id="13:233">
      {/* 4 KPI Stat Cards (Figma 13:233) */}
      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            icon={Users}
            delta="+8%"
            value={stats?.totalUsers ?? '1.248'}
            label="Tổng số người dùng"
            onClick={() => navigate('/admin/users')}
          />
          <KpiCard
            icon={BookOpen}
            delta="+2"
            value={stats?.activeClasses ?? 36}
            label="Lớp học đang mở"
            onClick={() => navigate('/admin/classes')}
          />
          <KpiCard
            icon={FileText}
            delta="+14"
            value={stats?.totalExams ?? 214}
            label="Tổng số bài thi"
            onClick={() => navigate('/admin/statistics')}
          />
          <KpiCard
            icon={Video}
            delta="+9%"
            value={stats?.totalClasses ?? '1.092'}
            label="Buổi học trực tuyến"
            onClick={() => navigate('/meet')}
          />
        </div>
      )}

      {/* Two Column Layout (Figma 13:233): Role Distribution + New Registered Users */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column (6 cols): User Distribution by Role */}
        <div className="lg:col-span-6 backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-6 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-6">
          <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
            Phân bố người dùng theo vai trò
          </h3>

          <div className="flex flex-col sm:flex-row items-center gap-8 py-2">
            {/* Donut Chart Visual */}
            <div className="relative w-[176px] h-[176px] rounded-full flex items-center justify-center shrink-0"
              style={{
                background: 'conic-gradient(#8B5CF6 0% 85%, #38BDF8 85% 98%, #D8C6FF 98% 100%)',
              }}
            >
              <div className="w-[124px] h-[124px] rounded-full bg-white flex flex-col items-center justify-center shadow-inner">
                <span className="font-display font-extrabold text-[24px] leading-[30px] text-[#2B1F4B]">
                  {totalUsers}
                </span>
                <span className="text-[12px] text-[#6A5E8E]">người dùng</span>
              </div>
            </div>

            {/* Legend */}
            <div className="flex-1 w-full space-y-3.5">
              <div className="flex items-center justify-between text-[14px]">
                <span className="flex items-center gap-2.5 text-[#2B1F4B] font-medium">
                  <span className="w-3 h-3 rounded-full bg-[#8B5CF6]" />
                  Học viên
                </span>
                <span className="font-semibold text-[#2B1F4B]">{totalStudents}</span>
              </div>
              <div className="flex items-center justify-between text-[14px]">
                <span className="flex items-center gap-2.5 text-[#2B1F4B] font-medium">
                  <span className="w-3 h-3 rounded-full bg-[#38BDF8]" />
                  Giảng viên
                </span>
                <span className="font-semibold text-[#2B1F4B]">{totalTeachers}</span>
              </div>
              <div className="flex items-center justify-between text-[14px]">
                <span className="flex items-center gap-2.5 text-[#2B1F4B] font-medium">
                  <span className="w-3 h-3 rounded-full bg-[#D8C6FF]" />
                  Admin
                </span>
                <span className="font-semibold text-[#2B1F4B]">{totalAdmins}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              onClick={() => navigate('/admin/users')}
              className="bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] rounded-[12px] py-3 px-4 text-[14px] font-semibold text-[#5F34C7] transition-all"
            >
              Thêm người dùng
            </button>
            <button
              onClick={() => navigate('/admin/classes')}
              className="bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] rounded-[12px] py-3 px-4 text-[14px] font-semibold text-[#5F34C7] transition-all"
            >
              Tạo lớp học
            </button>
          </div>
        </div>

        {/* Right Column (6 cols): Newly Registered Users */}
        <div className="lg:col-span-6 backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-6 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B]">
              Người dùng mới đăng ký
            </h3>
            <button
              onClick={() => navigate('/admin/users')}
              className="text-[14px] font-semibold text-[#7544E6] hover:text-[#5F34C7]"
            >
              Xem tất cả
            </button>
          </div>

          <div className="space-y-2.5">
            {(recentUsers.length > 0
              ? recentUsers.slice(0, 5).map((u) => ({
                  id: u.id,
                  name: u.fullName || u.username,
                  email: u.email,
                  role: u.role,
                }))
              : [
                  {
                    id: 1,
                    name: 'Lê Hồng Ngọc',
                    email: 'ngoc.le@gmail.com',
                    role: 'STUDENT',
                  },
                  {
                    id: 2,
                    name: 'Phạm Thu Hà',
                    email: 'thuha.pham@gmail.com',
                    role: 'TEACHER',
                  },
                  {
                    id: 3,
                    name: 'Võ Đức Anh',
                    email: 'ducanh.vo@gmail.com',
                    role: 'STUDENT',
                  },
                  {
                    id: 4,
                    name: 'Đặng Gia Hân',
                    email: 'giahan.dang@gmail.com',
                    role: 'STUDENT',
                  },
                  {
                    id: 5,
                    name: 'Trần Quốc Bảo',
                    email: 'quocbao.tran@gmail.com',
                    role: 'TEACHER',
                  },
                ]
            ).map((u) => {
              const parts = u.name.trim().split(/\s+/);
              const initials =
                parts.length >= 2
                  ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
                  : u.name.slice(0, 2).toUpperCase();
              const isTeacher = u.role === 'TEACHER';

              return (
                <div
                  key={u.id}
                  onClick={() => navigate('/admin/users')}
                  className="bg-[rgba(139,92,246,0.12)] hover:bg-[rgba(139,92,246,0.18)] rounded-[16px] px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-all"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-[40px] h-[40px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center text-white font-semibold text-xs shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-[14px] text-[#2B1F4B] truncate">
                        {u.name}
                      </p>
                      <p className="text-[12px] text-[#6A5E8E] truncate">{u.email}</p>
                    </div>
                  </div>
                  <Badge variant={isTeacher ? 'primary' : 'info'}>
                    {isTeacher ? 'Giảng viên' : u.role === 'ADMIN' ? 'Admin' : 'Học viên'}
                  </Badge>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
