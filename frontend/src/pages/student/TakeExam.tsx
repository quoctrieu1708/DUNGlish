import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Clock,
  Award,
  HelpCircle,
  ShieldCheck,
  Flag,
  LayoutGrid,
  X,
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

  const [answers, setAnswers] = useState<Record<number, any>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<number, boolean>>({});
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

      const mySubs = await examApi.getMySubmissions({ page: 0, size: 50 });
      const existingSub = mySubs.content.find((s) => s.examId === eId);

      if (existingSub) {
        if (existingSub.status === 'SUBMITTED' || existingSub.status === 'GRADED') {
          navigate(`/student/submissions/${existingSub.id}`);
          return;
        } else if (existingSub.status === 'IN_PROGRESS') {
          setSubmission(existingSub);
          const qs = await examApi.getQuestions(eId);
          setQuestions(qs);

          const savedAns: Record<number, any> = {};
          existingSub.answers?.forEach((ans) => {
            if (ans.selectedOptionId) savedAns[ans.questionId] = ans.selectedOptionId;
            else if (ans.answerText) savedAns[ans.questionId] = ans.answerText;
            else if (ans.matchingAnswerJson) {
              try {
                savedAns[ans.questionId] = JSON.parse(ans.matchingAnswerJson);
              } catch {}
            } else if (ans.orderingAnswerJson) {
              try {
                savedAns[ans.questionId] = JSON.parse(ans.orderingAnswerJson);
              } catch {}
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
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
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
    setFlaggedQuestions((prev) => ({ ...prev, [qId]: !prev[qId] }));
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
        <div className="w-10 h-10 border-4 border-[#D8C6FF] border-t-[#8B5CF6] rounded-full animate-spin" />
        <p className="text-[13px] font-semibold text-[#5F34C7]">Đang chuẩn bị đề thi DUNGlish...</p>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="max-w-md mx-auto mt-12 text-center p-8 rounded-[24px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-white/85 shadow-[0_10px_32px_rgba(139,92,246,0.16)]">
        <HelpCircle className="w-14 h-14 text-[#EF4444] mx-auto mb-4" />
        <h2 className="text-[20px] font-extrabold text-[#2B1F4B]">Không tìm thấy bài thi</h2>
        <p className="text-[#6A5E8E] text-[13px] mt-2">Bài thi này có thể đã bị xóa hoặc không khả dụng.</p>
        <Button onClick={() => navigate('/student/exams')} className="mt-6">
          Quay lại danh sách
        </Button>
      </div>
    );
  }

  if (!hasStarted) {
    return (
      <div className="max-w-2xl mx-auto my-6">
        <Card className="p-8 space-y-6">
          <div className="text-center space-y-2 pb-5 border-b border-[rgba(139,92,246,0.14)]">
            <Badge variant="primary" size="md">
              Phòng Thi Trực Tuyến · Anti-Cheat
            </Badge>
            <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[#2B1F4B] tracking-tight pt-1">
              {exam.title}
            </h1>
            <p className="text-[13px] font-medium text-[#6A5E8E]">
              {exam.description || 'Bài kiểm tra đánh giá năng lực tiếng Anh tổng quát.'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-[16px] bg-[rgba(139,92,246,0.1)] border border-[rgba(139,92,246,0.22)] flex items-center gap-3">
              <Clock className="w-7 h-7 text-[#7544E6]" />
              <div>
                <p className="text-[11px] font-semibold text-[#6A5E8E]">Thời lượng thi</p>
                <p className="text-[18px] font-extrabold text-[#2B1F4B]">{exam.durationMinutes} phút</p>
              </div>
            </div>
            <div className="p-4 rounded-[16px] bg-[rgba(16,185,129,0.12)] border border-[rgba(16,185,129,0.24)] flex items-center gap-3">
              <Award className="w-7 h-7 text-[#059669]" />
              <div>
                <p className="text-[11px] font-semibold text-[#6A5E8E]">Điểm chuẩn đạt</p>
                <p className="text-[18px] font-extrabold text-[#2B1F4B]">5.0 / 10</p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-[16px] bg-[rgba(245,158,11,0.12)] border border-[rgba(245,158,11,0.28)] flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <div className="text-[12px] text-[#92400E] leading-relaxed space-y-1">
              <p className="font-bold">Quy chế phòng thi chống gian lận:</p>
              <ul className="list-disc pl-4 space-y-0.5 font-medium">
                <li>Hệ thống giám sát phát hiện chuyển tab hoặc thoát toàn màn hình (tối đa 3/3 vi phạm).</li>
                <li>Câu trả lời được tự động lưu liên tục sau mỗi thao tác.</li>
                <li>Khi hết thời gian quy định, bài thi sẽ được nộp tự động.</li>
              </ul>
            </div>
          </div>

          <Button fullWidth size="lg" onClick={handleStart}>
            Bắt đầu làm bài thi ngay
          </Button>
        </Card>
      </div>
    );
  }

  const q = questions[currentQuestionIdx];
  const answeredCount = Object.keys(answers).filter(
    (k) => answers[Number(k)] !== undefined && answers[Number(k)] !== ''
  ).length;
  const progressPercent = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <div className="space-y-4 pb-6">
      {/* Exam Top Bar (Figma 11:233) */}
      <div className="rounded-[20px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0_10px_32px_rgba(139,92,246,0.16)] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <h1 className="text-[16px] sm:text-[18px] font-bold text-[#2B1F4B] truncate">
            {exam.title}
          </h1>
          <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full bg-[rgba(16,185,129,0.16)] text-[#059669] text-[12px] font-bold">
            Chế độ toàn màn hình · Vi phạm 0/3
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <ExamTimer
            durationMinutes={exam.durationMinutes}
            startTime={submission ? new Date(submission.startedAt) : new Date()}
            onTimeUp={handleSubmit}
          />

          <button
            type="button"
            onClick={() => setIsMobilePaletteOpen(true)}
            className="lg:hidden px-3 py-2 rounded-[14px] bg-[rgba(139,92,246,0.14)] text-[#5F34C7] font-bold text-[12px] flex items-center gap-1.5"
          >
            <LayoutGrid className="w-4 h-4" />
            <span>
              {answeredCount}/{questions.length}
            </span>
          </button>

          <Button onClick={() => setIsSubmitModalOpen(true)} size="md">
            Nộp bài thi
          </Button>
        </div>
      </div>

      {/* Main Split Grid (Figma 11:242 Question Card + 11:284 Palette) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Question Card (8 cols) */}
        <div className="lg:col-span-8 rounded-[24px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0_10px_32px_rgba(139,92,246,0.16)] p-6 sm:p-7 flex flex-col justify-between min-h-[540px]">
          <div className="space-y-5">
            {/* Question Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="text-[14px] font-bold text-[#7544E6]">
                  Câu {currentQuestionIdx + 1} / {questions.length}
                </span>
                <span className="px-3 py-1 rounded-full bg-[rgba(139,92,246,0.16)] text-[#5F34C7] text-[12px] font-bold">
                  {q.type === 'MULTIPLE_CHOICE' ? 'Trắc nghiệm' : q.type}
                </span>
                <span className="px-3 py-1 rounded-full bg-[rgba(56,189,248,0.18)] text-[#1FA6E8] text-[12px] font-bold">
                  {q.points || 1} điểm
                </span>
              </div>
            </div>

            {/* Question Body */}
            <div>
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
                  pairs={
                    q.matchingPairs?.map((p, idx) => ({
                      id: idx + 1,
                      leftItem: p.leftItem,
                      rightItem: p.rightItem,
                    })) || []
                  }
                  value={answers[q.id] || {}}
                  onChange={(val) => handleSaveAnswer(q.id, val, q.type)}
                />
              )}

              {q.type === 'ORDERING' && (
                <OrderingQuestion
                  content={q.content}
                  items={
                    q.orderingItems?.map((o, idx) => ({
                      id: idx + 1,
                      content: o.content,
                    })) || []
                  }
                  value={answers[q.id] || []}
                  onChange={(val) => handleSaveAnswer(q.id, val, q.type)}
                />
              )}

              {q.type === 'LISTENING' && (
                <ListeningQuestion content={q.content} audioUrl={q.audioFilePath || ''}>
                  <MultipleChoice
                    content="Chọn câu trả lời đúng dựa trên đoạn băng nghe:"
                    options={q.options || []}
                    selectedId={answers[q.id]}
                    onSelect={(id) => handleSaveAnswer(q.id, id, q.type)}
                  />
                </ListeningQuestion>
              )}
            </div>
          </div>

          {/* Bottom Question Actions (Figma 11:275) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-6 mt-6 border-t border-[rgba(139,92,246,0.14)]">
            <button
              type="button"
              onClick={() => toggleFlag(q.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[14px] text-[13px] font-bold transition-all cursor-pointer ${
                flaggedQuestions[q.id]
                  ? 'bg-[#F59E0B] text-white shadow-sm'
                  : 'bg-[rgba(245,158,11,0.16)] text-[#D97706] hover:bg-[rgba(245,158,11,0.24)]'
              }`}
            >
              <Flag className="w-4 h-4" />
              <span>{flaggedQuestions[q.id] ? 'Đã đặt cờ xem lại' : 'Đặt cờ xem lại'}</span>
            </button>

            <div className="flex items-center gap-2.5">
              <Button
                variant="secondary"
                leftIcon={<ChevronLeft className="w-4 h-4" />}
                onClick={() => setCurrentQuestionIdx((i) => Math.max(0, i - 1))}
                disabled={currentQuestionIdx === 0}
              >
                Câu trước
              </Button>

              {currentQuestionIdx === questions.length - 1 ? (
                <Button onClick={() => setIsSubmitModalOpen(true)}>Nộp bài thi</Button>
              ) : (
                <Button
                  rightIcon={<ChevronRight className="w-4 h-4" />}
                  onClick={() => setCurrentQuestionIdx((i) => Math.min(questions.length - 1, i + 1))}
                >
                  Câu tiếp
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Right Question Palette Card (4 cols - Figma 11:284) */}
        <div className="hidden lg:flex lg:col-span-4 rounded-[24px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0_10px_32px_rgba(139,92,246,0.16)] p-6 flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#2B1F4B]">Danh sách câu hỏi</h3>
            <span className="text-[12px] font-bold text-[#7544E6]">
              Đã làm {answeredCount} / {questions.length}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[#6A5E8E]">Tiến độ hoàn thành</span>
              <span className="font-bold text-[#7544E6]">{progressPercent}%</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[rgba(139,92,246,0.16)] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* 6-col Question Grid */}
          <div className="grid grid-cols-6 gap-2 pt-1">
            {questions.map((qItem, idx) => {
              const isAnswered = answers[qItem.id] !== undefined && answers[qItem.id] !== '';
              const isFlagged = flaggedQuestions[qItem.id];
              const isCurrent = currentQuestionIdx === idx;

              let btnClass = 'bg-white/75 border border-white/85 text-[#6A5E8E] hover:bg-white';
              if (isCurrent) {
                btnClass = 'bg-white border-2 border-[#8B5CF6] text-[#7544E6]';
              } else if (isFlagged) {
                btnClass = 'bg-[#F59E0B] text-white';
              } else if (isAnswered) {
                btnClass = 'bg-[#8B5CF6] text-white';
              }

              return (
                <button
                  type="button"
                  key={qItem.id}
                  onClick={() => setCurrentQuestionIdx(idx)}
                  className={`h-11 rounded-[12px] flex items-center justify-center text-[13px] font-bold transition-all cursor-pointer ${btnClass}`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {/* Legend Box (Figma 11:387) */}
          <div className="mt-2 p-3.5 rounded-[14px] bg-[rgba(139,92,246,0.08)] flex flex-wrap items-center gap-4 text-[12px] font-semibold text-[#6A5E8E]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[4px] bg-[#8B5CF6]" />
              Đã trả lời
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[4px] bg-[#F59E0B]" />
              Đặt cờ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[4px] bg-white border border-[#9A90B8]" />
              Chưa làm
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Palette Drawer */}
      {isMobilePaletteOpen && (
        <div className="fixed inset-0 bg-[#2B1F4B]/35 backdrop-blur-[6px] z-50 flex justify-end lg:hidden">
          <div className="w-full max-w-xs bg-[rgba(255,255,255,0.92)] backdrop-blur-[16px] h-full p-5 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-[#2B1F4B]">Danh sách câu hỏi</h3>
                  <p className="text-[12px] font-semibold text-[#7544E6]">
                    Đã làm {answeredCount} / {questions.length}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobilePaletteOpen(false)}
                  className="p-2 rounded-[10px] bg-[rgba(139,92,246,0.12)] text-[#5F34C7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {questions.map((qItem, idx) => {
                  const isAnswered = answers[qItem.id] !== undefined && answers[qItem.id] !== '';
                  const isFlagged = flaggedQuestions[qItem.id];
                  const isCurrent = currentQuestionIdx === idx;

                  let btnClass = 'bg-white border border-[#D8C6FF] text-[#6A5E8E]';
                  if (isCurrent) btnClass = 'bg-white border-2 border-[#8B5CF6] text-[#7544E6]';
                  else if (isFlagged) btnClass = 'bg-[#F59E0B] text-white';
                  else if (isAnswered) btnClass = 'bg-[#8B5CF6] text-white';

                  return (
                    <button
                      type="button"
                      key={qItem.id}
                      onClick={() => {
                        setCurrentQuestionIdx(idx);
                        setIsMobilePaletteOpen(false);
                      }}
                      className={`h-11 rounded-[12px] flex items-center justify-center text-[13px] font-bold ${btnClass}`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            <Button
              fullWidth
              onClick={() => {
                setIsMobilePaletteOpen(false);
                setIsSubmitModalOpen(true);
              }}
            >
              Nộp bài thi
            </Button>
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      <Modal
        isOpen={isSubmitModalOpen}
        onClose={() => setIsSubmitModalOpen(false)}
        title="Xác nhận nộp bài thi?"
      >
        <div className="space-y-4">
          <p className="text-[13px] font-medium text-[#6A5E8E]">
            Bạn đã trả lời <strong className="text-[#5F34C7] font-bold">{answeredCount}/{questions.length}</strong> câu hỏi. Sau khi nộp sẽ không thể chỉnh sửa.
          </p>

          <div className="p-4 rounded-[14px] bg-[rgba(139,92,246,0.12)] flex items-center justify-between text-[13px] font-bold text-[#5F34C7]">
            <span>Đã làm: {answeredCount}/{questions.length}</span>
            <span>Đặt cờ: {Object.values(flaggedQuestions).filter(Boolean).length}</span>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setIsSubmitModalOpen(false)}>
              Kiểm tra lại
            </Button>
            <Button onClick={handleSubmit} isLoading={isSubmitting}>
              Nộp bài ngay
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default TakeExam;
