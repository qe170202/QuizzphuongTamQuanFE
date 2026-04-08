import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Users, 
  ClipboardList, 
  Settings, 
  LogOut, 
  Bell, 
  Search,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';
import { User } from '../types';
import { cn } from '../lib/utils';

interface LayoutProps {
  user: User;
  onLogout: () => void;
  children: React.ReactNode;
  title: string;
}

export default function Layout({ user, onLogout, children, title }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(true);
  const navigate = useNavigate();

  const handleLogout = () => {
    onLogout();
    navigate('/');
  };

  const navItems = user.role === 'admin' ? [
    { icon: LayoutDashboard, label: 'Tổng quan', path: '/admin/dashboard' },
    { icon: Users, label: 'Đơn vị & Nhân sự', path: '/admin/departments' },
    { icon: ClipboardList, label: 'Quản lý kỳ thi', path: '/admin/exams' },
    { icon: Settings, label: 'Cấu hình hệ thống', path: '/admin/settings' },
  ] : [
    { icon: ClipboardList, label: 'Kỳ thi của tôi', path: '/user/assessment' },
    { icon: LayoutDashboard, label: 'Kết quả đánh giá', path: '/user/result' },
    { icon: Settings, label: 'Học tập & Ôn luyện', path: '/user/learning' },
  ];

  return (
    <div className="min-h-screen bg-surface flex overflow-hidden">
      {/* Sidebar */}
      <aside className={cn(
        "bg-surface-container-lowest border-r border-outline-variant/20 transition-all duration-300 flex flex-col z-40",
        isSidebarOpen ? "w-72" : "w-20"
      )}>
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 atrium-gradient rounded-lg flex items-center justify-center shrink-0">
            <span className="text-white font-black text-xl">B</span>
          </div>
          {isSidebarOpen && <span className="font-black text-primary text-lg tracking-tight">Bình dân học vụ</span>}
        </div>

        <nav className="flex-grow px-4 space-y-2 mt-4">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => cn(
                "flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all group",
                isActive 
                  ? "bg-primary text-on-primary shadow-lg shadow-primary/20" 
                  : "text-on-surface-variant hover:bg-surface-container hover:text-primary"
              )}
            >
              <item.icon className={cn("w-6 h-6 shrink-0", isSidebarOpen ? "" : "mx-auto")} />
              {isSidebarOpen && <span className="font-bold">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 mt-auto border-t border-outline-variant/10">
          <button 
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-error hover:bg-error/10 transition-all group"
          >
            <LogOut className={cn("w-6 h-6 shrink-0", isSidebarOpen ? "" : "mx-auto")} />
            {isSidebarOpen && <span className="font-bold">Đăng xuất</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="h-20 bg-surface-container-lowest border-b border-outline-variant/20 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-surface-container rounded-lg transition-colors"
            >
              <Menu className="w-6 h-6 text-on-surface-variant" />
            </button>
            <h1 className="text-2xl font-black text-on-surface tracking-tight">{title}</h1>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-outline" />
              <input 
                type="text" 
                placeholder="Tìm kiếm..."
                className="bg-surface-container-low border-none rounded-full pl-10 pr-4 py-2 w-64 focus:ring-2 focus:ring-primary text-sm"
              />
            </div>
            <button className="relative p-2 hover:bg-surface-container rounded-lg transition-colors">
              <Bell className="w-6 h-6 text-on-surface-variant" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-error rounded-full border-2 border-white"></span>
            </button>
            <div className="flex items-center gap-3 pl-6 border-l border-outline-variant/20">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-bold text-on-surface">{user.name}</div>
                <div className="text-xs text-on-surface-variant font-medium uppercase tracking-wider">{user.role === 'admin' ? 'Quản trị viên' : 'Cán bộ'}</div>
              </div>
              <img 
                src={user.avatar || `https://ui-avatars.com/api/?name=${user.name}&background=003f87&color=fff`} 
                alt="Avatar" 
                className="w-10 h-10 rounded-full border-2 border-primary/10"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-grow overflow-y-auto p-8 bg-surface-container-low custom-scrollbar">
          {children}
        </div>
      </main>
    </div>
  );
}
