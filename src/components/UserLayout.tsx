import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, ClipboardList, Calendar, Bell, LogOut, Menu, ChevronLeft, ChevronRight
} from 'lucide-react';
import type { User } from '../types';

const BASE_NAV_ITEMS = [
  { to: '/user/dashboard', icon: LayoutDashboard, label: 'Trang Chủ' },
  { to: '/user/tasks',     icon: ClipboardList,   label: 'Nhiệm Vụ Của Tôi' },
  { to: '/user/schedule',  icon: Calendar,        label: 'Lịch Tuần' },
];

const MANAGER_NAV_ITEMS = [
  { to: '/user/department-dashboard', icon: LayoutDashboard, label: 'Dashboard Phòng Ban' },
  { to: '/user/department-tasks',     icon: ClipboardList,   label: 'Theo Dõi Nhiệm Vụ' },
];

interface UserLayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
}

export default function UserLayout({ user, onLogout, children }: UserLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => { onLogout(); navigate('/login'); };

  const isManager = ['Trưởng phòng', 'Phó trưởng phòng', 'Văn thư'].includes(user.position || '');
  const navItems = isManager 
    ? [
        ...MANAGER_NAV_ITEMS,
        { to: '/user/schedule',  icon: Calendar,        label: 'Lịch Tuần' }
      ] 
    : BASE_NAV_ITEMS;

  const Sidebar = ({ mobile = false }) => (
    <aside className={`flex flex-col bg-indigo-900 text-white h-full transition-all duration-300 ${mobile ? 'w-64' : collapsed ? 'w-16' : 'w-64'}`}>
      <div className={`flex items-center h-16 px-4 border-b border-indigo-700 shrink-0 ${collapsed && !mobile ? 'justify-center' : 'justify-between'}`}>
        {(!collapsed || mobile) && (
          <div>
            <div className="font-black text-white text-sm leading-tight">CỔNG CÁN BỘ</div>
            <div className="text-xs text-indigo-300">Theo Dõi Nhiệm Vụ</div>
          </div>
        )}
        {!mobile && (
          <button onClick={() => setCollapsed(c => !c)} className="p-1.5 rounded-lg hover:bg-indigo-700">
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto py-4 space-y-1 px-2">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to}
            onClick={() => mobile && setMobileOpen(false)}
            className={({ isActive }) => `
              flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all
              ${isActive ? 'bg-indigo-500 text-white shadow' : 'text-indigo-200 hover:bg-indigo-700 hover:text-white'}
              ${collapsed && !mobile ? 'justify-center' : ''}
            `}
            title={collapsed && !mobile ? label : undefined}
          >
            <Icon className="w-5 h-5 shrink-0" />
            {(!collapsed || mobile) && <span className="text-sm font-medium">{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className={`p-3 border-t border-indigo-700 ${collapsed && !mobile ? 'flex justify-center' : ''}`}>
        {(!collapsed || mobile) && (
          <div className="px-2 py-2 mb-2">
            <div className="text-sm font-semibold text-white truncate">{user.name}</div>
            <div className="text-xs text-indigo-300">{user.position || 'Cán bộ'}</div>
          </div>
        )}
        <button onClick={handleLogout}
          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-indigo-200 hover:bg-red-600 hover:text-white transition-colors ${collapsed && !mobile ? 'justify-center' : ''}`}>
          <LogOut className="w-5 h-5 shrink-0" />
          {(!collapsed || mobile) && <span className="text-sm font-medium">Đăng xuất</span>}
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <div className="hidden md:flex shrink-0"><Sidebar /></div>
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-40 flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileOpen(false)} />
          <div className="relative z-50"><Sidebar mobile /></div>
        </div>
      )}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="md:hidden flex items-center h-16 px-4 bg-white border-b border-gray-200">
          <button onClick={() => setMobileOpen(true)} className="p-2 rounded-lg hover:bg-gray-100"><Menu className="w-6 h-6" /></button>
          <span className="ml-3 font-bold text-gray-800">Theo Dõi Nhiệm Vụ</span>
        </div>
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
