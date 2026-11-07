import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Award,
  HelpCircle,
  ShieldCheck,
  Flag,
  LayoutGrid,
  X,
  Headphones,
  BookOpen,
  PenTool,
  Play,
  Pause,
  Lock,
  Unlock,
  SkipForward,
  AlertCircle,
  MapPin,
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
import {
  Exam,
  Question,
  Submission,
  ExamSkillType,
  ExamDeliveryMode,
  IeltsSectionMetadata,
  WordLimitRule,
} from '../../types';
import { toast } from '../../store/toastStore';
import { useAudioSequencer } from '../../hooks/useAudioSequencer';
import {
  createDefaultSectionsForSkill,
  validateWordLimit,
  WORD_LIMIT_LABELS,
  formatSecondsToMmSs,
} from '../../utils/ieltsGradingService';

const TakeExam: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialMode = (searchParams.get('mode') as ExamDeliveryMode) || 'EXAM';

  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [deliveryMode, setDeliveryMode] = useState<ExamDeliveryMode>(initialMode);

  const [hasStarted, setHasStarted] = useState(false);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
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

  // Xác định kỹ năng và danh sách Sections của đề thi
  const skillType: ExamSkillType = useMemo(() => {
    if (exam?.skillType) return exam.skillType;
    const t = (exam?.title || '').toLowerCase();
    if (t.includes('reading')) return 'READING';
    if (t.includes('writing')) return 'WRITING';
    return 'LISTENING';
  }, [exam]);

  const sections: IeltsSectionMetadata[] = useMemo(() => {
    if (exam?.sectionsMetadataJson) {
      try {
        const parsed = JSON.parse(exam.sectionsMetadataJson);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return createDefaultSectionsForSkill(skillType);
  }, [exam, skillType]);

  const handleSubmit = async () => {
    if (!submission || isSubmitting) return;
    setIsSubmitting(true);
    try {
      const result = await examApi.submitExam(submission.id);
      setIsSubmitModalOpen(false);
      toast.success('Đã nộp bài và hoàn tất đối soát điểm số!');
      navigate(`/student/submissions/${result.id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể nộp bài.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Hook điều phối âm thanh nối tiếp 4 Sections cho kỹ năng LISTENING
  const sequencer = useAudioSequencer({
    mode: deliveryMode,
    sections: useMemo(
      () =>
        sections.map((s) => ({
          sectionOrder: s.sectionOrder,
          title: s.title,
          audioUrl: s.audioUrl || '',
          durationSec: s.audioDurationSec,
        })),
      [sections]
    ),
    breakDurationSec: 30,
    reviewDurationSec: 120,
    onAutoSubmit: handleSubmit,
    onSectionChange: (secOrder) => {
      // Tự động nhảy tới câu hỏi đầu tiên của Section đó
      const firstQIdx = questions.findIndex((q) => (q.sectionOrder || 1) === secOrder);
      if (firstQIdx >= 0) {
        setCurrentQuestionIdx(firstQIdx);
      }
    },
  });

  const handleStart = async () => {
    if (!exam) return;
    setIsLoading(true);
    try {
      const sub = await examApi.startExam(exam.id);
      setSubmission(sub);
      const qs = await examApi.getQuestions(exam.id);
      setQuestions(qs);
      setHasStarted(true);
      if (skillType === 'LISTENING') {
        setTimeout(() => sequencer.startSequencer(), 300);
      }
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

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
        <div className="w-10 h-10 border-4 border-[#D8C6FF] border-t-[#8B5CF6] rounded-full animate-spin" />
        <p className="text-[13px] font-semibold text-[#5F34C7]">
          Đang khởi tạo phòng thi Computer-Delivered IELTS...
        </p>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="max-w-md mx-auto mt-12 text-center p-8 rounded-[24px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-white/85 shadow-[0_10px_32px_rgba(139,92,246,0.16)]">
        <HelpCircle className="w-14 h-14 text-[#EF4444] mx-auto mb-4" />
        <h2 className="text-[20px] font-extrabold text-[#2B1F4B]">Không tìm thấy bài thi</h2>
        <Button onClick={() => navigate('/student/exams')} className="mt-6">
          Quay lại danh sách
        </Button>
      </div>
    );
  }

  // Màn hình chọn Chế độ Thi thật (Exam Mode) hoặc Luyện tập (Practice Mode) trước khi vào phòng thi
  if (!hasStarted) {
    return (
      <div className="max-w-3xl mx-auto my-6">
        <Card className="p-8 space-y-6">
          <div className="text-center space-y-2 pb-5 border-b border-[rgba(139,92,246,0.14)]">
            <Badge variant="primary" size="md">
              Computer-Delivered IELTS · {skillType}
            </Badge>
            <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[#2B1F4B] tracking-tight pt-1">
              {exam.title}
            </h1>
            <p className="text-[13px] font-medium text-[#6A5E8E]">
              {exam.description ||
                'Mô phỏng chuẩn xác kỳ thi IELTS trên máy tính của IDP / British Council.'}
            </p>
          </div>

          {/* Chọn Chế độ làm bài: Exam Mode vs Practice Mode */}
          <div className="space-y-2.5">
            <p className="text-[13px] font-extrabold text-[#2B1F4B]">
              Chọn chế độ làm bài:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDeliveryMode('EXAM')}
                className={`p-4 rounded-[18px] text-left transition-all cursor-pointer border-2 ${
                  deliveryMode === 'EXAM'
                    ? 'bg-[rgba(139,92,246,0.16)] border-[#8B5CF6]'
                    : 'bg-white/75 border-white/90 hover:border-[#8B5CF6]/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold text-[#2B1F4B]">
                    <Lock className="w-4 h-4 text-[#8B5CF6]" /> Chế độ Thi thật (Exam Mode)
                  </span>
                  <Badge variant="primary">IDP / BC Standard</Badge>
                </div>
                <p className="text-[12px] text-[#6A5E8E] leading-relaxed">
                  Tự động phát nối tiếp Audio Section 1 → 4, khóa thanh tua/pause, nghỉ 30s giữa mỗi Section và 2 phút Review cuối bài trước khi tự động nộp.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryMode('PRACTICE')}
                className={`p-4 rounded-[18px] text-left transition-all cursor-pointer border-2 ${
                  deliveryMode === 'PRACTICE'
                    ? 'bg-[rgba(56,189,248,0.16)] border-[#38BDF8]'
                    : 'bg-white/75 border-white/90 hover:border-[#38BDF8]/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[14px] font-extrabold text-[#2B1F4B]">
                    <Unlock className="w-4 h-4 text-[#1FA6E8]" /> Chế độ Luyện tập (Practice Mode)
                  </span>
                  <Badge variant="accent">Linh hoạt</Badge>
                </div>
                <p className="text-[12px] text-[#6A5E8E] leading-relaxed">
                  Mở khóa thanh tua Audio (Play/Pause, Seekbar, tốc độ 0.8x / 1x / 1.25x) và cho phép chọn làm riêng lẻ từng Section độc lập.
                </p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-[16px] bg-[rgba(139,92,246,0.1)] flex items-center gap-3">
              <Clock className="w-6 h-6 text-[#7544E6]" />
              <div>
                <p className="text-[11px] font-semibold text-[#6A5E8E]">Thời lượng</p>
                <p className="text-[16px] font-extrabold text-[#2B1F4B]">
                  {exam.durationMinutes} phút
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-[16px] bg-[rgba(56,189,248,0.12)] flex items-center gap-3">
              <LayoutGrid className="w-6 h-6 text-[#1FA6E8]" />
              <div>
                <p className="text-[11px] font-semibold text-[#6A5E8E]">Cấu trúc đề</p>
                <p className="text-[16px] font-extrabold text-[#2B1F4B]">
                  {sections.length} {skillType === 'LISTENING' ? 'Sections' : skillType === 'READING' ? 'Passages' : 'Tasks'}
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-[16px] bg-[rgba(16,185,129,0.12)] flex items-center gap-3">
              <Award className="w-6 h-6 text-[#059669]" />
              <div>
                <p className="text-[11px] font-semibold text-[#6A5E8E]">Quy đổi điểm</p>
                <p className="text-[16px] font-extrabold text-[#2B1F4B]">Band 1.0 – 9.0</p>
              </div>
            </div>
          </div>

          <Button fullWidth size="lg" onClick={handleStart}>
            Bắt đầu vào phòng thi ({deliveryMode === 'EXAM' ? 'Chế độ Thi thật' : 'Chế độ Luyện tập'})
          </Button>
        </Card>
      </div>
    );
  }

  const q = questions[currentQuestionIdx];
  const currentQSectionOrder = q?.sectionOrder || 1;
  const activeSectionMeta =
    sections.find((s) => s.sectionOrder === currentQSectionOrder) || sections[0];

  const answeredCount = Object.keys(answers).filter(
    (k) => answers[Number(k)] !== undefined && answers[Number(k)] !== ''
  ).length;
  const progressPercent =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  // Kiểm tra giới hạn số từ trực tiếp cho câu hỏi điền từ hiện tại
  const currentAnswerStr = q ? String(answers[q.id] || '') : '';
  const liveWordLimitCheck =
    q && q.type === 'FILL_IN_BLANK'
      ? validateWordLimit(currentAnswerStr, (q.wordLimitRule as WordLimitRule) || 'NONE')
      : { valid: true, reason: null, message: null };

  // Đếm số từ cho kỹ năng WRITING
  const writingWordCount =
    q && q.type === 'ESSAY' && currentAnswerStr.trim()
      ? currentAnswerStr.trim().split(/\s+/).length
      : 0;
  const writingMinWords = activeSectionMeta?.minWordsRequired || (currentQSectionOrder === 1 ? 150 : 250);

  return (
    <div className="space-y-3.5 pb-6">
      {/* 1. Top Header Bar */}
      <div className="rounded-[20px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0_10px_32px_rgba(139,92,246,0.16)] px-5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <Badge variant="primary">
            {skillType === 'LISTENING'
              ? '🎧 LISTENING'
              : skillType === 'READING'
              ? '📖 READING'
              : '✍️ WRITING'}
          </Badge>
          <h1 className="text-[15px] sm:text-[17px] font-extrabold text-[#2B1F4B] truncate">
            {exam.title}
          </h1>
          <span
            className={`hidden md:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              deliveryMode === 'EXAM'
                ? 'bg-[rgba(16,185,129,0.16)] text-[#059669]'
                : 'bg-[rgba(56,189,248,0.18)] text-[#1FA6E8]'
            }`}
          >
            {deliveryMode === 'EXAM' ? (
              <>
                <Lock className="w-3 h-3" /> Exam Mode · Khóa tua Audio
              </>
            ) : (
              <>
                <Unlock className="w-3 h-3" /> Practice Mode · Mở khóa điều khiển
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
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

      {/* 2. Audio Sequencer Bar (Dành riêng cho IELTS LISTENING) */}
      {skillType === 'LISTENING' && (
        <div className="rounded-[20px] bg-gradient-to-r from-[#2B1F4B] via-[#432C7A] to-[#5F34C7] text-white p-4 shadow-[0_10px_28px_rgba(43,31,75,0.25)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[14px] bg-white/15 flex items-center justify-center">
                <Headphones className="w-5 h-5 text-[#38BDF8]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-extrabold">
                    Đang phát: Section {sequencer.activeAudioSectionOrder}
                  </span>
                  {sequencer.phase === 'SECTION_BREAK' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F59E0B] text-white text-[11px] font-extrabold animate-pulse">
                      Nghỉ chuyển Section: còn {sequencer.countdownSec}s
                    </span>
                  )}
                  {sequencer.phase === 'FINAL_REVIEW' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#10B981] text-white text-[11px] font-extrabold animate-pulse">
                      2 Phút Kiểm Tra Bài Cuối: còn {formatSecondsToMmSs(sequencer.countdownSec)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-white/75">
                  {deliveryMode === 'EXAM'
                    ? 'Chế độ Thi thật: Mỗi Section chỉ phát 1 lần duy nhất. Hết file tự động đếm ngược 30s và chuyển sang Section kế tiếp.'
                    : 'Chế độ Luyện tập: Bạn có thể tua, dừng hoặc đổi tốc độ phát 0.8x / 1.0x / 1.25x.'}
                </p>
              </div>
            </div>

            {/* Điều khiển Audio */}
            <div className="flex items-center gap-2.5">
              {deliveryMode === 'PRACTICE' ? (
                <>
                  <button
                    type="button"
                    onClick={sequencer.togglePlayPause}
                    className="px-3.5 py-2 rounded-[12px] bg-white text-[#2B1F4B] font-extrabold text-[12px] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {sequencer.isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" /> Tạm dừng
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" /> Phát Audio
                      </>
                    )}
                  </button>

                  {([0.8, 1.0, 1.25] as const).map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => sequencer.setPlaybackRate(rate)}
                      className={`px-2.5 py-1.5 rounded-[10px] text-[11px] font-extrabold cursor-pointer ${
                        sequencer.playbackRate === rate
                          ? 'bg-[#38BDF8] text-[#2B1F4B]'
                          : 'bg-white/15 text-white hover:bg-white/25'
                      }`}
                    >
                      {rate}x
                    </button>
                  ))}
                </>
              ) : (
                <button
                  type="button"
                  onClick={sequencer.skipToNextSectionInExam}
                  className="px-3 py-1.5 rounded-[10px] bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  title="Chuyển nhanh sang pha tiếp theo"
                >
                  <SkipForward className="w-3.5 h-3.5" /> Chuyển Section kế tiếp
                </button>
              )}
            </div>
          </div>

          {/* Thanh tiến trình thời gian của file Audio Section hiện tại */}
          <div className="flex items-center gap-3 text-[11px] font-mono">
            <span>{formatSecondsToMmSs(sequencer.currentTime)}</span>
            <input
              type="range"
              min={0}
              max={sequencer.duration || 100}
              value={sequencer.currentTime}
              disabled={sequencer.isControlsLocked}
              onChange={(e) => sequencer.seekTo(Number(e.target.value))}
              className={`flex-1 h-2 rounded-lg accent-[#38BDF8] ${
                sequencer.isControlsLocked ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
              }`}
            />
            <span>{formatSecondsToMmSs(sequencer.duration)}</span>
          </div>
        </div>
      )}

      {/* 3. Thanh Tabs chuyển Section (4 Sections cho Listening | 3 Passages cho Reading | 2 Tasks cho Writing) */}
      <div className="flex flex-wrap items-center gap-2">
        {sections.map((sec) => {
          const isCurrentSec = currentQSectionOrder === sec.sectionOrder;
          const isCompletedAudio = sequencer.completedAudioSections.includes(sec.sectionOrder);
          return (
            <button
              key={sec.sectionOrder}
              type="button"
              onClick={() => {
                sequencer.switchViewingSection(sec.sectionOrder);
                const firstQIdx = questions.findIndex(
                  (item) => (item.sectionOrder || 1) === sec.sectionOrder
                );
                if (firstQIdx >= 0) setCurrentQuestionIdx(firstQIdx);
              }}
              className={`px-4 py-2 rounded-[14px] text-[12px] font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
                isCurrentSec
                  ? 'bg-[#8B5CF6] text-white shadow-[0_6px_16px_rgba(139,92,246,0.3)]'
                  : 'bg-[rgba(255,255,255,0.78)] text-[#2B1F4B] border border-white/85 hover:bg-white'
              }`}
            >
              <span>{sec.title}</span>
              {skillType === 'LISTENING' && isCompletedAudio && (
                <span className="px-1.5 py-0.5 rounded bg-white/20 text-[10px]">
                  Đã phát xong Audio
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Main Split Layout (Tùy chỉnh theo từng kỹ năng: Listening / Reading / Writing) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Cột trái cho READING (Passage) hoặc WRITING (Task Prompt + Chart) */}
        {(skillType === 'READING' || skillType === 'WRITING') && activeSectionMeta && (
          <div className="lg:col-span-5 rounded-[24px] bg-[rgba(255,255,255,0.82)] backdrop-blur-[12px] border-[1.5px] border-white/85 shadow-[0_10px_32px_rgba(139,92,246,0.14)] p-6 space-y-4 max-h-[620px] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[rgba(139,92,246,0.14)] pb-3">
              <div className="flex items-center gap-2">
                {skillType === 'READING' ? (
                  <BookOpen className="w-5 h-5 text-[#8B5CF6]" />
                ) : (
                  <PenTool className="w-5 h-5 text-[#8B5CF6]" />
                )}
                <h3 className="text-[16px] font-extrabold text-[#2B1F4B]">
                  {activeSectionMeta.title}
                </h3>
              </div>
              {skillType === 'WRITING' && (
                <Badge variant="warning">Tối thiểu {writingMinWords} từ</Badge>
              )}
            </div>

            {skillType === 'WRITING' && activeSectionMeta.chartImageUrl && (
              <div className="rounded-[16px] overflow-hidden border border-[rgba(139,92,246,0.2)] bg-white p-2">
                <img
                  src={activeSectionMeta.chartImageUrl}
                  alt="Writing Task 1 Visual"
                  className="w-full max-h-60 object-contain rounded-[12px]"
                />
              </div>
            )}

            <div className="text-[14px] text-[#2B1F4B] leading-[24px] whitespace-pre-line font-medium">
              {activeSectionMeta.readingPassage ||
                'Đọc kỹ ngữ liệu đề bài dưới đây và hoàn thành câu hỏi ở khung bên phải.'}
            </div>
          </div>
        )}

        {/* Khung Câu Hỏi Chính */}
        {q && (
          <div
            className={`${
              skillType === 'READING' || skillType === 'WRITING'
                ? 'lg:col-span-4'
                : 'lg:col-span-8'
            } rounded-[24px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0_10px_32px_rgba(139,92,246,0.16)] p-6 flex flex-col justify-between min-h-[520px]`}
          >
            <div className="space-y-4">
              {/* Question Header */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full bg-[#8B5CF6] text-white text-[13px] font-extrabold">
                    Câu {currentQuestionIdx + 1} / {questions.length}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-[rgba(139,92,246,0.14)] text-[#5F34C7] text-[12px] font-bold">
                    {q.groupType || q.type}
                  </span>
                  {q.wordLimitRule && q.wordLimitRule !== 'NONE' && (
                    <span className="px-3 py-1 rounded-full bg-[rgba(245,158,11,0.16)] text-[#D97706] text-[11px] font-extrabold">
                      {WORD_LIMIT_LABELS[q.wordLimitRule as WordLimitRule] || q.wordLimitRule}
                    </span>
                  )}
                </div>
                <span className="px-3 py-1 rounded-full bg-[rgba(56,189,248,0.18)] text-[#1FA6E8] text-[12px] font-bold">
                  {q.points || 1} điểm
                </span>
              </div>

              {/* Nếu câu hỏi thuộc Section có Bản đồ Map Labelling -> Hiển thị sơ đồ kèm Pin A, B, C, D */}
              {skillType === 'LISTENING' && activeSectionMeta?.mapImageUrl && (
                <div className="p-3 rounded-[18px] bg-white/85 border border-[rgba(139,92,246,0.22)] space-y-2">
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#5F34C7]">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-4 h-4 text-[#8B5CF6]" /> Bản đồ định vị {activeSectionMeta.title} (Nhấp vào Pin A, B, C... để điền nhanh)
                    </span>
                  </div>
                  <div className="relative w-full h-56 rounded-[14px] overflow-hidden bg-slate-100">
                    <img
                      src={activeSectionMeta.mapImageUrl}
                      alt="Map Labelling"
                      className="w-full h-full object-cover"
                    />
                    {(activeSectionMeta.mapPins || []).map((pin) => {
                      const isPinSelected =
                        String(answers[q.id] || '').trim().toUpperCase() === pin.label;
                      return (
                        <button
                          key={pin.label}
                          type="button"
                          onClick={() => {
                            if (q.type === 'FILL_IN_BLANK') {
                              handleSaveAnswer(q.id, pin.label, q.type);
                            }
                          }}
                          style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                          className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-extrabold text-[13px] flex items-center justify-center shadow-lg border-2 border-white transition-transform cursor-pointer ${
                            isPinSelected
                              ? 'bg-[#10B981] text-white scale-125'
                              : 'bg-[#8B5CF6] text-white hover:scale-110'
                          }`}
                        >
                          {pin.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Nội dung & Ô nhập đáp án theo loại câu hỏi */}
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
                  <div className="space-y-3">
                    <EssayQuestion
                      content={q.content}
                      value={answers[q.id] || ''}
                      onChange={(val) => handleSaveAnswer(q.id, val, q.type)}
                    />
                    {/* Bộ đếm số từ trực tiếp cho Writing Task 1 / Task 2 */}
                    <div className="p-3 rounded-[14px] bg-[rgba(139,92,246,0.1)] flex items-center justify-between text-[12px] font-bold">
                      <span className="text-[#5F34C7]">
                        Số từ đã viết: <strong>{writingWordCount} từ</strong> (Yêu cầu tối thiểu: {writingMinWords} từ)
                      </span>
                      <span
                        className={
                          writingWordCount >= writingMinWords
                            ? 'text-[#059669]'
                            : 'text-[#D97706]'
                        }
                      >
                        {writingWordCount >= writingMinWords
                          ? '✓ Đạt chuẩn độ dài IELTS'
                          : `Cần thêm ${writingMinWords - writingWordCount} từ`}
                      </span>
                    </div>
                  </div>
                )}

                {q.type === 'FILL_IN_BLANK' && (
                  <div className="space-y-2.5">
                    <FillInBlank
                      content={q.content}
                      value={answers[q.id] || ''}
                      onChange={(val) => handleSaveAnswer(q.id, val, q.type)}
                    />
                    {!liveWordLimitCheck.valid && (
                      <div className="p-3 rounded-[12px] bg-[rgba(239,68,68,0.14)] border border-[#EF4444]/30 text-[#DC2626] text-[12px] font-bold flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{liveWordLimitCheck.message}</span>
                      </div>
                    )}
                  </div>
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
                      content="Chọn đáp án đúng dựa trên nội dung nghe:"
                      options={q.options || []}
                      selectedId={answers[q.id]}
                      onSelect={(id) => handleSaveAnswer(q.id, id, q.type)}
                    />
                  </ListeningQuestion>
                )}
              </div>
            </div>

            {/* Bottom Question Switcher & Flag for Review */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-5 mt-5 border-t border-[rgba(139,92,246,0.14)]">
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
                <span>{flaggedQuestions[q.id] ? 'Đã gắn cờ xem lại' : 'Đặt cờ xem lại'}</span>
              </button>

              <div className="flex items-center gap-2">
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
                    onClick={() =>
                      setCurrentQuestionIdx((i) => Math.min(questions.length - 1, i + 1))
                    }
                  >
                    Câu tiếp
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Cột phải: Bảng Điều Hướng Câu Hỏi (Question Palette 1..40) */}
        <div
          className={`hidden lg:flex ${
            skillType === 'READING' || skillType === 'WRITING'
              ? 'lg:col-span-3'
              : 'lg:col-span-4'
          } rounded-[24px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-[rgba(255,255,255,0.85)] shadow-[0_10px_32px_rgba(139,92,246,0.16)] p-5 flex-col gap-4`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-extrabold text-[#2B1F4B]">Bảng câu hỏi</h3>
            <span className="text-[12px] font-bold text-[#7544E6]">
              Đã làm {answeredCount} / {questions.length}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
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

          {/* Nhóm nút câu hỏi theo từng Section */}
          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {sections.map((sec) => {
              const secQs = questions
                .map((item, idx) => ({ item, idx }))
                .filter(({ item }) => (item.sectionOrder || 1) === sec.sectionOrder);
              if (secQs.length === 0) return null;

              return (
                <div key={sec.sectionOrder} className="space-y-1.5">
                  <p className="text-[11px] font-extrabold text-[#5F34C7] uppercase tracking-wider">
                    {sec.title}
                  </p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {secQs.map(({ item, idx }) => {
                      const isAnswered =
                        answers[item.id] !== undefined && answers[item.id] !== '';
                      const isFlagged = flaggedQuestions[item.id];
                      const isCurrent = currentQuestionIdx === idx;

                      let btnClass =
                        'bg-white/75 border border-white/85 text-[#6A5E8E] hover:bg-white';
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
                          key={item.id}
                          onClick={() => setCurrentQuestionIdx(idx)}
                          className={`h-10 rounded-[10px] flex items-center justify-center text-[12px] font-extrabold transition-all cursor-pointer ${btnClass}`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 rounded-[14px] bg-[rgba(139,92,246,0.08)] flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[#6A5E8E]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[4px] bg-[#8B5CF6]" /> Đã trả lời
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[4px] bg-[#F59E0B]" /> Đặt cờ
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[4px] bg-white border border-[#9A90B8]" /> Chưa làm
            </span>
          </div>
        </div>
      </div>

      {/* Mobile Palette Drawer */}
      {isMobilePaletteOpen && (
        <div className="fixed inset-0 bg-[#2B1F4B]/35 backdrop-blur-[6px] z-50 flex justify-end lg:hidden">
          <div className="w-full max-w-xs bg-[rgba(255,255,255,0.95)] h-full p-5 flex flex-col justify-between shadow-2xl">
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
                  const isAnswered =
                    answers[qItem.id] !== undefined && answers[qItem.id] !== '';
                  const isFlagged = flaggedQuestions[qItem.id];
                  const isCurrent = currentQuestionIdx === idx;

                  let btnClass = 'bg-white border border-[#D8C6FF] text-[#6A5E8E]';
                  if (isCurrent)
                    btnClass = 'bg-white border-2 border-[#8B5CF6] text-[#7544E6]';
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
        title="Xác nhận nộp bài thi IELTS?"
      >
        <div className="space-y-4">
          <p className="text-[13px] font-medium text-[#6A5E8E]">
            Bạn đã trả lời{' '}
            <strong className="text-[#5F34C7] font-bold">
              {answeredCount}/{questions.length}
            </strong>{' '}
            câu hỏi. Hệ thống sẽ chấm điểm tự động theo quy chuẩn IELTS (bao gồm chuẩn hóa Anh-Anh/Anh-Mỹ, số/chữ và kiểm tra giới hạn từ) ngay sau khi nộp.
          </p>

          <div className="p-4 rounded-[14px] bg-[rgba(139,92,246,0.12)] flex items-center justify-between text-[13px] font-bold text-[#5F34C7]">
            <span>
              Đã làm: {answeredCount}/{questions.length}
            </span>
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
