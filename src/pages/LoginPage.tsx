import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Eye, EyeOff, ArrowRight, Key, Badge } from 'lucide-react';
import { User as UserType } from '../types';
import { apiLogin } from '../api';

interface LoginPageProps {
  onLogin: (user: UserType) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    try {
      const result = await apiLogin(username, password);
      
      if (result.ok && result.data) {
        onLogin(result.data);
        if (result.data.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/user/assessment');
        }
      } else {
        setError(result.message || 'Tên đăng nhập hoặc mật khẩu không chính xác');
      }
    } catch (err) {
      setError('Đã xảy ra lỗi, vui lòng thử lại sau');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 bg-atrium-pattern pointer-events-none"></div>
      
      <main className="flex-grow flex items-center justify-center p-6 relative z-10">
        <div className="w-full max-w-4xl grid lg:grid-cols-12 bg-surface-container-lowest rounded-2xl shadow-ambient overflow-hidden">
          
          {/* Left Side: Visual Rail */}
          <div className="hidden lg:flex lg:col-span-5 atrium-gradient p-12 text-white flex-col justify-between relative overflow-hidden">
            <div className="relative z-10">
              <h1 className="text-4xl font-black mb-6 leading-tight">Nâng cao năng lực số công vụ.</h1>
              <p className="opacity-90 leading-relaxed text-lg mb-8">Chào mừng bạn đến với hệ thống đánh giá kỹ năng số định kỳ dành cho cán bộ, công chức.</p>
              <div className="space-y-6">
                <div className="flex gap-4 items-start">
                  <div className="bg-white/20 p-2 rounded-lg"><Lock className="w-5 h-5" /></div>
                  <div>
                    <h3 className="font-bold text-lg">Bảo Mật Tuyệt Đối</h3>
                    <p className="text-sm opacity-80">Thông tin đăng nhập và kết quả được mã hóa theo tiêu chuẩn an ninh mạng.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="relative z-10 pt-12 border-t border-white/10 mt-12">
              <p className="text-xs uppercase tracking-widest opacity-60">Hỗ trợ kỹ thuật: 1900 1234</p>
            </div>
          </div>

          {/* Right Side: Form */}
          <div className="lg:col-span-7 p-8 md:p-12 flex flex-col justify-center">
            <div className="max-w-md mx-auto w-full">
              <div className="mb-8">
                <div className="flex gap-4 mb-6">
                  <button 
                    onClick={() => setIsAdmin(true)}
                    className={`pb-2 font-bold text-sm uppercase tracking-wider transition-all ${isAdmin ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant'}`}
                  >
                    Quản trị viên
                  </button>
                  <button 
                    onClick={() => setIsAdmin(false)}
                    className={`pb-2 font-bold text-sm uppercase tracking-wider transition-all ${!isAdmin ? 'text-primary border-b-2 border-primary' : 'text-on-surface-variant'}`}
                  >
                    Cán bộ
                  </button>
                </div>
                <h2 className="text-3xl font-bold text-primary mb-2">Đăng nhập</h2>
                <p className="text-on-surface-variant">Vui lòng nhập thông tin của bạn để tiếp tục.</p>
              </div>

              <form onSubmit={handleLogin} className="space-y-6">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-on-surface-variant">{isAdmin ? 'Tên đăng nhập' : 'Mã cán bộ'}</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      {isAdmin ? <User className="text-outline w-5 h-5" /> : <Badge className="text-outline w-5 h-5" />}
                    </div>
                    <input 
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="block w-full pl-12 pr-4 py-4 bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg text-on-surface"
                      placeholder={isAdmin ? "admin_id" : "Vd: CB123456"}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-on-surface-variant">Mật khẩu</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock className="text-outline w-5 h-5" />
                    </div>
                    <input 
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full pl-12 pr-12 py-4 bg-surface-container-low border-none focus:ring-2 focus:ring-primary rounded-lg text-on-surface"
                      placeholder="••••••••"
                      required
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-outline hover:text-primary"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {error && <p className="text-error text-sm font-medium">{error}</p>}

                <button 
                  type="submit"
                  className="w-full atrium-gradient text-white font-bold py-4 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 group"
                >
                  Đăng nhập
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </form>

              <div className="mt-8 pt-8 border-t border-surface-container flex justify-between text-sm font-medium text-secondary">
                <a href="#" className="hover:text-primary">Quên mật khẩu?</a>
                <a href="#" className="hover:text-primary">Hỗ trợ</a>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
