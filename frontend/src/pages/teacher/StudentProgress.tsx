import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { Users, TrendingUp, CalendarCheck, Award, ArrowRight } from 'lucide-react';
import { classApi } from '../../api/classApi';
import { statisticsApi, ClassStats } from '../../api/statisticsApi';
import { Classroom } from '../../types';

const StudentProgress = () => {
  const navigate = useNavigate();
  const [classesStats, setClassesStats] = useState<ClassStats[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const myClasses = await classApi.getMyClasses();
      if (!myClasses || myClasses.length === 0) {
        setClassesStats([]);
        return;
      }

      const statsPromises = myClasses.map(async (c: Classroom) => {
        try {
          return await statisticsApi.getClassStats(c.id);
        } catch {
          return {
            classId: c.id,
            className: c.name,
            studentCount: c.studentCount || 0,
            averageScore: 0,
            attendanceRate: 100,
            passRate: 100
          };
        }
      });

      const results = await Promise.all(statsPromises);
      setClassesStats(results);
    } catch (err) {
      console.error('Failed to load student progress', err);
    } finally {
      setIsLoading(false);
    }
  };

  const columns: Column<ClassStats>[] = [
    { 
      key: 'className', 
      header: 'Lớp học', 
      render: (c) => <span className="font-semibold text-slate-800">{c.className}</span> 
    },
    { 
      key: 'studentCount', 
      header: 'Số học sinh', 
      render: (c) => <span className="text-slate-600 font-medium">{c.studentCount}</span> 
    },
    { 
      key: 'attendanceRate', 
      header: 'Tỷ lệ chuyên cần', 
      render: (c) => (
        <span className={`font-semibold ${c.attendanceRate >= 80 ? 'text-emerald-600' : 'text-amber-600'}`}>
          {Math.round(c.attendanceRate)}%
        </span>
      ) 
    },
    { 
      key: 'averageScore', 
      header: 'Điểm trung bình', 
      render: (c) => (
        <span className="font-bold text-primary-600">
          {c.averageScore ? c.averageScore.toFixed(1) : '--'}
        </span>
      ) 
    },
    { 
      key: 'passRate', 
      header: 'Tỷ lệ đạt (>= 5)', 
      render: (c) => (
        <Badge variant={c.passRate >= 70 ? 'success' : 'warning'}>
          {Math.round(c.passRate)}%
        </Badge>
      ) 
    },
    {
      key: 'actions',
      header: 'Chi tiết',
      render: (c) => (
        <Button 
          size="sm" 
          variant="outline" 
          onClick={() => navigate(`/teacher/classes/${c.classId}`)}
          className="flex items-center gap-1"
        >
          Xem lớp <ArrowRight className="w-3.5 h-3.5" />
        </Button>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Tiến độ & Kết quả học sinh</h1>
        <p className="text-sm text-slate-500">Theo dõi tỷ lệ chuyên cần, điểm thi và đánh giá kết quả theo từng lớp</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
        </div>
      ) : classesStats.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center border-dashed border-2">
          <Users className="w-12 h-12 text-slate-300 mb-3" />
          <h3 className="text-lg font-medium text-slate-900 mb-1">Chưa có lớp học nào</h3>
          <p className="text-sm text-slate-500">Khi bạn được phân công lớp học, báo cáo tiến độ học sinh sẽ hiển thị ở đây.</p>
        </Card>
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">Báo cáo hiệu quả học tập theo lớp</h3>
            <span className="text-xs text-slate-500">{classesStats.length} lớp học</span>
          </div>
          <Table columns={columns} data={classesStats} keyExtractor={i => i.classId} />
        </Card>
      )}
    </div>
  );
};

export default StudentProgress;
