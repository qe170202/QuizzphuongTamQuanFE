import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import AdminDashboard from './pages/AdminDashboard';
import AdminDepartments from './pages/AdminDepartments';
import AdminExams from './pages/AdminExams';
import UserAssessment from './pages/UserAssessment';
import UserResult from './pages/UserResult';
import UserLearning from './pages/UserLearning';
import { User } from './types';
import { clearAuth, getAuthToken, apiGetMe } from './api';

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  // Xác thực token khi app load
  useEffect(() => {
    const token = getAuthToken();
    if (token && !user) {
      apiGetMe().then(result => {
        if (result.ok && result.data) {
          setUser(result.data);
          localStorage.setItem('user', JSON.stringify(result.data));
        } else {
          // Token hết hạn hoặc không hợp lệ
          clearAuth();
          setUser(null);
        }
      });
    }
  }, []);

  const login = (userData: User) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    clearAuth();
  };

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage onLogin={login} />} />
        
        {/* Admin Routes */}
        <Route 
          path="/admin/*" 
          element={
            user?.role === 'admin' ? (
              <Routes>
                <Route path="dashboard" element={<AdminDashboard user={user} onLogout={logout} />} />
                <Route path="departments" element={<AdminDepartments user={user} onLogout={logout} />} />
                <Route path="exams" element={<AdminExams user={user} onLogout={logout} />} />
                <Route path="*" element={<Navigate to="dashboard" />} />
              </Routes>
            ) : <Navigate to="/login" />
          } 
        />

        {/* User Routes */}
        <Route 
          path="/user/*" 
          element={
            user?.role === 'employee' ? (
              <Routes>
                <Route path="assessment" element={<UserAssessment user={user} onLogout={logout} />} />
                <Route path="result" element={<UserResult user={user} onLogout={logout} />} />
                <Route path="learning" element={<UserLearning user={user} onLogout={logout} />} />
                <Route path="*" element={<Navigate to="assessment" />} />
              </Routes>
            ) : <Navigate to="/login" />
          } 
        />
      </Routes>
    </Router>
  );
}
