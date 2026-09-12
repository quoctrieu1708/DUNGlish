import axiosInstance from './axiosConfig';

export interface AdminStats {
  totalUsers: number;
  totalTeachers: number;
  totalStudents: number;
  totalClasses: number;
  activeClasses: number;
  totalExams?: number;
  totalRecordings?: number;
}

export interface TeacherStats {
  totalClasses: number;
  totalStudents: number;
  totalLessons: number;
  totalExams: number;
  pendingGradingCount: number;
  avgClassScore: number;
}

export interface StudentStats {
  enrolledClassesCount: number;
  completedLessonsCount: number;
  examsTakenCount: number;
  averageScore: number;
  attendanceRate: number;
}

export interface ClassStats {
  classId: number;
  className: string;
  studentCount: number;
  averageScore: number;
  attendanceRate: number;
  passRate: number;
}

export const statisticsApi = {
  getAdminStats: async (): Promise<AdminStats> => {
    const response = await axiosInstance.get('/statistics/admin');
    return response.data;
  },
  getTeacherStats: async (): Promise<TeacherStats> => {
    const response = await axiosInstance.get('/statistics/teacher');
    return response.data;
  },
  getStudentStats: async (): Promise<StudentStats> => {
    const response = await axiosInstance.get('/statistics/student');
    return response.data;
  },
  getClassStats: async (classId: number): Promise<ClassStats> => {
    const response = await axiosInstance.get(`/statistics/classes/${classId}`);
    return response.data;
  }
};
