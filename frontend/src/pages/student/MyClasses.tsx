import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Presentation, Users, ChevronRight, BookOpen } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { classApi } from '../../api/classApi';
import { Classroom } from '../../types';
import { CardGridSkeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';

const StudentMyClasses = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const response = await classApi.getClasses({ page: 0, size: 50 });
      setClasses(response.content || []);
    } catch (error) {
      console.error('Failed to fetch classes', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t('classes.myClasses')}</h1>
          <p className="text-sm text-slate-500 mt-1">Danh sách các lớp học bạn đang tham gia</p>
        </div>
      </div>

      {isLoading ? (
        <CardGridSkeleton count={3} />
      ) : classes.length === 0 ? (
        <EmptyState
          icon={Presentation}
          title={t('classes.noClasses')}
          description="Bạn chưa được thêm vào lớp học nào. Hãy liên hệ với giáo viên để nhận mã lớp học."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {classes.map((cls) => (
            <Card key={cls.id} className="flex flex-col h-full hover:shadow-lg transition-all duration-300 p-0 overflow-hidden group border border-slate-200/80 rounded-2xl bg-white">
              <div className="bg-gradient-to-r from-purple-600 via-purple-500 to-indigo-500 p-6 relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-8 -mt-8 transform group-hover:scale-150 transition-transform duration-500" />
                <div className="flex justify-between items-start relative z-10">
                  <Badge variant="default" className="bg-white/20 text-white border-none font-mono">{cls.code}</Badge>
                  <Badge variant={cls.status === 'ACTIVE' ? 'success' : 'default'} className="bg-white/90">
                    {cls.status === 'ACTIVE' ? t('classes.active') : t('classes.archived')}
                  </Badge>
                </div>
                <h3 className="text-xl font-bold text-white mt-4 relative z-10 line-clamp-1">{cls.name}</h3>
                <p className="text-purple-100 text-sm mt-1 flex items-center gap-1">
                  Giáo viên: <span className="font-semibold text-white">{cls.teacher?.fullName || 'N/A'}</span>
                </p>
              </div>
              
              <div className="p-6 flex-1 flex flex-col">
                <p className="text-slate-600 text-sm mb-4 line-clamp-2 flex-1">
                  {cls.description || 'Không có mô tả chi tiết cho lớp học này.'}
                </p>
                
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 text-sm">
                    <Users className="w-4 h-4 text-purple-500" />
                    <span><strong className="text-slate-800 font-semibold">{cls.studentCount || 0}</strong> {t('classes.studentCount').toLowerCase()}</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    className="text-purple-600 hover:bg-purple-50 px-3 font-medium"
                    rightIcon={<ChevronRight className="w-4 h-4" />}
                    onClick={() => navigate(`/student/classes/${cls.id}`)}
                  >
                    {t('classes.enterClass')}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default StudentMyClasses;
