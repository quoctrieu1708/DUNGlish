import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  FileText,
  CheckCircle2,
  Clock,
  Play,
  Award,
  Headphones,
  BookOpen,
  PenTool,
  Layers,
  Sliders,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { classApi } from '../../api/classApi';
import { examApi } from '../../api/examApi';
import { Classroom, Exam, Submission, ExamSkillType } from '../../types';
import { EmptyState } from '../../components/ui/EmptyState';
import { CardGridSkeleton } from '../../components/ui/Skeleton';
import { convertRawScoreToIeltsBand } from '../../utils/ieltsGradingService';

const StudentExams: React.FC = () => {
  const navigate = useNavigate();

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | 'ALL'>('ALL');
  const [selectedSkill, setSelectedSkill] = useState<'ALL' | ExamSkillType>('ALL');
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
        examApi.getMySubmissions({ page: 0, size: 100 }),
      ]);
      setClasses(classesRes.content);

      const submissionMap: Record<number, Submission> = {};
      submissionsRes.content.forEach((sub) => {
        submissionMap[sub.examId] = sub;
      });
      setMySubmissions(submissionMap);

      const examPromises = classesRes.content.map((c) =>
        examApi.getExamsByClass(c.id, { page: 0, size: 50 }).catch(() => ({ content: [] }))
      );
      const examsResults = await Promise.all(examPromises);
      const allExams: Exam[] = [];
      examsResults.forEach((res) => {
        if (res && res.content) {
          allExams.push(
            ...res.content.filter((e) => e.status === 'PUBLISHED' || e.status === 'CLOSED')
          );
        }
      });
      setExams(allExams);
    } catch (err) {
      console.error('Failed to load student exams', err);
    } finally {
      setIsLoading(false);
    }
  };

  const resolveSkill = (exam: Exam): ExamSkillType => {
    if (exam.skillType) return exam.skillType;
    const t = exam.title.toLowerCase();
    if (t.includes('reading')) return 'READING';
    if (t.includes('writing')) return 'WRITING';
    return 'LISTENING';
  };

  const filteredExams = exams.filter((e) => {
    const skill = resolveSkill(e);
    const matchesClass = selectedClassId === 'ALL' || e.classroomId === Number(selectedClassId);
    const matchesSkill = selectedSkill === 'ALL' || skill === selectedSkill;
    const matchesSearch = e.title.toLowerCase().includes(search.toLowerCase());
    return matchesClass && matchesSkill && matchesSearch;
  });

  const skillMeta: Record<
    ExamSkillType,
    { label: string; badgeVariant: 'primary' | 'accent' | 'warning'; structure: string }
  > = {
    LISTENING: {
      label: '🎧 IELTS Listening',
      badgeVariant: 'primary',
      structure: '4 Sections (Q1–Q40) · Audio Sequencer',
    },
    READING: {
      label: '📖 IELTS Reading',
      badgeVariant: 'accent',
      structure: '3 Passages (Q1–Q40) · Split-Pane',
    },
    WRITING: {
      label: '✍️ IELTS Writing',
      badgeVariant: 'warning',
      structure: '2 Tasks (150w & 250w) · Band Rubric',
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-extrabold text-[#2B1F4B]">
          Phòng Khảo Thí & Luyện Thi IELTS (Listening · Reading · Writing)
        </h1>
        <p className="text-[13px] font-medium text-[#6A5E8E]">
          Hỗ trợ 2 chế độ: Thi thật chuẩn phòng máy IDP/BC (Exam Mode) và Luyện tập từng Section (Practice Mode)
        </p>
      </div>

      {/* Thanh chọn Nhóm Kỹ Năng */}
      <div className="flex flex-wrap items-center gap-2.5">
        {[
          { key: 'ALL' as const, label: 'Tất cả đề thi', icon: Layers },
          { key: 'LISTENING' as const, label: 'Listening (4 Sections)', icon: Headphones },
          { key: 'READING' as const, label: 'Reading (3 Passages)', icon: BookOpen },
          { key: 'WRITING' as const, label: 'Writing (2 Tasks)', icon: PenTool },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = selectedSkill === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setSelectedSkill(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-[14px] text-[13px] font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#6D3DF2] text-white shadow-[0_6px_18px_rgba(139,92,246,0.3)]'
                  : 'bg-[rgba(255,255,255,0.78)] text-[#6A5E8E] border border-white/85 hover:text-[#2B1F4B]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Bộ lọc Lớp & Tìm kiếm */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <span className="text-[13px] font-bold text-[#2B1F4B] whitespace-nowrap">
              Lọc theo lớp:
            </span>
            <select
              className="rounded-[12px] h-10 px-3 bg-white border border-[rgba(139,92,246,0.28)] text-[13px] font-semibold text-[#2B1F4B] outline-none"
              value={selectedClassId}
              onChange={(e) =>
                setSelectedClassId(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))
              }
            >
              <option value="ALL">Tất cả các lớp ({classes.length})</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-72">
            <Input
              icon={<Search className="w-4 h-4" />}
              placeholder="Tìm tên đề thi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </Card>

      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : filteredExams.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Chưa có đề thi nào trong mục này"
          description="Các đề thi Listening, Reading, Writing do giảng viên xuất bản sẽ hiển thị tại đây."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => {
            const skill = resolveSkill(exam);
            const meta = skillMeta[skill];
            const submission = mySubmissions[exam.id];
            const isSubmitted =
              submission &&
              (submission.status === 'SUBMITTED' || submission.status === 'GRADED');
            const isGraded = submission && submission.status === 'GRADED';
            const band =
              submission && submission.totalScore !== undefined
                ? convertRawScoreToIeltsBand(
                    submission.totalScore,
                    submission.maxScore || exam.totalPoints || 40,
                    skill
                  )
                : null;

            return (
              <Card key={exam.id} className="flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex justify-between items-start gap-2 mb-3">
                    <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
                    {isGraded ? (
                      <Badge variant="success" dot>
                        Band {band?.toFixed(1)}
                      </Badge>
                    ) : isSubmitted ? (
                      <Badge variant="warning" dot>
                        Đã nộp bài
                      </Badge>
                    ) : (
                      <Badge variant="primary" dot>
                        Sẵn sàng thi
                      </Badge>
                    )}
                  </div>

                  <h3 className="text-[17px] font-extrabold text-[#2B1F4B] mb-1">
                    {exam.title}
                  </h3>
                  <p className="text-[12px] font-semibold text-[#7544E6] mb-2">
                    {meta.structure}
                  </p>
                  {exam.description && (
                    <p className="text-[12px] text-[#6A5E8E] line-clamp-2 mb-3">
                      {exam.description}
                    </p>
                  )}

                  <div className="space-y-1.5 py-3 border-y border-[rgba(139,92,246,0.14)] text-[12px] text-[#6A5E8E]">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#8B5CF6]" /> Thời lượng:
                      </span>
                      <span className="font-bold text-[#2B1F4B]">
                        {exam.durationMinutes} phút
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-[#8B5CF6]" /> Số câu hỏi:
                      </span>
                      <span className="font-bold text-[#2B1F4B]">
                        {exam.questionCount} câu ({exam.totalPoints} điểm)
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  {isSubmitted ? (
                    <div className="space-y-2.5">
                      {band !== null && (
                        <div className="p-3 rounded-[14px] bg-[rgba(16,185,129,0.14)] flex items-center justify-between">
                          <span className="text-[12px] font-bold text-[#059669]">
                            Điểm: {submission.totalScore}/{submission.maxScore}
                          </span>
                          <span className="text-[15px] font-extrabold text-[#059669]">
                            IELTS Band {band.toFixed(1)}
                          </span>
                        </div>
                      )}
                      <Button
                        fullWidth
                        variant="secondary"
                        leftIcon={<Award className="w-4 h-4" />}
                        onClick={() => navigate(`/student/submissions/${submission.id}`)}
                      >
                        Xem kết quả & Audioscript Clue
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        leftIcon={<Play className="w-3.5 h-3.5" />}
                        onClick={() => navigate(`/student/exams/${exam.id}/take?mode=EXAM`)}
                      >
                        Thi thật
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={<Sliders className="w-3.5 h-3.5" />}
                        onClick={() =>
                          navigate(`/student/exams/${exam.id}/take?mode=PRACTICE`)
                        }
                      >
                        Luyện tập
                      </Button>
                    </div>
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
