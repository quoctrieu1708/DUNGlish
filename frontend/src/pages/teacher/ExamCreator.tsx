import React, { useState, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  Save,
  Volume2,
  AlertCircle,
  Sparkles,
  Headphones,
  BookOpen,
  PenTool,
  MapPin,
  Clock,
  BookmarkCheck,
  Wand2,
  FileText,
  CheckSquare,
  ListChecks,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import {
  QuestionType,
  CreateQuestionRequest,
  ExamSkillType,
  IeltsSectionMetadata,
  WordLimitRule,
  IeltsGroupBuilderType,
} from '../../types';
import { examApi } from '../../api/examApi';
import { toast } from '../../store/toastStore';
import {
  createDefaultSectionsForSkill,
  generateSampleQuestionsForSkill,
  WORD_LIMIT_LABELS,
  formatSecondsToMmSs,
} from '../../utils/ieltsGradingService';

const ExamCreator: React.FC = () => {
  const { classId } = useParams<{ classId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialSkill = (searchParams.get('skill') as ExamSkillType) || 'LISTENING';

  const [skillType, setSkillType] = useState<ExamSkillType>(initialSkill);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [duration, setDuration] = useState(initialSkill === 'LISTENING' ? 32 : 60);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [shuffle, setShuffle] = useState(false);

  // Danh sách Sections (Listening: 4 Sections | Reading: 3 Passages | Writing: 2 Tasks)
  const [sections, setSections] = useState<IeltsSectionMetadata[]>(() =>
    createDefaultSectionsForSkill(initialSkill)
  );
  const [activeSectionOrder, setActiveSectionOrder] = useState<number>(1);
  const [questions, setQuestions] = useState<CreateQuestionRequest[]>([]);

  // Trạng thái gắn Clue từ Transcript
  const [selectedTranscriptText, setSelectedTranscriptText] = useState<string>('');
  const [targetClueQuestionIdx, setTargetClueQuestionIdx] = useState<number>(0);
  const miniAudioRef = useRef<HTMLAudioElement | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Chuyển đổi nhóm kỹ năng (Listening / Reading / Writing)
  const handleSelectSkillType = (newSkill: ExamSkillType) => {
    setSkillType(newSkill);
    const defaultSecs = createDefaultSectionsForSkill(newSkill);
    setSections(defaultSecs);
    setActiveSectionOrder(1);
    setDuration(newSkill === 'LISTENING' ? 32 : 60);
  };

  // Nạp đề mẫu Cambridge IELTS chuẩn theo kỹ năng đang chọn
  const handleLoadCambridgeTemplate = () => {
    const templateSections = createDefaultSectionsForSkill(skillType);
    const templateQuestions = generateSampleQuestionsForSkill(skillType, templateSections);
    setSections(templateSections);
    setQuestions(templateQuestions);
    setActiveSectionOrder(1);

    if (skillType === 'LISTENING') {
      setTitle('Cambridge IELTS 18 · Academic Test 1 · Listening (4 Sections)');
      setDescription(
        'Bài thi IELTS Listening chuẩn máy tính gồm 4 Sections (Q1–Q40), mỗi Section sử dụng 1 file audio độc lập, nghỉ 30 giây chuyển phần và 2 phút kiểm tra bài cuối.'
      );
      setDuration(32);
    } else if (skillType === 'READING') {
      setTitle('Cambridge IELTS 18 · Academic Test 1 · Reading (3 Passages)');
      setDescription(
        'Bài thi IELTS Academic Reading gồm 3 Passages (Q1–Q40), thời gian 60 phút với đầy đủ dạng True/False/Not Given, Summary Gap-fill và Multiple Choice.'
      );
      setDuration(60);
    } else {
      setTitle('Cambridge IELTS 18 · Academic Test 1 · Writing (Task 1 & Task 2)');
      setDescription(
        'Bài thi IELTS Academic Writing gồm Task 1 (≥150 từ, phân tích biểu đồ) và Task 2 (≥250 từ, nghị luận học thuật) trong 60 phút.'
      );
      setDuration(60);
    }
    toast.success(`Đã nạp bộ đề mẫu chuẩn IELTS ${skillType}!`);
  };

  const currentSection =
    sections.find((s) => s.sectionOrder === activeSectionOrder) || sections[0];

  const updateCurrentSection = (patch: Partial<IeltsSectionMetadata>) => {
    setSections((prev) =>
      prev.map((sec) =>
        sec.sectionOrder === activeSectionOrder ? { ...sec, ...patch } : sec
      )
    );
    // Nếu cập nhật audioUrl của Section thì đồng bộ vào các câu hỏi thuộc Section đó
    if (patch.audioUrl !== undefined) {
      setQuestions((prev) =>
        prev.map((q) =>
          (q.sectionOrder || 1) === activeSectionOrder
            ? { ...q, audioFilePath: patch.audioUrl }
            : q
        )
      );
    }
  };

  // Thêm câu hỏi mới vào Section đang chọn theo dạng Question Group Builder
  const addQuestionToActiveSection = (builderType: IeltsGroupBuilderType) => {
    const nextIdx = questions.length;
    const nextQNum = nextIdx + 1;
    const secAudio = currentSection?.audioUrl || '';

    let type: QuestionType = 'FILL_IN_BLANK';
    let wordLimitRule: WordLimitRule = 'ONE_WORD_AND_OR_A_NUMBER';
    let content = '';
    let correctAnswer: string | undefined = '';
    let options: CreateQuestionRequest['options'] = undefined;
    let matchingPairs: CreateQuestionRequest['matchingPairs'] = undefined;

    if (builderType === 'FORM_NOTE_TABLE_COMPLETION') {
      type = 'FILL_IN_BLANK';
      wordLimitRule = 'ONE_WORD_AND_OR_A_NUMBER';
      content = `[Note/Form Completion] Mục thông tin cần điền cho [Q${nextQNum}]: ________`;
      correctAnswer = '(the) bank | 20%';
    } else if (builderType === 'MCQ_SINGLE') {
      type = 'MULTIPLE_CHOICE';
      wordLimitRule = 'NONE';
      content = `Câu hỏi trắc nghiệm đơn [Q${nextQNum}]: Chọn 1 đáp án đúng A, B hoặc C`;
      correctAnswer = undefined;
      options = [
        { content: 'A. Lựa chọn A', isCorrect: true, orderIndex: 0 },
        { content: 'B. Lựa chọn B', isCorrect: false, orderIndex: 1 },
        { content: 'C. Lựa chọn C', isCorrect: false, orderIndex: 2 },
      ];
    } else if (builderType === 'MCQ_MULTIPLE') {
      type = 'FILL_IN_BLANK';
      wordLimitRule = 'ONE_WORD_ONLY';
      content = `[Choose TWO letters A–E] Nhập 1 chữ cái đúng cho vị trí [Q${nextQNum}] (A, B, C, D hoặc E):`;
      correctAnswer = 'A | C';
    } else if (builderType === 'MAP_PLAN_LABELLING') {
      type = 'FILL_IN_BLANK';
      wordLimitRule = 'ONE_WORD_ONLY';
      content = `[Map/Plan Labelling] Nhập nhãn vị trí (A–G) trên bản đồ cho địa điểm [Q${nextQNum}]:`;
      correctAnswer = 'A';
    } else if (builderType === 'MATCHING') {
      type = 'MATCHING';
      wordLimitRule = 'NONE';
      content = `[Matching] Nối từng mục với nhận định tương ứng trong hộp lựa chọn:`;
      correctAnswer = undefined;
      matchingPairs = [
        { leftItem: 'Mục nghiên cứu 1', rightItem: 'A. Nhận định A' },
        { leftItem: 'Mục nghiên cứu 2', rightItem: 'B. Nhận định B' },
      ];
    } else if (builderType === 'TRUE_FALSE_NOT_GIVEN') {
      type = 'MULTIPLE_CHOICE';
      wordLimitRule = 'NONE';
      content = `[TRUE / FALSE / NOT GIVEN] Nhận định đọc hiểu cho câu [Q${nextQNum}]:`;
      correctAnswer = undefined;
      options = [
        { content: 'TRUE', isCorrect: true, orderIndex: 0 },
        { content: 'FALSE', isCorrect: false, orderIndex: 1 },
        { content: 'NOT GIVEN', isCorrect: false, orderIndex: 2 },
      ];
    } else if (builderType === 'WRITING_TASK') {
      type = 'ESSAY';
      wordLimitRule = 'NONE';
      content =
        activeSectionOrder === 1
          ? 'Writing Task 1 (≥150 words): Hãy phân tích và tóm tắt biểu đồ của phần này.'
          : 'Writing Task 2 (≥250 words): Viết bài luận học thuật trình bày quan điểm của bạn.';
      correctAnswer = undefined;
    }

    setQuestions((prev) => [
      ...prev,
      {
        content,
        type,
        points: builderType === 'WRITING_TASK' ? (activeSectionOrder === 1 ? 3 : 6) : 1,
        orderIndex: nextIdx,
        sectionOrder: activeSectionOrder,
        groupType: builderType,
        wordLimitRule,
        correctAnswer,
        audioFilePath: skillType === 'LISTENING' ? secAudio : undefined,
        options,
        matchingPairs,
      },
    ]);
  };

  // Nút "+ Chèn ô trống [Q#]" vào nội dung câu hỏi đang soạn
  const insertBlankBadgeIntoQuestion = (globalIndex: number) => {
    const q = questions[globalIndex];
    if (!q) return;
    const badgeToken = ` [Q${globalIndex + 1}: ________] `;
    updateQuestion(globalIndex, { content: `${q.content}${badgeToken}` });
  };

  const removeQuestion = (globalIndex: number) => {
    const updated = questions
      .filter((_, i) => i !== globalIndex)
      .map((q, idx) => ({ ...q, orderIndex: idx }));
    setQuestions(updated);
  };

  const updateQuestion = (globalIndex: number, data: Partial<CreateQuestionRequest>) => {
    setQuestions((prev) => {
      const next = [...prev];
      next[globalIndex] = { ...next[globalIndex], ...data };
      return next;
    });
  };

  // Click lên ảnh Map để ghim vị trí A, B, C, D...
  const handleMapImageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPercent = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
    const yPercent = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
    const existingPins = currentSection.mapPins || [];
    const nextLetter = String.fromCharCode(65 + existingPins.length); // A, B, C...
    updateCurrentSection({
      mapPins: [...existingPins, { label: nextLetter, xPercent, yPercent }],
    });
    toast.info(`Đã ghim điểm [${nextLetter}] tại (${xPercent}%, ${yPercent}%) trên bản đồ!`);
  };

  // Bôi đen câu trong Transcript -> Gắn Clue + lấy Timestamp hiện tại của Mini Audio Player
  const handlePinClueToQuestion = () => {
    const quote = selectedTranscriptText.trim();
    if (!quote) {
      toast.warning('Hãy bôi đen 1 câu chứa manh mối trong ô Transcript trước khi gắn Clue.');
      return;
    }
    const targetQ = questions[targetClueQuestionIdx];
    if (!targetQ) {
      toast.warning('Vui lòng chọn câu hỏi cần gắn Clue.');
      return;
    }

    const currentAudioSec = miniAudioRef.current
      ? Math.round(miniAudioRef.current.currentTime * 10) / 10
      : 0;

    updateQuestion(targetClueQuestionIdx, {
      clueQuote: quote,
      clueTimestampSec: currentAudioSec,
    });

    const existingClues = (currentSection.clues || []).filter(
      (c) => c.questionOrderIndex !== targetClueQuestionIdx
    );
    updateCurrentSection({
      clues: [
        ...existingClues,
        {
          questionOrderIndex: targetClueQuestionIdx,
          questionNumber: targetClueQuestionIdx + 1,
          clueQuote: quote,
          timestampSec: currentAudioSec,
        },
      ],
    });

    toast.success(
      `Đã gắn Clue cho Câu Q${targetClueQuestionIdx + 1} tại mốc ${formatSecondsToMmSs(currentAudioSec)}!`
    );
  };

  const totalPoints = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

  const handleSaveExam = async () => {
    setErrorMsg('');
    if (!title.trim()) {
      setErrorMsg('Vui lòng nhập tiêu đề đề thi.');
      return;
    }
    if (duration <= 0) {
      setErrorMsg('Thời lượng làm bài phải lớn hơn 0 phút.');
      return;
    }
    if (questions.length === 0) {
      setErrorMsg('Vui lòng thêm ít nhất 1 câu hỏi hoặc bấm "Nạp đề mẫu IELTS Chuẩn".');
      return;
    }

    setIsSubmitting(true);
    try {
      await examApi.createExam({
        classroomId: Number(classId),
        title,
        description,
        skillType,
        sectionsMetadataJson: JSON.stringify(sections),
        durationMinutes: duration,
        startTime: startTime ? new Date(startTime).toISOString() : new Date().toISOString(),
        endTime: endTime
          ? new Date(endTime).toISOString()
          : new Date(Date.now() + 30 * 86400000).toISOString(),
        totalPoints: totalPoints || questions.length,
        shuffleQuestions: shuffle,
        questions: questions.map((q, idx) => ({
          ...q,
          orderIndex: idx,
          sectionOrder: q.sectionOrder || 1,
          audioFilePath:
            skillType === 'LISTENING'
              ? sections.find((s) => s.sectionOrder === (q.sectionOrder || 1))?.audioUrl ||
                q.audioFilePath
              : q.audioFilePath,
        })),
      });
      toast.success(`Đã tạo và xuất bản đề thi IELTS ${skillType} thành công!`);
      navigate(`/teacher/exams`);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Có lỗi xảy ra khi lưu đề thi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const sectionQuestions = questions
    .map((q, globalIdx) => ({ q, globalIdx }))
    .filter((item) => (item.q.sectionOrder || 1) === activeSectionOrder);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[rgba(139,92,246,0.18)]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[rgba(139,92,246,0.14)] text-[#5F34C7] text-[12px] font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>IELTS Visual CMS · Computer-Delivered Standard</span>
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold text-[#2B1F4B] tracking-tight">
            Trình Soạn Đề Thi IELTS Đa Kỹ Năng
          </h1>
          <p className="text-[13px] font-medium text-[#6A5E8E] mt-0.5">
            Thiết kế đề thi chuẩn 3 nhóm kỹ năng Listening (4 Sections) · Reading (3 Passages) · Writing (2 Tasks)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            leftIcon={<Wand2 className="w-4 h-4" />}
            onClick={handleLoadCambridgeTemplate}
          >
            Nạp đề mẫu IELTS Chuẩn
          </Button>
          <Button variant="ghost" onClick={() => navigate(-1)}>
            Hủy bỏ
          </Button>
          <Button
            leftIcon={<Save className="w-4 h-4" />}
            onClick={handleSaveExam}
            isLoading={isSubmitting}
          >
            Xuất bản đề thi
          </Button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-[16px] bg-[rgba(239,68,68,0.14)] border border-[#EF4444]/30 text-[#DC2626] flex items-center gap-3 text-[13px] font-semibold">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Bước 1: Chọn Nhóm Kỹ Năng (Listening / Reading / Writing) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            key: 'LISTENING' as ExamSkillType,
            icon: Headphones,
            title: '1. IELTS Listening',
            subtitle: '4 Sections (Q1–Q40) · 4 File Audio độc lập',
            badge: 'Audio Sequencer + Clue Timestamp',
          },
          {
            key: 'READING' as ExamSkillType,
            icon: BookOpen,
            title: '2. IELTS Reading',
            subtitle: '3 Passages (Q1–Q40) · 60 phút chuẩn',
            badge: 'Split-Pane Passage + TFNG / Gap-fill',
          },
          {
            key: 'WRITING' as ExamSkillType,
            icon: PenTool,
            title: '3. IELTS Writing',
            subtitle: '2 Tasks (Task 1 ≥150w · Task 2 ≥250w)',
            badge: 'Chart Prompt + Word Counter + 4 Tiêu chí',
          },
        ].map((item) => {
          const Icon = item.icon;
          const active = skillType === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleSelectSkillType(item.key)}
              className={`text-left p-5 rounded-[22px] transition-all cursor-pointer border-[1.5px] ${
                active
                  ? 'bg-gradient-to-br from-[#8B5CF6]/20 via-[#A47FFB]/15 to-[#38BDF8]/20 border-[#8B5CF6] shadow-[0_10px_28px_rgba(139,92,246,0.22)]'
                  : 'bg-[rgba(255,255,255,0.78)] border-white/85 hover:border-[#8B5CF6]/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div
                  className={`w-10 h-10 rounded-[14px] flex items-center justify-center ${
                    active
                      ? 'bg-[#8B5CF6] text-white shadow-sm'
                      : 'bg-[rgba(139,92,246,0.14)] text-[#5F34C7]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <Badge variant={active ? 'primary' : 'default'}>{item.badge}</Badge>
              </div>
              <h3 className="text-[16px] font-extrabold text-[#2B1F4B]">{item.title}</h3>
              <p className="text-[12px] font-medium text-[#6A5E8E] mt-0.5">{item.subtitle}</p>
            </button>
          );
        })}
      </div>

      {/* Bước 2: Thông tin chung của Đề thi */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between border-b border-[rgba(139,92,246,0.12)] pb-3">
          <h3 className="text-[16px] font-bold text-[#2B1F4B]">
            Cấu hình chung · Đề thi {skillType}
          </h3>
          <span className="text-[12px] font-bold text-[#7544E6]">
            Tổng số câu hiện tại: {questions.length} câu ({totalPoints} điểm)
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <Input
              label="Tiêu đề đề thi"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="VD: Cambridge IELTS 18 - Test 1 - Listening"
            />
          </div>
          <Input
            label="Thời lượng chuẩn (phút)"
            type="number"
            min={1}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
          />
          <div className="md:col-span-3">
            <Input
              label="Mô tả / Quy định phòng thi"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="VD: Mỗi Section có 1 file âm thanh riêng. Hệ thống tự động phát nối tiếp và dành 30 giây nghỉ giữa các Section."
            />
          </div>
          <Input
            label="Thời gian mở đề (tùy chọn)"
            type="datetime-local"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
          />
          <Input
            label="Hạn đóng đề (tùy chọn)"
            type="datetime-local"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
          />
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 cursor-pointer text-[13px] font-semibold text-[#2B1F4B]">
              <input
                type="checkbox"
                checked={shuffle}
                onChange={(e) => setShuffle(e.target.checked)}
                className="w-4 h-4 accent-[#8B5CF6] rounded"
              />
              <span>Cho phép đảo thứ tự câu hỏi trong chế độ Luyện tập</span>
            </label>
          </div>
        </div>
      </Card>

      {/* Bước 3: Thanh Tabs chuyển đổi Section (4 Tabs cho Listening | 3 Passages cho Reading | 2 Tasks cho Writing) */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 p-2 rounded-[20px] bg-[rgba(255,255,255,0.78)] backdrop-blur-[12px] border-[1.5px] border-white/85 shadow-[0_10px_32px_rgba(139,92,246,0.12)]">
          {sections.map((sec) => {
            const isAct = sec.sectionOrder === activeSectionOrder;
            const secQCount = questions.filter(
              (q) => (q.sectionOrder || 1) === sec.sectionOrder
            ).length;
            return (
              <button
                key={sec.sectionOrder}
                type="button"
                onClick={() => setActiveSectionOrder(sec.sectionOrder)}
                className={`flex-1 min-w-[180px] px-4 py-3 rounded-[14px] text-left transition-all cursor-pointer flex items-center justify-between ${
                  isAct
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6D3DF2] text-white shadow-[0_6px_16px_rgba(139,92,246,0.35)]'
                    : 'bg-transparent text-[#2B1F4B] hover:bg-[rgba(139,92,246,0.1)]'
                }`}
              >
                <div>
                  <p className="text-[13px] font-extrabold">{sec.title}</p>
                  <p
                    className={`text-[11px] font-medium ${
                      isAct ? 'text-white/85' : 'text-[#6A5E8E]'
                    }`}
                  >
                    {skillType === 'LISTENING'
                      ? sec.audioUrl
                        ? 'Đã gắn Audio riêng'
                        : 'Chưa gắn Audio'
                      : skillType === 'READING'
                      ? 'Bài đọc học thuật'
                      : `Tối thiểu ${sec.minWordsRequired || 150} từ`}
                  </p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    isAct
                      ? 'bg-white/25 text-white'
                      : 'bg-[rgba(139,92,246,0.14)] text-[#5F34C7]'
                  }`}
                >
                  {secQCount} câu
                </span>
              </button>
            );
          })}
        </div>

        {/* Khu vực Quản lý Tài nguyên của Section đang chọn (Audio + Transcript Clue Pinning / Passage / Map) */}
        {currentSection && (
          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(139,92,246,0.14)] pb-3">
              <div>
                <h3 className="text-[17px] font-extrabold text-[#2B1F4B]">
                  Cấu hình {currentSection.title}
                </h3>
                <p className="text-[12px] font-medium text-[#6A5E8E]">
                  {skillType === 'LISTENING'
                    ? 'Mỗi Section sử dụng 1 file âm thanh độc lập (.mp3 / .m4a) và Transcript riêng để gắn Clue timestamp.'
                    : skillType === 'READING'
                    ? 'Nhập nội dung Passage cho phần đọc hiểu này.'
                    : 'Nhập đề bài Writing và ảnh biểu đồ (đối với Task 1).'}
                </p>
              </div>
              <Badge variant="primary">Section #{currentSection.sectionOrder}</Badge>
            </div>

            {/* A. LISTENING SECTION AUDIO + INTERACTIVE CLUE PINNING */}
            {skillType === 'LISTENING' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                {/* Cột trái: File Audio riêng của Section + Mini Audio Player + Map Pinning */}
                <div className="lg:col-span-5 space-y-4">
                  <div className="p-4 rounded-[18px] bg-[rgba(139,92,246,0.08)] border border-[rgba(139,92,246,0.2)] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold text-[#2B1F4B] flex items-center gap-1.5">
                        <Volume2 className="w-4 h-4 text-[#8B5CF6]" />
                        File Audio độc lập ({currentSection.title})
                      </span>
                      <span className="text-[11px] font-bold text-[#7544E6]">
                        .mp3 / .m4a / .ogg
                      </span>
                    </div>

                    <Input
                      placeholder="https://cdn.../section-1.mp3"
                      value={currentSection.audioUrl || ''}
                      onChange={(e) => updateCurrentSection({ audioUrl: e.target.value })}
                    />

                    {/* Mini Audio Player để nghe thử & lấy Timestamp */}
                    {currentSection.audioUrl && (
                      <div className="pt-1 space-y-1.5">
                        <p className="text-[11px] font-semibold text-[#6A5E8E]">
                          Mini Player nghe thử & lấy Timestamp tự động cho Clue:
                        </p>
                        <audio
                          ref={miniAudioRef}
                          controls
                          src={currentSection.audioUrl}
                          onLoadedMetadata={(e) => {
                            const dur = Math.round(e.currentTarget.duration || 0);
                            if (dur > 0) updateCurrentSection({ audioDurationSec: dur });
                          }}
                          className="w-full h-10 rounded-lg"
                        />
                      </div>
                    )}
                  </div>

                  {/* Map / Plan Interactive Pinning cho Section */}
                  <div className="p-4 rounded-[18px] bg-white/75 border border-white/90 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-bold text-[#2B1F4B] flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-[#1FA6E8]" />
                        Sơ đồ / Bản đồ (Map Labelling)
                      </span>
                      {(currentSection.mapPins?.length || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => updateCurrentSection({ mapPins: [] })}
                          className="text-[11px] font-bold text-[#EF4444] hover:underline"
                        >
                          Xóa ghim ({currentSection.mapPins?.length})
                        </button>
                      )}
                    </div>

                    <Input
                      placeholder="Dán URL ảnh sơ đồ / bản đồ (nếu Section có dạng Map Labelling)..."
                      value={currentSection.mapImageUrl || ''}
                      onChange={(e) => updateCurrentSection({ mapImageUrl: e.target.value })}
                    />

                    {currentSection.mapImageUrl && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-[#6A5E8E]">
                          Click trực tiếp lên ảnh bên dưới để ghim các vị trí A, B, C, D...
                        </p>
                        <div
                          onClick={handleMapImageClick}
                          className="relative w-full h-52 rounded-[14px] overflow-hidden border-2 border-dashed border-[#8B5CF6]/50 cursor-crosshair bg-slate-100"
                        >
                          <img
                            src={currentSection.mapImageUrl}
                            alt="Section Map"
                            className="w-full h-full object-cover select-none"
                          />
                          {(currentSection.mapPins || []).map((pin) => (
                            <div
                              key={pin.label}
                              style={{ left: `${pin.xPercent}%`, top: `${pin.yPercent}%` }}
                              className="absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#8B5CF6] text-white font-extrabold text-[12px] flex items-center justify-center shadow-lg border-2 border-white"
                            >
                              {pin.label}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Cột phải: Transcript riêng của Section + Công cụ Interactive Clue Pinning */}
                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-[13px] font-bold text-[#2B1F4B]">
                      Transcript riêng của {currentSection.title} (Bôi đen câu chứa đáp án để gắn Clue [Q#]):
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={targetClueQuestionIdx}
                        onChange={(e) => setTargetClueQuestionIdx(Number(e.target.value))}
                        className="h-9 px-3 rounded-[10px] bg-white border border-[rgba(139,92,246,0.3)] text-[12px] font-bold text-[#5F34C7]"
                      >
                        {questions.map((q, idx) => (
                          <option key={idx} value={idx}>
                            Gắn cho Câu Q{idx + 1} (Sec {q.sectionOrder || 1})
                          </option>
                        ))}
                      </select>
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<BookmarkCheck className="w-4 h-4" />}
                        onClick={handlePinClueToQuestion}
                      >
                        Gắn Clue + Lấy Timestamp
                      </Button>
                    </div>
                  </div>

                  <textarea
                    rows={7}
                    value={currentSection.audioTranscript || ''}
                    onChange={(e) =>
                      updateCurrentSection({ audioTranscript: e.target.value })
                    }
                    onSelect={(e) => {
                      const target = e.currentTarget;
                      const sel = target.value.substring(
                        target.selectionStart,
                        target.selectionEnd
                      );
                      if (sel.trim()) setSelectedTranscriptText(sel);
                    }}
                    placeholder="Dán nội dung Audioscript của Section này vào đây. Sau đó bôi đen câu chứa đáp án và bấm 'Gắn Clue + Lấy Timestamp'..."
                    className="w-full rounded-[16px] bg-white/85 border-[1.5px] border-white/90 p-4 text-[13px] text-[#2B1F4B] leading-relaxed focus:outline-none focus:border-[#8B5CF6]"
                  />

                  {selectedTranscriptText && (
                    <div className="p-2.5 rounded-[12px] bg-[rgba(56,189,248,0.14)] text-[12px] text-[#1FA6E8] font-semibold flex items-center justify-between">
                      <span className="truncate">
                        Đang bôi đen manh mối: <strong>"{selectedTranscriptText}"</strong>
                      </span>
                    </div>
                  )}

                  {/* Danh sách các Clue đã ghim trong Section này */}
                  {(currentSection.clues?.length || 0) > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {currentSection.clues?.map((cl) => (
                        <span
                          key={cl.questionNumber}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[rgba(139,92,246,0.14)] text-[#5F34C7] text-[11px] font-bold"
                        >
                          <Clock className="w-3 h-3" />
                          [Q{cl.questionNumber} · {formatSecondsToMmSs(cl.timestampSec)}] "
                          {cl.clueQuote.slice(0, 36)}..."
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* B. READING PASSAGE EDITOR */}
            {skillType === 'READING' && (
              <div className="space-y-2">
                <label className="text-[13px] font-bold text-[#2B1F4B] block">
                  Nội dung bài đọc ({currentSection.title}):
                </label>
                <textarea
                  rows={9}
                  value={currentSection.readingPassage || ''}
                  onChange={(e) =>
                    updateCurrentSection({ readingPassage: e.target.value })
                  }
                  placeholder="Nhập hoặc dán toàn bộ văn bản học thuật của Passage (Paragraph A, Paragraph B, Paragraph C...)..."
                  className="w-full rounded-[16px] bg-white/85 border-[1.5px] border-white/90 p-4 text-[13px] text-[#2B1F4B] leading-relaxed focus:outline-none focus:border-[#8B5CF6]"
                />
              </div>
            )}

            {/* C. WRITING TASK PROMPT & CHART IMAGE */}
            {skillType === 'WRITING' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 space-y-3">
                  <label className="text-[13px] font-bold text-[#2B1F4B] block">
                    Đề bài {currentSection.title}:
                  </label>
                  <textarea
                    rows={6}
                    value={currentSection.readingPassage || ''}
                    onChange={(e) =>
                      updateCurrentSection({ readingPassage: e.target.value })
                    }
                    placeholder="Nhập đề bài IELTS Writing Task..."
                    className="w-full rounded-[16px] bg-white/85 border-[1.5px] border-white/90 p-4 text-[13px] text-[#2B1F4B] leading-relaxed focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>
                <div className="lg:col-span-5 space-y-3">
                  <Input
                    label="Số từ tối thiểu (Word Count Requirement)"
                    type="number"
                    value={currentSection.minWordsRequired || 150}
                    onChange={(e) =>
                      updateCurrentSection({ minWordsRequired: Number(e.target.value) })
                    }
                  />
                  <Input
                    label="URL ảnh Biểu đồ / Bảng biểu (Dành cho Task 1)"
                    placeholder="https://..."
                    value={currentSection.chartImageUrl || ''}
                    onChange={(e) =>
                      updateCurrentSection({ chartImageUrl: e.target.value })
                    }
                  />
                  {currentSection.chartImageUrl && (
                    <img
                      src={currentSection.chartImageUrl}
                      alt="Task 1 Chart"
                      className="w-full h-36 object-cover rounded-[14px] border border-white/80"
                    />
                  )}
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Bước 4: Thanh Công Cụ Thêm Cụm Câu Hỏi (Question Group Builders) cho Section hiện tại */}
        <Card className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[16px] font-extrabold text-[#2B1F4B]">
                Question Group Builders · Thêm câu hỏi vào {currentSection?.title}
              </h3>
              <p className="text-[12px] font-medium text-[#6A5E8E]">
                Chọn đúng dạng bài chuẩn IELTS để thêm câu hỏi vào Section đang mở:
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <button
              type="button"
              onClick={() => addQuestionToActiveSection('FORM_NOTE_TABLE_COMPLETION')}
              className="p-3 rounded-[16px] bg-white/85 border border-[rgba(139,92,246,0.25)] hover:border-[#8B5CF6] hover:bg-[rgba(139,92,246,0.08)] transition-all text-left space-y-1 cursor-pointer"
            >
              <span className="inline-block px-2 py-0.5 rounded-md bg-[rgba(139,92,246,0.16)] text-[#5F34C7] text-[11px] font-extrabold">
                [Q#] Gap-fill
              </span>
              <p className="text-[12px] font-bold text-[#2B1F4B]">Form / Note / Table</p>
            </button>

            <button
              type="button"
              onClick={() => addQuestionToActiveSection('MCQ_SINGLE')}
              className="p-3 rounded-[16px] bg-white/85 border border-[rgba(139,92,246,0.25)] hover:border-[#8B5CF6] hover:bg-[rgba(139,92,246,0.08)] transition-all text-left space-y-1 cursor-pointer"
            >
              <span className="inline-block px-2 py-0.5 rounded-md bg-[rgba(56,189,248,0.18)] text-[#1FA6E8] text-[11px] font-extrabold">
                A / B / C
              </span>
              <p className="text-[12px] font-bold text-[#2B1F4B]">MCQ (Chọn 1)</p>
            </button>

            <button
              type="button"
              onClick={() => addQuestionToActiveSection('MCQ_MULTIPLE')}
              className="p-3 rounded-[16px] bg-white/85 border border-[rgba(139,92,246,0.25)] hover:border-[#8B5CF6] hover:bg-[rgba(139,92,246,0.08)] transition-all text-left space-y-1 cursor-pointer"
            >
              <span className="inline-block px-2 py-0.5 rounded-md bg-[rgba(16,185,129,0.16)] text-[#059669] text-[11px] font-extrabold">
                Choose TWO
              </span>
              <p className="text-[12px] font-bold text-[#2B1F4B]">MCQ (Nhiều đáp án)</p>
            </button>

            <button
              type="button"
              onClick={() => addQuestionToActiveSection('MAP_PLAN_LABELLING')}
              className="p-3 rounded-[16px] bg-white/85 border border-[rgba(139,92,246,0.25)] hover:border-[#8B5CF6] hover:bg-[rgba(139,92,246,0.08)] transition-all text-left space-y-1 cursor-pointer"
            >
              <span className="inline-block px-2 py-0.5 rounded-md bg-[rgba(245,158,11,0.18)] text-[#D97706] text-[11px] font-extrabold">
                Map Pin A–G
              </span>
              <p className="text-[12px] font-bold text-[#2B1F4B]">Map / Plan Label</p>
            </button>

            <button
              type="button"
              onClick={() => addQuestionToActiveSection('MATCHING')}
              className="p-3 rounded-[16px] bg-white/85 border border-[rgba(139,92,246,0.25)] hover:border-[#8B5CF6] hover:bg-[rgba(139,92,246,0.08)] transition-all text-left space-y-1 cursor-pointer"
            >
              <span className="inline-block px-2 py-0.5 rounded-md bg-[rgba(139,92,246,0.16)] text-[#5F34C7] text-[11px] font-extrabold">
                Options Box
              </span>
              <p className="text-[12px] font-bold text-[#2B1F4B]">Matching (Nối)</p>
            </button>

            <button
              type="button"
              onClick={() =>
                addQuestionToActiveSection(
                  skillType === 'WRITING' ? 'WRITING_TASK' : 'TRUE_FALSE_NOT_GIVEN'
                )
              }
              className="p-3 rounded-[16px] bg-white/85 border border-[rgba(139,92,246,0.25)] hover:border-[#8B5CF6] hover:bg-[rgba(139,92,246,0.08)] transition-all text-left space-y-1 cursor-pointer"
            >
              <span className="inline-block px-2 py-0.5 rounded-md bg-[rgba(236,72,153,0.16)] text-[#DB2777] text-[11px] font-extrabold">
                {skillType === 'WRITING' ? 'Essay Prompt' : 'T / F / NG'}
              </span>
              <p className="text-[12px] font-bold text-[#2B1F4B]">
                {skillType === 'WRITING' ? 'Writing Task' : 'True / False / NG'}
              </p>
            </button>
          </div>
        </Card>

        {/* Danh sách câu hỏi của Section đang chọn */}
        {sectionQuestions.length === 0 ? (
          <Card className="p-10 text-center space-y-3">
            <FileText className="w-10 h-10 text-[#8B5CF6] mx-auto" />
            <h4 className="text-[15px] font-bold text-[#2B1F4B]">
              Chưa có câu hỏi nào trong {currentSection?.title}
            </h4>
            <p className="text-[12px] text-[#6A5E8E]">
              Hãy bấm vào một trong các nút Question Builder phía trên hoặc bấm{' '}
              <strong>"Nạp đề mẫu IELTS Chuẩn"</strong> ở góc phải trên cùng.
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {sectionQuestions.map(({ q, globalIdx }) => (
              <Card
                key={globalIdx}
                className="space-y-4 border-l-4 border-l-[#8B5CF6]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-3 py-1 rounded-full bg-[#8B5CF6] text-white text-[12px] font-extrabold">
                      Câu Q{globalIdx + 1}
                    </span>
                    <Badge variant="primary">{q.groupType || q.type}</Badge>
                    {q.clueTimestampSec !== undefined && (
                      <Badge variant="accent">
                        Clue @ {formatSecondsToMmSs(q.clueTimestampSec)}
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {q.type === 'FILL_IN_BLANK' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => insertBlankBadgeIntoQuestion(globalIdx)}
                      >
                        + Chèn ô trống [Q{globalIdx + 1}]
                      </Button>
                    )}
                    <input
                      type="number"
                      min={1}
                      value={q.points}
                      onChange={(e) =>
                        updateQuestion(globalIdx, { points: Number(e.target.value) })
                      }
                      className="w-16 h-8 rounded-[10px] border border-[rgba(139,92,246,0.3)] text-center text-[12px] font-bold text-[#5F34C7] bg-white"
                      title="Điểm số"
                    />
                    <button
                      type="button"
                      onClick={() => removeQuestion(globalIdx)}
                      className="p-2 rounded-[10px] text-[#EF4444] hover:bg-[rgba(239,68,68,0.12)]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Nội dung câu hỏi */}
                <div>
                  <label className="text-[12px] font-bold text-[#6A5E8E] block mb-1">
                    Nội dung câu hỏi / Dòng ghi chú cần điền:
                  </label>
                  <textarea
                    rows={2}
                    value={q.content}
                    onChange={(e) =>
                      updateQuestion(globalIdx, { content: e.target.value })
                    }
                    className="w-full rounded-[14px] bg-white/90 border border-[rgba(139,92,246,0.22)] p-3 text-[13px] font-semibold text-[#2B1F4B] focus:outline-none focus:border-[#8B5CF6]"
                  />
                </div>

                {/* Cấu hình cho dạng FILL_IN_BLANK (Form/Note/Table, Map Labelling, Multi-MCQ) */}
                {q.type === 'FILL_IN_BLANK' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-[16px] bg-[rgba(139,92,246,0.08)]">
                    <div>
                      <label className="text-[12px] font-bold text-[#2B1F4B] block mb-1">
                        Đáp án chấp nhận (Phân tách bằng dấu `|`, hỗ trợ từ tùy chọn `(the) bank`, số/chữ `20%`):
                      </label>
                      <Input
                        value={q.correctAnswer || ''}
                        onChange={(e) =>
                          updateQuestion(globalIdx, { correctAnswer: e.target.value })
                        }
                        placeholder="VD: (the) bank | 20% | twenty percent"
                      />
                    </div>
                    <div>
                      <label className="text-[12px] font-bold text-[#2B1F4B] block mb-1">
                        Ràng buộc số từ (Word Limit Validator):
                      </label>
                      <select
                        value={q.wordLimitRule || 'ONE_WORD_AND_OR_A_NUMBER'}
                        onChange={(e) =>
                          updateQuestion(globalIdx, {
                            wordLimitRule: e.target.value as WordLimitRule,
                          })
                        }
                        className="w-full h-11 px-3 rounded-[14px] bg-white border border-[rgba(139,92,246,0.28)] text-[13px] font-semibold text-[#2B1F4B]"
                      >
                        {(Object.keys(WORD_LIMIT_LABELS) as WordLimitRule[]).map((rule) => (
                          <option key={rule} value={rule}>
                            {WORD_LIMIT_LABELS[rule]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Cấu hình cho dạng MULTIPLE_CHOICE */}
                {q.type === 'MULTIPLE_CHOICE' && (
                  <div className="space-y-2.5">
                    <label className="text-[12px] font-bold text-[#6A5E8E] block">
                      Các lựa chọn (Chọn radio vào đáp án đúng):
                    </label>
                    {q.options?.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name={`mc-${globalIdx}`}
                          checked={opt.isCorrect}
                          onChange={() => {
                            const newOpts = q.options?.map((o, i) => ({
                              ...o,
                              isCorrect: i === oIdx,
                            }));
                            updateQuestion(globalIdx, { options: newOpts });
                          }}
                          className="w-4 h-4 accent-[#8B5CF6]"
                        />
                        <input
                          value={opt.content}
                          onChange={(e) => {
                            const newOpts = [...(q.options || [])];
                            newOpts[oIdx].content = e.target.value;
                            updateQuestion(globalIdx, { options: newOpts });
                          }}
                          className="flex-1 h-10 px-3 rounded-[12px] bg-white border border-[rgba(139,92,246,0.22)] text-[13px] font-medium text-[#2B1F4B]"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Cấu hình cho dạng MATCHING */}
                {q.type === 'MATCHING' && (
                  <div className="space-y-2.5">
                    <label className="text-[12px] font-bold text-[#6A5E8E] block">
                      Danh sách các cặp thông tin cần nối:
                    </label>
                    {q.matchingPairs?.map((pair, pIdx) => (
                      <div key={pIdx} className="flex items-center gap-2.5">
                        <input
                          value={pair.leftItem}
                          placeholder="Mục câu hỏi"
                          onChange={(e) => {
                            const nextPairs = [...(q.matchingPairs || [])];
                            nextPairs[pIdx].leftItem = e.target.value;
                            updateQuestion(globalIdx, { matchingPairs: nextPairs });
                          }}
                          className="flex-1 h-10 px-3 rounded-[12px] bg-white border border-[rgba(139,92,246,0.22)] text-[13px]"
                        />
                        <span className="font-bold text-[#8B5CF6]">➔</span>
                        <input
                          value={pair.rightItem}
                          placeholder="Đáp án trong Options Box (VD: A. It lacked data)"
                          onChange={(e) => {
                            const nextPairs = [...(q.matchingPairs || [])];
                            nextPairs[pIdx].rightItem = e.target.value;
                            updateQuestion(globalIdx, { matchingPairs: nextPairs });
                          }}
                          className="flex-1 h-10 px-3 rounded-[12px] bg-white border border-[rgba(139,92,246,0.22)] text-[13px]"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Cấu hình Clue Timestamp cho câu hỏi Listening */}
                {skillType === 'LISTENING' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[rgba(139,92,246,0.12)]">
                    <div>
                      <label className="text-[11px] font-bold text-[#6A5E8E] block mb-1">
                        Clue Timestamp (giây trong Audio Section {q.sectionOrder || 1}):
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        value={q.clueTimestampSec ?? ''}
                        onChange={(e) =>
                          updateQuestion(globalIdx, {
                            clueTimestampSec: e.target.value
                              ? Number(e.target.value)
                              : undefined,
                          })
                        }
                        placeholder="VD: 38.5"
                        className="w-full h-9 px-3 rounded-[10px] bg-white border border-[rgba(139,92,246,0.25)] text-[12px] font-bold text-[#5F34C7]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-[11px] font-bold text-[#6A5E8E] block mb-1">
                        Câu Clue trích dẫn trong Transcript:
                      </label>
                      <input
                        value={q.clueQuote || ''}
                        onChange={(e) =>
                          updateQuestion(globalIdx, { clueQuote: e.target.value })
                        }
                        placeholder="VD: my postcode is DW30 7YZ"
                        className="w-full h-9 px-3 rounded-[10px] bg-white border border-[rgba(139,92,246,0.25)] text-[12px] text-[#2B1F4B]"
                      />
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ExamCreator;
