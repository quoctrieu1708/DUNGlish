import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, User as UserIcon, LogOut, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '../../store/uiStore';
import { useAuth } from '../../hooks/useAuth';
import LanguageSwitcher from './LanguageSwitcher';
import { NotificationBell } from './NotificationBell';
import { toast } from '../../store/toastStore';

const Header = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { toggleSidebar } = useUiStore();
  const { user, isAdmin, isTeacher, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');

  const getPageTitle = () => {
    const p = location.pathname;
    if (p.includes('/admin/dashboard')) return 'Bảng điều khiển Quản trị';
    if (p.includes('/admin/users')) return 'Quản lý người dùng';
    if (p.includes('/admin/classes')) return 'Quản lý lớp học';
    if (p.includes('/admin/statistics')) return 'Thống kê hệ thống';
    if (p.includes('/teacher/dashboard')) return 'Bảng điều khiển Giảng viên';
    if (p.includes('/teacher/classes')) return 'Lớp học của tôi';
    if (p.includes('/teacher/exams')) return 'Quản lý bài kiểm tra';
    if (p.includes('/teacher/recordings')) return 'Bản ghi bài học';
    if (p.includes('/teacher/meet-history')) return 'Lịch sử buổi học';
    if (p.includes('/teacher/progress')) return 'Tiến độ học viên';
    if (p.includes('/student/dashboard')) return 'Bảng điều khiển';
    if (p.includes('/student/classes')) return 'Lớp học của tôi';
    if (p.includes('/student/exams')) return 'Bài kiểm tra';
    if (p.includes('/student/recordings')) return 'Bản ghi bài học';
    if (p.includes('/student/progress')) return 'Tiến độ của tôi';
    if (p.includes('/meet')) return 'Phòng họp trực tuyến';
    if (p.includes('/profile')) return 'Hồ sơ cá nhân';
    return 'Bảng điều khiển';
  };

  const formattedDate = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  const getInitials = () => {
    const name = user?.fullName || user?.username || 'U';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      if (isAdmin) navigate('/admin/classes');
      else if (isTeacher) navigate('/teacher/classes');
      else navigate('/student/classes');
    }
  };

  return (
    <header className="px-3 pt-4 pb-3 sm:px-6 lg:pr-6 lg:pl-2 z-20">
      <div className="mx-auto max-w-[1280px] flex items-center justify-between gap-3.5">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            onClick={toggleSidebar}
            className="p-2.5 text-[#2B1F4B] hover:text-[#8B5CF6] bg-[rgba(255,255,255,0.78)] border border-[rgba(255,255,255,0.85)] rounded-[12px] transition-colors focus:outline-none lg:hidden shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h2 className="font-display font-bold text-[20px] sm:text-[24px] leading-[32px] text-[#2B1F4B] truncate">
              {getPageTitle()}
            </h2>
            <p className="text-[12px] leading-[18px] text-[#6A5E8E] truncate">
              {isAdmin ? `Tổng quan hệ thống DUNGlish · ${formattedDate}` : formattedDate}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Glass Search Box (Figma 8:103) */}
          <div className="hidden md:flex items-center gap-2.5 h-[44px] w-[240px] xl:w-[300px] px-4 rounded-[12px] bg-[rgba(255,255,255,0.78)] border border-[rgba(255,255,255,0.85)] shadow-[0px_4px_12px_0px_rgba(139,92,246,0.08)]">
            <Search className="w-5 h-5 text-[#6A5E8E] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder={isTeacher || isAdmin ? 'Tìm nhanh…' : 'Tìm lớp học, bài thi…'}
              className="w-full bg-transparent text-[14px] text-[#2B1F4B] placeholder-[#9A90B8] focus:outline-none"
            />
          </div>

          {/* Primary Quick Meet CTA (Figma 8:109) */}
          <button
            onClick={() => navigate('/meet')}
            className="hidden sm:inline-flex items-center justify-center h-[44px] px-[22px] rounded-[12px] text-[14px] font-semibold bg-[#8B5CF6] hover:bg-[#7544E6] text-white shadow-[0px_8px_16px_0px_rgba(139,92,246,0.42)] transition-all"
          >
            <span>{isTeacher ? 'Mở phòng họp' : 'Vào phòng họp'}</span>
          </button>

          <LanguageSwitcher />

          <NotificationBell />

          <div className="relative">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center focus:outline-none group"
            >
              <div className="w-[40px] h-[40px] rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] flex items-center justify-center text-white font-semibold text-[14px] shadow-[0px_6px_16px_0px_rgba(139,92,246,0.35)] group-hover:scale-105 transition-transform">
                {getInitials()}
              </div>
            </button>

            {dropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 w-56 backdrop-blur-xl bg-[rgba(255,255,255,0.92)] rounded-[20px] shadow-[0px_12px_36px_0px_rgba(139,92,246,0.22)] py-2 border-[1.5px] border-[rgba(255,255,255,0.9)] z-20 animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-3 border-b border-[#D8C6FF]/60">
                    <p className="text-sm font-bold text-[#2B1F4B] truncate">
                      {user?.fullName || user?.username}
                    </p>
                    <p className="text-xs text-[#6A5E8E] truncate">{user?.email}</p>
                    <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[rgba(139,92,246,0.14)] text-[#5F34C7]">
                      {t(`roles.${user?.role.toLowerCase()}`)}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-medium text-[#2B1F4B] hover:bg-[rgba(139,92,246,0.10)] hover:text-[#5F34C7] flex items-center gap-2.5 transition-colors"
                  >
                    <UserIcon className="w-4 h-4 text-[#7544E6]" />
                    {t('sidebar.profile')}
                  </button>
                  <button
                    onClick={() => {
                      setDropdownOpen(false);
                      logout();
                      navigate('/login', { replace: true });
                      toast.info('Đã đăng xuất thành công');
                    }}
                    className="w-full text-left px-4 py-2.5 text-xs font-medium text-[#EF4444] hover:bg-[rgba(239,68,68,0.10)] flex items-center gap-2.5 transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    {t('common.logout')}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
