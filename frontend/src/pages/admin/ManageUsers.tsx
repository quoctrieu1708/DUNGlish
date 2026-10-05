import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Search, Edit2, Trash2, AlertCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Table, Column } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { Modal } from '../../components/ui/Modal';
import { Tabs } from '../../components/ui/Tabs';
import { userApi } from '../../api/userApi';
import { User, Role } from '../../types';
import { ROLE_LABELS, ROLE_COLORS } from '../../utils/constants';
import { toast } from '../../store/toastStore';
import { confirmDialog } from '../../store/confirmStore';

const ManageUsers = () => {
  const { t } = useTranslation();
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [page, setPage] = useState(0);
  const [size] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  const [activeTab, setActiveTab] = useState('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Modal & form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    fullName: '',
    phone: '',
    role: 'STUDENT' as Role,
    enabled: true
  });

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchUsers();
  }, [page, activeTab, debouncedSearch]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const params: any = { page, size };
      if (activeTab !== 'ALL') params.role = activeTab;
      if (debouncedSearch) params.search = debouncedSearch;

      const response = await userApi.getUsers(params);
      setUsers(response.content);
      setTotalElements(response.totalElements);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setIsEditMode(false);
    setSelectedUserId(null);
    setFormData({
      username: '',
      email: '',
      password: '',
      fullName: '',
      phone: '',
      role: 'STUDENT',
      enabled: true
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (user: User) => {
    setIsEditMode(true);
    setSelectedUserId(user.id);
    setFormData({
      username: user.username,
      email: user.email,
      password: '',
      fullName: user.fullName,
      phone: user.phone || '',
      role: user.role,
      enabled: user.enabled
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');

    if (!formData.fullName.trim()) {
      setFormError('Vui lòng nhập họ và tên');
      return;
    }
    if (!formData.email.trim()) {
      setFormError('Vui lòng nhập email');
      return;
    }

    if (!isEditMode) {
      if (!formData.username.trim() || formData.username.length < 3) {
        setFormError('Tên đăng nhập phải có ít nhất 3 ký tự');
        return;
      }
      if (!formData.password || formData.password.length < 6) {
        setFormError('Mật khẩu phải có ít nhất 6 ký tự');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (isEditMode && selectedUserId) {
        await userApi.updateUser(selectedUserId, {
          fullName: formData.fullName,
          email: formData.email,
          phone: formData.phone,
          enabled: formData.enabled
        });
      } else {
        await userApi.createUser({
          username: formData.username,
          email: formData.email,
          password: formData.password,
          fullName: formData.fullName,
          phone: formData.phone,
          role: formData.role
        });
      }
      setIsModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi lưu người dùng. Vui lòng thử lại.';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    const confirmed = await confirmDialog({
      title: 'Xóa người dùng',
      message: `Bạn có chắc chắn muốn xóa người dùng "${user.fullName}" (${user.username})?`,
      confirmText: 'Xóa người dùng',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      await userApi.deleteUser(user.id);
      toast.success('Đã xóa người dùng thành công!');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa người dùng này.');
    }
  };

  const columns: Column<User>[] = [
    {
      key: 'fullName',
      header: t('users.table.name'),
      render: (user) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-semibold uppercase">
            {user.fullName.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-slate-900">{user.fullName}</p>
            <p className="text-xs text-slate-500">{user.email}</p>
          </div>
        </div>
      )
    },
    { key: 'username', header: t('users.table.username') },
    {
      key: 'role',
      header: t('users.table.role'),
      render: (user) => (
        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${ROLE_COLORS[user.role]}`}>
          {ROLE_LABELS[user.role]}
        </span>
      )
    },
    {
      key: 'enabled',
      header: t('users.table.status'),
      render: (user) => (
        <Badge variant={user.enabled ? 'success' : 'danger'} dot>
          {user.enabled ? t('users.enabled') : t('users.disabled')}
        </Badge>
      )
    },
    {
      key: 'actions',
      header: t('users.table.actions'),
      render: (user) => (
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-8 h-8 p-0 text-primary-600 hover:bg-primary-50"
            onClick={() => handleOpenEditModal(user)}
            title="Chỉnh sửa"
          >
            <Edit2 className="w-4 h-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-8 h-8 p-0 text-danger-600 hover:bg-danger-50"
            onClick={() => handleDeleteUser(user)}
            title="Xóa"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )
    }
  ];

  const tabs = [
    { id: 'ALL', label: t('users.tabs.all'), content: null },
    { id: 'TEACHER', label: t('users.tabs.teachers'), content: null },
    { id: 'STUDENT', label: t('users.tabs.students'), content: null },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">{t('users.manageUsers')}</h1>
        <Button leftIcon={<Plus className="w-5 h-5" />} onClick={handleOpenCreateModal}>
          {t('users.createUser')}
        </Button>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/50">
          <div className="w-full sm:w-auto overflow-x-auto">
            <Tabs tabs={tabs} activeTab={activeTab} onChange={(id) => { setActiveTab(id); setPage(0); }} />
          </div>
          <div className="w-full sm:w-72">
            <Input
              icon={<Search className="w-5 h-5" />}
              placeholder={t('common.search')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10"
            />
          </div>
        </div>

        <div className="p-0">
          <Table
            columns={columns}
            data={users}
            isLoading={isLoading}
            keyExtractor={(item) => item.id}
            striped={false}
          />
        </div>

        <div className="p-4 sm:p-6 border-t border-slate-100 bg-white">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalElements={totalElements}
            size={size}
            onPageChange={setPage}
          />
        </div>
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditMode ? 'Chỉnh sửa người dùng' : t('users.createUser')}
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={() => handleSubmit()} isLoading={isSubmitting}>{t('common.save')}</Button>
          </div>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input 
              label={t('users.fullName')} 
              value={formData.fullName} 
              onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
              required
            />
            <Input 
              label={t('users.email')} 
              type="email" 
              value={formData.email} 
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
            <Input 
              label={t('users.username')} 
              value={formData.username} 
              disabled={isEditMode}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              required={!isEditMode}
            />
            {!isEditMode && (
              <Input 
                label={t('auth.password')} 
                type="password" 
                value={formData.password} 
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            )}
            <Input 
              label="Số điện thoại" 
              value={formData.phone} 
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
            {!isEditMode ? (
              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-700">{t('users.role')}</label>
                <select 
                  className="w-full border-slate-300 border rounded-xl h-11 px-4 bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value as Role })}
                >
                  <option value="STUDENT">{t('roles.student')}</option>
                  <option value="TEACHER">{t('roles.teacher')}</option>
                  <option value="ADMIN">{t('roles.admin')}</option>
                </select>
              </div>
            ) : (
              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-700">Trạng thái</label>
                <select 
                  className="w-full border-slate-300 border rounded-xl h-11 px-4 bg-white focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  value={formData.enabled ? 'true' : 'false'}
                  onChange={(e) => setFormData({ ...formData, enabled: e.target.value === 'true' })}
                >
                  <option value="true">Hoạt động (Enabled)</option>
                  <option value="false">Khóa tài khoản (Disabled)</option>
                </select>
              </div>
            )}
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default ManageUsers;
