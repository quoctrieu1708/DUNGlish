import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Plus, Calendar, FileText, Download, Trash2, Edit2, Play, ChevronDown, ChevronUp, Video } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { FileUpload } from '../../components/ui/FileUpload';
import { lessonApi } from '../../api/lessonApi';
import { classApi } from '../../api/classApi';
import { Lesson, Classroom, LessonStatus } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { toast } from '../../store/toastStore';
import { confirmDialog } from '../../store/confirmStore';
import { EmptyState } from '../../components/ui/EmptyState';
import { CardGridSkeleton } from '../../components/ui/Skeleton';

const LessonManager = () => {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [cls, setCls] = useState<Classroom | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedLessonId, setExpandedLessonId] = useState<number | null>(null);

  // Modals state
  const [isLessonModalOpen, setIsLessonModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Lesson form state
  const [lessonForm, setLessonForm] = useState({
    title: '',
    description: '',
    content: '',
    orderIndex: 1,
    status: 'PUBLISHED' as LessonStatus
  });

  // Schedule form state
  const [scheduleForm, setScheduleForm] = useState({
    startTime: '',
    endTime: ''
  });

  useEffect(() => {
    if (classId) {
      fetchData(Number(classId));
    }
  }, [classId]);

  const fetchData = async (cId: number) => {
    setIsLoading(true);
    try {
      const [classData, lessonsData] = await Promise.all([
        classApi.getClassById(cId),
        lessonApi.getLessons(cId, { page: 0, size: 50 })
      ]);
      setCls(classData);
      setLessons(lessonsData.content || []);
    } catch (error) {
      console.error('Failed to fetch data', error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedLessonId(expandedLessonId === id ? null : id);
  };

  const handleCreateOrEdit = (lesson?: Lesson) => {
    if (lesson) {
      setCurrentLesson(lesson);
      setLessonForm({
        title: lesson.title || '',
        description: lesson.description || '',
        content: lesson.content || '',
        orderIndex: lesson.orderIndex || 1,
        status: lesson.status || 'PUBLISHED'
      });
    } else {
      setCurrentLesson(null);
      setLessonForm({
        title: '',
        description: '',
        content: '',
        orderIndex: (lessons.length || 0) + 1,
        status: 'PUBLISHED'
      });
    }
    setIsLessonModalOpen(true);
  };

  const handleSaveLesson = async () => {
    if (!lessonForm.title.trim()) {
      toast.warning('Vui lòng nhập tiêu đề bài học');
      return;
    }
    if (!classId) return;

    try {
      setIsSubmitting(true);
      if (currentLesson) {
        await lessonApi.updateLesson(currentLesson.id, {
          title: lessonForm.title,
          description: lessonForm.description || undefined,
          content: lessonForm.content || undefined,
          orderIndex: Number(lessonForm.orderIndex),
          status: lessonForm.status
        });
        toast.success('Cập nhật bài học thành công');
      } else {
        await lessonApi.createLesson(Number(classId), {
          title: lessonForm.title,
          description: lessonForm.description || undefined,
          content: lessonForm.content || undefined,
          orderIndex: Number(lessonForm.orderIndex)
        });
        toast.success('Tạo bài học mới thành công');
      }
      setIsLessonModalOpen(false);
      await fetchData(Number(classId));
    } catch (error: any) {
      toast.error('Lưu bài học thất bại: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteLesson = async (lessonId: number) => {
    const confirmed = await confirmDialog({
      title: 'Xóa bài học',
      message: 'Bạn có chắc chắn muốn xóa bài học này cùng tất cả tài liệu và lịch học liên quan?',
      confirmText: 'Xác nhận xóa',
      type: 'danger'
    });
    if (!confirmed) return;

    try {
      await lessonApi.deleteLesson(lessonId);
      toast.success('Đã xóa bài học');
      if (classId) fetchData(Number(classId));
    } catch (error: any) {
      toast.error('Xóa bài học thất bại: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleSchedule = (lesson: Lesson) => {
    setCurrentLesson(lesson);
    // Default start time: today at next hour
    const now = new Date();
    now.setMinutes(0, 0, 0);
    now.setHours(now.getHours() + 1);
    const startStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const end = new Date(now.getTime() + 90 * 60000); // 90 mins later
    const endStr = new Date(end.getTime() - end.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    setScheduleForm({
      startTime: startStr,
      endTime: endStr
    });
    setIsScheduleModalOpen(true);
  };

  const handleSaveSchedule = async () => {
    if (!currentLesson || !scheduleForm.startTime || !scheduleForm.endTime) {
      toast.warning('Vui lòng chọn thời gian bắt đầu và kết thúc');
      return;
    }
    if (new Date(scheduleForm.startTime) >= new Date(scheduleForm.endTime)) {
      toast.warning('Thời gian kết thúc phải sau thời gian bắt đầu');
      return;
    }

    try {
      setIsSubmitting(true);
      await lessonApi.createSchedule({
        lessonId: currentLesson.id,
        startTime: new Date(scheduleForm.startTime).toISOString(),
        endTime: new Date(scheduleForm.endTime).toISOString()
      });
      toast.success('Lên lịch học thành công');
      setIsScheduleModalOpen(false);
      if (classId) await fetchData(Number(classId));
    } catch (error: any) {
      toast.error('Tạo lịch học thất bại: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMaterialUpload = async (lessonId: number, file: File) => {
    try {
      await lessonApi.uploadMaterial(lessonId, file);
      toast.success('Tải lên tài liệu thành công');
      if (classId) fetchData(Number(classId));
    } catch (error: any) {
      toast.error('Tải lên tài liệu thất bại: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleDeleteMaterial = async (materialId: number) => {
    const confirmed = await confirmDialog({
      title: 'Xóa tài liệu',
      message: 'Bạn có chắc muốn xóa tài liệu này?',
      confirmText: 'Xác nhận xóa',
      type: 'danger'
    });
    if (!confirmed) return;

    try {
      await lessonApi.deleteMaterial(materialId);
      toast.success('Đã xóa tài liệu');
      if (classId) fetchData(Number(classId));
    } catch (error: any) {
      toast.error('Xóa tài liệu thất bại: ' + (error.response?.data?.message || error.message));
    }
  };

  if (isLoading || !cls) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 bg-purple-100/60 rounded-lg animate-pulse" />
        <CardGridSkeleton count={3} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center text-sm text-slate-500 gap-2">
        <button onClick={() => navigate('/teacher/classes')} className="hover:text-primary-600 transition-colors">
          {t('classes.myClasses')}
        </button>
        <ChevronRight className="w-4 h-4" />
        <button onClick={() => navigate(`/teacher/classes/${cls.id}`)} className="hover:text-primary-600 transition-colors">
          {cls.name}
        </button>
        <ChevronRight className="w-4 h-4" />
        <span className="text-slate-900 font-medium">{t('lessons.title')}</span>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t('lessons.title')} - {cls.name}</h1>
          <p className="text-sm text-slate-500">Quản lý nội dung, bài giảng và lịch học trực tuyến</p>
        </div>
        <Button leftIcon={<Plus className="w-5 h-5" />} onClick={() => handleCreateOrEdit()}>
          {t('lessons.createLesson')}
        </Button>
      </div>

      {lessons.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={t('lessons.noLessons')}
          description="Hãy tạo bài học đầu tiên cho lớp học này để bắt đầu giảng dạy."
          actionText={t('lessons.createLesson')}
          onAction={() => handleCreateOrEdit()}
        />
      ) : (
        <div className="space-y-4">
          {lessons.map((lesson) => {
            const isExpanded = expandedLessonId === lesson.id;
            return (
              <Card key={lesson.id} className="p-0 overflow-hidden border border-slate-200">
                <div 
                  className={`p-4 flex items-center justify-between cursor-pointer transition-colors hover:bg-slate-50 ${isExpanded ? 'bg-slate-50 border-b border-slate-100' : ''}`}
                  onClick={() => toggleExpand(lesson.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold">
                      {lesson.orderIndex}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-slate-800">{lesson.title}</h3>
                      <div className="flex gap-2 mt-1">
                        <Badge variant={lesson.status === 'PUBLISHED' ? 'success' : 'warning'} size="sm">
                          {lesson.status === 'PUBLISHED' ? t('lessons.published') : t('lessons.draft')}
                        </Badge>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <FileText className="w-3 h-3" /> {lesson.materials?.length || 0} tài liệu
                        </span>
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {lesson.schedules?.length || 0} buổi học
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="sm" className="w-8 h-8 p-0" title="Chỉnh sửa bài học" onClick={() => handleCreateOrEdit(lesson)}>
                        <Edit2 className="w-4 h-4 text-slate-500 hover:text-primary-600" />
                      </Button>
                      <Button variant="ghost" size="sm" className="w-8 h-8 p-0" title="Lên lịch học trực tuyến" onClick={() => handleSchedule(lesson)}>
                        <Calendar className="w-4 h-4 text-slate-500 hover:text-amber-600" />
                      </Button>
                      <Button variant="ghost" size="sm" className="w-8 h-8 p-0" title="Xóa bài học" onClick={() => handleDeleteLesson(lesson.id)}>
                        <Trash2 className="w-4 h-4 text-slate-500 hover:text-rose-600" />
                      </Button>
                    </div>
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-6 bg-white space-y-6">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-700 mb-2">{t('lessons.description')}</h4>
                      <p className="text-slate-600 text-sm">{lesson.description || 'Không có mô tả'}</p>
                    </div>
                    
                    {lesson.content && (
                      <div>
                        <h4 className="text-sm font-semibold text-slate-700 mb-2">{t('lessons.content')}</h4>
                        <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-700 whitespace-pre-wrap">
                          {lesson.content}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Materials */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-semibold text-slate-700">{t('lessons.materials')} ({lesson.materials?.length || 0})</h4>
                        </div>
                        <div className="space-y-3">
                          {lesson.materials?.map(mat => (
                            <div key={mat.id} className="flex items-center justify-between p-3 border border-slate-200 rounded-lg bg-slate-50">
                              <div className="flex items-center gap-3 overflow-hidden">
                                <div className="p-2 bg-blue-100 text-blue-600 rounded-md shrink-0">
                                  <FileText className="w-4 h-4" />
                                </div>
                                <div className="truncate">
                                  <p className="text-sm font-medium text-slate-800 truncate">{mat.originalName}</p>
                                  <p className="text-xs text-slate-500">{((mat.fileSize || 0) / 1024 / 1024).toFixed(2)} MB</p>
                                </div>
                              </div>
                              <div className="flex shrink-0">
                                <Button variant="ghost" size="sm" className="w-8 h-8 p-0" title="Tải xuống" onClick={() => window.open(lessonApi.getMaterialDownloadUrl(mat.id))}>
                                  <Download className="w-4 h-4 text-slate-500" />
                                </Button>
                                <Button variant="ghost" size="sm" className="w-8 h-8 p-0" title="Xóa tài liệu" onClick={() => handleDeleteMaterial(mat.id)}>
                                  <Trash2 className="w-4 h-4 text-rose-500" />
                                </Button>
                              </div>
                            </div>
                          ))}
                          
                          <FileUpload 
                            onFileSelect={(file) => handleMaterialUpload(lesson.id, file)} 
                            accept=".pdf,.doc,.docx,.ppt,.pptx,.mp4,.mp3,.zip"
                          />
                        </div>
                      </div>

                      {/* Schedules */}
                      <div>
                        <div className="flex items-center justify-between mb-3">
                          <h4 className="text-sm font-semibold text-slate-700">{t('lessons.schedule')} ({lesson.schedules?.length || 0})</h4>
                          <Button size="sm" variant="outline" onClick={() => handleSchedule(lesson)}>
                            <Plus className="w-3.5 h-3.5 mr-1" /> Thêm lịch
                          </Button>
                        </div>
                        <div className="space-y-3">
                          {(!lesson.schedules || lesson.schedules.length === 0) ? (
                            <p className="text-sm text-slate-500 italic">Chưa có lịch học</p>
                          ) : (
                            lesson.schedules.map(sched => (
                              <div key={sched.id} className="p-3 border border-slate-200 rounded-lg flex items-center justify-between bg-slate-50">
                                <div>
                                  <p className="text-sm font-medium text-slate-800">
                                    {formatDateTime(sched.startTime)}
                                  </p>
                                  <p className="text-xs text-slate-500">
                                    Đến {formatDateTime(sched.endTime)}
                                  </p>
                                  <div className="mt-1">
                                    <Badge variant={sched.status === 'LIVE' ? 'success' : sched.status === 'COMPLETED' ? 'default' : 'warning'} size="sm">
                                      {sched.status === 'LIVE' ? 'Đang diễn ra' : sched.status === 'COMPLETED' ? 'Đã kết thúc' : 'Sắp diễn ra'}
                                    </Badge>
                                  </div>
                                </div>
                                <Button
                                  size="sm"
                                  variant="primary"
                                  onClick={() => navigate(`/classroom/${sched.meetingRoomId}`)}
                                  className="flex items-center gap-1.5"
                                >
                                  <Video className="w-3.5 h-3.5" />
                                  Vào lớp
                                </Button>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Lesson Modal */}
      <Modal
        isOpen={isLessonModalOpen}
        onClose={() => setIsLessonModalOpen(false)}
        title={currentLesson ? t('lessons.editLesson') : t('lessons.createLesson')}
        size="lg"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setIsLessonModalOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleSaveLesson} isLoading={isSubmitting}>{t('common.save')}</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('lessons.lessonTitle')}</label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              placeholder="Nhập tên bài học..."
              value={lessonForm.title}
              onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('lessons.description')}</label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              placeholder="Mô tả ngắn..."
              value={lessonForm.description}
              onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-sm font-medium text-slate-700">{t('lessons.content')}</label>
            <textarea 
              className="w-full border-slate-300 border rounded-xl p-3 h-32 bg-white focus:ring-2 focus:ring-primary-500 outline-none resize-none text-sm"
              placeholder="Nội dung chi tiết hoặc hướng dẫn bài học..."
              value={lessonForm.content}
              onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('lessons.order')}</label>
              <input
                type="number"
                min="1"
                className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
                value={lessonForm.orderIndex}
                onChange={(e) => setLessonForm({ ...lessonForm, orderIndex: parseInt(e.target.value) || 1 })}
              />
            </div>
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700 mb-1">{t('lessons.status')}</label>
              <select 
                className="w-full border-slate-300 border rounded-xl h-10 px-3 bg-white focus:ring-2 focus:ring-primary-500 outline-none text-sm"
                value={lessonForm.status}
                onChange={(e) => setLessonForm({ ...lessonForm, status: e.target.value as LessonStatus })}
              >
                <option value="DRAFT">{t('lessons.draft')}</option>
                <option value="PUBLISHED">{t('lessons.published')}</option>
              </select>
            </div>
          </div>
        </div>
      </Modal>

      {/* Schedule Modal */}
      <Modal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        title={t('lessons.createSchedule')}
        size="md"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setIsScheduleModalOpen(false)}>{t('common.cancel')}</Button>
            <Button onClick={handleSaveSchedule} isLoading={isSubmitting}>{t('common.save')}</Button>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="text-sm font-medium text-slate-700 bg-slate-50 p-3 rounded-lg">
            Bài học: <span className="font-semibold text-primary-600">{currentLesson?.title}</span>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('lessons.startTime')}</label>
            <input
              type="datetime-local"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              value={scheduleForm.startTime}
              onChange={(e) => setScheduleForm({ ...scheduleForm, startTime: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{t('lessons.endTime')}</label>
            <input
              type="datetime-local"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none"
              value={scheduleForm.endTime}
              onChange={(e) => setScheduleForm({ ...scheduleForm, endTime: e.target.value })}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default LessonManager;
