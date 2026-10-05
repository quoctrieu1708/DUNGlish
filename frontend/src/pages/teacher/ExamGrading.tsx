import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ChevronLeft, AlertCircle, Save } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { Modal } from '../../components/ui/Modal';
import { examApi } from '../../api/examApi';
import { Exam, Submission, GradeAnswerRequest } from '../../types';
import { toast } from '../../store/toastStore';

export const ExamGrading: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [exam, setExam] = useState<Exam | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Grading modal state
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [gradingModalOpen, setGradingModalOpen] = useState(false);
  const [gradingScores, setGradingScores] = useState<Record<number, number>>({});
  const [gradingFeedbacks, setGradingFeedbacks] = useState<Record<number, string>>({});
  const [overallFeedback, setOverallFeedback] = useState('');
  const [submittingGrade, setSubmittingGrade] = useState(false);

  useEffect(() => {
    if (examId) {
      loadData(Number(examId));
    }
  }, [examId]);

  const loadData = async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      const [examData, subData] = await Promise.all([
        examApi.getExamById(id),
        examApi.getExamSubmissions(id, { size: 100 })
      ]);
      setExam(examData);
      setSubmissions(subData.content || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Không thể tải danh sách bài nộp');
    } finally {
      setLoading(false);
    }
  };

  const openGradingModal = async (submission: Submission) => {
    try {
      // Fetch full submission with answers
      const fullSub = await examApi.getSubmission(submission.id);
      setSelectedSubmission(fullSub);

      // Pre-fill existing scores & feedback
      const scores: Record<number, number> = {};
      const feedbacks: Record<number, string> = {};
      fullSub.answers?.forEach(ans => {
        scores[ans.id] = ans.score !== undefined && ans.score !== null ? ans.score : 0;
        feedbacks[ans.id] = ans.feedback || '';
      });
      setGradingScores(scores);
      setGradingFeedbacks(feedbacks);
      setOverallFeedback(fullSub.teacherFeedback || '');
      setGradingModalOpen(true);
    } catch (err: any) {
      toast.error('Không thể tải chi tiết bài nộp: ' + (err.response?.data?.message || err.message));
    }
  };

  const handleSaveGrades = async () => {
    if (!selectedSubmission) return;
    try {
      setSubmittingGrade(true);
      const answerGrades: GradeAnswerRequest[] = (selectedSubmission.answers || []).map(ans => ({
        answerId: ans.id,
        score: Number(gradingScores[ans.id] ?? ans.score ?? 0),
        feedback: gradingFeedbacks[ans.id] || undefined
      }));

      await examApi.gradeSubmission(selectedSubmission.id, {
        answers: answerGrades,
        teacherFeedback: overallFeedback
      });

      toast.success('Chấm điểm bài thi thành công!');
      setGradingModalOpen(false);
      if (examId) {
        await loadData(Number(examId));
      }
    } catch (err: any) {
      toast.error('Chấm điểm thất bại: ' + (err.response?.data?.message || err.message));
    } finally {
      setSubmittingGrade(false);
    }
  };

  // Stats calculation
  const totalSubmissions = submissions.length;
  const gradedSubmissions = submissions.filter(s => s.status === 'GRADED').length;
  const pendingSubmissions = submissions.filter(s => s.status === 'SUBMITTED').length;
  const gradedWithScores = submissions.filter(s => s.status === 'GRADED' && s.totalScore !== undefined && s.totalScore !== null);
  const avgScore = gradedWithScores.length > 0
    ? (gradedWithScores.reduce((acc, s) => acc + (s.totalScore || 0), 0) / gradedWithScores.length).toFixed(1)
    : '--';

  const columns: Column<Submission>[] = [
    {
      key: 'student',
      header: 'Học sinh',
      render: (s) => (
        <div>
          <span className="font-semibold text-slate-800 block">{s.student?.fullName || 'Học sinh'}</span>
          <span className="text-xs text-slate-500">{s.student?.email}</span>
        </div>
      )
    },
    {
      key: 'submittedAt',
      header: 'Thời gian nộp',
      render: (s) => s.submittedAt ? new Date(s.submittedAt).toLocaleString('vi-VN') : (
        <span className="text-slate-400 italic">Chưa nộp</span>
      )
    },
    {
      key: 'score',
      header: 'Điểm',
      render: (s) => s.totalScore !== undefined && s.totalScore !== null ? (
        <span className="font-bold text-primary-600">{s.totalScore} / {s.maxScore || exam?.totalPoints || 100}</span>
      ) : (
        <span className="text-slate-400">-- / {s.maxScore || exam?.totalPoints || 100}</span>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (s) => {
        if (s.status === 'GRADED') {
          return <Badge variant="success">Đã chấm</Badge>;
        }
        if (s.status === 'SUBMITTED') {
          return <Badge variant="warning">Chờ chấm điểm</Badge>;
        }
        return <Badge variant="default">Đang làm</Badge>;
      }
    },
    {
      key: 'actions',
      header: 'Hành động',
      render: (s) => (
        <div className="flex gap-2">
          {s.status === 'IN_PROGRESS' ? (
            <span className="text-xs text-slate-400 italic">Đang làm dở</span>
          ) : (
            <Button
              size="sm"
              variant={s.status === 'GRADED' ? 'outline' : 'primary'}
              onClick={() => openGradingModal(s)}
            >
              {s.status === 'GRADED' ? 'Xem / Chấm lại' : 'Chấm bài'}
            </Button>
          )}
        </div>
      )
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="p-8 text-center">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <p className="text-slate-700 mb-4">{error || 'Không tìm thấy bài kiểm tra'}</p>
        <Button onClick={() => navigate('/teacher/exams')}>Quay lại danh sách</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="p-2">
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Chấm điểm bài kiểm tra</h1>
          <p className="text-slate-500">{exam.title} - Lớp {exam.classroomName || ''}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-none p-5">
          <p className="text-indigo-100 text-sm mb-1">Tổng bài nộp</p>
          <p className="text-3xl font-bold">{totalSubmissions}</p>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-none p-5">
          <p className="text-emerald-100 text-sm mb-1">Đã chấm</p>
          <p className="text-3xl font-bold">{gradedSubmissions}</p>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-none p-5">
          <p className="text-amber-100 text-sm mb-1">Cần chấm</p>
          <p className="text-3xl font-bold">{pendingSubmissions}</p>
        </Card>
        <Card className="bg-gradient-to-br from-sky-500 to-blue-600 text-white border-none p-5">
          <p className="text-sky-100 text-sm mb-1">Điểm trung bình</p>
          <p className="text-3xl font-bold">{avgScore}</p>
        </Card>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">Danh sách bài nộp của học sinh</h3>
          <span className="text-sm text-slate-500">{submissions.length} bài thi</span>
        </div>
        {submissions.length === 0 ? (
          <div className="text-center py-12 text-slate-500">
            Chưa có học sinh nào nộp bài cho bài kiểm tra này.
          </div>
        ) : (
          <Table columns={columns} data={submissions} keyExtractor={i => i.id} />
        )}
      </Card>

      {/* Grading Modal */}
      {selectedSubmission && (
        <Modal
          isOpen={gradingModalOpen}
          onClose={() => setGradingModalOpen(false)}
          title={`Chấm bài thi: ${selectedSubmission.student?.fullName || 'Học sinh'}`}
          size="xl"
        >
          <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
            {/* Header info */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div>
                <p className="font-semibold text-slate-800">{selectedSubmission.student?.fullName}</p>
                <p className="text-xs text-slate-500">{selectedSubmission.student?.email}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Thời gian nộp bài</p>
                <p className="text-sm font-medium text-slate-700">
                  {selectedSubmission.submittedAt ? new Date(selectedSubmission.submittedAt).toLocaleString('vi-VN') : 'Đang làm'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Điểm hiện tại</p>
                <p className="text-lg font-bold text-primary-600">
                  {selectedSubmission.totalScore ?? '--'} / {selectedSubmission.maxScore || exam.totalPoints}
                </p>
              </div>
            </div>

            {/* Answer List */}
            <div className="space-y-6">
              <h4 className="font-semibold text-slate-800 text-base border-b pb-2">Danh sách câu trả lời</h4>
              {(!selectedSubmission.answers || selectedSubmission.answers.length === 0) ? (
                <p className="text-slate-500 italic py-4 text-center">Không có dữ liệu câu trả lời</p>
              ) : (
                selectedSubmission.answers.map((ans, idx) => {
                  return (
                    <div key={ans.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 font-bold text-xs">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-slate-800">{ans.questionContent}</span>
                        </div>
                        <Badge variant="default">{ans.questionType}</Badge>
                      </div>

                      {/* Student Response Display */}
                      <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 text-sm space-y-1">
                        <span className="text-xs font-semibold text-slate-500 block">Câu trả lời của học sinh:</span>
                        {ans.questionType === 'MULTIPLE_CHOICE' || ans.questionType === 'LISTENING' ? (
                          <div className="font-medium text-slate-800">
                            {ans.selectedOptionContent || <span className="text-slate-400 italic">Chưa chọn</span>}
                          </div>
                        ) : ans.questionType === 'ESSAY' ? (
                          <p className="whitespace-pre-wrap text-slate-800 font-serif text-base bg-white p-3 rounded border border-slate-200">
                            {ans.answerText || <span className="text-slate-400 italic">Chưa làm</span>}
                          </p>
                        ) : ans.questionType === 'FILL_IN_BLANK' ? (
                          <span className="font-semibold text-slate-800">
                            {ans.answerText || <span className="text-slate-400 italic">Chưa điền</span>}
                          </span>
                        ) : (
                          <div className="text-slate-700 font-mono text-xs">
                            {ans.matchingAnswerJson || ans.orderingAnswerJson || ans.answerText || <span className="text-slate-400 italic">Chưa trả lời</span>}
                          </div>
                        )}

                        {ans.correctAnswer && (
                          <div className="pt-2 text-xs text-emerald-600 border-t border-slate-200 mt-2">
                            <span className="font-semibold">Đáp án mẫu / Đúng: </span> {ans.correctAnswer}
                          </div>
                        )}
                      </div>

                      {/* Score and Teacher Feedback per question */}
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2">
                        <div className="md:col-span-1">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Điểm (Tối đa: {ans.maxScore})
                          </label>
                          <input
                            type="number"
                            min="0"
                            max={ans.maxScore}
                            step="0.25"
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                            value={gradingScores[ans.id] ?? ''}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              setGradingScores(prev => ({
                                ...prev,
                                [ans.id]: isNaN(val) ? 0 : val
                              }));
                            }}
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Nhận xét cho câu này
                          </label>
                          <input
                            type="text"
                            placeholder="Góp ý hoặc giải thích lỗi sai..."
                            className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                            value={gradingFeedbacks[ans.id] || ''}
                            onChange={(e) => {
                              setGradingFeedbacks(prev => ({
                                ...prev,
                                [ans.id]: e.target.value
                              }));
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Overall Feedback */}
            <div className="space-y-2 pt-2 border-t">
              <label className="block text-sm font-semibold text-slate-700">
                Nhận xét chung cho toàn bộ bài thi
              </label>
              <textarea
                rows={3}
                placeholder="Nhập nhận xét tổng quan của giáo viên..."
                className="w-full p-3 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none"
                value={overallFeedback}
                onChange={(e) => setOverallFeedback(e.target.value)}
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button variant="outline" onClick={() => setGradingModalOpen(false)}>
                Hủy
              </Button>
              <Button
                variant="primary"
                onClick={handleSaveGrades}
                isLoading={submittingGrade}
              >
                Lưu kết quả chấm
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ExamGrading;
