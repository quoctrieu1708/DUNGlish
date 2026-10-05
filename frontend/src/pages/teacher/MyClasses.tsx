import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Presentation, Users, ChevronRight, Plus, Search, Edit2, CheckCircle2, AlertCircle, BookOpen } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { classApi } from '../../api/classApi';
import { useAuthStore } from '../../store/authStore';
import { Classroom } from '../../types';

const TeacherMyClasses: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'ARCHIVED'>('ALL');

  // Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedClass, setSelectedClass] = useState<Classroom | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    maxStudents: 30,
    status: 'ACTIVE' as 'ACTIVE' | 'ARCHIVED'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const response = await classApi.getClasses({ page: 0, size: 100 });
      setClasses(response.content || []);
    } catch (error) {
      console.error('Failed to fetch classes', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenCreateModal = () => {
    setFormData({
      name: '',
      description: '',
      maxStudents: 30,
      status: 'ACTIVE'
    });
    setFormError('');
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = (cls: Classroom, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedClass(cls);
    setFormData({
      name: cls.name,
      description: cls.description || '',
      maxStudents: cls.maxStudents,
      status: cls.status
    });
    setFormError('');
    setIsEditModalOpen(true);
  };

  const handleCreateClass = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('Vui lòng nhập tên lớp học');
      return;
    }
    if (!formData.maxStudents || formData.maxStudents < 1) {
      setFormError('Sĩ số tối đa phải ít nhất là 1');
      return;
    }

    setIsSubmitting(true);
    try {
      await classApi.createClass({
        name: formData.name.trim(),
        description: formData.description.trim(),
        teacherId: user?.id || 0,
        maxStudents: Number(formData.maxStudents)
      });
      setIsCreateModalOpen(false);
      setSuccessMessage('Tạo lớp học mới thành công!');
      setTimeout(() => setSuccessMessage(''), 4000);
      fetchClasses();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi tạo lớp học. Vui lòng thử lại.';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClass = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedClass) return;
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('Vui lòng nhập tên lớp học');
      return;
    }
    if (!formData.maxStudents || formData.maxStudents < 1) {
      setFormError('Sĩ số tối đa phải ít nhất là 1');
      return;
    }

    setIsSubmitting(true);
    try {
      await classApi.updateClass(selectedClass.id, {
        name: formData.name.trim(),
        description: formData.description.trim(),
        maxStudents: Number(formData.maxStudents),
        status: formData.status
      });
      setIsEditModalOpen(false);
      setSuccessMessage('Cập nhật lớp học thành công!');
      setTimeout(() => setSuccessMessage(''), 4000);
      fetchClasses();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi cập nhật lớp học. Vui lòng thử lại.';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredClasses = useMemo(() => {
    return classes.filter(cls => {
      const matchesSearch =
        cls.name.toLowerCase().includes(search.toLowerCase()) ||
        cls.code.toLowerCase().includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === 'ALL' || cls.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [classes, search, statusFilter]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t('classes.myClasses')}</h1>
          <p className="text-sm text-slate-500 mt-1">Quản lý và tạo mới các lớp học do bạn phụ trách giảng dạy</p>
        </div>
        <Button
          onClick={handleOpenCreateModal}
          leftIcon={<Plus className="w-5 h-5" />}
          className="bg-rose-500 hover:bg-rose-600 text-white shadow-sm hover:shadow transition-all self-start sm:self-auto"
        >
          {t('classes.createClass')}
        </Button>
      </div>

      {/* Success alert */}
      {successMessage && (
        <div className="flex items-center gap-2 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Tìm theo tên lớp hoặc mã lớp..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-400 focus:border-rose-400"
          />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs font-medium">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              statusFilter === 'ALL'
                ? 'bg-white text-slate-800 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tất cả ({classes.length})
          </button>
          <button
            onClick={() => setStatusFilter('ACTIVE')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              statusFilter === 'ACTIVE'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đang hoạt động ({classes.filter(c => c.status === 'ACTIVE').length})
          </button>
          <button
            onClick={() => setStatusFilter('ARCHIVED')}
            className={`px-3 py-1.5 rounded-md transition-all ${
              statusFilter === 'ARCHIVED'
                ? 'bg-white text-slate-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đã lưu trữ ({classes.filter(c => c.status === 'ARCHIVED').length})
          </button>
        </div>
      </div>

      {/* Classes list */}
      {filteredClasses.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center bg-white border border-dashed border-slate-200">
          <div className="w-16 h-16 bg-rose-50 rounded-2xl flex items-center justify-center mb-4 text-rose-500">
            <Presentation className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-1">
            {search ? 'Không tìm thấy lớp học phù hợp' : t('classes.noClasses')}
          </h3>
          <p className="text-slate-500 text-sm max-w-sm mb-5">
            {search
              ? 'Thử thay đổi từ khóa tìm kiếm hoặc bộ lọc trạng thái.'
              : 'Bạn chưa có lớp học nào. Hãy bấm nút bên dưới để tạo lớp học đầu tiên của mình!'}
          </p>
          {!search && (
            <Button
              onClick={handleOpenCreateModal}
              leftIcon={<Plus className="w-4 h-4" />}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              {t('classes.createClass')}
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredClasses.map((cls) => (
            <Card
              key={cls.id}
              className="flex flex-col h-full hover:shadow-lg transition-all duration-300 p-0 overflow-hidden group border border-slate-200 rounded-2xl bg-white"
            >
              {/* Card Banner */}
              <div className="bg-gradient-to-r from-rose-500 via-pink-500 to-rose-400 p-6 relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-8 -mt-8 transform group-hover:scale-150 transition-transform duration-500" />
                <div className="flex justify-between items-start relative z-10">
                  <Badge variant="default" className="bg-white/20 text-white font-mono border-none backdrop-blur-sm">
                    {cls.code}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={cls.status === 'ACTIVE' ? 'success' : 'default'} className="bg-white/90">
                      {cls.status === 'ACTIVE' ? t('classes.active') : t('classes.archived')}
                    </Badge>
                    <button
                      onClick={(e) => handleOpenEditModal(cls, e)}
                      title="Chỉnh sửa lớp"
                      className="p-1 rounded-lg bg-white/20 hover:bg-white/30 text-white transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="text-xl font-bold text-white mt-4 relative z-10 line-clamp-1">{cls.name}</h3>
              </div>
              
              {/* Card Body */}
              <div className="p-6 flex-1 flex flex-col">
                <p className="text-slate-600 text-sm mb-4 line-clamp-2 flex-1">
                  {cls.description || 'Không có mô tả chi tiết cho lớp học này.'}
                </p>
                
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 text-sm">
                    <Users className="w-4 h-4 text-rose-500" />
                    <span>
                      <strong className="text-slate-800 font-semibold">{cls.studentCount || 0}</strong> / {cls.maxStudents} {t('classes.studentCount').toLowerCase()}
                    </span>
                  </div>
                  <Button 
                    variant="ghost" 
                    className="text-rose-600 hover:bg-rose-50 px-3 font-medium"
                    rightIcon={<ChevronRight className="w-4 h-4" />}
                    onClick={() => navigate(`/teacher/classes/${cls.id}`)}
                  >
                    {t('classes.viewDetail')}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal: Tạo lớp học mới */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => !isSubmitting && setIsCreateModalOpen(false)}
        title={t('classes.createClass')}
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setIsCreateModalOpen(false)}
              disabled={isSubmitting}
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleCreateClass}
              disabled={isSubmitting}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              {isSubmitting ? 'Đang tạo...' : t('classes.createClass')}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleCreateClass} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('classes.className')} <span className="text-rose-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="VD: Tiếng Anh Giao Tiếp K12"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('classes.description')}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Mô tả mục tiêu, đối tượng hoặc giáo trình của lớp..."
              rows={3}
              className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-rose-500 text-sm outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('classes.maxStudents')} <span className="text-rose-500">*</span>
            </label>
            <Input
              type="number"
              min={1}
              max={200}
              value={formData.maxStudents}
              onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })}
              placeholder="30"
            />
          </div>

          <div className="p-3.5 bg-rose-50/60 rounded-xl border border-rose-100 flex items-center justify-between text-xs">
            <span className="text-slate-600">Giáo viên phụ trách:</span>
            <span className="font-semibold text-rose-700 bg-white px-2.5 py-1 rounded-md shadow-xs border border-rose-200">
              {user?.fullName || user?.username} (Bạn)
            </span>
          </div>
        </form>
      </Modal>

      {/* Modal: Chỉnh sửa lớp học */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => !isSubmitting && setIsEditModalOpen(false)}
        title={t('classes.editClass')}
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setIsEditModalOpen(false)}
              disabled={isSubmitting}
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleEditClass}
              disabled={isSubmitting}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              {isSubmitting ? 'Đang lưu...' : t('common.save')}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleEditClass} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('classes.className')} <span className="text-rose-500">*</span>
            </label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="VD: Tiếng Anh Giao Tiếp K12"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('classes.description')}
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Mô tả mục tiêu, đối tượng của lớp..."
              rows={3}
              className="w-full px-4 py-2 border border-slate-300 rounded-xl focus:ring-2 focus:ring-rose-500 focus:border-rose-500 text-sm outline-none transition-colors"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('classes.maxStudents')} <span className="text-rose-500">*</span>
              </label>
              <Input
                type="number"
                min={1}
                max={200}
                value={formData.maxStudents}
                onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('classes.status')}
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as 'ACTIVE' | 'ARCHIVED' })}
                className="w-full h-11 px-3 border border-slate-300 rounded-xl bg-white text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none"
              >
                <option value="ACTIVE">{t('classes.active')}</option>
                <option value="ARCHIVED">{t('classes.archived')}</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default TeacherMyClasses;
