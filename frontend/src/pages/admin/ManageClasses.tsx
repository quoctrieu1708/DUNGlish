import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Search, Edit2, Trash2, Users, AlertCircle, RotateCcw } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Table, Column } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Pagination } from '../../components/ui/Pagination';
import { Modal } from '../../components/ui/Modal';
import { classApi } from '../../api/classApi';
import { userApi } from '../../api/userApi';
import { Classroom, User, Enrollment } from '../../types';
import { toast } from '../../store/toastStore';
import { confirmDialog } from '../../store/confirmStore';

const ManageClasses = () => {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [page, setPage] = useState(0);
  const [size] = useState(10);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingClassId, setEditingClassId] = useState<number | null>(null);
  const [teachers, setTeachers] = useState<User[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    teacherId: '' as number | '',
    maxStudents: 30,
    status: 'ACTIVE' as 'ACTIVE' | 'ARCHIVED'
  });

  // Students management modal state
  const [isManageStudentsOpen, setIsManageStudentsOpen] = useState(false);
  const [currentClass, setCurrentClass] = useState<Classroom | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<Enrollment[]>([]);
  const [availableStudents, setAvailableStudents] = useState<User[]>([]);
  const [selectedStudentIdToAdd, setSelectedStudentIdToAdd] = useState<number | ''>('');
  const [isStudentActionLoading, setIsStudentActionLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    fetchClasses();
  }, [page, debouncedSearch]);

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const params: any = { page, size };
      if (debouncedSearch) params.search = debouncedSearch;

      const response = await classApi.getClasses(params);
      setClasses(response.content);
      setTotalElements(response.totalElements);
      setTotalPages(response.totalPages);
    } catch (error) {
      console.error('Failed to fetch classes', error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTeachers = async () => {
    try {
      const res = await userApi.getUsers({ page: 0, size: 100, role: 'TEACHER' });
      setTeachers(res.content);
    } catch (error) {
      console.error('Failed to fetch teachers', error);
    }
  };

  const handleOpenCreateModal = async () => {
    await fetchTeachers();
    setIsEditMode(false);
    setEditingClassId(null);
    setFormData({
      name: '',
      description: '',
      teacherId: '',
      maxStudents: 30,
      status: 'ACTIVE'
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = async (cls: Classroom) => {
    await fetchTeachers();
    setIsEditMode(true);
    setEditingClassId(cls.id);
    setFormData({
      name: cls.name,
      description: cls.description || '',
      teacherId: cls.teacher.id,
      maxStudents: cls.maxStudents,
      status: cls.status
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmitClass = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('Vui lòng nhập tên lớp học');
      return;
    }
    if (!formData.teacherId) {
      setFormError('Vui lòng chọn giáo viên phụ trách');
      return;
    }
    if (!formData.maxStudents || formData.maxStudents < 1) {
      setFormError('Số lượng học sinh tối đa phải ít nhất là 1');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isEditMode && editingClassId) {
        await classApi.updateClass(editingClassId, {
          name: formData.name,
          description: formData.description,
          teacherId: Number(formData.teacherId),
          maxStudents: Number(formData.maxStudents),
          status: formData.status
        });
      } else {
        await classApi.createClass({
          name: formData.name,
          description: formData.description,
          teacherId: Number(formData.teacherId),
          maxStudents: Number(formData.maxStudents)
        });
      }
      setIsModalOpen(false);
      fetchClasses();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Có lỗi xảy ra khi lưu lớp học. Vui lòng thử lại.';
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRestoreClass = async (cls: Classroom) => {
    try {
      await classApi.updateClass(cls.id, { status: 'ACTIVE' });
      toast.success('Đã khôi phục lớp học thành công!');
      fetchClasses();
      if (currentClass?.id === cls.id) {
        setCurrentClass({ ...currentClass, status: 'ACTIVE' });
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể khôi phục lớp học này.');
    }
  };

  const handleDeleteClass = async (cls: Classroom) => {
    const confirmed = await confirmDialog({
      title: 'Lưu trữ lớp học',
      message: `Bạn có chắc chắn muốn lưu trữ/xóa lớp học "${cls.name}" (${cls.code})?`,
      confirmText: 'Lưu trữ lớp',
      type: 'danger'
    });

    if (!confirmed) return;

    try {
      await classApi.deleteClass(cls.id);
      toast.success('Đã chuyển lớp học vào kho lưu trữ!');
      fetchClasses();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa lớp học này.');
    }
  };

  const openManageStudents = async (cls: Classroom) => {
    setCurrentClass(cls);
    setIsManageStudentsOpen(true);
    setSelectedStudentIdToAdd('');
    await reloadStudentsData(cls.id);
  };

  const reloadStudentsData = async (classId: number) => {
    try {
      const enrolledRes = await classApi.getClassStudents(classId, { page: 0, size: 100 });
      setEnrolledStudents(enrolledRes.content);
      
      const allStudentsRes = await userApi.getUsers({ page: 0, size: 100, role: 'STUDENT' });
      const enrolledIds = new Set(enrolledRes.content.map(e => e.student.id));
      setAvailableStudents(allStudentsRes.content.filter(s => !enrolledIds.has(s.id)));
    } catch (error) {
      console.error('Failed to load students data', error);
    }
  };

  const handleEnrollStudent = async () => {
    if (!currentClass || !selectedStudentIdToAdd) return;
    setIsStudentActionLoading(true);
    try {
      await classApi.enrollStudents(currentClass.id, [Number(selectedStudentIdToAdd)]);
      setSelectedStudentIdToAdd('');
      toast.success('Đã thêm học sinh vào lớp!');
      await reloadStudentsData(currentClass.id);
      fetchClasses();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể thêm học sinh vào lớp.');
    } finally {
      setIsStudentActionLoading(false);
    }
  };

  const handleRemoveStudent = async (studentId: number) => {
    if (!currentClass) return;
    const confirmed = await confirmDialog({
      title: 'Xóa học sinh khỏi lớp',
      message: 'Bạn có chắc chắn muốn bỏ học sinh này khỏi lớp?',
      confirmText: 'Xóa khỏi lớp',
      type: 'danger'
    });

    if (!confirmed) return;

    setIsStudentActionLoading(true);
    try {
      await classApi.removeStudent(currentClass.id, studentId);
      toast.success('Đã xóa học sinh khỏi lớp!');
      await reloadStudentsData(currentClass.id);
      fetchClasses();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa học sinh khỏi lớp.');
    } finally {
      setIsStudentActionLoading(false);
    }
  };

  const columns: Column<Classroom>[] = [
    {
      key: 'name',
      header: t('classes.className'),
      render: (cls) => <span className="font-semibold text-slate-800">{cls.name}</span>
    },
    {
      key: 'code',
      header: t('classes.classCode'),
      render: (cls) => <Badge variant="info">{cls.code}</Badge>
    },
    {
      key: 'teacher',
      header: t('classes.teacher'),
      render: (cls) => (
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-700 font-bold text-xs">
            {cls.teacher?.fullName ? cls.teacher.fullName.charAt(0) : 'T'}
          </div>
          <span>{cls.teacher?.fullName || 'N/A'}</span>
        </div>
      )
    },
    {
      key: 'students',
      header: `${t('classes.studentCount')} / Max`,
      render: (cls) => (
        <span className="text-slate-600">
          <span className="font-medium text-slate-900">{cls.studentCount}</span> / {cls.maxStudents}
        </span>
      )
    },
    {
      key: 'status',
      header: t('classes.status'),
      render: (cls) => (
        <Badge variant={cls.status === 'ACTIVE' ? 'success' : 'default'} dot>
          {cls.status === 'ACTIVE' ? t('classes.active') : t('classes.archived')}
        </Badge>
      )
    },
    {
      key: 'actions',
      header: t('common.actions'),
      render: (cls) => (
        <div className="flex items-center gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-8 h-8 p-0 text-sky-600 hover:bg-sky-50"
            title={t('classes.manageStudents')}
            onClick={() => openManageStudents(cls)}
          >
            <Users className="w-4 h-4" />
          </Button>
          {cls.status === 'ARCHIVED' ? (
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-8 h-8 p-0 text-emerald-600 hover:bg-emerald-50"
              title="Kích hoạt lại lớp học"
              onClick={() => handleRestoreClass(cls)}
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
          ) : (
            <Button 
              variant="ghost" 
              size="sm" 
              className="w-8 h-8 p-0 text-danger-600 hover:bg-danger-50"
              title={t('common.delete')}
              onClick={() => handleDeleteClass(cls)}
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-8 h-8 p-0 text-primary-600 hover:bg-primary-50"
            title={t('common.edit')}
            onClick={() => handleOpenEditModal(cls)}
          >
            <Edit2 className="w-4 h-4" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">{t('classes.title')}</h1>
        <Button leftIcon={<Plus className="w-5 h-5" />} onClick={handleOpenCreateModal}>
          {t('classes.createClass')}
        </Button>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex justify-end bg-slate-50/50">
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
            data={classes}
            isLoading={isLoading}
            keyExtractor={(item) => item.id}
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

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={isEditMode ? 'Chỉnh sửa lớp học' : t('classes.createClass')}
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={() => handleSubmitClass()} isLoading={isSubmitting}>{t('common.save')}</Button>
          </div>
        }
      >
        <form onSubmit={handleSubmitClass} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <Input 
                label={t('classes.className')} 
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>
            <div className="sm:col-span-2">
              <Input 
                label={t('classes.description')} 
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">{t('classes.teacher')}</label>
              <select 
                className="w-full border-slate-300 border rounded-xl h-11 px-4 bg-white focus:ring-2 focus:ring-primary-500 outline-none"
                value={formData.teacherId}
                onChange={(e) => setFormData({ ...formData, teacherId: e.target.value ? Number(e.target.value) : '' })}
                required
              >
                <option value="">{t('classes.selectTeacher')}</option>
                {teachers.map(tc => (
                  <option key={tc.id} value={tc.id}>{tc.fullName} ({tc.email})</option>
                ))}
              </select>
            </div>
            <Input 
              label={t('classes.maxStudents')} 
              type="number" 
              min={1}
              value={formData.maxStudents}
              onChange={(e) => setFormData({ ...formData, maxStudents: Number(e.target.value) })}
              required
            />
            {isEditMode && (
              <div className="space-y-1">
                <label className="block text-sm font-medium text-slate-700">{t('classes.status')}</label>
                <select 
                  className="w-full border-slate-300 border rounded-xl h-11 px-4 bg-white focus:ring-2 focus:ring-primary-500 outline-none"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'ACTIVE' | 'ARCHIVED' })}
                >
                  <option value="ACTIVE">{t('classes.active')} (Hoạt động)</option>
                  <option value="ARCHIVED">{t('classes.archived')} (Lưu trữ / Đã đóng)</option>
                </select>
              </div>
            )}
          </div>
        </form>
      </Modal>

      {/* Manage Students Modal */}
      <Modal
        isOpen={isManageStudentsOpen}
        onClose={() => setIsManageStudentsOpen(false)}
        title={`${t('classes.manageStudents')} - ${currentClass?.name}`}
        size="xl"
      >
        <div className="space-y-6">
          {currentClass?.status === 'ARCHIVED' && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between gap-3 text-amber-800 text-sm">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-600" />
                <span>Lớp học này đang ở trạng thái <strong>Lưu trữ (Archived)</strong>. Bạn cần kích hoạt lại lớp học để có thể ghi danh học sinh.</span>
              </div>
              <Button 
                size="sm" 
                variant="outline"
                className="whitespace-nowrap bg-white border-amber-300 text-amber-800 hover:bg-amber-100"
                onClick={() => currentClass && handleRestoreClass(currentClass)}
              >
                Kích hoạt lại ngay
              </Button>
            </div>
          )}

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <h4 className="font-semibold text-slate-800 mb-3">{t('classes.addStudents')}</h4>
            <div className="flex gap-2">
              <select 
                className="flex-1 border-slate-300 border rounded-xl h-11 px-4 bg-white focus:ring-2 focus:ring-primary-500 outline-none disabled:opacity-60"
                value={selectedStudentIdToAdd}
                disabled={currentClass?.status === 'ARCHIVED'}
                onChange={(e) => setSelectedStudentIdToAdd(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">{t('classes.searchStudents')}</option>
                {availableStudents.map(s => (
                  <option key={s.id} value={s.id}>{s.fullName} - {s.email}</option>
                ))}
              </select>
              <Button 
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={handleEnrollStudent}
                disabled={!selectedStudentIdToAdd || isStudentActionLoading || currentClass?.status === 'ARCHIVED'}
                isLoading={isStudentActionLoading}
              >
                {t('common.submit')}
              </Button>
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-slate-800 mb-3">{t('classes.enrolledStudents')}</h4>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3 font-medium text-slate-500">Học sinh</th>
                    <th className="px-4 py-3 font-medium text-slate-500">Email</th>
                    <th className="px-4 py-3 font-medium text-slate-500 text-right">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {enrolledStudents.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-slate-500">
                        {t('common.noData')}
                      </td>
                    </tr>
                  ) : (
                    enrolledStudents.map((enroll) => (
                      <tr key={enroll.id}>
                        <td className="px-4 py-3 font-medium text-slate-800">{enroll.student?.fullName || 'Học sinh'}</td>
                        <td className="px-4 py-3 text-slate-500">{enroll.student?.email || ''}</td>
                        <td className="px-4 py-3 text-right">
                          <Button 
                            variant="danger" 
                            size="sm"
                            onClick={() => handleRemoveStudent(enroll.student.id)}
                            disabled={isStudentActionLoading}
                          >
                            {t('classes.removeStudent')}
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ManageClasses;
