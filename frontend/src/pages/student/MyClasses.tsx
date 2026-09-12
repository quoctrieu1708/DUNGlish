import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { Presentation, Users, ChevronRight, BookOpen } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { classApi } from '../../api/classApi';
import { Classroom } from '../../types';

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
      // Assuming API returns student's enrolled classes
      const response = await classApi.getClasses({ page: 0, size: 50 });
      setClasses(response.content);
    } catch (error) {
      console.error('Failed to fetch classes', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sky-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">{t('classes.myClasses')}</h1>
      </div>

      {classes.length === 0 ? (
        <Card className="flex flex-col items-center justify-center p-12 text-center">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
            <Presentation className="w-8 h-8 text-slate-400" />
          </div>
          <h3 className="text-lg font-medium text-slate-900 mb-1">{t('classes.noClasses')}</h3>
          <p className="text-slate-500">Bạn chưa được thêm vào lớp học nào.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {classes.map((cls) => (
            <Card key={cls.id} className="flex flex-col h-full hover:shadow-lg transition-shadow duration-300 p-0 overflow-hidden group">
              <div className="bg-gradient-to-r from-sky-500 to-blue-500 p-6 relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white opacity-10 rounded-full -mr-8 -mt-8 transform group-hover:scale-150 transition-transform duration-500" />
                <div className="flex justify-between items-start relative z-10">
                  <Badge variant="default" className="bg-white/20 text-white border-none">{cls.code}</Badge>
                </div>
                <h3 className="text-xl font-bold text-white mt-4 relative z-10">{cls.name}</h3>
                <p className="text-sky-100 text-sm mt-1 flex items-center gap-1">
                  Giáo viên: <span className="font-medium text-white">{cls.teacher.fullName}</span>
                </p>
              </div>
              
              <div className="p-6 flex-1 flex flex-col">
                <p className="text-slate-600 text-sm mb-4 line-clamp-2 flex-1">
                  {cls.description || 'Không có mô tả'}
                </p>
                
                <div className="flex items-center justify-between mt-auto pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-slate-500 text-sm">
                    <Users className="w-4 h-4" />
                    <span>{cls.studentCount} {t('classes.studentCount').toLowerCase()}</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    className="text-sky-600 hover:bg-sky-50 px-3"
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
