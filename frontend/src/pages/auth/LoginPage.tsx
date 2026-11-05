import React, { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Video, FileText, Play, Eye, EyeOff } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api/authApi';
import { toast } from '../../store/toastStore';

const LoginPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login, isAuthenticated } = useAuthStore();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('student1');
  const [password, setPassword] = useState('student123');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const performLogin = async (u: string, p: string) => {
    setIsLoading(true);
    setError('');
    try {
      const response = await authApi.login({ username: u.trim(), password: p });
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
        setError('Không thể kết nối đến máy chủ Backend. Vui lòng kiểm tra kết nối hoặc đợi máy chủ khởi động.');
      } else if (err.response.status === 404) {
        setError('Không tìm thấy API đăng nhập (404).');
      } else if (err.response.status === 401 || err.response.status === 400) {
        setError(t('auth.loginError') || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
      } else {
        setError(err.response?.data?.message || t('auth.loginError') || 'Đăng nhập thất bại.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError(t('validation.required') || 'Vui lòng nhập đầy đủ thông tin');
      return;
    }
    if (mode === 'register') {
      toast.info('Tài khoản học viên mặc định đã sẵn sàng. Đang đăng nhập cho bạn...');
    }
    await performLogin(username, password);
  };

  const fillDemo = (u: string, p: string) => {
    setMode('login');
    setUsername(u);
    setPassword(p);
    setError('');
    performLogin(u, p);
  };

  const handleGoogleLogin = () => {
    toast.info('Đang đăng nhập nhanh bằng tài khoản Học viên Demo...');
    fillDemo('student1', 'student123');
  };

  return (
    <div
      className="min-h-screen bg-gradient-to-b from-white to-[#F4EFFF] flex flex-col lg:flex-row gap-5 items-stretch p-4 sm:p-5 relative overflow-hidden text-[#2B1F4B]"
      data-node-id="9:132"
    >
      {/* Ambient Background Blobs (Figma 9:133 - 9:135) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute left-[55%] -top-28 w-[520px] h-[520px] rounded-full bg-[#8B5CF6]/20 blur-[110px]" />
        <div className="absolute right-[-100px] bottom-[-120px] w-[520px] h-[520px] rounded-full bg-[#38BDF8]/22 blur-[110px]" />
        <div className="absolute left-[48%] top-[42%] w-[400px] h-[400px] rounded-full bg-[#C4B5FD]/25 blur-[100px]" />
      </div>

      {/* Left Brand Panel (Figma 9:136) */}
      <div className="relative z-10 w-full lg:w-[48%] xl:w-[700px] shrink-0 rounded-[24px] bg-gradient-to-r from-[#8B5CF6] via-[#A47FFB] to-[#38BDF8] p-7 sm:p-12 shadow-[0px_8px_24px_0px_rgba(139,92,246,0.42)] overflow-hidden flex flex-col justify-between gap-6 text-white">
        {/* Decorative Translucent Orbs (Figma 9:137 - 9:139) */}
        <div className="pointer-events-none absolute left-[380px] -top-[120px] w-[380px] h-[380px] rounded-full bg-white/14" />
        <div className="pointer-events-none absolute left-[420px] top-[520px] w-[300px] h-[300px] rounded-full bg-white/12" />
        <div className="pointer-events-none absolute -left-[80px] top-[640px] w-[220px] h-[220px] rounded-full bg-white/10" />

        {/* Logo (Figma 9:140) */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-[48px] h-[48px] rounded-[15px] bg-[rgba(255,255,255,0.28)] border border-[rgba(255,255,255,0.7)] flex items-center justify-center shrink-0">
            <span className="font-display font-bold text-[24px] leading-[32px] text-white">
              D
            </span>
          </div>
          <span className="font-display font-bold text-[24px] leading-[32px] text-white">
            DUNGlish
          </span>
        </div>

        {/* Hero Copy (Figma 9:145 - 9:146) */}
        <div className="relative z-10 space-y-4 my-auto py-2">
          <h1 className="font-display font-extrabold text-[30px] sm:text-[40px] xl:text-[44px] leading-[1.22] text-white tracking-tight">
            Học tiếng Anh trực tuyến cùng giảng viên mỗi ngày
          </h1>
          <p className="text-[14px] leading-[22px] text-white/92 max-w-xl">
            Phòng học WebRTC, luyện thi quốc tế và bản ghi bài giảng — gói gọn trong một nền tảng.
          </p>
        </div>

        {/* 3 Glass Feature Cards (Figma 9:148, 9:157, 9:170) */}
        <div className="relative z-10 space-y-3.5">
          <div className="backdrop-blur-[10px] bg-[rgba(255,255,255,0.2)] border-[1.2px] border-[rgba(255,255,255,0.55)] rounded-[16px] px-[18px] py-[16px] flex items-center gap-[14px]">
            <div className="w-[44px] h-[44px] rounded-[12px] bg-[rgba(255,255,255,0.9)] flex items-center justify-center shrink-0 text-[#7544E6]">
              <Video className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[14px] leading-[22px] text-white">
                Phòng học trực tuyến WebRTC
              </p>
              <p className="text-[12px] leading-[18px] text-white/90">
                Video HD, chia sẻ màn hình, bảng trắng, chat thời gian thực
              </p>
            </div>
          </div>

          <div className="backdrop-blur-[10px] bg-[rgba(255,255,255,0.2)] border-[1.2px] border-[rgba(255,255,255,0.55)] rounded-[16px] px-[18px] py-[16px] flex items-center gap-[14px]">
            <div className="w-[44px] h-[44px] rounded-[12px] bg-[rgba(255,255,255,0.9)] flex items-center justify-center shrink-0 text-[#7544E6]">
              <FileText className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[14px] leading-[22px] text-white">
                Luyện thi 6 dạng câu hỏi
              </p>
              <p className="text-[12px] leading-[18px] text-white/90">
                Chống gian lận, chấm tự động và nhận xét từ giảng viên
              </p>
            </div>
          </div>

          <div className="backdrop-blur-[10px] bg-[rgba(255,255,255,0.2)] border-[1.2px] border-[rgba(255,255,255,0.55)] rounded-[16px] px-[18px] py-[16px] flex items-center gap-[14px]">
            <div className="w-[44px] h-[44px] rounded-[12px] bg-[rgba(255,255,255,0.9)] flex items-center justify-center shrink-0 text-[#7544E6]">
              <Play className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-[14px] leading-[22px] text-white">
                Kho bản ghi bài giảng
              </p>
              <p className="text-[12px] leading-[18px] text-white/90">
                Xem lại mọi buổi học, lưu đám mây và trên thiết bị
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Right Form Area (Figma 9:179) */}
      <div className="relative z-10 flex-1 flex items-center justify-center py-4">
        <div
          className="w-full max-w-[460px] backdrop-blur-[12px] bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[rgba(255,255,255,0.85)] rounded-[24px] p-6 sm:p-9 shadow-[0px_10px_32px_0px_rgba(139,92,246,0.16)] flex flex-col gap-[18px]"
          data-node-id="9:180"
        >
          <div className="space-y-1">
            <h2 className="font-display font-bold text-[24px] leading-[32px] text-[#2B1F4B]">
              {mode === 'login' ? 'Chào mừng trở lại' : 'Tạo tài khoản mới'}
            </h2>
            <p className="text-[14px] leading-[22px] text-[#6A5E8E]">
              {mode === 'login'
                ? 'Đăng nhập để tiếp tục buổi học của bạn'
                : 'Bắt đầu lộ trình chinh phục tiếng Anh cùng DUNGlish'}
            </p>
          </div>

          {/* Segmented Tabs (Figma 9:183) */}
          <div className="bg-[rgba(139,92,246,0.14)] p-1 rounded-[14px] flex items-center w-full">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2.5 px-3 rounded-[11px] text-[14px] leading-[20px] font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-white text-[#5F34C7] shadow-[0px_4px_12px_0px_rgba(139,92,246,0.18)]'
                  : 'text-[#6A5E8E] hover:text-[#2B1F4B]'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2.5 px-3 rounded-[11px] text-[14px] leading-[20px] font-semibold transition-all ${
                mode === 'register'
                  ? 'bg-white text-[#5F34C7] shadow-[0px_4px_12px_0px_rgba(139,92,246,0.18)]'
                  : 'text-[#6A5E8E] hover:text-[#2B1F4B]'
              }`}
            >
              Tạo tài khoản
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-[16px]">
            {mode === 'register' && (
              <div className="flex flex-col gap-2">
                <label className="text-[14px] leading-[22px] font-medium text-[#2B1F4B]">
                  Họ và tên
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nguyễn Minh Anh"
                  className="w-full bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] rounded-[12px] px-4 py-[13px] text-[14px] leading-[22px] text-[#2B1F4B] placeholder-[#9A90B8] focus:outline-none focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
                />
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label
                htmlFor="username"
                className="text-[14px] leading-[22px] font-medium text-[#2B1F4B]"
              >
                Tên đăng nhập
              </label>
              <input
                id="username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                placeholder="Nhập tên đăng nhập"
                className="w-full bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] rounded-[12px] px-4 py-[13px] text-[14px] leading-[22px] text-[#2B1F4B] placeholder-[#9A90B8] focus:outline-none focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
              />
            </div>

            {mode === 'register' && (
              <div className="flex flex-col gap-2">
                <label className="text-[14px] leading-[22px] font-medium text-[#2B1F4B]">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="minhanh@dunglish.vn"
                  className="w-full bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] rounded-[12px] px-4 py-[13px] text-[14px] leading-[22px] text-[#2B1F4B] placeholder-[#9A90B8] focus:outline-none focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
                />
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label
                htmlFor="password"
                className="text-[14px] leading-[22px] font-medium text-[#2B1F4B]"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  placeholder="••••••••"
                  className="w-full bg-[rgba(255,255,255,0.78)] border-[1.5px] border-[#D8C6FF] rounded-[12px] pl-4 pr-11 py-[13px] text-[14px] leading-[22px] text-[#2B1F4B] placeholder-[#9A90B8] focus:outline-none focus:border-[#8B5CF6] focus:ring-2 focus:ring-[#8B5CF6]/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-[#6A5E8E] hover:text-[#2B1F4B]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-[12px] bg-[rgba(239,68,68,0.14)] border border-[#EF4444]/30 text-xs font-medium text-[#EF4444]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-[#8B5CF6] hover:bg-[#7544E6] text-white font-semibold text-[14px] leading-[20px] px-[22px] py-[13px] rounded-[12px] shadow-[0px_8px_16px_0px_rgba(139,92,246,0.42)] transition-all disabled:opacity-60"
            >
              {isLoading
                ? 'Đang xử lý...'
                : mode === 'login'
                ? 'Đăng nhập'
                : 'Tạo tài khoản'}
            </button>
          </form>

          {/* Divider (Figma 9:198) */}
          <div className="flex items-center gap-3 w-full">
            <div className="flex-1 h-px bg-[#D8C6FF]" />
            <span className="text-[12px] leading-[18px] text-[#9A90B8]">hoặc</span>
            <div className="flex-1 h-px bg-[#D8C6FF]" />
          </div>

          {/* Secondary Google Button (Figma 9:202) */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            className="w-full bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.22)] border border-[#D8C6FF] rounded-[12px] px-[22px] py-[12px] text-[14px] leading-[20px] font-semibold text-[#5F34C7] transition-all"
          >
            Đăng nhập bằng Google
          </button>

          {/* Demo Quick Login Box (Figma 9:204) */}
          <div className="bg-[rgba(56,189,248,0.18)] rounded-[16px] px-4 py-3.5 flex flex-col gap-2.5 w-full">
            <p className="font-medium text-[14px] leading-[22px] text-[#2B1F4B]">
              Tài khoản dùng thử nhanh
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => fillDemo('admin', 'admin123')}
                className="bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.24)] border border-[#D8C6FF] rounded-[12px] py-2.5 px-3 text-[13px] font-semibold text-[#5F34C7] transition-all text-center"
              >
                Admin
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => fillDemo('teacher1', 'teacher123')}
                className="bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.24)] border border-[#D8C6FF] rounded-[12px] py-2.5 px-3 text-[13px] font-semibold text-[#5F34C7] transition-all text-center"
              >
                Giáo viên
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => fillDemo('student1', 'student123')}
                className="bg-[rgba(139,92,246,0.14)] hover:bg-[rgba(139,92,246,0.24)] border border-[#D8C6FF] rounded-[12px] py-2.5 px-3 text-[13px] font-semibold text-[#5F34C7] transition-all text-center"
              >
                Học viên
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
