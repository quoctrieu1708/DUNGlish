import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  CheckCircle,
  XCircle,
  Trash2,
  Award,
  Headphones,
  BookOpen,
  PenTool,
  Layers,
} from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { classApi } from '../../api/classApi';
import { examApi } from '../../api/examApi';
import { Classroom, Exam, ExamSkillType } from '../../types';
import { toast } from '../../store/toastStore';
import { confirmDialog } from '../../store/confirmStore';

const TeacherExams: React.FC = () => {
  const navigate = useNavigate();

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | ''>('');
  const [selectedSkill, setSelectedSkill] = useState<'ALL' | ExamSkillType>('ALL');
  const [exams, setExams] = useState<Exam[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClassId) {
      fetchExams(Number(selectedClassId));
    } else if (classes.length > 0) {
      setSelectedClassId(classes[0].id);
    } else {
      setIsLoading(false);
    }
  }, [selectedClassId, classes]);

  const fetchClasses = async () => {
    try {
      const res = await classApi.getClasses({ page: 0, size: 50 });
      setClasses(res.content);
      if (res.content.length > 0) {
        setSelectedClassId(res.content[0].id);
      }
    } catch (err) {
      console.error('Failed to load teacher classes', err);
    }
  };

  const fetchExams = async (classId: number) => {
    setIsLoading(true);
    try {
      const res = await examApi.getExamsByClass(classId, { page: 0, size: 50 });
      setExams(res.content);
    } catch (err) {
      console.error('Failed to load exams', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePublish = async (examId: number) => {
    const confirmed = await confirmDialog({
      title: 'Xuất bản đề thi',
      message: 'Bạn có chắc chắn muốn xuất bản đề thi này cho học viên làm bài?',
      confirmText: 'Xuất bản ngay',
      type: 'info',
    });
    if (!confirmed) return;

    try {
      await examApi.publishExam(examId);
      toast.success('Đã xuất bản đề thi thành công');
      if (selectedClassId) fetchExams(Number(selectedClassId));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xuất bản đề thi');
    }
  };

  const handleClose = async (examId: number) => {
    const confirmed = await confirmDialog({
      title: 'Đóng đề thi',
      message: 'Bạn có chắc muốn đóng đề thi này? Học viên sẽ không thể nộp bài thêm.',
      confirmText: 'Đóng đề thi',
      type: 'warning',
    });
    if (!confirmed) return;

    try {
      await examApi.closeExam(examId);
      toast.success('Đã đóng đề thi');
      if (selectedClassId) fetchExams(Number(selectedClassId));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể đóng đề thi');
    }
  };

  const handleDelete = async (examId: number) => {
    const confirmed = await confirmDialog({
      title: 'Xóa đề thi',
      message: 'Bạn có chắc chắn muốn xóa đề thi này vĩnh viễn?',
      confirmText: 'Xác nhận xóa',
      type: 'danger',
    });
    if (!confirmed) return;

    try {
      await examApi.deleteExam(examId);
      toast.success('Đã xóa đề thi');
      if (selectedClassId) fetchExams(Number(selectedClassId));
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Không thể xóa đề thi');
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
    const matchSkill = selectedSkill === 'ALL' || skill === selectedSkill;
    const matchSearch = e.title.toLowerCase().includes(search.toLowerCase());
    return matchSkill && matchSearch;
  });

  const skillMeta: Record<
    ExamSkillType,
    { label: string; badgeVariant: 'primary' | 'accent' | 'warning'; sectionsText: string }
  > = {
    LISTENING: { label: '🎧 Listening', badgeVariant: 'primary', sectionsText: '4 Sections · Audio Sequencer' },
    READING: { label: '📖 Reading', badgeVariant: 'accent', sectionsText: '3 Passages · Split-Pane' },
    WRITING: { label: '✍️ Writing', badgeVariant: 'warning', sectionsText: '2 Tasks · 150w / 250w' },
  };

  const columns: Column<Exam>[] = [
    {
      key: 'title',
      header: 'Đề thi & Phân nhóm kỹ năng',
      render: (exam) => {
        const sk = resolveSkill(exam);
        const meta = skillMeta[sk];
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant={meta.badgeVariant}>{meta.label}</Badge>
              <span className="text-[11px] font-semibold text-[#6A5E8E]">{meta.sectionsText}</span>
            </div>
            <p className="font-bold text-[#2B1F4B] text-[14px]">{exam.title}</p>
            <p className="text-[12px] text-[#6A5E8E]">{exam.classroomName || 'Lớp học'}</p>
          </div>
        );
      },
    },
    {
      key: 'durationMinutes',
      header: 'Thời lượng',
      render: (exam) => <span className="font-semibold">{exam.durationMinutes} phút</span>,
    },
    {
      key: 'questionCount',
      header: 'Số câu hỏi',
      render: (exam) => <span className="font-bold text-[#5F34C7]">{exam.questionCount} câu</span>,
    },
    {
      key: 'submissionCount',
      header: 'Bài nộp',
      render: (exam) => (
        <span className="px-2.5 py-1 rounded-full bg-[rgba(139,92,246,0.12)] text-[#5F34C7] text-[12px] font-bold">
          {exam.submissionCount} bài
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (exam) => {
        const variant =
          exam.status === 'PUBLISHED' ? 'success' : exam.status === 'DRAFT' ? 'warning' : 'default';
        const label =
          exam.status === 'PUBLISHED' ? 'Đang mở thi' : exam.status === 'DRAFT' ? 'Bản nháp' : 'Đã đóng';
        return (
          <Badge variant={variant} dot>
            {label}
          </Badge>
        );
      },
    },
    {
      key: 'actions',
      header: 'Hành động',
      render: (exam) => (
        <div className="flex items-center gap-2">
          {exam.status === 'DRAFT' && (
            <Button size="sm" variant="secondary" onClick={() => handlePublish(exam.id)}>
              <CheckCircle className="w-3.5 h-3.5 mr-1" /> Xuất bản
            </Button>
          )}
          {exam.status === 'PUBLISHED' && (
            <Button size="sm" variant="ghost" onClick={() => handleClose(exam.id)}>
              <XCircle className="w-3.5 h-3.5 mr-1" /> Đóng đề
            </Button>
          )}
          <Button
            size="sm"
            onClick={() => navigate(`/teacher/exams/${exam.id}/grading`)}
            leftIcon={<Award className="w-4 h-4" />}
          >
            Chấm & Xem kết quả
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#EF4444] hover:bg-[rgba(239,68,68,0.12)]"
            onClick={() => handleDelete(exam.id)}
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-extrabold text-[#2B1F4B]">
            Quản lý Đề thi IELTS (Listening · Reading · Writing)
          </h1>
          <p className="text-[13px] font-medium text-[#6A5E8E]">
            Soạn đề trực quan theo từng Section, xuất bản bài thi và đối soát kết quả Band Score
          </p>
        </div>

        {selectedClassId && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<Headphones className="w-4 h-4" />}
              onClick={() =>
                navigate(`/teacher/classes/${selectedClassId}/exams/create?skill=LISTENING`)
              }
            >
              + Đề Listening (4 Sec)
            </Button>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<BookOpen className="w-4 h-4" />}
              onClick={() =>
                navigate(`/teacher/classes/${selectedClassId}/exams/create?skill=READING`)
              }
            >
              + Đề Reading (3 Passages)
            </Button>
            <Button
              size="sm"
              leftIcon={<PenTool className="w-4 h-4" />}
              onClick={() =>
                navigate(`/teacher/classes/${selectedClassId}/exams/create?skill=WRITING`)
              }
            >
              + Đề Writing (2 Tasks)
            </Button>
          </div>
        )}
      </div>

      {/* Bộ lọc 3 Nhóm Kỹ Năng */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: 'ALL' as const, label: 'Tất cả kỹ năng', icon: Layers },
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

      <Card className="p-0 overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[rgba(139,92,246,0.12)] flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <span className="text-[13px] font-bold text-[#2B1F4B] whitespace-nowrap">
              Lớp học:
            </span>
            <select
              className="rounded-[12px] h-10 px-3 bg-white border border-[rgba(139,92,246,0.28)] text-[13px] font-semibold text-[#2B1F4B] outline-none"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(Number(e.target.value))}
            >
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

        <Table
          columns={columns}
          data={filteredExams}
          isLoading={isLoading}
          keyExtractor={(item) => item.id}
        />
      </Card>
    </div>
  );
};

export default TeacherExams;
