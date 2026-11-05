import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Info, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { useNotificationStore } from '../../store/notificationStore';
import { useNotification } from '../../hooks/useNotification';
import { cn } from '../../utils/cn';

export const NotificationBell = () => {
  const navigate = useNavigate();
  useNotification();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotificationStore();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getIcon = (type: string) => {
    switch (type) {
      case 'SUCCESS':
        return <CheckCircle className="w-5 h-5 text-[#10B981]" />;
      case 'WARNING':
        return <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />;
      case 'ERROR':
        return <XCircle className="w-5 h-5 text-[#EF4444]" />;
      default:
        return <Info className="w-5 h-5 text-[#8B5CF6]" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-[40px] h-[40px] flex items-center justify-center text-[#6A5E8E] hover:text-[#7544E6] bg-[rgba(255,255,255,0.78)] border border-[rgba(255,255,255,0.85)] rounded-full transition-colors focus:outline-none"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-[#EF4444] rounded-full border-2 border-white flex items-center justify-center text-[10px] text-white font-bold animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 backdrop-blur-xl bg-[rgba(255,255,255,0.92)] rounded-[20px] shadow-[0px_12px_36px_0px_rgba(139,92,246,0.22)] border-[1.5px] border-[rgba(255,255,255,0.9)] z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
          <div className="p-4 border-b border-[#D8C6FF]/60 flex items-center justify-between bg-[rgba(139,92,246,0.08)]">
            <h3 className="font-display font-bold text-[#2B1F4B]">Thông báo</h3>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllAsRead()}
                className="text-xs text-[#7544E6] hover:text-[#5F34C7] font-semibold flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" /> Đánh dấu đã đọc
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto scrollbar-custom">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-[#6A5E8E] text-sm">
                Không có thông báo nào.
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif.id}
                  className={cn(
                    'p-4 border-b border-[#D8C6FF]/40 hover:bg-[rgba(139,92,246,0.08)] transition-colors cursor-pointer flex gap-3',
                    !notif.isRead && 'bg-[rgba(139,92,246,0.06)]'
                  )}
                  onClick={() => {
                    if (!notif.isRead) markAsRead(notif.id);
                    if (notif.link) {
                      setIsOpen(false);
                      navigate(notif.link);
                    }
                  }}
                >
                  <div className="shrink-0 mt-0.5">{getIcon(notif.type)}</div>
                  <div className="flex-1 min-w-0">
                    <p
                      className={cn(
                        'text-sm text-[#2B1F4B]',
                        !notif.isRead && 'font-semibold'
                      )}
                    >
                      {notif.title}
                    </p>
                    <p className="text-xs text-[#6A5E8E] mt-1 line-clamp-2">
                      {notif.content}
                    </p>
                    <p className="text-[10px] text-[#9A90B8] mt-2">
                      {new Date(notif.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <div className="w-2 h-2 rounded-full bg-[#8B5CF6] shrink-0 mt-1.5" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
