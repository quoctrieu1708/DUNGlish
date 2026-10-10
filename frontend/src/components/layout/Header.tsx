import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, User as UserIcon, LogOut } from 'lucide-react';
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
          <h2 className="text-lg font-semibold text-slate-800">
            {t('common.welcome')}, <span className="text-purple-600 font-bold">{user?.fullName}</span>
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <LanguageSwitcher />
        
        <NotificationBell />

        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="flex items-center gap-2 focus:outline-none"
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center justify-center text-white font-medium shadow-sm">
              {(user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U').toUpperCase()}
            </div>
          </button>

          {dropdownOpen && (
            <>
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setDropdownOpen(false)}
              ></div>
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg py-2 border border-slate-100 z-20 animate-in fade-in slide-in-from-top-2">
                <div className="px-4 py-2 border-b border-slate-100">
                  <p className="text-sm font-medium text-slate-800 truncate">{user?.fullName}</p>
                  <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                </div>
                <button 
                  onClick={() => {
                    setDropdownOpen(false);
                    navigate('/profile');
                  }}
                  className="w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition-colors"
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
                  className="w-full text-left px-4 py-2 text-sm text-danger-600 hover:bg-danger-50 flex items-center gap-2 transition-colors"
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
