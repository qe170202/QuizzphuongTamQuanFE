import React, { useState, useRef, useEffect } from 'react';
import { Menu, Search, Bell, LogOut, ChevronDown } from 'lucide-react';
import { User } from '../types';

interface AdminHeaderProps {
  user: User;
  title: string;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  onLogout?: () => void;
}

export default function AdminHeader({ user, title, isSidebarOpen, setIsSidebarOpen, onLogout }: AdminHeaderProps) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
  };

  return (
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
        
        <div className="relative border-l border-outline-variant/20 pl-6" ref={dropdownRef}>
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className="flex items-center gap-3 px-2 py-1.5 rounded-xl hover:bg-surface-container transition-colors"
          >
            <div className="text-right hidden sm:block">
              <div className="text-sm font-bold text-on-surface text-right">{user.name}</div>
              <div className="text-xs text-on-surface-variant font-medium uppercase tracking-wider text-right">Quản trị viên</div>
            </div>
            <img 
              src={user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=003f87&color=fff`} 
              alt="Avatar" 
              className="w-10 h-10 rounded-full border-2 border-primary/10"
              referrerPolicy="no-referrer"
            />
            <ChevronDown className="w-4 h-4 text-on-surface-variant hidden sm:block" />
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-surface-container-lowest rounded-xl shadow-lg border border-outline-variant/20 py-2 z-50">
              <div className="px-4 py-2 border-b border-outline-variant/10 mb-2 sm:hidden">
                <div className="font-bold text-on-surface truncate">{user.name}</div>
                <div className="text-xs text-on-surface-variant uppercase tracking-wider">Quản trị viên</div>
              </div>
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
      </div>
    </header>
  );
}
