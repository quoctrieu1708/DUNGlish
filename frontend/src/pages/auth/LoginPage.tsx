import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Lock, GraduationCap } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api/authApi';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import LanguageSwitcher from '../../components/layout/LanguageSwitcher';

const LoginPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuthStore();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError(t('validation.required'));
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await authApi.login({ username: username.trim(), password });
      if (!response || !response.token || !response.user) {
        throw new Error('Phản hồi từ máy chủ không hợp lệ. Vui lòng thử lại sau ít giây.');
      }
      login(response.token, response.user);
      
      const role = response.user.role;
      if (role === 'ADMIN') navigate('/admin/dashboard');
      else if (role === 'TEACHER') navigate('/teacher/dashboard');
      else navigate('/student/dashboard');
    } catch (err: any) {
      if (!err.response) {
        setError('Không thể kết nối đến máy chủ Backend. Vui lòng kiểm tra biến VITE_API_URL hoặc đợi Render khởi động (Cold Start 45-60s).');
      } else if (err.response.status === 404) {
        setError('Không tìm thấy API đăng nhập (404). Vui lòng kiểm tra biến VITE_API_URL trên Vercel và bấm Redeploy.');
      } else if (err.response.status === 401 || err.response.status === 400) {
        setError(t('auth.loginError'));
      } else {
        setError(err.response?.data?.message || t('auth.loginError'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-violet-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-purple-200/40 rounded-full blur-3xl mix-blend-multiply animate-blob"></div>
      <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-violet-200/30 rounded-full blur-3xl mix-blend-multiply animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-indigo-100/50 rounded-full blur-3xl mix-blend-multiply animate-blob animation-delay-4000"></div>

      <div className="absolute top-6 right-6">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-md bg-white/90 backdrop-blur-xl p-8 rounded-3xl shadow-xl border border-purple-100 animate-in zoom-in-95 duration-500">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/20 mb-4 transform -rotate-6">
            <GraduationCap className="w-8 h-8 text-white transform rotate-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 text-center tracking-tight">ETM</h1>
          <p className="text-slate-500 text-sm mt-1">{t('auth.loginTitle')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label={t('auth.username')}
            icon={<User className="w-5 h-5" />}
            placeholder={t('auth.username')}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={isLoading}
            variant="filled"
          />

          <Input
            type="password"
            label={t('auth.password')}
            icon={<Lock className="w-5 h-5" />}
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            variant="filled"
          />

          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl">
              <p className="text-sm text-rose-600 text-center">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            fullWidth
            isLoading={isLoading}
            className="mt-2 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-semibold rounded-xl shadow-md shadow-purple-500/20"
          >
            {t('auth.loginButton')}
          </Button>

          {/* Quick Fill Test Accounts */}
          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs text-center text-slate-400 font-medium mb-2.5">
              Tài khoản thử nghiệm nhanh
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => { setUsername('admin'); setPassword('admin123'); }}
                className="py-1.5 px-2 bg-purple-50 hover:bg-purple-100 border border-purple-200/60 rounded-lg text-xs font-medium text-purple-700 transition-colors"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => { setUsername('teacher1'); setPassword('teacher123'); }}
                className="py-1.5 px-2 bg-violet-50 hover:bg-violet-100 border border-violet-200/60 rounded-lg text-xs font-medium text-violet-700 transition-colors"
              >
                Giáo viên
              </button>
              <button
                type="button"
                onClick={() => { setUsername('student1'); setPassword('student123'); }}
                className="py-1.5 px-2 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/60 rounded-lg text-xs font-medium text-indigo-700 transition-colors"
              >
                Học viên
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
