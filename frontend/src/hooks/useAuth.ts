import { useAuthStore } from '../store/authStore';

export const useAuth = () => {
  const { user, token, isAuthenticated, isLoading, login, logout } = useAuthStore();
  
  return {
    user,
    token,
    isAuthenticated,
    isLoading,
    login,
    logout,
    isAdmin: user?.role === 'ADMIN',
    isTeacher: user?.role === 'TEACHER',
    isStudent: user?.role === 'STUDENT',
  };
};
