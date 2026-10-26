import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  User, Lock, Eye, EyeOff, Flame, Trophy, Mic, Star, 
  CheckCircle, ShieldCheck, Laptop, ArrowRight
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api/authApi';
import LanguageSwitcher from '../../components/layout/LanguageSwitcher';

const LoginPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuthStore();
  
  const [username, setUsername] = useState('student1');
  const [password, setPassword] = useState('student123');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError(t('validation.required') || 'Vui lòng nhập đầy đủ thông tin');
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
        setError(t('auth.loginError') || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
      } else {
        setError(err.response?.data?.message || t('auth.loginError') || 'Đăng nhập thất bại.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemo = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-screen flex flex-col font-sans bg-slate-50 text-slate-900 selection:bg-purple-600 selection:text-white relative overflow-x-hidden">
      {/* Background radial gradients */}
      <div className="absolute inset-0 pointer-events-none opacity-60">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-300/30 rounded-full blur-[120px]" />
        <div className="absolute bottom-0 right-1/4 w-[450px] h-[450px] bg-indigo-300/30 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 right-10 w-[350px] h-[350px] bg-amber-200/20 rounded-full blur-[100px]" />
      </div>

      {/* Header bar */}
      <header className="w-full bg-white/80 backdrop-blur-md border-b border-slate-200/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-purple-600/30">
              <Flame className="w-5 h-5 fill-white" />
            </div>
            <div className="flex flex-col">
              <span className="font-display font-black text-2xl tracking-tight text-purple-700 leading-none">
                DUNG<span className="text-amber-500">lish</span>
              </span>
              <span className="text-[10px] tracking-widest uppercase font-semibold text-slate-400 mt-0.5">
                EdTech WebRTC Platform
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <span className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200/60 hidden sm:inline-block">
              Hệ Thống Trực Tuyến v2.5
            </span>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center py-8 lg:py-12 px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="w-full max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* CỘT TRÁI: Hero Showcase & Social Proof */}
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6 lg:pr-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100/80 border border-purple-200 text-purple-700 w-fit">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-500 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-purple-600"></span>
              </span>
              <span className="text-xs font-bold tracking-wide uppercase">Lớp học tương tác AI 2025</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display text-slate-900 tracking-tight leading-[1.2]">
                DUNGlish — Học tiếng Anh tương tác <span className="bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 bg-clip-text text-transparent">thế hệ mới</span>
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Chinh phục <strong className="text-slate-800 font-semibold">IELTS 8.0+</strong> & <strong className="text-slate-800 font-semibold">TOEIC 900+</strong> cùng công nghệ AI chấm chữa phát âm chuẩn bản xứ và phòng học WebRTC tương tác 1:1 siêu tốc độ.
              </p>
            </div>

            {/* Bento Showcase Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-base text-slate-800">98.5% Học viên</p>
                    <p className="text-xs text-slate-500">Bứt phá band điểm sau 3 tháng</p>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:shadow-md transition-shadow">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                    <Mic className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-display font-bold text-base text-slate-800">Phòng AI Speaking</p>
                    <p className="text-xs text-slate-500">Sửa ngữ âm từng âm tiết 24/7</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Social Proof */}
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-50/70 via-indigo-50/50 to-slate-50 border border-purple-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex -space-x-2.5 overflow-hidden">
                  <div className="w-9 h-9 rounded-full ring-2 ring-white bg-purple-600 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                    MA
                  </div>
                  <div className="w-9 h-9 rounded-full ring-2 ring-white bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                    TL
                  </div>
                  <div className="w-9 h-9 rounded-full ring-2 ring-white bg-violet-600 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                    HN
                  </div>
                  <div className="w-9 h-9 rounded-full ring-2 ring-white bg-amber-500 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                    +45k
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-amber-500">
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    <Star className="w-3.5 h-3.5 fill-amber-500" />
                    <span className="text-xs font-bold text-slate-800 ml-1">4.9 / 5.0</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">Từ hơn 45.000+ học viên chứng chỉ IELTS/TOEIC</p>
                </div>
              </div>
              <span className="inline-block text-[11px] font-semibold text-purple-700 bg-purple-100/70 px-2.5 py-1 rounded-full shrink-0">
                Đề thi chuẩn 2025
              </span>
            </div>

            {/* Feature badges */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-purple-600" />
                Độ trễ WebRTC &lt; 150ms
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-purple-600" />
                AI chấm bài theo barem IDP &amp; BC
              </span>
              <span className="flex items-center gap-1.5">
                <Laptop className="w-4 h-4 text-purple-600" />
                Đồng bộ đa nền tảng
              </span>
            </div>
          </div>

          {/* CỘT PHẢI: Card Đăng Nhập Cao Cấp */}
          <div className="lg:col-span-6 flex justify-center">
            <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-xl shadow-purple-600/10 border border-slate-200/80 relative overflow-hidden">
              {/* Top Accent Gradient Bar */}
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600" />

              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-700 via-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-600/25 mb-3">
                  <Flame className="w-6 h-6 fill-white" />
                </div>
                <h2 className="text-2xl font-bold font-display text-slate-900 tracking-tight">Chào mừng bạn trở lại</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">Đăng nhập để tiếp tục hành trình nâng tầm tiếng Anh của bạn</p>
              </div>

              {/* Quick Demo Login Chips */}
              <div className="mb-5 p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse" />
                  Chọn nhanh tài khoản Demo:
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => fillDemo('student1', 'student123')}
                    className="py-1.5 px-2 rounded-xl bg-white text-[11px] font-semibold text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-all border border-slate-200/80 shadow-2xs active:scale-95 text-center"
                  >
                    🎓 Học viên
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo('teacher1', 'teacher123')}
                    className="py-1.5 px-2 rounded-xl bg-white text-[11px] font-semibold text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-all border border-slate-200/80 shadow-2xs active:scale-95 text-center"
                  >
                    👩‍🏫 Giáo viên
                  </button>
                  <button
                    type="button"
                    onClick={() => fillDemo('admin', 'admin123')}
                    className="py-1.5 px-2 rounded-xl bg-white text-[11px] font-semibold text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-all border border-slate-200/80 shadow-2xs active:scale-95 text-center"
                  >
                    🛡️ Quản trị
                  </button>
                </div>
              </div>

              {/* Form Đăng Nhập */}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700" htmlFor="username">
                    Tên đăng nhập hoặc Email
                  </label>
                  <div className="relative rounded-xl shadow-2xs">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      disabled={isLoading}
                      placeholder="student1 / teacher1 / admin"
                      className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/20 transition-all font-sans"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700" htmlFor="password">
                    Mật khẩu
                  </label>
                  <div className="relative rounded-xl shadow-2xs">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={isLoading}
                      placeholder="••••••••••••"
                      className="block w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:ring-2 focus:ring-purple-600/20 transition-all font-sans"
                    />
                    <button
                      type="button"
                      aria-label="Toggle password"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-purple-600 transition-colors focus:outline-none"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-purple-600 focus:ring-purple-500 cursor-pointer"
                    />
                    <span className="text-xs text-slate-600">Ghi nhớ đăng nhập</span>
                  </label>
                  <span className="text-xs font-semibold text-purple-700 hover:text-purple-800 cursor-pointer hover:underline">
                    Quên mật khẩu?
                  </span>
                </div>

                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-600 font-medium leading-relaxed">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-display font-bold text-sm text-white bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 hover:opacity-95 active:scale-[0.98] shadow-lg shadow-purple-600/25 hover:shadow-purple-600/40 transition-all duration-200 disabled:opacity-75 disabled:cursor-not-allowed"
                >
                  <span>{isLoading ? 'Đang xác thực thông tin...' : 'Đăng nhập vào hệ thống'}</span>
                  {!isLoading && <ArrowRight className="w-4 h-4" />}
                </button>
              </form>

              <div className="mt-5 text-center">
                <p className="text-xs text-slate-500">
                  Chưa có tài khoản?{' '}
                  <span className="font-bold text-purple-700 hover:text-purple-800 hover:underline cursor-pointer">
                    Đăng ký học thử miễn phí ngay
                  </span>
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-white/70 border-t border-slate-200/60 py-4 text-xs text-slate-500 font-sans">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">DUNGlish EdTech Inc.</span>
            <span>© 2025. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <span className="flex items-center gap-1 text-slate-600">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              Bảo mật SSL 256-bit
            </span>
            <span>•</span>
            <span>Chứng nhận ISO/IEC 27001</span>
            <span>•</span>
            <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600 text-[10px]">v2.5.0</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LoginPage;
