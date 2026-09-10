import React, { useState } from 'react';
import { User } from '../types';
import { apiEmployeeChangePassword } from '../api';
import { ShieldAlert, KeyRound, Lock, Eye, EyeOff, Loader2, CheckCircle2, ArrowRight, LogOut } from 'lucide-react';
import { motion } from 'motion/react';

interface ForceChangePasswordModalProps {
  user: User;
  initialPassword?: string;
  onSuccess: (updatedUser: User) => void;
  onCancel: () => void;
}

export default function ForceChangePasswordModal({
  user,
  initialPassword = '',
  onSuccess,
  onCancel,
}: ForceChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState(initialPassword || 'Tamquan@123');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!currentPassword.trim()) {
      setError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có tối thiểu 6 ký tự.');
      return;
    }

    if (newPassword === currentPassword) {
      setError('Mật khẩu mới không được trùng với mật khẩu hiện tại.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp với mật khẩu mới.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await apiEmployeeChangePassword(currentPassword, newPassword);
      if (res.ok) {
        setSuccessMsg('Đổi mật khẩu thành công! Đang chuyển hướng...');
        setTimeout(() => {
          const updatedUser: User = {
            ...user,
            mustChangePassword: false,
          };
          onSuccess(updatedUser);
        }, 1200);
      } else {
        setError(res.message || 'Đổi mật khẩu thất bại. Vui lòng kiểm tra lại mật khẩu hiện tại.');
      }
    } catch {
      setError('Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-2xl border border-outline-variant/20 overflow-hidden"
      >
        {/* Header */}
        <div className="atrium-gradient p-6 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 -mr-8 -mt-8 w-36 h-36 rounded-full bg-white opacity-10 blur-xl"></div>
          <div className="flex items-center gap-3.5 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0 border border-white/20 shadow-inner">
              <ShieldAlert className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight">Yêu cầu đổi mật khẩu</h2>
              <p className="text-xs text-white/80 mt-0.5">Bảo mật tài khoản lần đầu đăng nhập</p>
            </div>
          </div>
        </div>

        {/* Notice */}
        <div className="p-6 space-y-5">
          <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-900 leading-relaxed">
            Xin chào <strong className="font-bold text-amber-950">{user.name}</strong>! Tài khoản của bạn đang sử dụng mật khẩu khởi tạo mặc định. Để bảo đảm an toàn dữ liệu, <strong>bắt buộc bạn phải đặt lại mật khẩu mới</strong> trước khi vào hệ thống làm việc.
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Current Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                Mật khẩu hiện tại / Mật khẩu khởi tạo <span className="text-error">*</span>
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <KeyRound className="w-4 h-4 text-outline group-focus-within:text-primary transition-colors" />
                </div>
                <input
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại"
                  className="block w-full pl-10 pr-10 py-3 bg-surface-container border border-outline-variant/20 focus:border-primary focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all outline-none font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-primary transition-colors"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                Mật khẩu mới <span className="text-error">*</span>
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="w-4 h-4 text-outline group-focus-within:text-primary transition-colors" />
                </div>
                <input
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự, khác mật khẩu cũ"
                  className="block w-full pl-10 pr-10 py-3 bg-surface-container border border-outline-variant/20 focus:border-primary focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all outline-none font-medium"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-primary transition-colors"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-on-surface-variant/80">
                Mật khẩu nên kết hợp chữ, số và ký tự đặc biệt để an toàn nhất.
              </p>
            </div>

            {/* Confirm New Password */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                Xác nhận mật khẩu mới <span className="text-error">*</span>
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                  <Lock className="w-4 h-4 text-outline group-focus-within:text-primary transition-colors" />
                </div>
                <input
                  type={showConfirm ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="block w-full pl-10 pr-10 py-3 bg-surface-container border border-outline-variant/20 focus:border-primary focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all outline-none font-medium"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-outline hover:text-primary transition-colors"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Error / Success messages */}
            {error && (
              <div className="p-3 bg-error-container/50 border border-error/20 rounded-xl text-error text-xs font-bold">
                {error}
              </div>
            )}

            {successMsg && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-green-700 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-green-600" />
                {successMsg}
              </div>
            )}

            {/* Action buttons */}
            <div className="flex items-center gap-3 pt-3">
              <button
                type="button"
                onClick={onCancel}
                disabled={isLoading}
                className="px-4 py-3 rounded-xl border border-outline-variant/20 text-on-surface-variant font-bold text-xs hover:bg-surface-container transition-colors flex items-center gap-1.5 disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
                Đăng xuất
              </button>
              <button
                type="submit"
                disabled={isLoading || !currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()}
                className="flex-1 atrium-gradient text-white font-bold py-3 px-5 rounded-xl shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    Xác nhận đổi mật khẩu & Tiếp tục
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
