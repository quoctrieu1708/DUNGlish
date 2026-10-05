import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Users, BookOpen, FileText, Video, User, Download, Calendar, Play, CheckCircle, Clock } from 'lucide-react';
import { Tabs } from '../../components/ui/Tabs';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { classApi } from '../../api/classApi';
import { lessonApi } from '../../api/lessonApi';
import { examApi } from '../../api/examApi';
import { recordingApi, Recording } from '../../api/recordingApi';
import { Classroom, Lesson, Exam, Submission } from '../../types';
import { formatDateTime } from '../../utils/formatters';

const StudentClassDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  
  const [cls, setCls] = useState<Classroom | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [recordings, setRecordings] = useState<Recording[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('lessons');
  const [playingRecording, setPlayingRecording] = useState<Recording | null>(null);

  useEffect(() => {
    if (id) {
      fetchData(Number(id));
    }
  }, [id]);

  const fetchData = async (classId: number) => {
    setIsLoading(true);
    try {
      const [classData, lessonsData, examsData, mySubsData, recordingsData] = await Promise.all([
        classApi.getClassById(classId),
        lessonApi.getLessons(classId, { page: 0, size: 50 }),
        examApi.getExamsByClass(classId, { page: 0, size: 50 }).catch(() => ({ content: [] })),
        examApi.getMySubmissions({ size: 100 }).catch(() => ({ content: [] })),
        recordingApi.getRecordingsByClass(classId, { page: 0, size: 50 }).catch(() => ({ content: [] }))
      ]);
      setCls(classData);
      setLessons((lessonsData.content || []).filter(l => l.status === 'PUBLISHED'));
      // Only show published or closed exams to students
      setExams((examsData.content || []).filter(e => e.status !== 'DRAFT'));
      setSubmissions(mySubsData.content || []);
      setRecordings(recordingsData.content || []);
    } catch (error) {
      console.error('Failed to load class data', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading || !cls) {
    return (
      <div className="space-y-6">
        <div className="h-6 w-48 bg-slate-200 animate-pulse rounded-lg" />
        <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden">
          <div className="h-28 bg-purple-100/60 animate-pulse" />
          <div className="p-8 space-y-4">
            <div className="h-8 w-64 bg-slate-200 animate-pulse rounded-lg" />
            <div className="h-4 w-96 bg-slate-100 animate-pulse rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  const lessonsContent = (
    <div className="space-y-6">
      {lessons.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed border-2">
          <BookOpen className="w-12 h-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">{t('lessons.noLessons')}</h3>
        </Card>
      ) : (
        lessons.map(lesson => (
          <Card key={lesson.id} className="p-0 overflow-hidden border border-slate-200">
            <div className="p-6 bg-white border-b border-slate-100">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center font-bold">
                  {lesson.orderIndex}
                </div>
                <h3 className="font-semibold text-xl text-slate-800">{lesson.title}</h3>
              </div>
              
              <p className="text-slate-600 mb-4">{lesson.description}</p>
              
              {lesson.content && (
                <div className="bg-slate-50 p-4 rounded-xl text-sm text-slate-700 whitespace-pre-wrap mb-4">
                  {lesson.content}
                </div>
              )}
            </div>

            {((lesson.materials && lesson.materials.length > 0) || (lesson.schedules && lesson.schedules.length > 0)) && (
              <div className="p-6 bg-slate-50 grid grid-cols-1 md:grid-cols-2 gap-6">
                {lesson.materials && lesson.materials.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-3">{t('lessons.materials')}</h4>
                    <div className="space-y-2">
                      {lesson.materials.map(mat => (
                        <div key={mat.id} className="flex items-center justify-between p-3 bg-white border border-slate-200 rounded-lg shadow-sm">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <FileText className="w-5 h-5 text-blue-500 shrink-0" />
                            <span className="text-sm font-medium text-slate-700 truncate">{mat.originalName}</span>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="shrink-0 w-8 h-8 p-0"
                            onClick={() => window.open(lessonApi.getMaterialDownloadUrl(mat.id))}
                          >
                            <Download className="w-4 h-4 text-slate-500 hover:text-sky-600" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {lesson.schedules && lesson.schedules.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-slate-700 mb-3">{t('lessons.schedule')}</h4>
                    <div className="space-y-2">
                      {lesson.schedules.map(sched => (
                        <div key={sched.id} className="p-3 bg-white border border-slate-200 rounded-lg shadow-sm flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Calendar className="w-5 h-5 text-amber-500" />
                            <div>
                              <p className="text-sm font-medium text-slate-800">{formatDateTime(sched.startTime)}</p>
                              <Badge variant={sched.status === 'LIVE' ? 'success' : sched.status === 'COMPLETED' ? 'default' : 'warning'} size="sm">
                                {sched.status === 'LIVE' ? 'Đang diễn ra' : sched.status === 'COMPLETED' ? 'Đã kết thúc' : 'Sắp diễn ra'}
                              </Badge>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant={sched.status === 'LIVE' ? 'primary' : 'outline'}
                            leftIcon={<Play className="w-4 h-4" />}
                            onClick={() => navigate(`/classroom/${sched.meetingRoomId}`)}
                          >
                            {sched.status === 'LIVE' ? 'Vào lớp ngay' : 'Vào phòng'}
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        ))
      )}
    </div>
  );

  const examsContent = (
    <div className="space-y-4">
      {exams.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
          <FileText className="w-12 h-12 text-slate-400 mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">Chưa có bài kiểm tra</h3>
          <p className="text-sm text-slate-500">Giáo viên chưa giao bài kiểm tra nào cho lớp học này.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map(exam => {
            const submission = submissions.find(s => s.examId === exam.id);
            const isCompleted = submission && (submission.status === 'SUBMITTED' || submission.status === 'GRADED');
            const isClosed = exam.status === 'CLOSED';

            return (
              <Card key={exam.id} className="p-5 border border-slate-200 hover:shadow-md transition-shadow">
                <div className="flex justify-between items-start gap-2 mb-2">
                  <h4 className="font-bold text-slate-800 text-base">{exam.title}</h4>
                  {isCompleted ? (
                    <Badge variant={submission.status === 'GRADED' ? 'success' : 'info'}>
                      {submission.status === 'GRADED' ? `Điểm: ${submission.totalScore}/${submission.maxScore || exam.totalPoints}` : 'Đã nộp bài'}
                    </Badge>
                  ) : isClosed ? (
                    <Badge variant="default">Đã đóng</Badge>
                  ) : (
                    <Badge variant="warning">Chưa làm</Badge>
                  )}
                </div>
                <p className="text-slate-500 text-xs line-clamp-2 mb-3">{exam.description || 'Không có mô tả'}</p>
                
                <div className="flex items-center gap-4 text-xs text-slate-600 mb-4 py-2 border-y border-slate-100">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" /> {exam.durationMinutes} phút
                  </span>
                  <span>• {exam.totalPoints || 100} điểm</span>
                  <span>• {exam.questionCount || 0} câu</span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  {isCompleted ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate(`/student/exams/results/${submission.id}`)}
                    >
                      Xem kết quả & lời giải
                    </Button>
                  ) : isClosed ? (
                    <span className="text-xs text-slate-400 italic">Đã hết hạn làm bài</span>
                  ) : (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => navigate(`/student/exams/${exam.id}/take`)}
                    >
                      Vào làm bài
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );

  const recordingsContent = (
    <div className="space-y-4">
      {recordings.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center bg-slate-50 rounded-xl border border-dashed border-slate-300">
          <Video className="w-12 h-12 text-slate-400 mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">Chưa có bản ghi nào</h3>
          <p className="text-sm text-slate-500">Giáo viên chưa đăng bản ghi hình cho lớp học này.</p>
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
                  <div className="w-12 h-12 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-lg">
                    <Play className="w-5 h-5 ml-0.5" />
                  </div>
                </div>
              </div>
              <div className="p-4">
                <h4 className="font-semibold text-slate-800 text-sm truncate mb-1" title={rec.title}>{rec.title}</h4>
                <p className="text-xs text-slate-500 mb-3">{new Date(rec.createdAt).toLocaleDateString('vi-VN')}</p>
                <Button size="sm" variant="primary" className="w-full text-xs" onClick={() => setPlayingRecording(rec)}>
                  <Play className="w-3.5 h-3.5 mr-1" /> Xem video
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  const tabs = [
    { id: 'lessons', label: t('classes.lessons'), icon: <BookOpen className="w-4 h-4" />, content: lessonsContent },
    { id: 'exams', label: t('classes.exams'), icon: <FileText className="w-4 h-4" />, content: examsContent },
    { id: 'recordings', label: t('classes.recordings'), icon: <Video className="w-4 h-4" />, content: recordingsContent },
  ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center text-sm text-slate-500 gap-2">
        <button onClick={() => navigate('/student/classes')} className="hover:text-sky-600 transition-colors">
          {t('classes.myClasses')}
        </button>
        <ChevronRight className="w-4 h-4" />
        <span className="text-slate-900 font-medium">{cls.name}</span>
      </div>

      {/* Class Info Header */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600" />
        <div className="px-6 sm:px-8 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 mb-4">
            <div className="bg-white p-2 rounded-2xl shadow-md inline-block">
              <div className="w-20 h-20 bg-purple-50 rounded-xl flex items-center justify-center text-purple-700 font-bold text-2xl border border-purple-100">
                {cls.name.substring(0, 2).toUpperCase()}
              </div>
            </div>
            <div className="flex gap-2">
              <Badge variant="default" className="bg-purple-50 text-purple-700 border border-purple-200 font-mono text-sm px-3 py-1">{cls.code}</Badge>
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-slate-900 mb-2">{cls.name}</h1>
          <p className="text-slate-600 max-w-3xl mb-6">{cls.description || 'Không có mô tả'}</p>
          
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-2 text-slate-600 bg-slate-50 px-4 py-2 rounded-lg border border-slate-100">
              <User className="w-5 h-5 text-slate-400" />
              <span>Giáo viên: <span className="font-medium text-slate-900">{cls.teacher.fullName}</span></span>
            </div>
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

export default StudentClassDetail;
