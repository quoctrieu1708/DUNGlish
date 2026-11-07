import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  XCircle,
  Award,
  ChevronLeft,
  MessageSquare,
  Volume2,
  Play,
  Sparkles,
  Layers,
  Headphones,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { examApi } from '../../api/examApi';
import { Submission, Exam, IeltsSectionMetadata, ExamSkillType } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import {
  convertRawScoreToIeltsBand,
  createDefaultSectionsForSkill,
  formatSecondsToMmSs,
} from '../../utils/ieltsGradingService';

const ExamResults: React.FC = () => {
  const { submissionId } = useParams<{ submissionId: string }>();
  const navigate = useNavigate();

  const [submission, setSubmission] = useState<Submission | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Trạng thái Interactive Audioscript Player (4 Sections)
  const [activeScriptSection, setActiveScriptSection] = useState<number>(1);
  const [playingClueInfo, setPlayingClueInfo] = useState<{
    questionNumber: number;
    sectionOrder: number;
    timestampSec: number;
  } | null>(null);
  const scriptAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (submissionId) {
      loadSubmission(Number(submissionId));
    }
  }, [submissionId]);

  const loadSubmission = async (sId: number) => {
    setIsLoading(true);
    try {
      const data = await examApi.getSubmission(sId);
      setSubmission(data);
      if (data.examId) {
        const examData = await examApi.getExamById(data.examId).catch(() => null);
        setExam(examData);
      }
    } catch (err) {
      console.error('Failed to load submission details', err);
    } finally {
      setIsLoading(false);
    }
  };

  const skillType: ExamSkillType = useMemo(() => {
    if (exam?.skillType) return exam.skillType;
    const t = (submission?.examTitle || '').toLowerCase();
    if (t.includes('reading')) return 'READING';
    if (t.includes('writing')) return 'WRITING';
    return 'LISTENING';
  }, [exam, submission]);

  const sections: IeltsSectionMetadata[] = useMemo(() => {
    if (exam?.sectionsMetadataJson) {
      try {
        const parsed = JSON.parse(exam.sectionsMetadataJson);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return createDefaultSectionsForSkill(skillType);
  }, [exam, skillType]);

  // Hàm nhảy đến đúng giây Clue trong Audio của Section tương ứng
  const handleJumpToClueAudio = (
    sectionOrder: number,
    timestampSec: number,
    questionNumber: number
  ) => {
    setActiveScriptSection(sectionOrder);
    setPlayingClueInfo({ sectionOrder, timestampSec, questionNumber });

    setTimeout(async () => {
      const audio = scriptAudioRef.current;
      const targetSec = sections.find((s) => s.sectionOrder === sectionOrder);
      if (!audio || !targetSec?.audioUrl) return;

      if (audio.src !== targetSec.audioUrl) {
        audio.src = targetSec.audioUrl;
        audio.load();
      }
      try {
        audio.currentTime = timestampSec;
        await audio.play();
      } catch (e) {
        console.warn('Could not seek/play audio clue:', e);
      }
    }, 120);
  };

  if (isLoading || !submission) {
    return (
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="h-8 w-40 bg-[rgba(139,92,246,0.16)] rounded-lg animate-pulse" />
        <div className="h-72 bg-white/70 rounded-[24px] animate-pulse" />
      </div>
    );
  }

  const isGraded = submission.status === 'GRADED' || submission.totalScore !== null;
  const score = submission.totalScore ?? 0;
  const maxScore = submission.maxScore || 40;
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const bandScore = convertRawScoreToIeltsBand(score, maxScore, skillType);

  // Thống kê đúng/sai theo từng Section (Section 1..4)
  const sectionStats = sections.map((sec) => {
    const secAnswers = (submission.answers || []).filter(
      (a, idx) => (a.sectionOrder || Math.floor(idx / 10) + 1) === sec.sectionOrder
    );
    const correctCount = secAnswers.filter(
      (a) => a.score !== null && a.score !== undefined && a.score > 0
    ).length;
    return {
      sectionOrder: sec.sectionOrder,
      title: sec.title,
      correct: correctCount,
      total: secAnswers.length,
    };
  });

  const activeSecMeta =
    sections.find((s) => s.sectionOrder === activeScriptSection) || sections[0];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <Button
        variant="ghost"
        onClick={() => navigate('/student/exams')}
        leftIcon={<ChevronLeft className="w-4 h-4" />}
      >
        Danh sách đề thi IELTS
      </Button>

      {/* 1. Hero Band Score & Summary Card */}
      <Card className="p-0 overflow-hidden">
        <div className="bg-gradient-to-r from-[#8B5CF6] via-[#7544E6] to-[#38BDF8] p-7 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-[12px] font-bold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Báo cáo kết quả chuẩn IELTS {skillType}</span>
            </div>
            <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight">
              {submission.examTitle}
            </h1>
            <p className="text-[12px] text-white/85">
              Thời gian nộp bài:{' '}
              {submission.submittedAt
                ? formatDateTime(submission.submittedAt)
                : 'Vừa nộp bài'}
            </p>
          </div>

          {/* Vòng tròn Band Score & Raw Score */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="w-28 h-28 rounded-[24px] bg-white/20 backdrop-blur-md border-2 border-white/60 flex flex-col items-center justify-center shadow-lg">
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/90">
                IELTS Band
              </span>
              <span className="text-[36px] font-black leading-tight">
                {isGraded ? bandScore.toFixed(1) : '--'}
              </span>
            </div>

            <div className="w-28 h-28 rounded-[24px] bg-white text-[#2B1F4B] flex flex-col items-center justify-center shadow-lg">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#6A5E8E]">
                Raw Score
              </span>
              <span className="text-[28px] font-black text-[#7544E6]">
                {score}/{maxScore}
              </span>
              <span className="text-[11px] font-bold text-[#059669]">Đúng {percentage}%</span>
            </div>
          </div>
        </div>

        {/* Phân tích tỷ lệ đúng theo từng Section */}
        <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 bg-white/60">
          {sectionStats.map((st) => {
            const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
            return (
              <div
                key={st.sectionOrder}
                className="p-4 rounded-[16px] bg-white/85 border border-[rgba(139,92,246,0.2)] space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-extrabold text-[#2B1F4B]">
                    {st.title}
                  </span>
                  <Badge variant={pct >= 70 ? 'success' : pct >= 40 ? 'primary' : 'warning'}>
                    {pct}%
                  </Badge>
                </div>
                <div className="h-2 rounded-full bg-[rgba(139,92,246,0.14)] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#38BDF8]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] font-semibold text-[#6A5E8E]">
                  Đúng <strong className="text-[#2B1F4B]">{st.correct}</strong> / {st.total} câu
                </p>
              </div>
            );
          })}
        </div>

        {submission.teacherFeedback && (
          <div className="px-6 pb-6">
            <div className="p-4 rounded-[16px] bg-[rgba(139,92,246,0.1)] border border-[rgba(139,92,246,0.24)] flex items-start gap-3">
              <MessageSquare className="w-5 h-5 text-[#7544E6] shrink-0 mt-0.5" />
              <div>
                <p className="text-[13px] font-bold text-[#2B1F4B]">
                  Nhận xét chuyên môn từ Giảng viên:
                </p>
                <p className="text-[13px] text-[#5F34C7] italic mt-0.5">
                  "{submission.teacherFeedback}"
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* 2. INTERACTIVE AUDIOSCRIPT 4 SECTIONS (Dành cho bài thi LISTENING) */}
      {skillType === 'LISTENING' && (
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(139,92,246,0.14)] pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-[12px] bg-[rgba(139,92,246,0.14)] text-[#7544E6] flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[17px] font-extrabold text-[#2B1F4B]">
                  Interactive Audioscript (4 Sections) · Nhấn Clue để nghe lại đúng giây
                </h3>
                <p className="text-[12px] font-medium text-[#6A5E8E]">
                  Các câu chứa đáp án được gắn nhãn [Q#]. Nhấp vào bất kỳ nhãn nào để Audio nhảy tới đúng Timestamp.
                </p>
              </div>
            </div>

            {playingClueInfo && (
              <Badge variant="accent">
                Đang phát Clue Câu Q{playingClueInfo.questionNumber} @{' '}
                {formatSecondsToMmSs(playingClueInfo.timestampSec)}
              </Badge>
            )}
          </div>

          {/* 4 Section Tabs cho Audioscript */}
          <div className="flex flex-wrap items-center gap-2">
            {sections.map((sec) => (
              <button
                key={sec.sectionOrder}
                type="button"
                onClick={() => setActiveScriptSection(sec.sectionOrder)}
                className={`px-4 py-2 rounded-[12px] text-[12px] font-extrabold transition-all cursor-pointer ${
                  activeScriptSection === sec.sectionOrder
                    ? 'bg-[#8B5CF6] text-white shadow-sm'
                    : 'bg-[rgba(139,92,246,0.1)] text-[#5F34C7] hover:bg-[rgba(139,92,246,0.18)]'
                }`}
              >
                {sec.title}
              </button>
            ))}
          </div>

          {/* Audio Player của Section đang chọn */}
          {activeSecMeta?.audioUrl && (
            <div className="p-3.5 rounded-[16px] bg-[rgba(139,92,246,0.08)] flex flex-col sm:flex-row items-center gap-3">
              <span className="text-[12px] font-extrabold text-[#5F34C7] flex items-center gap-1.5 shrink-0">
                <Volume2 className="w-4 h-4 text-[#8B5CF6]" /> Audio {activeSecMeta.title}:
              </span>
              <audio
                ref={scriptAudioRef}
                controls
                src={activeSecMeta.audioUrl}
                className="w-full h-10"
              />
            </div>
          )}

          {/* Nội dung Transcript + Các nút Clue [Q#] */}
          <div className="p-5 rounded-[18px] bg-white/85 border border-[rgba(139,92,246,0.18)] space-y-4">
            <p className="text-[14px] text-[#2B1F4B] leading-[24px] whitespace-pre-line font-medium">
              {activeSecMeta?.audioTranscript ||
                'Transcript của Section này đã được đồng bộ với các mốc Clue bên dưới.'}
            </p>

            {/* Danh sách các thẻ Clue bấm để nhảy tới Timestamp */}
            <div className="pt-3 border-t border-[rgba(139,92,246,0.12)] flex flex-wrap gap-2">
              {(submission.answers || [])
                .map((ans, idx) => ({ ans, qNum: idx + 1 }))
                .filter(
                  ({ ans, qNum }) =>
                    (ans.sectionOrder || Math.floor((qNum - 1) / 10) + 1) ===
                      activeScriptSection && ans.clueTimestampSec !== undefined && ans.clueTimestampSec !== null
                )
                .map(({ ans, qNum }) => (
                  <button
                    key={qNum}
                    type="button"
                    onClick={() =>
                      handleJumpToClueAudio(
                        activeScriptSection,
                        ans.clueTimestampSec || 0,
                        qNum
                      )
                    }
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[12px] bg-[rgba(139,92,246,0.14)] hover:bg-[#8B5CF6] text-[#5F34C7] hover:text-white text-[12px] font-bold transition-all cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      [Q{qNum} · {formatSecondsToMmSs(ans.clueTimestampSec)}] "
                      {ans.clueQuote || 'Nghe đoạn chứa đáp án'}"
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </Card>
      )}

      {/* 3. Đối soát chi tiết từng câu hỏi (1..40) */}
      <div className="space-y-3.5">
        <h3 className="text-[18px] font-extrabold text-[#2B1F4B] flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#8B5CF6]" />
          Đối soát chi tiết từng câu trả lời ({submission.answers?.length || 0} câu)
        </h3>

        {(submission.answers || []).map((ans, idx) => {
          const qNum = idx + 1;
          const hasScore = ans.score !== null && ans.score !== undefined;
          const isCorrect = hasScore && (ans.score || 0) >= (ans.maxScore || 1);
          const secOrder = ans.sectionOrder || Math.floor(idx / 10) + 1;

          return (
            <Card
              key={ans.id || idx}
              className={`space-y-3 border-l-4 ${
                isCorrect ? 'border-l-[#10B981]' : 'border-l-[#EF4444]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-3 py-1 rounded-full bg-[#2B1F4B] text-white text-[12px] font-extrabold">
                    Câu Q{qNum}
                  </span>
                  <Badge variant="primary">Section {secOrder}</Badge>
                  <Badge variant="default">{ans.groupType || ans.questionType}</Badge>
                  {ans.wordLimitRule && ans.wordLimitRule !== 'NONE' && (
                    <Badge variant="warning">{ans.wordLimitRule}</Badge>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {ans.clueTimestampSec !== undefined && ans.clueTimestampSec !== null && (
                    <button
                      type="button"
                      onClick={() =>
                        handleJumpToClueAudio(secOrder, ans.clueTimestampSec || 0, qNum)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[rgba(56,189,248,0.16)] hover:bg-[#38BDF8] text-[#1FA6E8] hover:text-white text-[12px] font-bold transition-all cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Nghe Clue ({formatSecondsToMmSs(ans.clueTimestampSec)})
                    </button>
                  )}

                  {isCorrect ? (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[rgba(16,185,129,0.16)] text-[#059669] text-[12px] font-extrabold">
                      <CheckCircle className="w-3.5 h-3.5" /> Chính xác (+{ans.score}đ)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[rgba(239,68,68,0.16)] text-[#DC2626] text-[12px] font-extrabold">
                      <XCircle className="w-3.5 h-3.5" /> {ans.score ?? 0}/{ans.maxScore}đ
                    </span>
                  )}
                </div>
              </div>

              <p className="text-[14px] font-bold text-[#2B1F4B]">{ans.questionContent}</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-[14px] bg-white/85 border border-[rgba(139,92,246,0.16)]">
                  <span className="text-[11px] font-bold text-[#6A5E8E] block mb-0.5">
                    Câu trả lời của bạn:
                  </span>
                  <p
                    className={`text-[14px] font-extrabold ${
                      isCorrect ? 'text-[#059669]' : 'text-[#DC2626]'
                    }`}
                  >
                    {ans.selectedOptionContent ||
                      ans.answerText ||
                      ans.matchingAnswerJson ||
                      ans.orderingAnswerJson ||
                      '(Bỏ trống)'}
                  </p>
                </div>

                {ans.correctAnswer && (
                  <div className="p-3.5 rounded-[14px] bg-[rgba(16,185,129,0.12)] border border-[#10B981]/30">
                    <span className="text-[11px] font-bold text-[#059669] block mb-0.5">
                      Đáp án chuẩn IELTS chấp nhận:
                    </span>
                    <p className="text-[14px] font-extrabold text-[#059669]">
                      {ans.correctAnswer}
                    </p>
                  </div>
                )}
              </div>

              {ans.clueQuote && (
                <div className="p-3 rounded-[12px] bg-[rgba(139,92,246,0.08)] text-[12px] text-[#5F34C7] font-medium">
                  <strong>Clue trong bài:</strong> "{ans.clueQuote}"
                </div>
              )}

              {ans.feedback && (
                <div className="p-3 rounded-[12px] bg-[rgba(245,158,11,0.14)] text-[12px] font-bold text-[#D97706]">
                  Lưu ý chấm điểm: {ans.feedback}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default ExamResults;
