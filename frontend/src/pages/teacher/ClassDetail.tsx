import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Users, BookOpen, FileText, Video, Edit, Plus, Play, Trash2, Clock, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { Tabs } from '../../components/ui/Tabs';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Modal } from '../../components/ui/Modal';
import { classApi } from '../../api/classApi';
import { userApi } from '../../api/userApi';
import { examApi } from '../../api/examApi';
import { recordingApi, Recording } from '../../api/recordingApi';
import { lessonApi } from '../../api/lessonApi';
import { Classroom, Enrollment, Exam, Lesson, User } from '../../types';
import { formatDate } from '../../utils/formatters';

const TeacherClassDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [cls, setCls] = useState<Classroom | null>(null);
  const [students, setStudents] = useState<Enrollment[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('lessons');
  const [playingRecording, setPlayingRecording] = useState<Recording | null>(null);

  // Edit class state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    name: '',
    description: '',
    maxStudents: 30,
    status: 'ACTIVE' as 'ACTIVE' | 'ARCHIVED'
  });
  const [isEditingSubmitting, setIsEditingSubmitting] = useState(false);
  const [editFormError, setEditFormError] = useState('');

  // Enroll student state
  const [isEnrollModalOpen, setIsEnrollModalOpen] = useState(false);
  const [availableStudents, setAvailableStudents] = useState<User[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<number | ''>('');
  const [isEnrollingSubmitting, setIsEnrollingSubmitting] = useState(false);
  const [enrollError, setEnrollError] = useState('');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (id) {
      fetchClassData(Number(id));
    }
  }, [id]);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchClassData = async (classId: number) => {
    setIsLoading(true);
    try {
      const [classData, studentsData, examsData, recordingsData, lessonsData] = await Promise.all([
        classApi.getClassById(classId),
        classApi.getClassStudents(classId, { page: 0, size: 100 }),
        examApi.getExamsByClass(classId, { page: 0, size: 50 }).catch(() => ({ content: [] })),
        recordingApi.getRecordingsByClass(classId, { page: 0, size: 50 }).catch(() => ({ content: [] })),
        lessonApi.getLessons(classId, { page: 0, size: 50 }).catch(() => ({ content: [] }))
      ]);
      setCls(classData);
      setStudents(studentsData.content || []);
      setExams(examsData.content || []);
      setRecordings(recordingsData.content || []);
      setLessons(lessonsData.content || []);
    } catch (error) {
      console.error('Failed to load class details', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenEditModal = () => {
    if (!cls) return;
    setEditFormData({
      name: cls.name,
      description: cls.description || '',
      maxStudents: cls.maxStudents,
      status: cls.status
    });
    setEditFormError('');
    setIsEditModalOpen(true);
  };

  const handleEditClassSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!cls) return;
    setEditFormError('');

    if (!editFormData.name.trim()) {
      setEditFormError('Vui lòng nhập tên lớp học');
      return;
    }
    if (!editFormData.maxStudents || editFormData.maxStudents < 1) {
      setEditFormError('Sĩ số tối đa phải ít nhất là 1');
      return;
    }

    setIsEditingSubmitting(true);
    try {
      const updated = await classApi.updateClass(cls.id, {
        name: editFormData.name.trim(),
        description: editFormData.description.trim(),
        maxStudents: Number(editFormData.maxStudents),
        status: editFormData.status
      });
      setCls(updated);
      setIsEditModalOpen(false);
      showNotification('Cập nhật lớp học thành công!');
    } catch (err: any) {
      setEditFormError(err.response?.data?.message || 'Có lỗi xảy ra khi cập nhật lớp học.');
    } finally {
      setIsEditingSubmitting(false);
    }
  };

  const handleOpenEnrollModal = async () => {
    if (!cls) return;
    setSelectedStudentId('');
    setEnrollError('');
    setIsEnrollModalOpen(true);
    try {
      const res = await userApi.getUsers({ page: 0, size: 100, role: 'STUDENT' });
      const currentEnrolledIds = new Set(students.map(s => s.student.id));
      const filtered = res.content.filter(s => !currentEnrolledIds.has(s.id));
      setAvailableStudents(filtered);
    } catch (err) {
      console.error('Failed to fetch available students', err);
    }
  };

  const handleEnrollStudentSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!cls || !selectedStudentId) return;
    setEnrollError('');
    setIsEnrollingSubmitting(true);

    try {
      await classApi.enrollStudents(cls.id, [Number(selectedStudentId)]);
      setIsEnrollModalOpen(false);
      showNotification('Thêm học sinh vào lớp thành công!');
      fetchClassData(cls.id);
    } catch (err: any) {
      setEnrollError(err.response?.data?.message || 'Không thể thêm học sinh vào lớp.');
    } finally {
      setIsEnrollingSubmitting(false);
    }
  };

  const handleRemoveStudent = async (studentId: number, studentName: string) => {
    if (!cls) return;
    if (!window.confirm(`Bạn có chắc chắn muốn bỏ học sinh "${studentName}" khỏi lớp?`)) {
      return;
    }

    try {
      await classApi.removeStudent(cls.id, studentId);
      showNotification('Đã xóa học sinh khỏi lớp');
      fetchClassData(cls.id);
    } catch (err: any) {
      showNotification(err.response?.data?.message || 'Không thể xóa học sinh', 'error');
    }
  };

  const handlePublishExam = async (examId: number) => {
    try {
      await examApi.publishExam(examId);
      if (id) fetchClassData(Number(id));
      showNotification('Đã xuất bản bài thi thành công!');
    } catch (err: any) {
      showNotification('Xuất bản thất bại: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const handleCloseExam = async (examId: number) => {
    try {
      await examApi.closeExam(examId);
      if (id) fetchClassData(Number(id));
      showNotification('Đã đóng bài thi');
    } catch (err: any) {
      showNotification('Đóng bài thi thất bại: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  const handleDeleteRecording = async (recId: number) => {
    if (!window.confirm('Bạn có chắc muốn xóa bản ghi này?')) return;
    try {
      await recordingApi.deleteRecording(recId);
      if (id) fetchClassData(Number(id));
      showNotification('Đã xóa bản ghi');
    } catch (err: any) {
      showNotification('Xóa bản ghi thất bại: ' + (err.response?.data?.message || err.message), 'error');
    }
  };

  if (isLoading || !cls) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500"></div>
      </div>
    );
  }

  const studentColumns: Column<Enrollment>[] = [
    {
      key: 'student',
      header: 'Học sinh',
      render: (enroll) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center font-semibold text-rose-700 text-xs">
            {enroll.student.fullName ? enroll.student.fullName.charAt(0) : 'S'}
          </div>
          <div>
            <p className="font-medium text-slate-900">{enroll.student.fullName}</p>
            <p className="text-xs text-slate-500">{enroll.student.email}</p>
          </div>
        </div>
      )
    },
    {
      key: 'enrolledAt',
      header: 'Ngày ghi danh',
      render: (enroll) => formatDate(enroll.enrolledAt)
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (enroll) => (
        <Badge variant={enroll.status === 'ACTIVE' ? 'success' : 'danger'}>
          {enroll.status}
        </Badge>
      )
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (enroll) => (
        <Button
          size="sm"
          variant="ghost"
          className="text-rose-600 hover:bg-rose-50 text-xs p-1 h-auto"
          onClick={() => handleRemoveStudent(enroll.student.id, enroll.student.fullName)}
          title="Xóa học sinh khỏi lớp"
        >
          <Trash2 className="w-4 h-4 mr-1" /> Xóa
        </Button>
      )
    }
  ];

  const examsContent = (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">{t('exams.title')}</h3>
          <p className="text-sm text-slate-500">Danh sách các bài thi và kiểm tra của lớp</p>
        </div>
        <Button
          onClick={() => navigate(`/teacher/classes/${cls.id}/exams/create`)}
          leftIcon={<Plus className="w-4 h-4" />}
          className="bg-rose-500 hover:bg-rose-600 text-white"
        >
          {t('exams.createExam')}
        </Button>
      </div>

      {exams.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
          <FileText className="w-12 h-12 text-slate-400 mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">{t('exams.noExams')}</h3>
          <p className="text-sm text-slate-500 mb-4">Hãy tạo bài kiểm tra đầu tiên cho lớp học này.</p>
          <Button
            onClick={() => navigate(`/teacher/classes/${cls.id}/exams/create`)}
            className="bg-rose-500 hover:bg-rose-600 text-white"
          >
            {t('exams.createExam')}
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map(exam => (
            <Card key={exam.id} className="p-5 border border-slate-200 hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start gap-2 mb-2">
                <h4 className="font-bold text-slate-800 text-base">{exam.title}</h4>
                <Badge variant={exam.status === 'PUBLISHED' ? 'success' : exam.status === 'CLOSED' ? 'default' : 'warning'}>
                  {exam.status === 'PUBLISHED' ? 'Đang mở' : exam.status === 'CLOSED' ? 'Đã đóng' : 'Bản nháp'}
                </Badge>
              </div>
              <p className="text-slate-500 text-xs line-clamp-2 mb-3">{exam.description || 'Không có mô tả'}</p>
              
              <div className="flex items-center gap-4 text-xs text-slate-600 mb-4 py-2 border-y border-slate-100">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> {exam.durationMinutes} phút
                </span>
                <span>• {exam.totalPoints || 100} điểm</span>
                <span>• {exam.questionCount || 0} câu hỏi</span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => navigate(`/teacher/exams/${exam.id}/grading`)}
                >
                  Chấm điểm ({exam.submissionCount || 0})
                </Button>
                <div className="flex gap-1.5">
                  {exam.status === 'DRAFT' && (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handlePublishExam(exam.id)}
                      className="bg-rose-500 hover:bg-rose-600 text-white"
                    >
                      Xuất bản
                    </Button>
                  )}
                  {exam.status === 'PUBLISHED' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-rose-600 hover:bg-rose-50"
                      onClick={() => handleCloseExam(exam.id)}
                    >
                      Đóng bài
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const recordingsContent = (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">Bản ghi buổi học</h3>
          <p className="text-sm text-slate-500">Các video ghi lại trong quá trình giảng dạy trực tuyến</p>
        </div>
      </div>

      {recordings.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
          <Video className="w-12 h-12 text-slate-400 mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">Chưa có bản ghi nào</h3>
          <p className="text-sm text-slate-500">Bản ghi sẽ tự động xuất hiện tại đây khi bạn quay lại buổi học trực tuyến.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recordings.map(rec => (
            <Card key={rec.id} className="p-0 overflow-hidden border border-slate-200 hover:shadow-md transition-shadow">
              <div 
                className="aspect-video bg-slate-900 relative group flex items-center justify-center cursor-pointer"
                onClick={() => setPlayingRecording(rec)}
              >
                <Video className="w-10 h-10 text-slate-600" />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 ml-0.5" />
                  </div>
                </div>
              </div>
              <div className="p-4">
                <h4 className="font-semibold text-slate-800 text-sm truncate mb-1" title={rec.title}>{rec.title}</h4>
                <p className="text-xs text-slate-500 mb-3">{new Date(rec.createdAt).toLocaleDateString('vi-VN')}</p>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                  <Button size="sm" variant="ghost" className="text-rose-600 p-0 h-auto text-xs" onClick={() => setPlayingRecording(rec)}>
                    <Play className="w-3.5 h-3.5 mr-1" /> Xem video
                  </Button>
                  <Button size="sm" variant="ghost" className="text-slate-400 hover:text-rose-500 p-0 h-auto text-xs" onClick={() => handleDeleteRecording(rec.id)}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const tabs = [
    {
      id: 'lessons',
      label: t('classes.lessons'),
      icon: <BookOpen className="w-4 h-4" />,
      content: (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-semibold text-slate-800">Bài học & Buổi học trực tuyến</h3>
              <p className="text-slate-500 text-sm">Quản lý các bài học, tài liệu giảng dạy và lịch học của lớp.</p>
            </div>
            <Button
              onClick={() => navigate(`/teacher/classes/${cls.id}/lessons`)}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              Quản lý chi tiết bài học
            </Button>
          </div>

          {lessons.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <BookOpen className="w-12 h-12 text-slate-300 mb-4" />
              <p className="text-slate-500 mb-3">Chưa có bài học nào trong lớp.</p>
              <Button
                onClick={() => navigate(`/teacher/classes/${cls.id}/lessons`)}
                className="bg-rose-500 hover:bg-rose-600 text-white"
              >
                Thêm bài học
              </Button>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {lessons.map((lesson) => (
                <div key={lesson.id} className="p-4 border border-slate-200 rounded-xl flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center font-bold text-sm">
                      {lesson.orderIndex}
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800 text-sm">{lesson.title}</h4>
                      <p className="text-xs text-slate-500">{lesson.materials?.length || 0} tài liệu • {lesson.schedules?.length || 0} buổi học</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {lesson.schedules?.map(sched => (
                      <Button
                        key={sched.id}
                        size="sm"
                        variant="primary"
                        onClick={() => navigate(`/classroom/${sched.meetingRoomId}`)}
                        className="flex items-center gap-1 text-xs bg-rose-500 hover:bg-rose-600 text-white"
                      >
                        <Video className="w-3.5 h-3.5" />
                        Vào lớp
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )
    },
    {
      id: 'students',
      label: 'Học sinh',
      icon: <Users className="w-4 h-4" />,
      content: (
        <Card className="p-0 overflow-hidden">
          <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-800 text-base">Học sinh trong lớp</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sĩ số hiện tại: <span className="font-semibold text-rose-600">{students.length}</span> / {cls.maxStudents} học sinh
              </p>
            </div>
            <Button
              size="sm"
              onClick={handleOpenEnrollModal}
              leftIcon={<UserPlus className="w-4 h-4" />}
              className="bg-rose-500 hover:bg-rose-600 text-white self-start sm:self-auto"
            >
              Thêm học sinh
            </Button>
          </div>
          <Table
            columns={studentColumns}
            data={students}
            keyExtractor={(item) => item.id}
          />
        </Card>
      )
    },
    { id: 'exams', label: t('classes.exams'), icon: <FileText className="w-4 h-4" />, content: examsContent },
    { id: 'recordings', label: t('classes.recordings'), icon: <Video className="w-4 h-4" />, content: recordingsContent },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center text-sm text-slate-500 gap-2">
        <button onClick={() => navigate('/teacher/classes')} className="hover:text-rose-600 transition-colors">
          {t('classes.myClasses')}
        </button>
        <ChevronRight className="w-4 h-4" />
        <span className="text-slate-900 font-medium">{cls.name}</span>
      </div>

      {/* Notification */}
      {notification && (
        <div className={`flex items-center gap-2 p-4 rounded-xl border text-sm animate-in fade-in ${
          notification.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Class Banner */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-rose-500 via-pink-500 to-rose-400 relative" />
        <div className="px-6 sm:px-8 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 mb-4">
            <div className="bg-white p-2 rounded-2xl shadow-md inline-block">
              <div className="w-20 h-20 bg-rose-50 rounded-xl flex items-center justify-center text-rose-600 font-bold text-2xl border border-rose-100">
                {cls.name.substring(0, 2).toUpperCase()}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="default" className="bg-rose-50 text-rose-700 border-rose-200 font-mono text-sm px-3 py-1">
                Mã: {cls.code}
              </Badge>
              <Badge variant={cls.status === 'ACTIVE' ? 'success' : 'default'} className="text-sm px-3 py-1">
                {cls.status === 'ACTIVE' ? t('classes.active') : t('classes.archived')}
              </Badge>
              <Button
                size="sm"
                variant="outline"
                onClick={handleOpenEditModal}
                leftIcon={<Edit className="w-4 h-4" />}
                className="border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Chỉnh sửa
              </Button>
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-slate-900 mb-2">{cls.name}</h1>
          <p className="text-slate-600 max-w-3xl mb-6">{cls.description || 'Không có mô tả chi tiết cho lớp học này.'}</p>
          
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-slate-600 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
              <Users className="w-5 h-5 text-rose-500" />
              <span>Sĩ số: <strong className="font-semibold text-slate-900">{students.length}</strong> / {cls.maxStudents} Học sinh</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Modal: Chỉnh sửa thông tin lớp */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => !isEditingSubmitting && setIsEditModalOpen(false)}
        title="Chỉnh sửa thông tin lớp học"
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setIsEditModalOpen(false)}
              disabled={isEditingSubmitting}
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleEditClassSubmit}
              disabled={isEditingSubmitting}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              {isEditingSubmitting ? 'Đang lưu...' : t('common.save')}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleEditClassSubmit} className="space-y-4">
          {editFormError && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{editFormError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('classes.className')} <span className="text-rose-500">*</span>
            </label>
            <Input
              value={editFormData.name}
              onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {t('classes.description')}
            </label>
            <textarea
              value={editFormData.description}
              onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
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
                value={editFormData.maxStudents}
                onChange={(e) => setEditFormData({ ...editFormData, maxStudents: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {t('classes.status')}
              </label>
              <select
                value={editFormData.status}
                onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value as 'ACTIVE' | 'ARCHIVED' })}
                className="w-full h-11 px-3 border border-slate-300 rounded-xl bg-white text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none"
              >
                <option value="ACTIVE">{t('classes.active')}</option>
                <option value="ARCHIVED">{t('classes.archived')}</option>
              </select>
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal: Thêm học sinh vào lớp */}
      <Modal
        isOpen={isEnrollModalOpen}
        onClose={() => !isEnrollingSubmitting && setIsEnrollModalOpen(false)}
        title="Thêm học sinh vào lớp học"
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => setIsEnrollModalOpen(false)}
              disabled={isEnrollingSubmitting}
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={handleEnrollStudentSubmit}
              disabled={isEnrollingSubmitting || !selectedStudentId}
              className="bg-rose-500 hover:bg-rose-600 text-white"
            >
              {isEnrollingSubmitting ? 'Đang thêm...' : 'Ghi danh học sinh'}
            </Button>
          </div>
        }
      >
        <form onSubmit={handleEnrollStudentSubmit} className="space-y-4">
          {enrollError && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{enrollError}</span>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Chọn học sinh cần thêm <span className="text-rose-500">*</span>
            </label>
            {availableStudents.length === 0 ? (
              <p className="text-sm text-slate-500 py-3 bg-slate-50 px-4 rounded-xl border border-slate-200">
                Không có học sinh khả dụng để thêm (tất cả học sinh đã có trong lớp hoặc chưa có tài khoản học sinh nào).
              </p>
            ) : (
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(Number(e.target.value) || '')}
                className="w-full h-11 px-3 border border-slate-300 rounded-xl bg-white text-sm focus:ring-2 focus:ring-rose-500 focus:border-rose-500 outline-none"
              >
                <option value="">-- Chọn học sinh --</option>
                {availableStudents.map(student => (
                  <option key={student.id} value={student.id}>
                    {student.fullName} ({student.email})
                  </option>
                ))}
              </select>
            )}
          </div>
        </form>
      </Modal>

      {/* Video Player Modal */}
      {playingRecording && (
        <Modal
          isOpen={true}
          onClose={() => setPlayingRecording(null)}
          title={playingRecording.title}
          size="lg"
        >
          <div className="space-y-4">
            <div className="bg-black rounded-xl overflow-hidden aspect-video flex items-center justify-center">
              <video
                controls
                autoPlay
                className="w-full h-full"
                src={recordingApi.getRecordingStreamUrl(playingRecording.id)}
              >
                Trình duyệt của bạn không hỗ trợ phát video.
              </video>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default TeacherClassDetail;
