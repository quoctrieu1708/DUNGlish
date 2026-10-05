import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../hooks/useAuth';
import { useUiStore } from '../../store/uiStore';
import { cn } from '../../utils/cn';
import { 
  LayoutDashboard, Users, BookOpen, FileText, 
  Video, BarChart3, Settings, BookMarked,
  Target, Presentation, GraduationCap, Film, History, User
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
        { path: '/meet', icon: Video, label: 'Phòng Meet' },
        { path: '/admin/statistics', icon: BarChart3, label: t('sidebar.statistics') },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    if (isTeacher) {
      return [
        { path: '/teacher/dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { path: '/meet', icon: Video, label: 'Phòng Meet' },
        { path: '/teacher/meet-history', icon: History, label: 'Lịch sử buổi Meet' },
        { path: '/teacher/classes', icon: Presentation, label: t('sidebar.myClasses') },
        { path: '/teacher/exams', icon: FileText, label: t('sidebar.exams') },
        { path: '/teacher/recordings', icon: Film, label: t('sidebar.recordings') },
        { path: '/teacher/progress', icon: Target, label: t('sidebar.studentProgress') },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    if (isStudent) {
      return [
        { path: '/student/dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
        { path: '/meet', icon: Video, label: 'Phòng Meet' },
        { path: '/student/classes', icon: Presentation, label: t('sidebar.myClasses') },
        { path: '/student/exams', icon: FileText, label: t('sidebar.exams') },
        { path: '/student/recordings', icon: Film, label: t('sidebar.recordings') },
        { path: '/student/progress', icon: Target, label: t('sidebar.progress') },
        { path: '/profile', icon: User, label: 'Hồ sơ cá nhân' },
      ];
    }
    return [];
  };

  const navItems = getNavItems();

  const getAccentColor = () => {
    return 'from-purple-600 to-indigo-600';
  };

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
          "fixed top-0 left-0 h-screen w-64 bg-white border-r border-slate-200 z-30 transition-transform duration-300 ease-in-out flex flex-col",
          !sidebarOpen && "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="h-16 flex items-center px-6 border-b border-slate-200">
          <div className={cn("w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center mr-3 shadow-sm", getAccentColor())}>
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl text-slate-800 tracking-tight">ETM</span>
        </div>

        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1 scrollbar-hide">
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
                  "flex items-center gap-3 px-4 py-3 rounded-xl font-medium transition-all duration-200",
                  isActive 
                    ? cn("bg-gradient-to-r text-white shadow-md", getAccentColor())
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <Icon className={cn("w-5 h-5", isActive ? "text-white" : "text-slate-400")} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200">
          <div className="flex items-center gap-3 px-4 py-3 bg-slate-50 rounded-xl">
            <div className={cn("w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold bg-gradient-to-br", getAccentColor())}>
              {user?.role.substring(0, 1)}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-slate-800 truncate">{t(`roles.${user?.role.toLowerCase()}`)}</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
