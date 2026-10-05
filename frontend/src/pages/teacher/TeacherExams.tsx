import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Search, FileText, CheckCircle, XCircle, Trash2, Edit3, Award } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { classApi } from '../../api/classApi';
import { examApi } from '../../api/examApi';
import { Classroom, Exam } from '../../types';
import { toast } from '../../store/toastStore';
import { confirmDialog } from '../../store/confirmStore';

const TeacherExams = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [classes, setClasses] = useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<number | ''>('');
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
      message: 'Bạn có chắc chắn muốn xuất bản đề thi này? Học sinh trong lớp sẽ có thể xem và làm bài thi.',
      confirmText: 'Xuất bản ngay',
      type: 'info'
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
      message: 'Bạn có chắc muốn đóng đề thi này? Học sinh sẽ không thể nộp bài thêm.',
      confirmText: 'Đóng đề thi',
      type: 'warning'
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
      message: 'Bạn có chắc chắn muốn xóa đề thi này? Tất cả các câu hỏi và bài làm liên quan sẽ bị xóa vĩnh viễn.',
      confirmText: 'Xác nhận xóa',
      type: 'danger'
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

  const filteredExams = exams.filter(e => 
    e.title.toLowerCase().includes(search.toLowerCase())
  );

  const columns: Column<Exam>[] = [
    {
      key: 'title',
      header: 'Tên bài kiểm tra',
      render: (exam) => (
        <div>
          <p className="font-semibold text-slate-800">{exam.title}</p>
          <p className="text-xs text-slate-500">{exam.classroomName || 'Lớp học'}</p>
        </div>
      )
    },
    {
      key: 'durationMinutes',
      header: 'Thời lượng',
      render: (exam) => <span>{exam.durationMinutes} phút</span>
    },
    {
      key: 'questionCount',
      header: 'Số câu hỏi',
      render: (exam) => <span className="font-medium">{exam.questionCount} câu</span>
    },
    {
      key: 'totalPoints',
      header: 'Tổng điểm',
      render: (exam) => <span className="font-bold text-primary-600">{exam.totalPoints}đ</span>
    },
    {
      key: 'submissionCount',
      header: 'Lượt nộp',
      render: (exam) => (
        <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-full text-xs font-semibold">
          {exam.submissionCount} bài
        </span>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (exam) => {
        const variant = exam.status === 'PUBLISHED' ? 'success' : exam.status === 'DRAFT' ? 'warning' : 'default';
        const label = exam.status === 'PUBLISHED' ? 'Đã xuất bản' : exam.status === 'DRAFT' ? 'Bản nháp' : 'Đã đóng';
        return <Badge variant={variant} dot>{label}</Badge>;
      }
    },
    {
      key: 'actions',
      header: 'Hành động',
      render: (exam) => (
        <div className="flex items-center gap-2">
          {exam.status === 'DRAFT' && (
            <Button 
              size="sm" 
              variant="outline"
              className="text-emerald-600 hover:bg-emerald-50 border-emerald-300"
              onClick={() => handlePublish(exam.id)}
              title="Xuất bản đề thi"
            >
              <CheckCircle className="w-4 h-4 mr-1" /> Xuất bản
            </Button>
          )}
          {exam.status === 'PUBLISHED' && (
            <Button 
              size="sm" 
              variant="outline"
              className="text-amber-600 hover:bg-amber-50 border-amber-300"
              onClick={() => handleClose(exam.id)}
              title="Đóng đề thi"
            >
              <XCircle className="w-4 h-4 mr-1" /> Đóng đề
            </Button>
          )}
          <Button 
            size="sm"
            onClick={() => navigate(`/teacher/exams/${exam.id}/grading`)}
            title="Chấm điểm và xem bài nộp"
            leftIcon={<Award className="w-4 h-4" />}
          >
            Chấm bài
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="w-8 h-8 p-0 text-danger-600 hover:bg-danger-50"
            onClick={() => handleDelete(exam.id)}
            title="Xóa đề thi"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Quản lý Đề thi & Bài kiểm tra</h1>
          <p className="text-sm text-slate-500">Soạn đề thi, xuất bản cho học sinh và chấm bài nộp</p>
        </div>
        {selectedClassId && (
          <Button 
            leftIcon={<Plus className="w-5 h-5" />}
            onClick={() => navigate(`/teacher/classes/${selectedClassId}/exams/create`)}
          >
            Tạo đề thi mới
          </Button>
        )}
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row justify-between items-center gap-4 bg-slate-50/50">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <span className="text-sm font-medium text-slate-700 whitespace-nowrap">Chọn lớp học:</span>
            <select 
              className="border-slate-300 border rounded-xl h-10 px-3 bg-white focus:ring-2 focus:ring-primary-500 outline-none text-sm font-medium"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(Number(e.target.value))}
            >
              {classes.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.code})</option>
              ))}
            </select>
          </div>

          <div className="w-full sm:w-72">
            <Input 
              icon={<Search className="w-5 h-5" />}
              placeholder="Tìm kiếm đề thi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10"
            />
          </div>
        </div>

        <div className="p-0">
          <Table 
            columns={columns}
            data={filteredExams}
            isLoading={isLoading}
            keyExtractor={item => item.id}
          />
        </div>
      </Card>
    </div>
  );
};

export default TeacherExams;
