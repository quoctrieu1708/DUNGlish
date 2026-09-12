import React, { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { BarChart3, TrendingUp, Users, Presentation, BookOpen, GraduationCap, FileText, Video } from 'lucide-react';
import { statisticsApi, AdminStats } from '../../api/statisticsApi';
import { classApi } from '../../api/classApi';
import { Classroom } from '../../types';

const SystemStats = () => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [statsData, classesData] = await Promise.all([
        statisticsApi.getAdminStats().catch(() => null),
        classApi.getClasses({ page: 0, size: 50 }).catch(() => ({ content: [] }))
      ]);
      setStats(statsData);
      setClasses(classesData.content || []);
    } catch (err) {
      console.error('Failed to load system stats', err);
    } finally {
      setIsLoading(false);
    }
  };

  const columns: Column<Classroom>[] = [
    { key: 'name', header: 'Lớp học', render: (c) => <span className="font-semibold text-slate-800">{c.name}</span> },
    { key: 'code', header: 'Mã lớp', render: (c) => <Badge variant="default">{c.code}</Badge> },
    { key: 'teacher', header: 'Giáo viên phụ trách', render: (c) => c.teacher?.fullName || 'Chưa phân công' },
    { 
      key: 'studentCount', 
      header: 'Số học sinh', 
      render: (c) => (
        <span className="font-medium text-slate-700">
          {c.studentCount} / {c.maxStudents || 30}
        </span>
      ) 
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (c) => (
        <Badge variant={c.status === 'ACTIVE' ? 'success' : 'default'}>
          {c.status === 'ACTIVE' ? 'Hoạt động' : 'Lưu trữ'}
        </Badge>
      )
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Thống kê hệ thống</h1>
        <p className="text-sm text-slate-500">Báo cáo tổng quan về quy mô, người dùng và học liệu</p>
      </div>
      
      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-blue-50 border-blue-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-blue-500 text-white rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-blue-600 font-medium">Tổng người dùng</p>
              <p className="text-2xl font-bold text-slate-800">{stats?.totalUsers ?? 0}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-teal-50 border-teal-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-teal-500 text-white rounded-xl">
              <Presentation className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-teal-600 font-medium">Giáo viên</p>
              <p className="text-2xl font-bold text-slate-800">{stats?.totalTeachers ?? 0}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-sky-50 border-sky-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-sky-500 text-white rounded-xl">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-sky-600 font-medium">Học sinh</p>
              <p className="text-2xl font-bold text-slate-800">{stats?.totalStudents ?? 0}</p>
            </div>
          </div>
        </Card>

        <Card className="p-4 bg-purple-50 border-purple-100">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-purple-500 text-white rounded-xl">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-purple-600 font-medium">Lớp đang mở</p>
              <p className="text-2xl font-bold text-slate-800">
                {stats?.activeClasses ?? 0} / {stats?.totalClasses ?? 0}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Cơ cấu người dùng</h3>}>
          <div className="p-4 space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600">Học sinh</span>
                <span className="font-semibold text-slate-800">
                  {stats?.totalUsers ? `${Math.round(((stats.totalStudents || 0) / stats.totalUsers) * 100)}%` : '0%'}
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3">
                <div 
                  className="bg-sky-500 h-3 rounded-full" 
                  style={{ width: `${stats?.totalUsers ? ((stats.totalStudents || 0) / stats.totalUsers) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600">Giáo viên</span>
                <span className="font-semibold text-slate-800">
                  {stats?.totalUsers ? `${Math.round(((stats.totalTeachers || 0) / stats.totalUsers) * 100)}%` : '0%'}
                </span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-3">
                <div 
                  className="bg-teal-500 h-3 rounded-full" 
                  style={{ width: `${stats?.totalUsers ? ((stats.totalTeachers || 0) / stats.totalUsers) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </Card>
        
        <Card header={<h3 className="font-semibold text-lg text-slate-800">Tài nguyên học liệu</h3>}>
          <div className="grid grid-cols-2 gap-4 p-4">
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-100 text-center">
              <FileText className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-slate-800">{stats?.totalExams ?? 0}</p>
              <p className="text-xs text-slate-500">Bài kiểm tra đã tạo</p>
            </div>
            <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100 text-center">
              <Video className="w-8 h-8 text-indigo-500 mx-auto mb-2" />
              <p className="text-2xl font-bold text-slate-800">{stats?.totalRecordings ?? 0}</p>
              <p className="text-xs text-slate-500">Bản ghi hình lưu trữ</p>
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="p-4 border-b border-slate-100">
          <h3 className="font-semibold text-slate-800">Phân bố học viên theo lớp học</h3>
        </div>
        <Table columns={columns} data={classes} keyExtractor={c => c.id} />
      </Card>
    </div>
  );
};

export default SystemStats;
