import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, User as UserIcon, LogOut, Video } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useUiStore } from '../../store/uiStore';
import { useAuth } from '../../hooks/useAuth';
import LanguageSwitcher from './LanguageSwitcher';
import { NotificationBell } from './NotificationBell';
import { toast } from '../../store/toastStore';

const Header = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { toggleSidebar } = useUiStore();
  const { user, logout } = useAuth();
  const [dropdownOpen, setDropdownOpen] = React.useState(false);

  return (
    <header className="h-16 bg-white/95 backdrop-blur-md border-b border-purple-100/80 flex items-center justify-between px-4 sm:px-6 z-30 sticky top-0 shadow-2xs">
      <div className="flex items-center gap-4">
        <button
          onClick={toggleSidebar}
          className="p-2 -ml-2 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors focus:outline-none lg:hidden"
        >
          <Menu className="w-6 h-6" />
        </button>
        <div className="hidden sm:block">
          <h2 className="text-base font-semibold text-slate-800">
            {t('common.welcome')}, <span className="text-purple-700 font-bold">{user?.fullName || user?.username}</span>
          </h2>
          <p className="text-xs text-slate-400">DUNGlish — Nâng tầm tiếng Anh với công nghệ WebRTC & AI</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Quick Meet Shortcut Button */}
        <button
          onClick={() => navigate('/meet')}
          className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200/80 transition-all shadow-2xs hover:shadow-xs"
        >
          <Video className="w-3.5 h-3.5 text-purple-700" />
          <span>Vào phòng Meet</span>
        </button>

        <LanguageSwitcher />
        
        <NotificationBell />

        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 focus:outline-none group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-sm group-hover:scale-105 transition-transform">
              {(user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U').toUpperCase()}
            </div>
          </button>

          {dropdownOpen && (
            <>
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setDropdownOpen(false)}
              ></div>
              <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl py-2 border border-slate-100 z-20 animate-in fade-in slide-in-from-top-2">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <p className="text-sm font-bold text-slate-800 truncate">{user?.fullName || user?.username}</p>
                  <p className="text-xs text-slate-400 truncate">{user?.email}</p>
                  <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700">
                    {t(`roles.${user?.role.toLowerCase()}`)}
                  </span>
                </div>
                <button 
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/profile');
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-700 flex items-center gap-2 transition-colors"
                >
                  <UserIcon className="w-4 h-4" />
                  {t('sidebar.profile')}
                </button>
                <button 
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                    navigate('/login', { replace: true });
                    toast.info('Đã đăng xuất thành công');
                  }}
                  className="w-full text-left px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  {t('common.logout')}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
