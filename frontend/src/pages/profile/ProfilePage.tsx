import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  User as UserIcon, 
  Lock, 
  Mail, 
  Phone, 
  Shield, 
  Calendar, 
  CheckCircle, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Save, 
  KeyRound
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { profileApi } from '../../api/profileApi';

const ProfilePage: React.FC = () => {
  const { t } = useTranslation();
  const { user, setUser } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'info' | 'password'>('info');

  // Personal Info Form State
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoSuccess, setInfoSuccess] = useState<string | null>(null);
  const [infoError, setInfoError] = useState<string | null>(null);

  // Change Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState<string | null>(null);
  const [pwdError, setPwdError] = useState<string | null>(null);

  // Update Profile Submit
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setInfoLoading(true);
    setInfoSuccess(null);
    setInfoError(null);

    try {
      const updatedUser = await profileApi.updateProfile({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim()
      });
      setUser(updatedUser);
      setInfoSuccess(t('profile.updateSuccess'));
    } catch (err: any) {
      setInfoError(err.response?.data?.message || err.message || 'Có lỗi xảy ra khi cập nhật hồ sơ');
    } finally {
      setInfoLoading(false);
    }
  };

  // Change Password Submit
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdSuccess(null);
    setPwdError(null);

    if (newPassword.length < 6) {
      setPwdError(t('profile.passwordMinLength'));
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwdError(t('profile.passwordMismatch'));
      return;
    }

    setPwdLoading(true);
    try {
      await profileApi.changePassword({
        currentPassword,
        newPassword
      });
      setPwdSuccess(t('profile.passwordSuccess'));
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPwdError(err.response?.data?.message || err.message || 'Mật khẩu hiện tại không chính xác');
    } finally {
      setPwdLoading(false);
    }
  };

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return {
          label: t('roles.admin'),
          bg: 'bg-indigo-100 text-indigo-700 border-indigo-200'
        };
      case 'TEACHER':
        return {
          label: t('roles.teacher'),
          bg: 'bg-purple-100 text-purple-700 border-purple-200'
        };
      default:
        return {
          label: t('roles.student'),
          bg: 'bg-slate-100 text-slate-700 border-slate-200'
        };
    }
  };

  const roleInfo = getRoleBadge(user?.role);
  const userInitial = (user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U').toUpperCase();

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Profile Header Banner */}
      <div className="relative rounded-2xl overflow-hidden bg-white border border-slate-200 shadow-sm">
        <div className="h-32 sm:h-44 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-500"></div>
        <div className="px-6 pb-6 pt-0 sm:pt-2 flex flex-col sm:flex-row items-center sm:items-end gap-5 -mt-16 sm:-mt-20">
          <div className="relative">
            <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 border-4 border-white shadow-md flex items-center justify-center text-white text-4xl sm:text-5xl font-bold">
              {userInitial}
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-800">
                {user?.fullName || user?.username}
              </h1>
              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${roleInfo.bg}`}>
                <Shield className="w-3.5 h-3.5 mr-1" />
                {roleInfo.label}
              </span>
            </div>
            <p className="text-sm text-slate-500 flex items-center justify-center sm:justify-start gap-1.5">
              <span>@{user?.username}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('vi-VN') : 'Đang hoạt động'}
              </span>
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Navigation / Summary */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm space-y-2">
            <button
              onClick={() => setActiveTab('info')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors text-left ${
                activeTab === 'info'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-purple-50 hover:text-purple-600'
              }`}
            >
              <UserIcon className="w-5 h-5 flex-shrink-0" />
              <span>{t('profile.personalInfo')}</span>
            </button>

            <button
              onClick={() => setActiveTab('password')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors text-left ${
                activeTab === 'password'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-purple-50 hover:text-purple-600'
              }`}
            >
              <KeyRound className="w-5 h-5 flex-shrink-0" />
              <span>{t('profile.changePassword')}</span>
            </button>
          </div>

          {/* Quick Account Information Card */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-semibold text-slate-800 text-sm flex items-center gap-2">
              <Shield className="w-4 h-4 text-purple-600" />
              Thông tin hệ thống
            </h3>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500">{t('profile.username')}</span>
                <span className="font-medium text-slate-800 font-mono text-xs">{user?.username}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500">{t('profile.role')}</span>
                <span className="font-medium text-purple-600">{roleInfo.label}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-slate-100">
                <span className="text-slate-500">Trạng thái</span>
                <span className="inline-flex items-center gap-1 text-emerald-600 font-medium text-xs">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Hoạt động
                </span>
              </div>
            </div>
            
            <p className="text-xs text-slate-400 italic">
              {t('profile.cannotChangeUsername')}
            </p>
          </div>
        </div>

        {/* Right Form Container */}
        <div className="lg:col-span-8">
          {activeTab === 'info' ? (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <UserIcon className="w-5 h-5 text-purple-600" />
                  {t('profile.personalInfo')}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {t('profile.subtitle')}
                </p>
              </div>

              {infoSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2 animate-in fade-in">
                  <CheckCircle className="w-5 h-5 flex-shrink-0 text-emerald-600" />
                  <span>{infoSuccess}</span>
                </div>
              )}

              {infoError && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
                  <span>{infoError}</span>
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t('profile.fullName')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <UserIcon className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 text-sm text-slate-800 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t('profile.email')}
                  </label>
                  <div className="relative">
                    <Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 text-sm text-slate-800 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t('profile.phone')}
                  </label>
                  <div className="relative">
                    <Phone className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912345678"
                      className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 text-sm text-slate-800 transition-all"
                    />
                  </div>
                </div>

                <div className="pt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={infoLoading}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-md shadow-purple-600/20 transition-all disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {infoLoading ? t('common.loading') : t('profile.saveChanges')}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <KeyRound className="w-5 h-5 text-purple-600" />
                  {t('profile.changePassword')}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Đảm bảo tài khoản của bạn được an toàn bằng cách sử dụng mật khẩu mạnh
                </p>
              </div>

              {pwdSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2 animate-in fade-in">
                  <CheckCircle className="w-5 h-5 flex-shrink-0 text-emerald-600" />
                  <span>{pwdSuccess}</span>
                </div>
              )}

              {pwdError && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
                  <span>{pwdError}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t('profile.currentPassword')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showCurrentPass ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-11 pr-11 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 text-sm text-slate-800 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPass(!showCurrentPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t('profile.newPassword')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-11 pr-11 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 text-sm text-slate-800 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Tối thiểu 6 ký tự</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    {t('profile.confirmPassword')} <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-11 pr-11 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100 text-sm text-slate-800 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="pt-3 flex justify-end">
                  <button
                    type="submit"
                    disabled={pwdLoading}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl font-medium text-sm text-white bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 shadow-md shadow-purple-600/20 transition-all disabled:opacity-50"
                  >
                    <KeyRound className="w-4 h-4" />
                    {pwdLoading ? t('common.loading') : t('profile.updatePassword')}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
