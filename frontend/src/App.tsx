import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import LoginPage from './pages/auth/LoginPage';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/layout/ProtectedRoute';
import { ToastContainer } from './components/ui/ToastContainer';
import { ConfirmModal } from './components/ui/ConfirmModal';

// Admin Pages (Lazy Loaded)
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const ManageUsers = lazy(() => import('./pages/admin/ManageUsers'));
const ManageClasses = lazy(() => import('./pages/admin/ManageClasses'));
const SystemStats = lazy(() => import('./pages/admin/SystemStats'));

// Teacher Pages (Lazy Loaded)
const TeacherDashboard = lazy(() => import('./pages/teacher/TeacherDashboard'));
const TeacherMyClasses = lazy(() => import('./pages/teacher/MyClasses'));
const TeacherClassDetail = lazy(() => import('./pages/teacher/ClassDetail'));
const LessonManager = lazy(() => import('./pages/teacher/LessonManager'));
const ExamCreator = lazy(() => import('./pages/teacher/ExamCreator'));
const ExamGrading = lazy(() => import('./pages/teacher/ExamGrading'));
const TeacherRecordings = lazy(() => import('./pages/teacher/Recordings'));
const TeacherMeetHistory = lazy(() => import('./pages/teacher/MeetHistory'));
const StudentProgress = lazy(() => import('./pages/teacher/StudentProgress'));
const TeacherExams = lazy(() => import('./pages/teacher/TeacherExams'));

// Student Pages (Lazy Loaded)
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const StudentMyClasses = lazy(() => import('./pages/student/MyClasses'));
const StudentClassDetail = lazy(() => import('./pages/student/ClassDetail'));
const TakeExam = lazy(() => import('./pages/student/TakeExam'));
const ExamResults = lazy(() => import('./pages/student/ExamResults'));
const StudentRecordings = lazy(() => import('./pages/student/Recordings'));
const MyProgress = lazy(() => import('./pages/student/MyProgress'));
const StudentExams = lazy(() => import('./pages/student/StudentExams'));

// Classroom, Meet & Profile Pages (Lazy Loaded)
const OnlineClassroom = lazy(() => import('./pages/classroom/OnlineClassroom'));
const MeetHub = lazy(() => import('./pages/meet/MeetHub'));
const ProfilePage = lazy(() => import('./pages/profile/ProfilePage'));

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

const PageLoadingFallback = () => (
  <div className="min-h-[50vh] flex flex-col items-center justify-center p-8">
    <div className="w-9 h-9 border-3 border-[#D8C6FF] border-t-[#8B5CF6] rounded-full animate-spin"></div>
    <p className="mt-3 text-xs text-[#7544E6] font-medium tracking-wide">Đang tải trang...</p>
  </div>
);

const App: React.FC = () => {
  const { loadUser, isLoading } = useAuthStore();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white to-[#F4EFFF]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#8B5CF6]"></div>
      </div>
    );
  }

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Suspense fallback={<PageLoadingFallback />}>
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
      </Suspense>
      <ToastContainer />
      <ConfirmModal />
    </BrowserRouter>
  );
};

export default App;
