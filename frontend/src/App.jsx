import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, ROLE_HOME, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';

import DashboardLayout from './components/layout/DashboardLayout';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import UnauthorizedPage from './pages/UnauthorizedPage';
import NotFoundPage from './pages/NotFoundPage';

import ProfilePage from './components/shared/ProfilePage';
import AnnouncementsPage from './components/shared/AnnouncementsPage';
import MessagesPage from './components/shared/MessagesPage';
import SettingsPage from './components/shared/SettingsPage';
import AIStudyAssistantPanel from './components/ai/AIStudyAssistantPanel';

// Student Pages
import StudentDashboard from './dashboards/student/StudentDashboard';
import StudentSubjects from './dashboards/student/StudentSubjects';
import StudentAttendance from './dashboards/student/StudentAttendance';
import StudentTimetable from './dashboards/student/StudentTimetable';
import StudentMaterials from './dashboards/student/StudentMaterials';
import StudentAssignments from './dashboards/student/StudentAssignments';
import StudentQuizzes from './dashboards/student/StudentQuizzes';
import StudentInternalMarks from './dashboards/student/StudentInternalMarks';
import StudentResults from './dashboards/student/StudentResults';
import StudentProgress from './dashboards/student/StudentProgress';
import StudentEvents from './dashboards/student/StudentEvents';
import StudentLibrary from './dashboards/student/StudentLibrary';
import StudentFeedback from './dashboards/student/StudentFeedback';
import StudentPlanner from './dashboards/student/StudentPlanner';

// Professor Pages
import ProfessorDashboard from './dashboards/professor/ProfessorDashboard';
import ProfessorClasses from './dashboards/professor/ProfessorClasses';
import ProfessorStudents from './dashboards/professor/ProfessorStudents';
import ProfessorAttendance from './dashboards/professor/ProfessorAttendance';
import ProfessorMaterials from './dashboards/professor/ProfessorMaterials';
import ProfessorAssignments from './dashboards/professor/ProfessorAssignments';
import ProfessorEvaluations from './dashboards/professor/ProfessorEvaluations';
import ProfessorMarks from './dashboards/professor/ProfessorMarks';
import ProfessorQuizzes from './dashboards/professor/ProfessorQuizzes';
import ProfessorTimetable from './dashboards/professor/ProfessorTimetable';
import ProfessorReports from './dashboards/professor/ProfessorReports';

// HOD Pages
import HodDashboard from './dashboards/hod/HodDashboard';
import HodStudents from './dashboards/hod/HodStudents';
import HodProfessors from './dashboards/hod/HodProfessors';
import HodSubjects from './dashboards/hod/HodSubjects';
import HodSections from './dashboards/hod/HodSections';
import HodAttendanceReports from './dashboards/hod/HodAttendanceReports';
import HodPerformance from './dashboards/hod/HodPerformance';
import HodTimetable from './dashboards/hod/HodTimetable';
import HodMonitoring from './dashboards/hod/HodMonitoring';
import HodWorkload from './dashboards/hod/HodWorkload';
import HodApprovals from './dashboards/hod/HodApprovals';
import HodReports from './dashboards/hod/HodReports';

// Super Admin Pages
import AdminDashboard from './dashboards/admin/AdminDashboard';
import AdminUsers from './dashboards/admin/AdminUsers';
import AdminStructure from './dashboards/admin/AdminStructure';
import AdminAuditLogs from './dashboards/admin/AdminAuditLogs';
import AdminSettings from './dashboards/admin/AdminSettings';

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading CampusSphere...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[user.role] || '/login'} replace />;
}

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Verifying session...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/unauthorized" replace />;
  return children;
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <NotificationProvider>
          <BrowserRouter>
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/unauthorized" element={<UnauthorizedPage />} />

              {/* Student Portal */}
              <Route
                path="/student"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="dashboard" element={<StudentDashboard />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="subjects" element={<StudentSubjects />} />
                <Route path="attendance" element={<StudentAttendance />} />
                <Route path="timetable" element={<StudentTimetable />} />
                <Route path="materials" element={<StudentMaterials />} />
                <Route path="assignments" element={<StudentAssignments />} />
                <Route path="quizzes" element={<StudentQuizzes />} />
                <Route path="internal-marks" element={<StudentInternalMarks />} />
                <Route path="results" element={<StudentResults />} />
                <Route path="progress" element={<StudentProgress />} />
                <Route path="announcements" element={<AnnouncementsPage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="events" element={<StudentEvents />} />
                <Route path="library" element={<StudentLibrary />} />
                <Route path="feedback" element={<StudentFeedback />} />
                <Route path="planner" element={<StudentPlanner />} />
                <Route path="ai-assistant" element={<AIStudyAssistantPanel />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* Professor Portal */}
              <Route
                path="/professor"
                element={
                  <ProtectedRoute allowedRoles={['professor']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="dashboard" element={<ProfessorDashboard />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="classes" element={<ProfessorClasses mode="classes" />} />
                <Route path="subjects" element={<ProfessorClasses mode="subjects" />} />
                <Route path="students" element={<ProfessorStudents />} />
                <Route path="attendance" element={<ProfessorAttendance />} />
                <Route path="materials" element={<ProfessorMaterials />} />
                <Route path="assignments" element={<ProfessorAssignments />} />
                <Route path="evaluations" element={<ProfessorEvaluations />} />
                <Route path="marks" element={<ProfessorMarks />} />
                <Route path="quizzes" element={<ProfessorQuizzes />} />
                <Route path="timetable" element={<ProfessorTimetable />} />
                <Route path="announcements" element={<AnnouncementsPage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="reports" element={<ProfessorReports />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* HOD Portal */}
              <Route
                path="/hod"
                element={
                  <ProtectedRoute allowedRoles={['hod']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="dashboard" element={<HodDashboard />} />
                <Route path="overview" element={<HodDashboard overviewMode />} />
                <Route path="students" element={<HodStudents />} />
                <Route path="professors" element={<HodProfessors />} />
                <Route path="subjects" element={<HodSubjects />} />
                <Route path="sections" element={<HodSections />} />
                <Route path="attendance-reports" element={<HodAttendanceReports />} />
                <Route path="performance" element={<HodPerformance />} />
                <Route path="timetables" element={<HodTimetable />} />
                <Route path="exams" element={<HodMonitoring mode="exams" />} />
                <Route path="assignments" element={<HodMonitoring mode="assignments" />} />
                <Route path="workload" element={<HodWorkload />} />
                <Route path="announcements" element={<AnnouncementsPage />} />
                <Route path="approvals" element={<HodApprovals />} />
                <Route path="reports" element={<HodReports />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Super Admin Portal */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['super_admin']}>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="structure" element={<AdminStructure />} />
                <Route path="announcements" element={<AnnouncementsPage />} />
                <Route path="audit-logs" element={<AdminAuditLogs />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </NotificationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
