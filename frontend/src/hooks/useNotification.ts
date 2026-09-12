import { useEffect } from 'react';
import { useNotificationStore } from '../store/notificationStore';
import { useWebSocket } from './useWebSocket';
import { useAuthStore } from '../store/authStore';

export const useNotification = () => {
  const { user } = useAuthStore();
  const { addNotification, fetchUnreadCount, fetchNotifications } = useNotificationStore();

  useWebSocket(user ? `/user/${user.id}/queue/notifications` : undefined, (message) => {
    // Expected message: Notification object
    addNotification(message);
  });

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      fetchNotifications();
    }
  }, [user, fetchUnreadCount, fetchNotifications]);
};
