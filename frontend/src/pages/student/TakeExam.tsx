import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, ChevronLeft, ChevronRight, AlertTriangle, Clock, Award, HelpCircle } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { ExamTimer } from '../../components/exam/ExamTimer';
import { MultipleChoice } from '../../components/exam/MultipleChoice';
import { EssayQuestion } from '../../components/exam/EssayQuestion';
import { FillInBlank } from '../../components/exam/FillInBlank';
import { MatchingQuestion } from '../../components/exam/MatchingQuestion';
import { OrderingQuestion } from '../../components/exam/OrderingQuestion';
import { ListeningQuestion } from '../../components/exam/ListeningQuestion';
import { examApi } from '../../api/examApi';
import { Exam, Question, Submission } from '../../types';
import { toast } from '../../store/toastStore';

const TakeExam = () => {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [submission, setSubmission] = useState<Submission | null>(null);
  
  const [hasStarted, setHasStarted] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form answer state: questionId -> answer payload
  const [answers, setAnswers] = useState<Record<number, any>>({});

  useEffect(() => {
    if (examId) {
      loadExamData(Number(examId));
    }
  }, [examId]);

  const loadExamData = async (eId: number) => {
    setIsLoading(true);
    try {
      const examData = await examApi.getExamById(eId);
      setExam(examData);

      // Check if student already has a submission
      const mySubs = await examApi.getMySubmissions({ page: 0, size: 50 });
      const existingSub = mySubs.content.find(s => s.examId === eId);
      
      if (existingSub) {
        if (existingSub.status === 'SUBMITTED' || existingSub.status === 'GRADED') {
          navigate(`/student/submissions/${existingSub.id}`);
          return;
        } else if (existingSub.status === 'IN_PROGRESS') {
          setSubmission(existingSub);
          const qs = await examApi.getQuestions(eId);
          setQuestions(qs);
          
          // Hydrate previous answers
          const savedAns: Record<number, any> = {};
          existingSub.answers?.forEach(ans => {
            if (ans.selectedOptionId) savedAns[ans.questionId] = ans.selectedOptionId;
            else if (ans.answerText) savedAns[ans.questionId] = ans.answerText;
            else if (ans.matchingAnswerJson) {
              try { savedAns[ans.questionId] = JSON.parse(ans.matchingAnswerJson); } catch {}
            } else if (ans.orderingAnswerJson) {
              try { savedAns[ans.questionId] = JSON.parse(ans.orderingAnswerJson); } catch {}
            }
          });
          setAnswers(savedAns);
          setHasStarted(true);
        }
      }
    } catch (err) {
      console.error('Failed to load exam data', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStart = async () => {
    if (!exam) return;
    setIsLoading(true);
    try {
      const sub = await examApi.startExam(exam.id);
      setSubmission(sub);
      const qs = await examApi.getQuestions(exam.id);
      setQuestions(qs);
      setHasStarted(true);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể bắt đầu làm bài.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveAnswer = async (questionId: number, val: any, type: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: val }));
    if (!submission) return;

    try {
      const payload: any = { questionId };
      if (type === 'MULTIPLE_CHOICE') {
        payload.selectedOptionId = Number(val);
      } else if (type === 'ESSAY' || type === 'FILL_IN_BLANK') {
        payload.answerText = String(val);
      } else if (type === 'MATCHING') {
        payload.matchingAnswerJson = JSON.stringify(val);
      } else if (type === 'ORDERING') {
        payload.orderingAnswerJson = JSON.stringify(val);
      } else if (type === 'LISTENING') {
        payload.selectedOptionId = Number(val);
      }
      await examApi.submitAnswer(submission.id, payload);
    } catch (err) {
      console.error('Failed to auto-save answer', err);
    }
  };

  const handleSubmit = async () => {
    if (!submission) return;
    setIsSubmitting(true);
    try {
      await examApi.submitExam(submission.id);
      setIsSubmitModalOpen(false);
      setIsSubmitted(true);
      toast.success('Nộp bài kiểm tra thành công!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi nộp bài.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading || !exam) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (isSubmitted) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
          <CheckCircle2 className="w-10 h-10 text-emerald-600" />
        </div>
        <h2 className="text-3xl font-bold text-slate-800 mb-2">Đã nộp bài thành công!</h2>
        <p className="text-slate-500 mb-8">Bài làm của bạn đã được ghi nhận vào hệ thống.</p>
        <div className="flex gap-4">
          <Button variant="outline" onClick={() => navigate('/student/exams')}>Quay lại danh sách đề thi</Button>
          {submission && (
            <Button onClick={() => navigate(`/student/submissions/${submission.id}`)}>Xem chi tiết kết quả</Button>
          )}
        </div>
      </div>
    );
  }

  if (!hasStarted) {
    return (
      <div className="max-w-2xl mx-auto mt-12 space-y-6">
        <Button variant="ghost" onClick={() => navigate(-1)} className="-ml-4">
          <ChevronLeft className="w-5 h-5 mr-1" /> Quay lại
        </Button>
        <Card className="text-center p-8 sm:p-12 shadow-lg">
          <div className="w-16 h-16 bg-primary-50 text-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Award className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800 mb-3">{exam.title}</h1>
          <p className="text-slate-600 mb-8 max-w-md mx-auto">{exam.description || 'Vui lòng kiểm tra thời lượng và số câu hỏi trước khi bắt đầu.'}</p>
          
          <div className="grid grid-cols-3 gap-4 mb-8 text-center p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Thời lượng</p>
              <p className="text-xl font-bold text-slate-800 flex items-center justify-center gap-1">
                <Clock className="w-4 h-4 text-primary-500" /> {exam.durationMinutes} phút
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Số câu hỏi</p>
              <p className="text-xl font-bold text-slate-800 flex items-center justify-center gap-1">
                <HelpCircle className="w-4 h-4 text-amber-500" /> {exam.questionCount} câu
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-1">Tổng điểm</p>
              <p className="text-xl font-bold text-primary-600">{exam.totalPoints}đ</p>
            </div>
          </div>

          <Button size="lg" onClick={handleStart} className="px-12 py-4 text-lg">
            Bắt đầu làm bài ngay
          </Button>
        </Card>
      </div>
    );
  }

  const q = questions[currentQuestionIdx];

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col -m-4 sm:-m-6 lg:-m-8">
      {/* Top Bar */}
      <div className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
        <div className="flex items-center gap-3 truncate">
          <h2 className="font-semibold text-slate-800 truncate">{exam.title}</h2>
          <Badge variant="info">Câu {currentQuestionIdx + 1}/{questions.length}</Badge>
        </div>
        <ExamTimer 
          durationMinutes={exam.durationMinutes} 
          startTime={submission ? new Date(submission.startedAt) : new Date()} 
          onTimeUp={handleSubmit} 
        />
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Question Area */}
        <div className="flex-1 overflow-y-auto bg-slate-50 p-6 lg:p-12 relative">
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between text-slate-500 font-medium">
              <span>Câu hỏi {currentQuestionIdx + 1} ({q.points || 1} điểm)</span>
              <span className="text-xs font-semibold px-2.5 py-1 bg-slate-200 text-slate-700 rounded-full">
                {q.type}
              </span>
            </div>
            
            <Card className="p-8 shadow-md border-0">
              {q.type === 'MULTIPLE_CHOICE' && (
                <MultipleChoice 
                  content={q.content} 
                  options={q.options || []} 
                  selectedId={answers[q.id]}
                  onSelect={(id) => handleSaveAnswer(q.id, id, q.type)}
                />
              )}

              {q.type === 'ESSAY' && (
                <EssayQuestion 
                  content={q.content} 
                  value={answers[q.id] || ''}
                  onChange={(val) => handleSaveAnswer(q.id, val, q.type)}
                />
              )}

              {q.type === 'FILL_IN_BLANK' && (
                <FillInBlank 
                  content={q.content}
                  value={answers[q.id] || ''}
                  onChange={(val) => handleSaveAnswer(q.id, val, q.type)}
                />
              )}

              {q.type === 'MATCHING' && (
                <MatchingQuestion 
                  content={q.content}
                  pairs={q.matchingPairs?.map((p, idx) => ({ id: idx + 1, leftItem: p.leftItem, rightItem: p.rightItem })) || []}
                  value={answers[q.id] || {}}
                  onChange={(val) => handleSaveAnswer(q.id, val, q.type)}
                />
              )}

              {q.type === 'ORDERING' && (
                <OrderingQuestion 
                  content={q.content}
                  items={q.orderingItems?.map((o, idx) => ({ id: idx + 1, content: o.content })) || []}
                  value={answers[q.id] || []}
                  onChange={(val) => handleSaveAnswer(q.id, val, q.type)}
                />
              )}

              {q.type === 'LISTENING' && (
                <ListeningQuestion 
                  content={q.content} 
                  audioUrl={q.audioFilePath || ''}
                >
                  <MultipleChoice 
                    content="Chọn câu trả lời đúng dựa trên đoạn băng nghe:" 
                    options={q.options || []} 
                    selectedId={answers[q.id]}
                    onSelect={(id) => handleSaveAnswer(q.id, id, q.type)}
                  />
                </ListeningQuestion>
              )}
            </Card>

            <div className="flex items-center justify-between pt-4">
              <Button 
                variant="outline" 
                leftIcon={<ChevronLeft className="w-4 h-4" />}
                onClick={() => setCurrentQuestionIdx(i => Math.max(0, i - 1))}
                disabled={currentQuestionIdx === 0}
              >
                Câu trước
              </Button>
              
              {currentQuestionIdx === questions.length - 1 ? (
                <Button onClick={() => setIsSubmitModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700">
                  Nộp bài thi
                </Button>
              ) : (
                <Button 
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                  onClick={() => setCurrentQuestionIdx(i => Math.min(questions.length - 1, i + 1))}
                >
                  Câu tiếp theo
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Question Nav */}
        <div className="w-72 bg-white border-l border-slate-200 flex flex-col shrink-0 hidden lg:flex">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-800 text-sm">Danh sách câu hỏi</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Đã làm: {Object.keys(answers).length}/{questions.length} câu
            </p>
          </div>
          <div className="p-4 flex-1 overflow-y-auto">
            <div className="grid grid-cols-4 gap-2">
              {questions.map((qItem, idx) => {
                const isAnswered = answers[qItem.id] !== undefined && answers[qItem.id] !== '';
                const isCurrent = currentQuestionIdx === idx;
                return (
                  <button
                    key={qItem.id}
                    onClick={() => setCurrentQuestionIdx(idx)}
                    className={`
                      h-11 rounded-xl flex items-center justify-center font-bold text-sm transition-all
                      ${isCurrent ? 'ring-2 ring-primary-500 ring-offset-2' : ''}
                      ${isAnswered ? 'bg-primary-600 text-white shadow-sm' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}
                    `}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="p-4 border-t border-slate-100">
            <Button fullWidth onClick={() => setIsSubmitModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-700">
              Nộp bài thi
            </Button>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      <Modal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="Xác nhận nộp bài thi"
      >
        <div className="text-center py-4 space-y-4">
          <AlertTriangle className="w-14 h-14 text-amber-500 mx-auto" />
          <p className="text-slate-700 font-medium">
            Bạn đã hoàn thành <strong className="text-primary-600">{Object.keys(answers).length}/{questions.length}</strong> câu hỏi.
          </p>
          <p className="text-sm text-slate-500">
            Sau khi nộp bài, bạn sẽ không thể thay đổi các câu trả lời. Bạn có chắc chắn muốn nộp bài ngay bây giờ?
          </p>
          <div className="flex justify-center gap-3 mt-6">
            <Button variant="ghost" onClick={() => setIsSubmitModalOpen(false)}>Tiếp tục làm bài</Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting} className="bg-emerald-600 hover:bg-emerald-700">
              Đồng ý nộp bài
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TakeExam;
