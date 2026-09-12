import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, FileText, CheckCircle2, Clock, Play, Award } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { classApi } from '../../api/classApi';
import { examApi } from '../../api/examApi';
import { Classroom, Exam, Submission } from '../../types';

const StudentExams = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | 'ALL'>('ALL');
  const [exams, setExams] = useState<Exam[]>([]);
  const [mySubmissions, setMySubmissions] = useState<Record<number, Submission>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      const [classesRes, submissionsRes] = await Promise.all([
        classApi.getClasses({ page: 0, size: 50 }),
        examApi.getMySubmissions({ page: 0, size: 100 })
      ]);
      setClasses(classesRes.content);

      const submissionMap: Record<number, Submission> = {};
      submissionsRes.content.forEach(sub => {
        submissionMap[sub.examId] = sub;
      });
      setMySubmissions(submissionMap);

      // Fetch exams for all classes
      const examPromises = classesRes.content.map(c => 
        examApi.getExamsByClass(c.id, { page: 0, size: 50 }).catch(() => ({ content: [] }))
      );
      const examsResults = await Promise.all(examPromises);
      const allExams: Exam[] = [];
      examsResults.forEach(res => {
        if (res && res.content) {
          // Only show published exams to students
          allExams.push(...res.content.filter(e => e.status === 'PUBLISHED' || e.status === 'CLOSED'));
        }
      });
      setExams(allExams);
    } catch (err) {
      console.error('Failed to load student exams', err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredExams = exams.filter(e => {
    const matchesClass = selectedClassId === 'ALL' || e.classroomId === Number(selectedClassId);
    const matchesSearch = e.title.toLowerCase().includes(search.toLowerCase());
    return matchesClass && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Bài kiểm tra & Đề thi của tôi</h1>
        <p className="text-sm text-slate-500">Xem danh sách các bài thi được giao và tiến hành làm bài hoặc xem điểm số</p>
      </div>

      <Card className="p-4 sm:p-6 bg-slate-50/50">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <span className="text-sm font-medium text-slate-700 whitespace-nowrap">Lọc theo lớp:</span>
            <select 
              className="border-slate-300 border rounded-xl h-10 px-3 bg-white focus:ring-2 focus:ring-primary-500 outline-none text-sm font-medium"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
            >
              <option value="ALL">Tất cả các lớp ({classes.length})</option>
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-72">
            <Input 
              icon={<Search className="w-5 h-5" />}
              placeholder="Tìm tên bài thi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10"
            />
          </div>
        </div>
      </Card>

      {isLoading ? (
        <div className="flex justify-center items-center h-48">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        </div>
      ) : filteredExams.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed border-2">
          <FileText className="w-12 h-12 text-slate-300 mb-4" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">Hiện không có bài kiểm tra nào</h3>
          <p className="text-sm text-slate-500">Các bài kiểm tra do giáo viên giao sẽ xuất hiện tại đây.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExams.map(exam => {
            const submission = mySubmissions[exam.id];
            const isSubmitted = submission && (submission.status === 'SUBMITTED' || submission.status === 'GRADED');
            const isGraded = submission && submission.status === 'GRADED';

            return (
              <Card key={exam.id} className="flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <span className="text-xs font-semibold px-2.5 py-1 bg-sky-50 text-sky-700 rounded-lg">
                      {exam.classroomName || 'Lớp học'}
                    </span>
                    {isGraded ? (
                      <Badge variant="success" dot>Đã có điểm</Badge>
                    ) : isSubmitted ? (
                      <Badge variant="warning" dot>Chờ chấm điểm</Badge>
                    ) : (
                      <Badge variant="info" dot>Đang mở thi</Badge>
                    )}
                  </div>

                  <h3 className="font-bold text-lg text-slate-800 mb-2">{exam.title}</h3>
                  {exam.description && (
                    <p className="text-sm text-slate-600 mb-4 line-clamp-2">{exam.description}</p>
                  )}

                  <div className="space-y-2 py-3 border-t border-b border-slate-100 text-sm text-slate-600 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-slate-400" /> Thời gian:</span>
                      <span className="font-semibold text-slate-800">{exam.durationMinutes} phút</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5"><FileText className="w-4 h-4 text-slate-400" /> Số lượng câu:</span>
                      <span className="font-semibold text-slate-800">{exam.questionCount} câu</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Thang điểm:</span>
                      <span className="font-bold text-primary-600">{exam.totalPoints} điểm</span>
                    </div>
                  </div>
                </div>

                <div>
                  {isGraded ? (
                    <div className="space-y-3">
                      <div className="p-3 bg-emerald-50 rounded-xl flex items-center justify-between">
                        <span className="text-xs font-medium text-emerald-800">Điểm số đạt được:</span>
                        <span className="text-lg font-black text-emerald-600">
                          {submission.totalScore} / {submission.maxScore}
                        </span>
                      </div>
                      <Button 
                        fullWidth 
                        variant="outline"
                        leftIcon={<Award className="w-4 h-4" />}
                        onClick={() => navigate(`/student/submissions/${submission.id}`)}
                      >
                        Xem chi tiết bài làm
                      </Button>
                    </div>
                  ) : isSubmitted ? (
                    <div className="space-y-3">
                      <div className="p-3 bg-amber-50 rounded-xl flex items-center gap-2 text-xs text-amber-800">
                        <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>Bạn đã nộp bài. Đang chờ giáo viên chấm điểm.</span>
                      </div>
                      <Button 
                        fullWidth 
                        variant="outline"
                        onClick={() => navigate(`/student/submissions/${submission.id}`)}
                      >
                        Xem bài đã nộp
                      </Button>
                    </div>
                  ) : (
                    <Button 
                      fullWidth 
                      leftIcon={<Play className="w-4 h-4" />}
                      onClick={() => navigate(`/student/exams/${exam.id}/take`)}
                    >
                      Bắt đầu làm bài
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
};

export default StudentExams;
