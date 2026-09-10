import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, Eye, EyeOff, ArrowRight, ShieldCheck, ClipboardList, CalendarCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { User as UserType } from '../types';
import { apiLogin, apiEmployeeLogin, clearAuth } from '../api';
import ForceChangePasswordModal from '../components/ForceChangePasswordModal';

interface LoginPageProps {
  onLogin: (user: UserType) => void;
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [forceChangeUser, setForceChangeUser] = useState<UserType | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      // Thử đăng nhập dưới quyền cán bộ trước
      let result: any = await apiEmployeeLogin(username, password);

      // Nếu thất bại, thử đăng nhập dưới quyền admin
      if (!result.ok) {
        result = await apiLogin(username, password);
      }

      if (result.ok && result.data) {
        if (result.data.mustChangePassword) {
          // Bắt buộc đổi mật khẩu lần đầu
          setForceChangeUser(result.data);
          return;
        }

        onLogin(result.data);
        if (result.data.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          const isManager = ['Trưởng phòng', 'Phó trưởng phòng', 'Văn thư'].includes(result.data.position || '');
          navigate(isManager ? '/user/department-dashboard' : '/user/dashboard');
        }
      } else {
        setError('Tên đăng nhập hoặc mật khẩu không chính xác');
      }
    } catch (err) {
      setError('Đã xảy ra lỗi, vui lòng thử lại sau');
    }
  };

  const handleForceChangeSuccess = (updatedUser: UserType) => {
    setForceChangeUser(null);
    onLogin(updatedUser);
    const isManager = ['Trưởng phòng', 'Phó trưởng phòng', 'Văn thư'].includes(updatedUser.position || '');
    navigate(isManager ? '/user/department-dashboard' : '/user/dashboard');
  };

  const handleForceChangeCancel = () => {
    clearAuth();
    setForceChangeUser(null);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col relative overflow-hidden">
      <div className="absolute inset-0 bg-atrium-pattern pointer-events-none"></div>

      <main className="flex-grow flex items-center justify-center p-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-5xl grid lg:grid-cols-12 bg-surface-container-lowest rounded-3xl shadow-ambient overflow-hidden border border-surface-container-highest"
        >
          {/* Left Side: Visual Rail */}
          <div className="hidden lg:flex lg:col-span-5 atrium-gradient p-12 text-white flex-col justify-between relative overflow-hidden">
            {/* Thêm các vòng tròn trang trí */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white opacity-10 blur-2xl"></div>
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 rounded-full bg-white opacity-10 blur-2xl"></div>

            <div className="relative z-10">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.6, delay: 0.2 }}
                className="mb-8"
              >
                <div className="bg-white/20 p-3 rounded-2xl inline-block mb-6 shadow-sm backdrop-blur-sm">
                  <ClipboardList className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-3xl font-black mb-6 leading-tight">THEO DÕI NHIỆM VỤ<br />PHƯỜNG TAM QUAN</h2>
                <p className="opacity-90 leading-relaxed text-lg mb-8">Hệ thống theo dõi và giám sát tiến độ nhiệm vụ các phòng ban UBND Phường Tam Quan.</p>
              </motion.div>

              <div className="space-y-6">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.4 }}
                  className="flex gap-4 items-start"
                >
                  <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm"><CalendarCheck className="w-5 h-5" /></div>
                  <div>
                    <h3 className="font-bold text-lg">Lịch công tác</h3>
                    <p className="text-sm opacity-80">Theo dõi và cập nhật lịch công tác tự động, chính xác.</p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.6, delay: 0.5 }}
                  className="flex gap-4 items-start"
                >
                  <div className="bg-white/20 p-2 rounded-lg backdrop-blur-sm"><ShieldCheck className="w-5 h-5" /></div>
                  <div>
                    <h3 className="font-bold text-lg">Tiến độ nhiệm vụ</h3>
                    <p className="text-sm opacity-80">Giám sát tiến độ công việc của các phòng ban chặt chẽ, kịp thời.</p>
                  </div>
                </motion.div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.7 }}
              className="relative z-10 pt-12 border-t border-white/20 mt-12"
            >
              <p className="text-xs uppercase tracking-widest opacity-80 font-medium">UBND Phường Tam Quan</p>
            </motion.div>
          </div>

          {/* Right Side: Form */}
          <div className="lg:col-span-7 p-8 md:p-14 flex flex-col justify-center bg-surface-container-lowest">
            <div className="max-w-md mx-auto w-full">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.3 }}
                className="mb-10 text-center lg:text-left"
              >
                <div className="lg:hidden flex justify-center mb-6">
                  <div className="atrium-gradient p-3 rounded-2xl inline-block shadow-sm">
                    <ClipboardList className="w-8 h-8 text-white" />
                  </div>
                </div>
                <h2 className="text-3xl font-black text-primary mb-3">Đăng nhập</h2>
                <p className="text-on-surface-variant font-medium">Vui lòng nhập thông tin của bạn để truy cập hệ thống.</p>
              </motion.div>

              <form onSubmit={handleLogin} className="space-y-6">
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                  className="space-y-2"
                >
                  <label className="block text-sm font-bold text-on-surface-variant">Tên đăng nhập / Mã cán bộ</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors group-focus-within:text-primary">
                      <User className="text-outline w-5 h-5 group-focus-within:text-primary transition-colors" />
                    </div>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="block w-full pl-12 pr-4 py-4 bg-surface-container border-2 border-transparent focus:border-primary/20 focus:bg-surface-container-lowest rounded-xl text-on-surface transition-all outline-none font-medium"
                      placeholder="Vd: admin hoặc CB123456"
                      required
                    />
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.5 }}
                  className="space-y-2"
                >
                  <label className="block text-sm font-bold text-on-surface-variant">Mật khẩu</label>
                  <div className="relative group">
                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                      <Lock className="text-outline w-5 h-5 group-focus-within:text-primary transition-colors" />
                    </div>
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="block w-full pl-12 pr-12 py-4 bg-surface-container border-2 border-transparent focus:border-primary/20 focus:bg-surface-container-lowest rounded-xl text-on-surface transition-all outline-none font-medium"
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-4 flex items-center text-outline hover:text-primary transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </motion.div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="overflow-hidden"
                  >
                    <p className="text-error text-sm font-bold bg-error-container/50 text-error p-3 rounded-lg border border-error/20 mt-2">
                      {error}
                    </p>
                  </motion.div>
                )}

                <motion.button
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.6 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="submit"
                  className="w-full atrium-gradient text-white font-bold py-4 px-6 rounded-xl shadow-lg shadow-primary/25 hover:shadow-xl hover:shadow-primary/30 transition-all flex items-center justify-center gap-2 group mt-2"
                >
                  Đăng nhập
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </motion.button>
              </form>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5, delay: 0.8 }}
                className="mt-8 pt-8 border-t border-surface-container-high flex justify-center text-sm font-semibold text-outline"
              >
                <p>Hệ thống nội bộ © {new Date().getFullYear()}</p>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </main>

      {forceChangeUser && (
        <ForceChangePasswordModal
          user={forceChangeUser}
          initialPassword={password}
          onSuccess={handleForceChangeSuccess}
          onCancel={handleForceChangeCancel}
        />
      )}
    </div>
  );
}
