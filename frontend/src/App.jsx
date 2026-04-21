/**
 * App.jsx - UPDATED with Exam Interface (Phase 7)
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';  
import ProtectedRoute from './components/auth/ProtectedRoute';

// Auth Pages
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Dashboards
import AdminDashboard from './pages/admin/Dashboard';
import RecruiterDashboard from './pages/recruiter/Dashboard';
import CandidateDashboard from './pages/candidate/Dashboard';

// Test Management
import TestQuestions from './pages/recruiter/TestQuestions';

// Candidate Pages
import TestEnrollment from './pages/candidate/TestEnrollment';
import PreExamChecks from './pages/candidate/PreExamChecks';
import ExamInterface from './pages/candidate/ExamInterface'; 

import CandidateResults from './pages/candidate/CandidateResults';
import MobileCameraPage from './pages/candidate/MobileCameraPage';
import ReportsPage from './pages/recruiter/ReportsPage';
import CandidateReport from './pages/recruiter/CandidateReport';

function App() {
  return (
    <AuthProvider>
      <SocketProvider> 
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected Routes - Admin */}
            <Route
              path="/admin/dashboard"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />

            {/* Protected Routes - Recruiter */}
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

            {/* Protected Routes - Candidate */}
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


            {/* Mobile Camera Page — public, no auth, opened via QR code on phone */}
            <Route path="/mobile-camera" element={<MobileCameraPage />} />

            {/* Default Route */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </SocketProvider> 
    </AuthProvider>
  );
}

export default App;
