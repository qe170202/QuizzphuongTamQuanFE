import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, ClipboardList,
  Target, Calendar, BarChart3, LogOut, ChevronLeft, ChevronRight, Menu
} from 'lucide-react';
import AdminHeader from './AdminHeader';
import type { User } from '../types';

const NAV_ITEMS = [
  { to: '/admin/dashboard',   icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/admin/tasks',       icon: ClipboardList,   label: 'Nhiệm Vụ' },
  { to: '/admin/schedules',   icon: Calendar,        label: 'Lịch Công Tác' },
  { to: '/admin/departments', icon: Building2,       label: 'Phòng Ban' },
  { to: '/admin/reports',     icon: BarChart3,       label: 'Báo Cáo' },
];

interface AdminLayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function AdminLayout({ user, onLogout, children }: AdminLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/login');
  };

  const Sidebar = ({ mobile = false }) => (
    <aside className={`
      flex flex-col bg-slate-900 text-white h-full transition-all duration-300
      ${mobile ? 'w-64' : collapsed ? 'w-16' : 'w-64'}
    `}>
      {/* Logo */}
      <div className={`flex items-center h-16 px-4 border-b border-slate-700 shrink-0 ${collapsed && !mobile ? 'justify-center' : 'justify-between'}`}>
        {(!collapsed || mobile) && (
          <div>
            <div className="font-black text-white text-sm leading-tight">PHƯỜNG TAM QUAN</div>
            <div className="text-xs text-slate-400">Theo Dõi Nhiệm Vụ</div>
          </div>
        )}
        {!mobile && (
          <button onClick={() => setCollapsed(c => !c)} className="p-1.5 rounded-lg hover:bg-slate-700 transition-colors">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 space-y-1 px-2">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to}
            onClick={() => mobile && setMobileOpen(false)}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group
              ${isActive ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-300 hover:bg-slate-700 hover:text-white'}
              ${collapsed && !mobile ? 'justify-center' : ''}
            `}
            title={collapsed && !mobile ? label : undefined}
          >
            <Icon className="w-5 h-5 shrink-0" />
            {(!collapsed || mobile) && <span className="text-sm font-medium">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div className={`p-3 border-t border-slate-700 ${collapsed && !mobile ? 'flex justify-center' : ''}`}>
        {(!collapsed || mobile) && (
          <div className="px-2 py-2 mb-2">
            <div className="text-sm font-semibold text-white truncate">{user.name}</div>
            <div className="text-xs text-slate-400">Quản trị viên</div>
          </div>
        )}
        <button onClick={handleLogout}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-slate-300 hover:bg-red-600 hover:text-white transition-colors ${collapsed && !mobile ? 'justify-center' : ''}`}>
          <LogOut className="w-5 h-5 shrink-0" />
          {(!collapsed || mobile) && <span className="text-sm font-medium">Đăng xuất</span>}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Desktop Sidebar */}
      <div className="hidden md:flex shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50"><Sidebar mobile /></div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar (mobile burger + title) */}
        <div className="md:hidden flex items-center h-16 px-4 bg-white border-b border-gray-200">
          <button onClick={() => setMobileOpen(true)} className="p-2 rounded-lg hover:bg-gray-100">
            <Menu className="w-6 h-6" />
          </button>
          <span className="ml-3 font-bold text-gray-800">Theo Dõi Nhiệm Vụ</span>
        </div>

        <main className="flex-1 overflow-y-auto p-4 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
