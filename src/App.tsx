import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import AdminDepartments from './pages/AdminDepartments';
import AdminTasksPage from './pages/AdminTasksPage';
import AdminDashboard from './components/AdminDashboard';
import AdminReports from './components/AdminReports';
import AdminSchedule from './components/AdminSchedule';
import UserDashboard from './components/UserDashboard';
import EmployeeTasksPage from './pages/EmployeeTasksPage';
import DepartmentDashboard from './pages/DepartmentDashboard';
import DepartmentTasksPage from './pages/DepartmentTasksPage';
import UserSchedule from './components/UserSchedule';
import { User } from './types';
import { clearAuth, getAuthToken, apiGetMe, apiEmployeeGetMe } from './api';
import ForceChangePasswordModal from './components/ForceChangePasswordModal';

// ── Layout wrapper cho Admin ──────────────────────────────────────────────
import AdminLayout from './components/AdminLayout';
import UserLayout from './components/UserLayout';

export default function App() {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const checkToken = async () => {
      const token = getAuthToken();
      if (token && !user) {
        let result: any = await apiGetMe();
        if (!result.ok || !result.data) result = await apiEmployeeGetMe();
        if (result.ok && result.data) {
          setUser(result.data);
          localStorage.setItem('user', JSON.stringify(result.data));
        } else {
          clearAuth();
          setUser(null);
        }
      }
    };
    checkToken();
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
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage onLogin={login} />} />

        {/* ── Admin Routes ───────────────────────────────────────────────── */}
        <Route
          path="/admin/*"
          element={
            user?.role === 'admin' ? (
              <AdminLayout user={user} onLogout={logout}>
                <Routes>
                  <Route path="dashboard"   element={<AdminDashboard />} />
                  <Route path="departments" element={<AdminDepartments user={user} onLogout={logout} />} />
                  <Route path="tasks"       element={<AdminTasksPage />} />
                  <Route path="schedules"   element={<AdminSchedule />} />
                  <Route path="reports"     element={<AdminReports />} />
                  <Route path="*"           element={<Navigate to="dashboard" />} />
                </Routes>
              </AdminLayout>
            ) : <Navigate to="/login" />
          }
        />

        {/* ── Employee Routes ────────────────────────────────────────────── */}
        <Route
          path="/user/*"
          element={
            user?.role === 'employee' ? (
              <UserLayout user={user} onLogout={logout}>
                <Routes>
                  <Route path="dashboard" element={<UserDashboard />} />
                  <Route path="tasks"     element={<EmployeeTasksPage />} />
                  <Route path="schedule"  element={<UserSchedule />} />
                  <Route path="department-dashboard" element={<DepartmentDashboard />} />
                  <Route path="department-tasks"     element={<DepartmentTasksPage />} />
                  <Route path="*"         element={<Navigate to={['Trưởng phòng', 'Phó trưởng phòng', 'Văn thư'].includes(user?.position || '') ? "department-dashboard" : "dashboard"} />} />
                </Routes>
              </UserLayout>
            ) : <Navigate to="/login" />
          }
        />
      </Routes>

      {/* Global barrier for employees required to change password */}
      {user?.role === 'employee' && user?.mustChangePassword && (
        <ForceChangePasswordModal
          user={user}
          onSuccess={(updated) => {
            setUser(updated);
            localStorage.setItem('user', JSON.stringify(updated));
          }}
          onCancel={logout}
        />
      )}
    </Router>
  );
}
