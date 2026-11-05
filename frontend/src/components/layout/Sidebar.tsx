import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useUiStore } from '../../store/uiStore';
import { cn } from '../../utils/cn';
import {
  LayoutDashboard,
  Users,
  FileText,
  Video,
  BarChart3,
  BookOpen,
  PlayCircle,
  Clock,
  User,
} from 'lucide-react';

const Sidebar = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, isAdmin, isTeacher, isStudent } = useAuth();
  const { sidebarOpen, toggleSidebar } = useUiStore();
  const location = useLocation();

  const getRoleSubtitle = () => {
    if (isAdmin) return 'Cổng quản trị';
    if (isTeacher) return 'Cổng giảng viên';
    return 'Học tiếng Anh thật dễ';
  };

  const getNavItems = () => {
    if (isAdmin) {
      return [
        { path: '/admin/dashboard', icon: LayoutDashboard, label: 'Bảng điều khiển' },
        { path: '/admin/users', icon: Users, label: 'Quản lý người dùng' },
        { path: '/admin/classes', icon: BookOpen, label: 'Quản lý lớp học' },
        { path: '/meet', icon: Video, label: 'Phòng học trực tuyến' },
        { path: '/admin/statistics', icon: BarChart3, label: 'Thống kê hệ thống' },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    if (isTeacher) {
      return [
        { path: '/teacher/dashboard', icon: LayoutDashboard, label: 'Bảng điều khiển' },
        { path: '/teacher/classes', icon: BookOpen, label: 'Lớp học của tôi' },
        { path: '/meet', icon: Video, label: 'Phòng họp trực tuyến' },
        { path: '/teacher/meet-history', icon: Clock, label: 'Lịch sử buổi học' },
        { path: '/teacher/exams', icon: FileText, label: 'Quản lý bài kiểm tra' },
        { path: '/teacher/recordings', icon: PlayCircle, label: 'Bản ghi bài học' },
        { path: '/teacher/progress', icon: BarChart3, label: 'Tiến độ học viên' },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    if (isStudent) {
      return [
        { path: '/student/dashboard', icon: LayoutDashboard, label: 'Bảng điều khiển' },
        { path: '/student/classes', icon: BookOpen, label: 'Lớp học của tôi' },
        { path: '/meet', icon: Video, label: 'Phòng học trực tuyến' },
        { path: '/student/exams', icon: FileText, label: 'Bài kiểm tra' },
        { path: '/student/recordings', icon: PlayCircle, label: 'Bản ghi bài học' },
        { path: '/student/progress', icon: BarChart3, label: 'Tiến độ của tôi' },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    return [];
  };

  const navItems = getNavItems();

  const getInitials = () => {
    const name = user?.fullName || user?.username || 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#2B1F4B]/30 backdrop-blur-sm z-20 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Floating Glass Violet Sidebar (Figma 8:6 / 18:581 / 13:233) */}
      <aside
        className={cn(
          'fixed top-0 left-0 lg:top-5 lg:left-5 h-screen lg:h-[calc(100vh-40px)] w-[272px] z-30 transition-transform duration-300 ease-in-out flex flex-col p-5',
          'backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-r lg:border-[1.5px] border-[rgba(255,255,255,0.85)] lg:rounded-[24px] shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)]',
          !sidebarOpen && '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div
          onClick={() => navigate('/')}
          className="flex items-center gap-3 cursor-pointer shrink-0"
        >
          <div className="w-[44px] h-[44px] rounded-[14px] bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)] shrink-0">
            <span className="font-display font-bold text-[24px] leading-[32px] text-white">
              D
            </span>
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-display font-bold text-[18px] leading-[26px] text-[#2B1F4B] truncate">
              DUNGlish
            </span>
            <span className="text-[12px] leading-[18px] text-[#6A5E8E] truncate">
              {getRoleSubtitle()}
            </span>
          </div>
        </div>

        <div className="h-4 shrink-0" />

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto space-y-2 scrollbar-hide">
          {navItems.map((item) => {
            const isActive = location.pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => {
                  if (sidebarOpen && window.innerWidth < 1024) {
                    toggleSidebar();
                  }
                }}
                className={cn(
                  'flex items-center gap-3 h-[44px] px-[14px] py-[11px] rounded-[12px] font-medium text-[14px] leading-[22px] transition-all duration-200 group',
                  isActive
                    ? 'bg-[rgba(139,92,246,0.92)] text-white shadow-[0px_8px_12px_0px_rgba(139,92,246,0.42)]'
                    : 'text-[#6A5E8E] hover:bg-[rgba(139,92,246,0.10)] hover:text-[#2B1F4B]'
                )}
              >
                <Icon
                  className={cn(
                    'w-5 h-5 shrink-0 transition-colors',
                    isActive ? 'text-white' : 'text-[#6A5E8E] group-hover:text-[#7544E6]'
                  )}
                />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Glass User Card (Figma 8:92) */}
        <div
          onClick={() => navigate('/profile')}
          className="mt-4 bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.20)] transition-colors rounded-[16px] p-3 flex items-center gap-2.5 cursor-pointer shrink-0"
        >
          <div className="w-[40px] h-[40px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center text-white text-[14px] font-semibold shrink-0">
            {getInitials()}
          </div>
          <div className="overflow-hidden flex-1 min-w-0">
            <p className="text-[14px] leading-[22px] font-medium text-[#2B1F4B] truncate">
              {user?.fullName || user?.username}
            </p>
            <p className="text-[12px] leading-[18px] text-[#7544E6] truncate">
              {t(`roles.${user?.role.toLowerCase()}`)}
            </p>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
