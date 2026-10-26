import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { 
  ChevronLeft, ChevronRight, AlertTriangle, Clock, Award, 
  HelpCircle, ShieldCheck, Flag, CheckCircle2, Bookmark,
  LayoutGrid, X
} from 'lucide-react';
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
  // Flagged questions for review
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({});
  // Mobile question palette drawer toggle
  const [isMobilePaletteOpen, setIsMobilePaletteOpen] = useState(false);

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
      console.error('Error autosaving answer', err);
    }
  };

  const toggleFlag = (qId: number) => {
    setFlaggedQuestions(prev => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleSubmit = async () => {
    if (!submission || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await examApi.submitExam(submission.id);
      setIsSubmitted(true);
      setIsSubmitModalOpen(false);
      toast.success('Nộp bài kiểm tra thành công!');
      navigate(`/student/submissions/${result.id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể nộp bài.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-purple-200 border-t-purple-700 rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-purple-700">Đang chuẩn bị đề thi DUNGlish...</p>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="max-w-md mx-auto mt-12 text-center p-8 bg-white rounded-3xl shadow-lg border border-slate-200">
        <HelpCircle className="w-16 h-16 text-rose-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold font-display text-slate-800">Không tìm thấy bài thi</h2>
        <p className="text-slate-500 text-sm mt-2">Bài thi này có thể đã bị xóa hoặc không khả dụng.</p>
        <Button onClick={() => navigate('/student/exams')} className="mt-6 bg-purple-700 hover:bg-purple-800">
          Quay lại danh sách
        </Button>
      </div>
    );
  }

  // Pre-start screen
  if (!hasStarted) {
    return (
      <div className="max-w-2xl mx-auto my-8">
        <Card className="p-8 shadow-xl shadow-purple-600/10 border border-slate-200/80 rounded-3xl space-y-6 bg-white">
          <div className="text-center space-y-2 border-b border-slate-100 pb-6">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-700 uppercase tracking-wider">
              Phòng Thi Trực Tuyến Chống Gian Lận
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-slate-900 tracking-tight">{exam.title}</h1>
            <p className="text-sm text-slate-500">{exam.description || 'Bài kiểm tra đánh giá năng lực tiếng Anh tổng quát.'}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-purple-50/50 rounded-2xl border border-purple-100/70 flex items-center gap-3">
              <Clock className="w-8 h-8 text-purple-600" />
              <div>
                <p className="text-xs text-slate-400 font-medium">Thời lượng thi</p>
                <p className="text-lg font-bold font-display text-slate-800">{exam.durationMinutes} phút</p>
              </div>
            </div>
            <div className="p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100/70 flex items-center gap-3">
              <Award className="w-8 h-8 text-emerald-600" />
              <div>
                <p className="text-xs text-slate-400 font-medium">Điểm chuẩn đạt</p>
                <p className="text-lg font-bold font-display text-slate-800">5.0 / 10</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/70 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-900 leading-relaxed space-y-1">
              <p className="font-bold">Quy chế phòng thi chống gian lận:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-amber-800">
                <li>Hệ thống giám sát phát hiện chuyển tab hoặc thoát toàn màn hình.</li>
                <li>Câu trả lời được tự động lưu liên tục sau mỗi thao tác.</li>
                <li>Khi hết thời gian quy định, bài thi sẽ được nộp tự động.</li>
              </ul>
            </div>
          </div>

          <Button 
            fullWidth 
            size="lg" 
            onClick={handleStart} 
            className="py-3.5 bg-gradient-to-r from-purple-700 via-purple-600 to-indigo-600 hover:from-purple-800 hover:to-indigo-700 text-white font-display font-bold shadow-lg shadow-purple-600/25 rounded-2xl"
          >
            Bắt đầu làm bài thi ngay
          </Button>
        </Card>
      </div>
    );
  }

  const q = questions[currentQuestionIdx];

  return (
    <div className="h-[calc(100vh-4.5rem)] flex flex-col -m-4 sm:-m-6 lg:-m-8 bg-slate-50 overflow-hidden">
      {/* Top Header Bar */}
      <div className="h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 flex items-center justify-between px-4 sm:px-6 shrink-0 shadow-2xs z-20">
        <div className="flex items-center gap-3 truncate">
          <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <Award className="w-4.5 h-4.5" />
          </div>
          <div className="truncate">
            <h2 className="font-display font-bold text-sm sm:text-base text-slate-900 truncate">{exam.title}</h2>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>Câu {currentQuestionIdx + 1}/{questions.length}</span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                Tự động lưu nháp
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
            <span>Chống gian lận active</span>
          </div>

          <ExamTimer 
            durationMinutes={exam.durationMinutes} 
            startTime={submission ? new Date(submission.startedAt) : new Date()} 
            onTimeUp={handleSubmit} 
          />

          {/* Mobile Question Palette Toggle */}
          <button
            type="button"
            onClick={() => setIsMobilePaletteOpen(true)}
            className="lg:hidden p-2 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 transition-colors shadow-2xs flex items-center gap-1 text-xs font-bold"
            title="Mở danh sách câu hỏi"
          >
            <LayoutGrid className="w-4 h-4 text-purple-700" />
            <span className="hidden xs:inline">{Object.keys(answers).length}/{questions.length}</span>
          </button>

          <Button 
            onClick={() => setIsSubmitModalOpen(true)} 
            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-display font-bold text-xs rounded-xl px-3 sm:px-4 py-2 shadow-xs"
          >
            <span className="hidden xs:inline">Nộp bài thi</span>
            <span className="xs:hidden">Nộp</span>
          </Button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Main Question Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 relative">
          <div className="max-w-3xl mx-auto space-y-6">
            
            {/* Question Info Bar */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-lg text-slate-900">
                  Câu hỏi {currentQuestionIdx + 1}
                </span>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-700">
                  {q.points || 1} điểm
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFlag(q.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                    flaggedQuestions[q.id]
                      ? 'bg-amber-50 text-amber-700 border-amber-300 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <Flag className={`w-3.5 h-3.5 ${flaggedQuestions[q.id] ? 'fill-amber-500 text-amber-500' : ''}`} />
                  <span>{flaggedQuestions[q.id] ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}</span>
                </button>
                <span className="text-xs font-semibold px-2.5 py-1 bg-slate-200/70 text-slate-700 rounded-xl">
                  {q.type}
                </span>
              </div>
            </div>
            
            {/* Question Card */}
            <Card className="p-6 sm:p-8 shadow-sm border border-slate-200/80 rounded-3xl bg-white">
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

            {/* Bottom Question Switcher */}
            <div className="flex items-center justify-between pt-2">
              <Button 
                variant="outline" 
                leftIcon={<ChevronLeft className="w-4 h-4" />}
                onClick={() => setCurrentQuestionIdx(i => Math.max(0, i - 1))}
                disabled={currentQuestionIdx === 0}
                className="rounded-xl text-xs font-semibold border-slate-200"
              >
                Câu trước
              </Button>
              
              {currentQuestionIdx === questions.length - 1 ? (
                <Button 
                  onClick={() => setIsSubmitModalOpen(true)} 
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold rounded-xl text-xs px-5 shadow-sm"
                >
                  Nộp bài thi ngay
                </Button>
              ) : (
                <Button 
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                  onClick={() => setCurrentQuestionIdx(i => Math.min(questions.length - 1, i + 1))}
                  className="bg-purple-700 hover:bg-purple-800 text-white font-display font-semibold rounded-xl text-xs px-5 shadow-sm"
                >
                  Câu tiếp theo
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar Question Palette (Stitch Design) */}
        <div className="w-80 bg-white border-l border-slate-200/80 flex flex-col shrink-0 hidden lg:flex">
          <div className="p-4 border-b border-slate-100">
            <h3 className="font-display font-bold text-slate-900 text-sm">Bảng 30 câu hỏi</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Đã làm: <strong className="text-purple-700 font-bold">{Object.keys(answers).length}</strong>/{questions.length} câu
            </p>

            {/* Color Legend */}
            <div className="flex items-center gap-3 pt-3 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Đã làm
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                Đánh dấu
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                Chưa làm
              </span>
            </div>
          </div>

          <div className="p-4 flex-1 overflow-y-auto">
            <div className="grid grid-cols-4 gap-2">
              {questions.map((qItem, idx) => {
                const isAnswered = answers[qItem.id] !== undefined && answers[qItem.id] !== '';
                const isFlagged = flaggedQuestions[qItem.id];
                const isCurrent = currentQuestionIdx === idx;

                let btnBg = 'bg-slate-100 text-slate-600 hover:bg-slate-200';
                if (isFlagged) {
                  btnBg = 'bg-amber-400 text-slate-950 font-black shadow-xs';
                } else if (isAnswered) {
                  btnBg = 'bg-emerald-600 text-white shadow-xs';
                }

                return (
                  <button
                    key={qItem.id}
                    onClick={() => setCurrentQuestionIdx(idx)}
                    className={`
                      h-11 rounded-xl flex items-center justify-center font-bold text-sm transition-all relative
                      ${isCurrent ? 'ring-2 ring-purple-600 ring-offset-2' : ''}
                      ${btnBg}
                    `}
                  >
                    {idx + 1}
                    {isFlagged && (
                      <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-600"></span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-4 border-t border-slate-100 space-y-2 bg-slate-50/50">
            <Button 
              fullWidth 
              onClick={() => setIsSubmitModalOpen(true)} 
              className="py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-display font-bold text-xs rounded-xl shadow-xs"
            >
              Nộp bài thi ngay
            </Button>
          </div>
        </div>
      </div>

      {/* Mobile Question Palette Drawer */}
      {isMobilePaletteOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex justify-end lg:hidden animate-in fade-in duration-200">
          <div className="w-full max-w-xs bg-white h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-900 text-sm">Bảng câu hỏi</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đã làm: <strong className="text-purple-700 font-bold">{Object.keys(answers).length}</strong>/{questions.length} câu
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMobilePaletteOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-100 text-[11px] text-slate-500">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Đã làm
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                Đánh dấu
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200" />
                Chưa làm
              </span>
            </div>

            {/* Question buttons */}
            <div className="p-4 flex-1 overflow-y-auto">
              <div className="grid grid-cols-4 gap-2">
                {questions.map((qItem, idx) => {
                  const isAnswered = answers[qItem.id] !== undefined && answers[qItem.id] !== '';
                  const isFlagged = flaggedQuestions[qItem.id];
                  const isCurrent = currentQuestionIdx === idx;

                  let btnBg = 'bg-slate-100 text-slate-600 hover:bg-slate-200';
                  if (isFlagged) {
                    btnBg = 'bg-amber-400 text-slate-950 font-black shadow-xs';
                  } else if (isAnswered) {
                    btnBg = 'bg-emerald-600 text-white shadow-xs';
                  }

                  return (
                    <button
                      key={qItem.id}
                      onClick={() => {
                        setCurrentQuestionIdx(idx);
                        setIsMobilePaletteOpen(false);
                      }}
                      className={`
                        h-11 rounded-xl flex items-center justify-center font-bold text-sm transition-all relative
                        ${isCurrent ? 'ring-2 ring-purple-600 ring-offset-2' : ''}
                        ${btnBg}
                      `}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-red-600"></span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50">
              <Button 
                fullWidth 
                onClick={() => {
                  setIsMobilePaletteOpen(false);
                  setIsSubmitModalOpen(true);
                }} 
                className="py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-display font-bold text-xs rounded-xl shadow-xs"
              >
                Nộp bài thi ngay
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      <Modal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="Xác nhận nộp bài thi"
      >
        <div className="text-center py-4 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center mx-auto">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-display font-bold text-lg text-slate-800">Bạn có chắc chắn muốn nộp bài?</h3>
            <p className="text-slate-600 text-sm mt-1">
              Bạn đã hoàn thành <strong className="text-purple-700 font-bold">{Object.keys(answers).length}/{questions.length}</strong> câu hỏi.
            </p>
          </div>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            Sau khi nộp bài, hệ thống sẽ tiến hành chấm điểm trắc nghiệm tức thì và gửi bài tự luận đến giáo viên.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Button variant="ghost" onClick={() => setIsSubmitModalOpen(false)} className="rounded-xl text-xs">
              Tiếp tục làm bài
            </Button>
            <Button 
              onClick={handleSubmit} 
              isLoading={isSubmitting} 
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs px-5 shadow-sm"
            >
              Đồng ý nộp bài
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TakeExam;
