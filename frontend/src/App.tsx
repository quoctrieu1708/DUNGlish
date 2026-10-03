import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import LoginPage from './pages/auth/LoginPage';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import ManageClasses from './pages/admin/ManageClasses';
import SystemStats from './pages/admin/SystemStats';

// Teacher Pages
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import TeacherMyClasses from './pages/teacher/MyClasses';
import TeacherClassDetail from './pages/teacher/ClassDetail';
import LessonManager from './pages/teacher/LessonManager';
import ExamCreator from './pages/teacher/ExamCreator';
import ExamGrading from './pages/teacher/ExamGrading';
import TeacherRecordings from './pages/teacher/Recordings';
import TeacherMeetHistory from './pages/teacher/MeetHistory';
import StudentProgress from './pages/teacher/StudentProgress';
import TeacherExams from './pages/teacher/TeacherExams';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import StudentMyClasses from './pages/student/MyClasses';
import StudentClassDetail from './pages/student/ClassDetail';
import TakeExam from './pages/student/TakeExam';
import ExamResults from './pages/student/ExamResults';
import StudentRecordings from './pages/student/Recordings';
import MyProgress from './pages/student/MyProgress';
import StudentExams from './pages/student/StudentExams';

// Classroom Page
import OnlineClassroom from './pages/classroom/OnlineClassroom';
import MeetHub from './pages/meet/MeetHub';
import ProfilePage from './pages/profile/ProfilePage';

const RootRedirect = () => {
  const { user, isAuthenticated } = useAuthStore();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  if (user?.role === 'TEACHER') return <Navigate to="/teacher/dashboard" replace />;
  return <Navigate to="/student/dashboard" replace />;
};

const Placeholder = ({ title }: { title: string }) => (
  <div className="p-6">
    <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
    <p className="mt-4 text-slate-600">This feature is coming soon.</p>
  </div>
);

const App: React.FC = () => {
  const { loadUser, isLoading } = useAuthStore();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/classroom/:roomId" element={<ProtectedRoute><OnlineClassroom /></ProtectedRoute>} />
        
        <Route path="/" element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
          <Route index element={<RootRedirect />} />
          <Route path="meet" element={<MeetHub />} />
          <Route path="profile" element={<ProfilePage />} />
          {/* Admin Routes */}
          <Route path="admin/dashboard" element={<AdminDashboard />} />
          <Route path="admin/users" element={<ManageUsers />} />
          <Route path="admin/classes" element={<ManageClasses />} />
          <Route path="admin/statistics" element={<SystemStats />} />
          
          {/* Teacher Routes */}
          <Route path="teacher/dashboard" element={<TeacherDashboard />} />
          <Route path="teacher/classes" element={<TeacherMyClasses />} />
          <Route path="teacher/classes/:id" element={<TeacherClassDetail />} />
          <Route path="teacher/classes/:classId/lessons" element={<LessonManager />} />
          <Route path="teacher/classes/:classId/exams/create" element={<ExamCreator />} />
          <Route path="teacher/exams/:examId/grading" element={<ExamGrading />} />
          <Route path="teacher/exams" element={<TeacherExams />} />
          <Route path="teacher/recordings" element={<TeacherRecordings />} />
          <Route path="teacher/meet-history" element={<TeacherMeetHistory />} />
          <Route path="teacher/progress" element={<StudentProgress />} />
          
          {/* Student Routes */}
          <Route path="student/dashboard" element={<StudentDashboard />} />
          <Route path="student/classes" element={<StudentMyClasses />} />
          <Route path="student/classes/:id" element={<StudentClassDetail />} />
          <Route path="student/exams/:examId/take" element={<TakeExam />} />
          <Route path="student/submissions/:submissionId" element={<ExamResults />} />
          <Route path="student/exams" element={<StudentExams />} />
          <Route path="student/recordings" element={<StudentRecordings />} />
          <Route path="student/progress" element={<MyProgress />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
