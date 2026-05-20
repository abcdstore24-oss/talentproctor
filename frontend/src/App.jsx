/**
 * App.jsx — TalentProctor
 * Updated with ThemeProvider + Home page + full route map
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider }  from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ThemeProvider }  from './context/ThemeContext';
import ProtectedRoute    from './components/auth/ProtectedRoute';

// Public
import Home     from './pages/Home';
import Login    from './pages/auth/Login';
import Register from './pages/auth/Register';

// Dashboards
import AdminDashboard     from './pages/admin/Dashboard';
import RecruiterDashboard from './pages/recruiter/Dashboard';
import CandidateDashboard from './pages/candidate/Dashboard';
import OrgDashboard       from './pages/org/Dashboard';

// Test Management
import TestQuestions from './pages/recruiter/TestQuestions';

// Candidate Flow
import TestEnrollment   from './pages/candidate/TestEnrollment';
import PreExamChecks    from './pages/candidate/PreExamChecks';
import ExamInterface    from './pages/candidate/ExamInterface';
import CandidateResults from './pages/candidate/CandidateResults';
import MobileCameraPage from './pages/candidate/MobileCameraPage';

// Reports
import ReportsPage    from './pages/recruiter/ReportsPage';
import CandidateReport from './pages/recruiter/CandidateReport';

// Auth misc
import InviteAccept from './pages/auth/InviteAccept';

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
              {/* ── Public ── */}
              <Route path="/"             element={<Home />} />
              <Route path="/login"        element={<Login />} />
              <Route path="/register"     element={<Register />} />
              <Route path="/invite/accept" element={<InviteAccept />} />

              {/* Mobile Camera — public, opened via QR on phone */}
              <Route path="/mobile-camera" element={<MobileCameraPage />} />

              {/* ── Admin ── */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              {/* ── Org Owner ── */}
              <Route
                path="/org/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['org_owner']}>
                    <OrgDashboard />
                  </ProtectedRoute>
                }
              />

              {/* ── Recruiter ── */}
              <Route
                path="/recruiter/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['recruiter']}>
                    <RecruiterDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/tests/:testId/questions"
                element={
                  <ProtectedRoute allowedRoles={['recruiter']}>
                    <TestQuestions />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/reports/:testId"
                element={
                  <ProtectedRoute allowedRoles={['recruiter', 'admin']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/reports/candidate/:assignmentId"
                element={
                  <ProtectedRoute allowedRoles={['recruiter', 'admin']}>
                    <CandidateReport />
                  </ProtectedRoute>
                }
              />

              {/* ── Candidate ── */}
              <Route
                path="/candidate/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <CandidateDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/tests/:testId/enrollment"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <TestEnrollment />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/tests/:testId/pre-exam"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <PreExamChecks />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/tests/:testId/exam"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <ExamInterface />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/results/:assignmentId"
                element={
                  <ProtectedRoute allowedRoles={['candidate']}>
                    <CandidateResults />
                  </ProtectedRoute>
                }
              />

              {/* ── Fallback ── */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;