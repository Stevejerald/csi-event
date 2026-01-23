import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Home from './pages/Home';
import Registration from './components/Registration';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import AdminDashboard from './components/AdminDashboard';
import AdminProctoring from './components/AdminProctoring';
import AssessmentRules from './components/AssessmentRules';
import MCQTest from './components/MCQTest';

import CodingExam from './pages/CodingExam';
import AdminCoding from './pages/AdminCoding';
import Leaderboard from './pages/Leaderboard';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '40vh' }}>Loading...</div>;
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<Registration />} />
          <Route path="/login" element={<Login />} />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/coding"
            element={
              <ProtectedRoute>
                <AdminCoding />
              </ProtectedRoute>
            }
          />

          <Route
            path="/proctoring"
            element={
              <ProtectedRoute>
                <AdminProctoring />
              </ProtectedRoute>
            }
          />

          <Route
            path="/assessment-rules"
            element={
              <ProtectedRoute>
                <AssessmentRules />
              </ProtectedRoute>
            }
          />

          <Route
            path="/mcq-test"
            element={
              <ProtectedRoute>
                <MCQTest />
              </ProtectedRoute>
            }
          />

          <Route
            path="/coding-test"
            element={
              <ProtectedRoute>
                <CodingExam />
              </ProtectedRoute>
            }
          />

          <Route
            path="/leaderboard"
            element={
              <ProtectedRoute>
                <Leaderboard />
              </ProtectedRoute>
            }
          />

          <Route path="/" element={<Home />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
