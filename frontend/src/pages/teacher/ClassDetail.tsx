import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Users, BookOpen, FileText, Video, Calendar, Edit, Plus, Play, Trash2, CheckCircle, Clock } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { Tabs } from '../../components/ui/Tabs';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { classApi } from '../../api/classApi';
import { examApi } from '../../api/examApi';
import { recordingApi, Recording } from '../../api/recordingApi';
import { lessonApi } from '../../api/lessonApi';
import { Classroom, Enrollment, Exam, Lesson } from '../../types';
import { formatDate, formatDateTime } from '../../utils/formatters';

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

  useEffect(() => {
    if (id) {
      fetchClassData(Number(id));
    }
  }, [id]);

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

  const handlePublishExam = async (examId: number) => {
    try {
      await examApi.publishExam(examId);
      if (id) fetchClassData(Number(id));
    } catch (err: any) {
      alert('Xuất bản thất bại: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleCloseExam = async (examId: number) => {
    try {
      await examApi.closeExam(examId);
      if (id) fetchClassData(Number(id));
    } catch (err: any) {
      alert('Đóng bài thi thất bại: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleDeleteRecording = async (recId: number) => {
    if (!window.confirm('Bạn có chắc muốn xóa bản ghi này?')) return;
    try {
      await recordingApi.deleteRecording(recId);
      if (id) fetchClassData(Number(id));
    } catch (err: any) {
      alert('Xóa bản ghi thất bại: ' + (err.response?.data?.message || err.message));
    }
  };

  if (isLoading || !cls) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  const studentColumns: Column<Enrollment>[] = [
    {
      key: 'student',
      header: 'Học sinh',
      render: (enroll) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-semibold text-slate-600">
            {enroll.student.fullName.charAt(0)}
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
    }
  ];

  const examsContent = (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-lg font-semibold text-slate-800">{t('exams.title')}</h3>
          <p className="text-sm text-slate-500">Danh sách các bài thi và kiểm tra của lớp</p>
        </div>
        <Button onClick={() => navigate(`/teacher/classes/${cls.id}/exams/create`)} leftIcon={<Plus className="w-4 h-4" />}>
          {t('exams.createExam')}
        </Button>
      </div>

      {exams.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
          <FileText className="w-12 h-12 text-slate-400 mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">{t('exams.noExams')}</h3>
          <p className="text-sm text-slate-500 mb-4">Hãy tạo bài kiểm tra đầu tiên cho lớp học này.</p>
          <Button onClick={() => navigate(`/teacher/classes/${cls.id}/exams/create`)}>{t('exams.createExam')}</Button>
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
                    <Button size="sm" variant="primary" onClick={() => handlePublishExam(exam.id)}>
                      Xuất bản
                    </Button>
                  )}
                  {exam.status === 'PUBLISHED' && (
                    <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" onClick={() => handleCloseExam(exam.id)}>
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
                  <div className="w-12 h-12 rounded-full bg-primary-600 text-white flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 ml-0.5" />
                  </div>
                </div>
              </div>
              <div className="p-4">
                <h4 className="font-semibold text-slate-800 text-sm truncate mb-1" title={rec.title}>{rec.title}</h4>
                <p className="text-xs text-slate-500 mb-3">{new Date(rec.createdAt).toLocaleDateString('vi-VN')}</p>
                <div className="flex items-center justify-between border-t border-slate-100 pt-2">
                  <Button size="sm" variant="ghost" className="text-primary-600 p-0 h-auto text-xs" onClick={() => setPlayingRecording(rec)}>
                    <Play className="w-3.5 h-3.5 mr-1" /> Xem video
                  </Button>
                  <Button size="sm" variant="ghost" className="text-rose-500 p-0 h-auto text-xs" onClick={() => handleDeleteRecording(rec.id)}>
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
            <Button onClick={() => navigate(`/teacher/classes/${cls.id}/lessons`)}>
              Quản lý chi tiết bài học
            </Button>
          </div>

          {lessons.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
              <BookOpen className="w-12 h-12 text-slate-300 mb-4" />
              <p className="text-slate-500 mb-3">Chưa có bài học nào trong lớp.</p>
              <Button onClick={() => navigate(`/teacher/classes/${cls.id}/lessons`)}>Thêm bài học</Button>
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {lessons.map((lesson) => (
                <div key={lesson.id} className="p-4 border border-slate-200 rounded-xl flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-sm">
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
                        className="flex items-center gap-1 text-xs"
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
        <Card className="p-0">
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
        <button onClick={() => navigate('/teacher/classes')} className="hover:text-primary-600 transition-colors">
          {t('classes.myClasses')}
        </button>
        <ChevronRight className="w-4 h-4" />
        <span className="text-slate-900 font-medium">{cls.name}</span>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-primary-600 to-indigo-600" />
        <div className="px-6 sm:px-8 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-10 mb-4">
            <div className="bg-white p-2 rounded-2xl shadow-md inline-block">
              <div className="w-20 h-20 bg-primary-50 rounded-xl flex items-center justify-center text-primary-600 font-bold text-2xl">
                {cls.name.substring(0, 2).toUpperCase()}
              </div>
            </div>
            <div className="flex gap-2">
              <Badge variant="info" className="text-sm px-3 py-1">{cls.code}</Badge>
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-slate-900 mb-2">{cls.name}</h1>
          <p className="text-slate-600 max-w-3xl mb-6">{cls.description || 'Không có mô tả'}</p>
          
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-slate-600 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
              <Users className="w-5 h-5 text-slate-400" />
              <span><span className="font-medium text-slate-900">{cls.studentCount}</span> Học sinh</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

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
