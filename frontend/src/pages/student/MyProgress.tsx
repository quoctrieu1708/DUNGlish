import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { Award, TrendingUp, CalendarCheck, FileText, ArrowRight } from 'lucide-react';
import { StatCardSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { statisticsApi, StudentStats } from '../../api/statisticsApi';
import { examApi } from '../../api/examApi';
import { Submission } from '../../types';

const MyProgress = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<StudentStats | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsData, subsData] = await Promise.all([
        statisticsApi.getStudentStats().catch(() => null),
        examApi.getMySubmissions({ size: 50 }).catch(() => ({ content: [] }))
      ]);
      setStats(statsData);
      setSubmissions(subsData.content || []);
    } catch (err) {
      console.error('Failed to load my progress data', err);
    } finally {
      setIsLoading(false);
    }
  };

  const columns: Column<Submission>[] = [
    {
      key: 'examTitle',
      header: 'Bài kiểm tra',
      render: (s) => <span className="font-semibold text-slate-800">{s.examTitle || 'Bài kiểm tra'}</span>
    },
    {
      key: 'submittedAt',
      header: 'Thời gian nộp',
      render: (s) => s.submittedAt ? new Date(s.submittedAt).toLocaleString('vi-VN') : 'Đang làm dở'
    },
    {
      key: 'score',
      header: 'Điểm số',
      render: (s) => s.totalScore !== undefined && s.totalScore !== null ? (
        <span className="font-bold text-primary-600">{s.totalScore} / {s.maxScore || 100}</span>
      ) : (
        <span className="text-slate-400">-- / {s.maxScore || 100}</span>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (s) => (
        <Badge variant={s.status === 'GRADED' ? 'success' : s.status === 'SUBMITTED' ? 'warning' : 'default'}>
          {s.status === 'GRADED' ? 'Đã chấm điểm' : s.status === 'SUBMITTED' ? 'Chờ giáo viên chấm' : 'Chưa nộp'}
        </Badge>
      )
    },
    {
      key: 'actions',
      header: 'Hành động',
      render: (s) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => navigate(`/student/exams/results/${s.id}`)}
          className="flex items-center gap-1"
        >
          Xem kết quả <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Tiến độ học tập của tôi</h1>
        <p className="text-sm text-slate-500">Xem điểm số trung bình, tỷ lệ chuyên cần và lịch sử làm bài thi</p>
      </div>

      {isLoading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-gradient-to-br from-purple-600 to-indigo-600 text-white border-none p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-xl"><Award className="w-8 h-8" /></div>
              <div>
                <p className="text-purple-100 text-xs">Điểm trung bình</p>
                <h3 className="text-3xl font-bold">
                  {stats?.averageScore ? stats.averageScore.toFixed(1) : '--'}
                </h3>
              </div>
            </div>
          </Card>
          
          <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white border-none p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-xl"><CalendarCheck className="w-8 h-8" /></div>
              <div>
                <p className="text-emerald-100 text-xs">Chuyên cần</p>
                <h3 className="text-3xl font-bold">
                  {stats?.attendanceRate ? `${Math.round(stats.attendanceRate)}%` : '100%'}
                </h3>
              </div>
            </div>
          </Card>
          
          <Card className="bg-gradient-to-br from-amber-500 to-orange-600 text-white border-none p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-xl"><FileText className="w-8 h-8" /></div>
              <div>
                <p className="text-amber-100 text-xs">Bài thi đã làm</p>
                <h3 className="text-3xl font-bold">
                  {stats?.examsTakenCount ?? 0}
                </h3>
              </div>
            </div>
          </Card>

          <Card className="bg-gradient-to-br from-violet-500 to-purple-700 text-white border-none p-5 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-xl"><TrendingUp className="w-8 h-8" /></div>
              <div>
                <p className="text-violet-100 text-xs">Bài học đã hoàn thành</p>
                <h3 className="text-3xl font-bold">
                  {stats?.completedLessonsCount ?? 0}
                </h3>
              </div>
            </div>
          </Card>
        </div>
      )}

      <Card className="p-0 overflow-hidden border border-slate-200">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-semibold text-slate-800">Lịch sử bài kiểm tra đã làm</h3>
          <span className="text-xs text-slate-500">{submissions.length} bài thi</span>
        </div>
        {!isLoading && submissions.length === 0 ? (
          <div className="p-8">
            <EmptyState
              icon={FileText}
              title="Chưa có bài kiểm tra nào"
              description="Bạn chưa hoàn thành bài kiểm tra nào trong các lớp học."
            />
          </div>
        ) : (
          <Table columns={columns} data={submissions} isLoading={isLoading} keyExtractor={i => i.id} />
        )}
      </Card>
    </div>
  );
};

export default MyProgress;
