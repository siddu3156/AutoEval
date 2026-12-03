import { Routes, Route, Navigate } from 'react-router-dom';
import './index.css';

// Public
import LandingPage from './pages/public/LandingPage';

// Auth
import TeacherRegister from './pages/auth/TeacherRegister';

// Admin
import AdminDashboard from './pages/admin/AdminDashboard';
import TeacherManagement from './pages/admin/TeacherManagement';

// Teacher
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import CreateExamination from './pages/teacher/CreateExamination';
import ExaminationList from './pages/teacher/ExaminationList';
import UploadAnswerSheet from './pages/teacher/UploadAnswerSheet';
import OcrReview from './pages/teacher/OcrReview';
import EvaluationHistory from './pages/teacher/EvaluationHistory';
import Reports from './pages/teacher/Reports';
import Profile from './pages/teacher/Profile';

function RequireAuth({ children, role }: { children: JSX.Element; role: 'admin' | 'teacher' }) {
  const userStr = localStorage.getItem('autoeval_user');
  const user = userStr ? JSON.parse(userStr) : null;
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/teacher'} replace />;
  return children;
}

function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/register" element={<TeacherRegister />} />

      {/* Admin routes */}
      <Route path="/admin" element={<RequireAuth role="admin"><AdminDashboard /></RequireAuth>} />
      <Route path="/admin/teachers" element={<RequireAuth role="admin"><TeacherManagement /></RequireAuth>} />

      {/* Teacher routes */}
      <Route path="/teacher" element={<RequireAuth role="teacher"><TeacherDashboard /></RequireAuth>} />
      <Route path="/teacher/examinations/new" element={<RequireAuth role="teacher"><CreateExamination /></RequireAuth>} />
      <Route path="/teacher/examinations" element={<RequireAuth role="teacher"><ExaminationList /></RequireAuth>} />
      <Route path="/teacher/upload" element={<RequireAuth role="teacher"><UploadAnswerSheet /></RequireAuth>} />
      <Route path="/teacher/ocr-review" element={<RequireAuth role="teacher"><OcrReview /></RequireAuth>} />
      <Route path="/teacher/history" element={<RequireAuth role="teacher"><EvaluationHistory /></RequireAuth>} />
      <Route path="/teacher/reports" element={<RequireAuth role="teacher"><Reports /></RequireAuth>} />
      <Route path="/teacher/profile" element={<RequireAuth role="teacher"><Profile /></RequireAuth>} />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
