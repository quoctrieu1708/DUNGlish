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
      const response = await authApi.login({ username, password });
      login(response.token, response.user);
      
      const role = response.user.role;
      if (role === 'ADMIN') navigate('/admin/dashboard');
      else if (role === 'TEACHER') navigate('/teacher/dashboard');
      else navigate('/student/dashboard');
    } catch (err) {
      setError(t('auth.loginError'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-primary-200/50 rounded-full blur-3xl mix-blend-multiply animate-blob"></div>
      <div className="absolute top-[20%] right-[-10%] w-96 h-96 bg-purple-200/50 rounded-full blur-3xl mix-blend-multiply animate-blob animation-delay-2000"></div>
      <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-sky-200/50 rounded-full blur-3xl mix-blend-multiply animate-blob animation-delay-4000"></div>

      <div className="absolute top-6 right-6">
        <LanguageSwitcher />
      </div>

      <div className="w-full max-w-md bg-white/80 backdrop-blur-xl p-8 rounded-3xl shadow-2xl border border-white/50 animate-in zoom-in-95 duration-500">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-primary-600 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg mb-4 transform -rotate-6">
            <GraduationCap className="w-8 h-8 text-white transform rotate-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-800 text-center">ETM</h1>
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
            <div className="p-3 bg-danger-50 border border-danger-200 rounded-xl">
              <p className="text-sm text-danger-600 text-center">{error}</p>
            </div>
          )}

          <Button
            type="submit"
            fullWidth
            isLoading={isLoading}
            className="mt-2 py-6 text-lg"
          >
            {t('auth.loginButton')}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default LoginPage;
