import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User } from '../types';
import { LayoutDashboard, LogOut, ChevronDown } from 'lucide-react';

interface TopNavBarProps {
  user: User | null;
  onLogout?: () => void;
}

export default function TopNavBar({ user, onLogout }: TopNavBarProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleLogout = () => {
    setIsDropdownOpen(false);
    if (onLogout) {
      onLogout();
    }
    navigate('/');
  };

  const dashboardUrl = user?.role === 'admin' ? '/admin/dashboard' : '/user/assessment';

  return (
    <nav className="fixed top-0 w-full z-50 glass-nav bg-surface/80 backdrop-blur-md border-b border-outline-variant/20">
      <div className="flex justify-between items-center px-8 h-20 w-full max-w-7xl mx-auto">
        <Link to="/" className="text-2xl font-black tracking-tight text-primary font-headline">
          Phường Tam Quan
        </Link>
        <div className="hidden md:flex items-center space-x-8 font-headline font-medium">
          <a className="text-primary border-b-2 border-primary pb-1 cursor-pointer" href="#">Khóa học</a>
          <a className="text-on-surface-variant hover:text-primary transition-colors" href="#">Tài liệu</a>
          <a className="text-on-surface-variant hover:text-primary transition-colors" href="#">Kỳ thi</a>
          <a className="text-on-surface-variant hover:text-primary transition-colors" href="#">Tin tức</a>
          <a className="text-on-surface-variant hover:text-primary transition-colors" href="#">Trợ giúp</a>
        </div>
        <div className="flex items-center gap-4">
          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-3 px-3 py-1.5 rounded-full hover:bg-surface-container transition-colors"
              >
                <img 
                  src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=003f87&color=fff`} 
                  alt={user.name}
                  className="w-8 h-8 rounded-full border border-primary/20"
                />
                <span className="font-bold text-on-surface hidden sm:block">{user.name}</span>
                <ChevronDown className="w-4 h-4 text-on-surface-variant" />
              </button>

              {isDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant/20 py-2 z-50">
                  <div className="px-4 py-2 border-b border-outline-variant/10 mb-2 sm:hidden">
                    <div className="font-bold text-on-surface truncate">{user.name}</div>
                    <div className="text-xs text-on-surface-variant uppercase tracking-wider">{user.role}</div>
                  </div>
                  <Link 
                    to={dashboardUrl} 
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-surface-container transition-colors text-on-surface w-full text-left"
                    onClick={() => setIsDropdownOpen(false)}
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    <span className="font-medium text-sm">Dashboard</span>
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-error/10 text-error transition-colors w-full text-left"
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="font-medium text-sm">Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="bg-primary hover:bg-primary-container text-on-primary px-6 py-2.5 rounded-lg transition-all font-semibold shadow-sm">
              Đăng nhập
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
