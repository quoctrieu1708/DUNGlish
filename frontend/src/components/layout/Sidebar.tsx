import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useUiStore } from '../../store/uiStore';
import { cn } from '../../utils/cn';
import { 
  LayoutDashboard, Users, FileText, 
  Video, BarChart3, Presentation, Film, History, User, Flame, Wifi
} from 'lucide-react';

const Sidebar = () => {
  const { t } = useTranslation();
  const { user, isAdmin, isTeacher, isStudent } = useAuth();
  const { sidebarOpen, toggleSidebar } = useUiStore();
  const location = useLocation();

  const getNavItems = () => {
    if (isAdmin) {
      return [
        { path: '/admin/dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { path: '/admin/users', icon: Users, label: t('sidebar.users') },
        { path: '/admin/classes', icon: Presentation, label: t('sidebar.classes') },
        { path: '/meet', icon: Video, label: 'Phòng Meet 2.0', badge: 'LIVE' },
        { path: '/admin/statistics', icon: BarChart3, label: t('sidebar.statistics') },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    if (isTeacher) {
      return [
        { path: '/teacher/dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { path: '/meet', icon: Video, label: 'Phòng Meet 2.0', badge: 'LIVE' },
        { path: '/teacher/meet-history', icon: History, label: 'Lịch sử buổi Meet' },
        { path: '/teacher/classes', icon: Presentation, label: t('sidebar.myClasses') },
        { path: '/teacher/exams', icon: FileText, label: t('sidebar.exams') },
        { path: '/teacher/recordings', icon: Film, label: t('sidebar.recordings') },
        { path: '/teacher/progress', icon: BarChart3, label: t('sidebar.studentProgress') },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    if (isStudent) {
      return [
        { path: '/student/dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { path: '/meet', icon: Video, label: 'Phòng Meet 2.0', badge: 'LIVE' },
        { path: '/student/classes', icon: Presentation, label: t('sidebar.myClasses') },
        { path: '/student/exams', icon: FileText, label: t('sidebar.exams') },
        { path: '/student/recordings', icon: Film, label: t('sidebar.recordings') },
        { path: '/student/progress', icon: BarChart3, label: t('sidebar.progress') },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    return [];
  };

  const navItems = getNavItems();

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-20 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-0 left-0 h-screen w-64 bg-white border-r border-slate-200/80 z-30 transition-transform duration-300 ease-in-out flex flex-col shadow-xs",
          !sidebarOpen && "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center px-5 border-b border-slate-200/80">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 flex items-center justify-center mr-3 shadow-md shadow-purple-600/25">
            <Flame className="w-5 h-5 text-white fill-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-display font-black text-xl tracking-tight text-purple-700 leading-none">
              DUNG<span className="text-amber-500">lish</span>
            </span>
            <span className="text-[10px] tracking-wider uppercase font-semibold text-slate-400 mt-0.5">
              EdTech WebRTC v2.5
            </span>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto py-5 px-3.5 space-y-1.5 scrollbar-hide">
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
                  "flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group",
                  isActive 
                    ? "bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/20 font-semibold"
                    : "text-slate-600 hover:bg-purple-50/70 hover:text-purple-700"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon className={cn("w-4.5 h-4.5 transition-colors", isActive ? "text-white" : "text-slate-400 group-hover:text-purple-600")} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={cn(
                    "text-[10px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider",
                    isActive ? "bg-white/20 text-white" : "bg-rose-100 text-rose-600 animate-pulse"
                  )}>
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Server Status & User Profile Box */}
        <div className="p-3.5 border-t border-slate-200/80 space-y-2 bg-slate-50/50">
          <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-emerald-50/70 border border-emerald-200/60 text-[11px] font-medium text-emerald-700">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
              <span>WebRTC TURNS 443</span>
            </span>
            <span className="font-mono font-semibold text-[10px]">Online</span>
          </div>

          <div className="flex items-center gap-3 px-3 py-2.5 bg-white rounded-xl border border-slate-200/70 shadow-2xs">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold bg-gradient-to-tr from-purple-700 to-indigo-600 shadow-sm">
              {(user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U').toUpperCase()}
            </div>
            <div className="overflow-hidden flex-1 min-w-0">
              <p className="text-xs font-bold text-slate-800 truncate">{user?.fullName || user?.username}</p>
              <p className="text-[10px] text-purple-600 font-medium truncate capitalize">{t(`roles.${user?.role.toLowerCase()}`)}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
