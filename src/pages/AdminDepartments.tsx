import React, { useState, useEffect } from 'react';
import { User, Department, Employee } from '../types';
import { 
  Plus, Search, Building2, Edit2, Lock, Unlock, X, Loader2, 
  CheckCircle2, AlertCircle, Users, Activity, ChevronRight, ChevronDown,
  Trash2, Eye, Phone, Mail, RotateCcw, KeyRound
} from 'lucide-react';
import { cn } from '../lib/utils';
import { 
  apiGetDepartments, apiCreateDepartment, apiUpdateDepartment, apiToggleDepartmentStatus, apiDeleteDepartment,
  apiGetEmployees, apiCreateEmployee, apiUpdateEmployee, apiToggleEmployeeStatus, apiDeleteEmployee,
  apiResetEmployeePassword
} from '../api';

// ============================================================
// Toast Component
// ============================================================
function Toast({ message, type, onClose }: { message: string; type: 'success' | 'error'; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 4000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className={cn(
      "fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl text-sm font-bold animate-in slide-in-from-bottom-4 fade-in duration-300",
      type === 'success' ? 'bg-green-600 text-white' : 'bg-error text-white'
    )}>
      {type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
      {message}
      <button onClick={onClose} className="ml-2 opacity-70 hover:opacity-100"><X className="w-4 h-4" /></button>
    </div>
  );
}

// ============================================================
// Department Modal
// ============================================================
function DepartmentModal({ isOpen, onClose, onSubmit, editData, isLoading }: {
  isOpen: boolean; onClose: () => void;
  onSubmit: (data: { departmentCode: string; departmentName: string }) => void;
  editData?: Department | null; isLoading: boolean;
}) {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  useEffect(() => {
    if (editData) { setCode(editData.departmentCode); setName(editData.departmentName); }
    else { setCode(''); setName(''); }
  }, [editData, isOpen]);
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-outline-variant/15">
          <div>
            <h3 className="text-xl font-black text-on-surface">{editData ? 'Chỉnh sửa phòng ban' : 'Thêm phòng ban mới'}</h3>
            <p className="text-sm text-on-surface-variant mt-1">{editData ? 'Cập nhật thông tin' : 'Nhập thông tin phòng ban'}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface-container rounded-xl transition-colors"><X className="w-5 h-5 text-on-surface-variant" /></button>
        </div>
        <form onSubmit={e => { e.preventDefault(); onSubmit({ departmentCode: code, departmentName: name }); }} className="p-6 space-y-5">
          <div className="space-y-2">
            <label className="block text-sm font-bold text-on-surface-variant">Mã phòng ban <span className="text-error">*</span></label>
            <input type="text" value={code} onChange={e => setCode(e.target.value)} className="block w-full px-4 py-3 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all" placeholder="Vd: PB-001" required maxLength={50} />
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-bold text-on-surface-variant">Tên phòng ban <span className="text-error">*</span></label>
            <input type="text" value={name} onChange={e => setName(e.target.value)} className="block w-full px-4 py-3 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all" placeholder="Vd: Phòng CNTT" required maxLength={200} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-6 py-3 rounded-xl border border-outline-variant/20 text-on-surface-variant font-bold text-sm hover:bg-surface-container transition-colors">Hủy</button>
            <button type="submit" disabled={isLoading || !code.trim() || !name.trim()} className="flex-1 px-6 py-3 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2">
              {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang xử lý...</> : (editData ? 'Cập nhật' : 'Tạo mới')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// Employee Modal
// ============================================================
function EmployeeModal({ isOpen, onClose, onSubmit, onResetPassword, editData, departments, isLoading }: {
  isOpen: boolean; onClose: () => void;
  onSubmit: (data: {
    employeeCode: string;
    fullName: string;
    departmentId: number;
    position?: string;
    email?: string;
    phoneNumber?: string;
    username?: string;
    initialPassword?: string;
    isActive?: boolean;
  }) => void;
  onResetPassword?: (employeeId: number) => Promise<void>;
  editData?: Employee | null; departments: Department[]; isLoading: boolean;
}) {
  const [employeeCode, setEmployeeCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [departmentId, setDepartmentId] = useState<number>(0);
  const [position, setPosition] = useState<string>('Chuyên viên');
  const [customPosition, setCustomPosition] = useState<string>('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isResetting, setIsResetting] = useState<boolean>(false);

  const POSITIONS = [
    'Chủ tịch UBND Phường',
    'Phó Chủ tịch UBND Phường',
    'Trưởng phòng',
    'Phó trưởng phòng',
    'Công chức Địa chính',
    'Công chức Tư pháp - Hộ tịch',
    'Công chức Văn hóa - Xã hội',
    'Chỉ huy trưởng Ban CHQS',
    'Trưởng Công an phường',
    'Văn thư',
    'Kế toán',
    'Chuyên viên',
    'Khác'
  ];

  useEffect(() => {
    setIsResetting(false);
    if (editData) {
      setEmployeeCode(editData.employeeCode || '');
      setFullName(editData.fullName || '');
      setDepartmentId(editData.departmentId || departments[0]?.id || 0);

      const pos = editData.position || 'Chuyên viên';
      if (POSITIONS.includes(pos)) {
        setPosition(pos);
        setCustomPosition('');
      } else {
        setPosition('Khác');
        setCustomPosition(pos);
      }

      setEmail(editData.email || '');
      setPhoneNumber(editData.phoneNumber || '');
      setUsername(editData.username || '');
      setPassword('');
      setIsActive(editData.isActive !== false);
    } else {
      setEmployeeCode('');
      setFullName('');
      setDepartmentId(departments[0]?.id || 0);
      setPosition('Chuyên viên');
      setCustomPosition('');
      setEmail('');
      setPhoneNumber('');
      setUsername('');
      setPassword('');
      setIsActive(true);
    }
  }, [editData, isOpen, departments]);

  if (!isOpen) return null;

  const actualPosition = position === 'Khác' ? customPosition.trim() : position;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-surface-container-lowest rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden my-8" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-outline-variant/15 bg-surface-container-low/30">
          <div>
            <h3 className="text-xl font-black text-on-surface">{editData ? 'Chỉnh sửa thông tin cán bộ' : 'Thêm cán bộ mới'}</h3>
            <p className="text-sm text-on-surface-variant mt-1">
              {editData ? `Cập nhật toàn bộ thông tin của cán bộ ${editData.fullName}` : 'Nhập thông tin khởi tạo tài khoản cán bộ mới'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-surface-container rounded-xl transition-colors"><X className="w-5 h-5 text-on-surface-variant" /></button>
        </div>

        <form onSubmit={e => {
          e.preventDefault();
          onSubmit({
            employeeCode,
            fullName,
            departmentId,
            position: actualPosition || undefined,
            email: email || undefined,
            phoneNumber: phoneNumber || undefined,
            username: username.trim() || undefined,
            initialPassword: editData ? (password.trim() || undefined) : 'Tamquan@123',
            isActive
          });
        }} className="p-6 space-y-4">
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Mã cán bộ <span className="text-error">*</span></label>
              <input
                type="text"
                value={employeeCode}
                onChange={e => setEmployeeCode(e.target.value)}
                className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all font-mono"
                placeholder="VD: CB001"
                required
                maxLength={50}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Họ và tên <span className="text-error">*</span></label>
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all"
                placeholder="VD: Nguyễn Văn An"
                required
                maxLength={200}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">
                Tên đăng nhập <span className="text-error">*</span>
              </label>
              <input
                type="text"
                value={username}
                onChange={e => setUsername(e.target.value)}
                className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all font-mono"
                placeholder="VD: nguyenvanan"
                required
                maxLength={100}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider flex items-center justify-between">
                <span>{editData ? 'Mật khẩu mới (Tùy chọn)' : 'Mật khẩu khởi tạo'}</span>
                {!editData && (
                  <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded">Mặc định</span>
                )}
              </label>
              {editData ? (
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all"
                  placeholder="Để trống nếu không đổi"
                  minLength={6}
                />
              ) : (
                <div className="relative">
                  <input
                    type="text"
                    value="Tamquan@123"
                    readOnly
                    className="block w-full px-3.5 py-2.5 bg-surface-container/70 border border-outline-variant/30 rounded-xl text-primary font-mono font-bold text-sm cursor-not-allowed select-all"
                  />
                </div>
              )}
              <p className="text-[11px] text-on-surface-variant/80">
                {editData 
                  ? 'Để trống nếu muốn giữ nguyên mật khẩu cũ.' 
                  : 'Mật khẩu mặc định là Tamquan@123 (bắt buộc đổi khi đăng nhập lần đầu).'}
              </p>
            </div>
          </div>

          {/* Reset password button for edit mode */}
          {editData && onResetPassword && (
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/25 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-amber-600" />
                  Khôi phục mật khẩu mặc định
                </div>
                <div className="text-[11px] text-amber-800/80">
                  Đặt lại mật khẩu về <span className="font-mono font-bold bg-amber-200/60 px-1.5 py-0.5 rounded text-amber-950">Tamquan@123</span> (bắt buộc đổi khi đăng nhập lại).
                </div>
              </div>
              <button
                type="button"
                disabled={isResetting || isLoading}
                onClick={async () => {
                  setIsResetting(true);
                  try {
                    await onResetPassword(editData.id);
                  } finally {
                    setIsResetting(false);
                  }
                }}
                className="shrink-0 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white text-xs font-bold rounded-xl transition-all flex items-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isResetting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                Reset mật khẩu
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Phòng ban <span className="text-error">*</span></label>
              <select
                value={departmentId}
                onChange={e => setDepartmentId(Number(e.target.value))}
                className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all"
                required
              >
                <option value={0} disabled>-- Chọn phòng ban --</option>
                {departments.filter(d => d.isActive !== false).map(d => (
                  <option key={d.id} value={d.id}>{d.departmentName}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Chức vụ <span className="text-error">*</span></label>
              <select
                value={position}
                onChange={e => setPosition(e.target.value)}
                className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all"
                required
              >
                {POSITIONS.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>

          {position === 'Khác' && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Nhập tên chức vụ cụ thể <span className="text-error">*</span></label>
              <input
                type="text"
                value={customPosition}
                onChange={e => setCustomPosition(e.target.value)}
                className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all"
                placeholder="Nhập chức vụ..."
                required
                maxLength={100}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all"
                placeholder="email@phuongtamquan.gov.vn"
                maxLength={200}
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Số điện thoại</label>
              <input
                type="text"
                value={phoneNumber}
                onChange={e => setPhoneNumber(e.target.value)}
                className="block w-full px-3.5 py-2.5 bg-surface-container-low border border-outline-variant/20 focus:border-primary focus:ring-2 focus:ring-primary/20 rounded-xl text-on-surface text-sm transition-all"
                placeholder="0912345678"
                maxLength={50}
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-bold text-on-surface-variant uppercase tracking-wider">Trạng thái tài khoản</label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-on-surface cursor-pointer p-2.5 rounded-xl border border-outline-variant/20 bg-surface-container-low/40 flex-1 hover:bg-surface-container transition-all">
                <input
                  type="radio"
                  name="empStatus"
                  checked={isActive}
                  onChange={() => setIsActive(true)}
                  className="text-primary focus:ring-primary"
                />
                <span className="font-bold text-green-700">Đang hoạt động</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-on-surface cursor-pointer p-2.5 rounded-xl border border-outline-variant/20 bg-surface-container-low/40 flex-1 hover:bg-surface-container transition-all">
                <input
                  type="radio"
                  name="empStatus"
                  checked={!isActive}
                  onChange={() => setIsActive(false)}
                  className="text-error focus:ring-error"
                />
                <span className="font-bold text-red-600">Đã khóa tài khoản</span>
              </label>
            </div>
          </div>

          <div className="flex gap-3 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 rounded-xl border border-outline-variant/20 text-on-surface-variant font-bold text-sm hover:bg-surface-container transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isLoading || isResetting || !employeeCode.trim() || !fullName.trim() || !username.trim() || !departmentId || (position === 'Khác' && !customPosition.trim())}
              className="flex-1 px-6 py-3 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary/90 shadow-lg shadow-primary/20 disabled:opacity-50 flex items-center justify-center gap-2 transition-all"
            >
              {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang xử lý...</> : (editData ? 'Lưu thay đổi' : 'Tạo mới')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ============================================================
// Main Component  
// ============================================================
// Confirm Delete Modal
// ============================================================
function ConfirmDeleteModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  isLoading,
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  isLoading: boolean;
}) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-surface-container-lowest rounded-2xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/10 space-y-4">
        <div className="flex items-center gap-3 text-red-600">
          <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5 text-red-600" />
          </div>
          <div>
            <h3 className="text-lg font-black text-on-surface">{title}</h3>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5">Thao tác này không thể hoàn tác</p>
          </div>
        </div>
        <p className="text-sm text-on-surface-variant leading-relaxed">{message}</p>
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={onClose}
            className="px-4 py-2 text-xs font-bold text-on-surface-variant hover:bg-surface-container rounded-lg transition-colors disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onConfirm}
            className="px-4 py-2 text-xs font-black text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            Xác nhận xóa
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
export default function AdminDepartments(_props?: { user?: User; onLogout?: () => void }) {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [expandedDepts, setExpandedDepts] = useState<Set<number>>(new Set());
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Pagination
  const ITEMS_PER_PAGE = 3;
  const [deptPage, setDeptPage] = useState(1);
  const [empPage, setEmpPage] = useState(1);

  // Modals
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [isEmpModalOpen, setIsEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'department' | 'employee'; id: number; name: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [deptData, empData] = await Promise.all([
        apiGetDepartments(),
        apiGetEmployees()
      ]);
      setDepartments(Array.isArray(deptData) ? deptData : []);
      setEmployees(Array.isArray(empData) ? empData : []);
    } catch (err) {
      console.error(err);
      setToast({ message: 'Không thể tải dữ liệu', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  // Department CRUD handlers
  const handleDeptSubmit = async (data: { departmentCode: string; departmentName: string }) => {
    setIsSubmitting(true);
    try {
      const result = editingDept
        ? await apiUpdateDepartment(editingDept.id, data)
        : await apiCreateDepartment(data);
      if (result.ok) {
        setToast({ message: editingDept ? 'Đã cập nhật phòng ban!' : 'Đã tạo phòng ban mới!', type: 'success' });
        setIsDeptModalOpen(false);
        setEditingDept(null);
        fetchData();
      } else {
        setToast({ message: result.message || 'Lỗi xảy ra', type: 'error' });
      }
    } catch { setToast({ message: 'Đã xảy ra lỗi', type: 'error' }); }
    finally { setIsSubmitting(false); }
  };

  const handleToggleDeptStatus = async (dept: Department) => {
    const newStatus = !dept.isActive;
    const result = await apiToggleDepartmentStatus(dept.id, newStatus);
    if (result.ok) {
      setToast({ message: newStatus ? `Kích hoạt "${dept.departmentName}"` : `Vô hiệu "${dept.departmentName}"`, type: 'success' });
      fetchData();
    } else {
      setToast({ message: result.message || 'Lỗi', type: 'error' });
    }
  };

  // Employee CRUD handlers
  const handleEmpSubmit = async (data: {
    employeeCode: string;
    fullName: string;
    departmentId: number;
    position?: string;
    email?: string;
    phoneNumber?: string;
    username?: string;
    initialPassword?: string;
    isActive?: boolean;
  }) => {
    setIsSubmitting(true);
    try {
      let result;
      if (editingEmp) {
        result = await apiUpdateEmployee(editingEmp.id, {
          employeeCode: data.employeeCode,
          username: data.username,
          newPassword: data.initialPassword || undefined,
          fullName: data.fullName,
          departmentId: data.departmentId,
          position: data.position,
          email: data.email,
          phoneNumber: data.phoneNumber,
          isActive: data.isActive
        });
      } else {
        result = await apiCreateEmployee({
          ...data,
          username: data.username || '',
          initialPassword: data.initialPassword
        });
      }
      
      if (result.ok) {
        setToast({ message: editingEmp ? 'Đã cập nhật thông tin cán bộ thành công!' : 'Đã tạo cán bộ mới thành công!', type: 'success' });
        setIsEmpModalOpen(false);
        setEditingEmp(null);
        fetchData();
      } else {
        setToast({ message: result.message || 'Lỗi cập nhật cán bộ', type: 'error' });
      }
    } catch { setToast({ message: 'Đã xảy ra lỗi kết nối', type: 'error' }); }
    finally { setIsSubmitting(false); }
  };

  const handleToggleEmpStatus = async (emp: Employee) => {
    const newStatus = !emp.isActive;
    const result = await apiToggleEmployeeStatus(emp.id, newStatus);
    if (result.ok) {
      setToast({ message: newStatus ? `Kích hoạt "${emp.fullName}"` : `Vô hiệu "${emp.fullName}"`, type: 'success' });
      fetchData();
    } else {
      setToast({ message: result.message || 'Lỗi', type: 'error' });
    }
  };

  const handleResetEmpPassword = async (empId: number) => {
    const targetEmp = employees.find(e => e.id === empId);
    const empName = targetEmp?.fullName || 'cán bộ';
    if (!window.confirm(`Bạn có chắc chắn muốn đặt lại mật khẩu của cán bộ "${empName}" về mặc định (Tamquan@123)?\n\nSau khi đặt lại, cán bộ sẽ bắt buộc phải đổi mật khẩu mới ở lần đăng nhập tiếp theo.`)) {
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await apiResetEmployeePassword(empId);
      if (res.ok) {
        setToast({ message: `Đã đặt lại mật khẩu cho cán bộ "${empName}" về mặc định (Tamquan@123) thành công!`, type: 'success' });
        setIsEmpModalOpen(false);
        setEditingEmp(null);
      } else {
        setToast({ message: res.message || 'Không thể đặt lại mật khẩu', type: 'error' });
      }
    } catch {
      setToast({ message: 'Đã xảy ra lỗi kết nối khi đặt lại mật khẩu', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete handler
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsSubmitting(true);
    try {
      if (deleteTarget.type === 'department') {
        const result = await apiDeleteDepartment(deleteTarget.id);
        if (result.ok) {
          setToast({ message: `Đã xóa phòng ban "${deleteTarget.name}"!`, type: 'success' });
          if (selectedDeptId === deleteTarget.id) {
            setSelectedDeptId(null);
          }
          setDeleteTarget(null);
          fetchData();
        } else {
          setToast({ message: result.message || 'Không thể xóa phòng ban', type: 'error' });
        }
      } else {
        const result = await apiDeleteEmployee(deleteTarget.id);
        if (result.ok) {
          setToast({ message: `Đã xóa cán bộ "${deleteTarget.name}" ra khỏi hệ thống!`, type: 'success' });
          setDeleteTarget(null);
          fetchData();
        } else {
          setToast({ message: result.message || 'Không thể xóa cán bộ', type: 'error' });
        }
      }
    } catch {
      setToast({ message: 'Đã xảy ra lỗi khi xóa', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Computed
  const getDeptName = (deptId: number) => departments.find(d => d.id === deptId)?.departmentName || '—';
  const getEmpCountByDept = (deptId: number) => employees.filter(e => e.departmentId === deptId).length;
  const activeDeptCount = departments.filter(d => d.isActive !== false).length;
  const activeEmpCount = employees.filter(e => e.isActive !== false).length;
  const activeRate = employees.length > 0 ? ((activeEmpCount / employees.length) * 100).toFixed(1) : '0.0';

  // Filter employees
  const filteredEmployees = employees.filter(emp => {
    if (selectedDeptId && emp.departmentId !== selectedDeptId) return false;
    if (statusFilter === 'active' && emp.isActive === false) return false;
    if (statusFilter === 'inactive' && emp.isActive !== false) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return emp.fullName?.toLowerCase().includes(q) || emp.employeeCode?.toLowerCase().includes(q);
    }
    return true;
  });

  // Filter departments by search
  const filteredDepartments = departments.filter(dept => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return dept.departmentName?.toLowerCase().includes(q) || dept.departmentCode?.toLowerCase().includes(q);
  });

  // Pagination computed
  const deptTotalPages = Math.max(1, Math.ceil(filteredDepartments.length / ITEMS_PER_PAGE));
  const empTotalPages = Math.max(1, Math.ceil(filteredEmployees.length / ITEMS_PER_PAGE));
  const paginatedDepartments = filteredDepartments.slice((deptPage - 1) * ITEMS_PER_PAGE, deptPage * ITEMS_PER_PAGE);
  const paginatedEmployees = filteredEmployees.slice((empPage - 1) * ITEMS_PER_PAGE, empPage * ITEMS_PER_PAGE);

  // Reset page when filters change
  useEffect(() => { setDeptPage(1); }, [searchTerm]);
  useEffect(() => { setEmpPage(1); }, [selectedDeptId, statusFilter, searchTerm]);

  const toggleExpand = (id: number) => {
    setExpandedDepts(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <>
      <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Building2 className="w-7 h-7 text-blue-600" /> Quản lý Tổ chức & Nhân sự
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Quản lý cơ cấu phòng ban và danh sách cán bộ, công chức UBND Phường</p>
        </div>
      </div>
        {/* ====== Stats Row ====== */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="atrium-gradient rounded-2xl p-6 text-white relative overflow-hidden">
            <div className="relative z-10">
              <p className="text-sm opacity-80 font-medium">Tổng nhân sự</p>
              <p className="text-4xl font-black mt-1">{employees.length.toLocaleString()}</p>
              <p className="text-xs opacity-60 mt-2 flex items-center gap-1">
                <Activity className="w-3 h-3" /> Đang hoạt động: {activeEmpCount}
              </p>
            </div>
            <Users className="absolute right-4 bottom-4 w-16 h-16 opacity-10" />
          </div>
          
          <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/10 shadow-sm">
            <p className="text-sm text-on-surface-variant font-medium">Phòng ban</p>
            <p className="text-4xl font-black text-on-surface mt-1">{departments.length}</p>
            <p className="text-xs text-on-surface-variant mt-2">{activeDeptCount} đơn vị đang hoạt động</p>
          </div>
          
          <div className="bg-surface-container-lowest rounded-2xl p-6 border border-outline-variant/10 shadow-sm">
            <p className="text-sm text-on-surface-variant font-medium">Đang hoạt động</p>
            <p className="text-4xl font-black text-green-600 mt-1">{activeRate}%</p>
            <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span>
              Mức độ tương tác cao
            </p>
          </div>
        </div>

        {/* ====== Main Layout ====== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Department Tree */}
          <div className="lg:col-span-4 space-y-4">
            <div className="card-floating">
              <div className="p-5 border-b border-outline-variant/10 flex items-center justify-between">
                <h3 className="text-lg font-black text-on-surface">Phòng Ban</h3>
                <button onClick={() => { setEditingDept(null); setIsDeptModalOpen(true); }} className="bg-primary text-white px-4 py-2 rounded-lg flex items-center gap-2 text-xs font-bold hover:bg-primary/90 transition-all shadow-sm">
                  <Plus className="w-4 h-4" /> Thêm mới
                </button>
              </div>

              {/* Search */}
              <div className="px-5 pt-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-outline" />
                  <input type="text" placeholder="Tìm phòng ban..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                    className="w-full bg-surface-container-low border-none rounded-lg pl-9 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-primary" />
                </div>
              </div>

              {/* Department List */}
              <div className="p-4 space-y-1">
                {loading ? (
                  <div className="flex items-center justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-primary" /></div>
                ) : filteredDepartments.length === 0 ? (
                  <div className="text-center py-10">
                    <Building2 className="w-10 h-10 text-outline mx-auto mb-2 opacity-40" />
                    <p className="text-sm text-on-surface-variant">{searchTerm ? 'Không tìm thấy phòng ban' : 'Chưa có phòng ban'}</p>
                    {!searchTerm && <button onClick={() => { setEditingDept(null); setIsDeptModalOpen(true); }} className="mt-2 text-primary text-sm font-bold hover:underline">Tạo phòng ban đầu tiên</button>}
                  </div>
                ) : paginatedDepartments.map(dept => {
                  const isSelected = selectedDeptId === dept.id;
                  const empCount = getEmpCountByDept(dept.id);
                  return (
                    <div key={dept.id}>
                      <div
                        onClick={() => setSelectedDeptId(isSelected ? null : dept.id)}
                        className={cn(
                          "flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer group transition-all",
                          isSelected ? "bg-primary/10 border border-primary/20" : "hover:bg-surface-container border border-transparent"
                        )}
                      >
                        <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", isSelected ? "bg-primary text-white" : "bg-surface-container-low text-primary")}>
                          <Building2 className="w-4 h-4" />
                        </div>
                        <div className="flex-grow min-w-0">
                          <div className="text-sm font-bold text-on-surface truncate">{dept.departmentName}</div>
                          <div className="text-[11px] text-on-surface-variant font-mono">{dept.departmentCode}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {dept.isActive !== false ? (
                            <span className="text-[10px] font-black bg-green-100 text-green-700 px-2 py-0.5 rounded-md uppercase">Active</span>
                          ) : (
                            <span className="text-[10px] font-black bg-red-100 text-red-600 px-2 py-0.5 rounded-md uppercase">Inactive</span>
                          )}
                          <span className="text-xs font-black text-outline bg-surface-container-low px-2 py-1 rounded-md min-w-[28px] text-center">{empCount}</span>
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <button onClick={e => { e.stopPropagation(); setEditingDept(dept); setIsDeptModalOpen(true); }} className="p-1 hover:bg-primary/10 rounded text-primary" title="Sửa"><Edit2 className="w-3.5 h-3.5" /></button>
                          <button onClick={e => { e.stopPropagation(); handleToggleDeptStatus(dept); }} className={cn("p-1 rounded", dept.isActive !== false ? "hover:bg-amber-100 text-amber-600" : "hover:bg-green-100 text-green-600")} title={dept.isActive !== false ? "Vô hiệu hóa" : "Kích hoạt"}>
                            {dept.isActive !== false ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          </button>
                          <button onClick={e => { e.stopPropagation(); setDeleteTarget({ type: 'department', id: dept.id, name: dept.departmentName }); }} className="p-1 hover:bg-red-100 rounded text-red-600 transition-colors" title="Xóa phòng ban">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Department Pagination */}
              {filteredDepartments.length > ITEMS_PER_PAGE && (
                <div className="px-5 pb-4 flex items-center justify-between border-t border-outline-variant/10 pt-3">
                  <span className="text-[11px] text-on-surface-variant font-medium">
                    {(deptPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(deptPage * ITEMS_PER_PAGE, filteredDepartments.length)} / {filteredDepartments.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setDeptPage(p => Math.max(1, p - 1))}
                      disabled={deptPage === 1}
                      className="px-2 py-1 rounded-md text-xs font-bold text-on-surface-variant hover:bg-surface-container disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      ‹
                    </button>
                    {Array.from({ length: deptTotalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setDeptPage(page)}
                        className={cn(
                          "w-7 h-7 rounded-md text-xs font-bold transition-all",
                          page === deptPage ? "bg-primary text-white shadow-sm" : "text-on-surface-variant hover:bg-surface-container"
                        )}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => setDeptPage(p => Math.min(deptTotalPages, p + 1))}
                      disabled={deptPage === deptTotalPages}
                      className="px-2 py-1 rounded-md text-xs font-bold text-on-surface-variant hover:bg-surface-container disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    >
                      ›
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Employee Table */}
          <div className="lg:col-span-8">
            <div className="card-floating overflow-hidden">
              <div className="p-5 border-b border-outline-variant/10 flex flex-wrap gap-4 items-center justify-between">
                <div>
                  <h3 className="text-lg font-black text-on-surface">Danh sách Nhân viên</h3>
                  {selectedDeptId && (
                    <p className="text-xs text-primary font-medium mt-0.5 flex items-center gap-1">
                      <Building2 className="w-3 h-3" /> {getDeptName(selectedDeptId)}
                      <button onClick={() => setSelectedDeptId(null)} className="ml-2 text-on-surface-variant hover:text-error"><X className="w-3 h-3" /></button>
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="bg-surface-container-low border border-outline-variant/20 rounded-lg px-3 py-2 text-xs font-bold text-on-surface-variant focus:ring-2 focus:ring-primary">
                    <option value="all">Tất cả</option>
                    <option value="active">Hoạt động</option>
                    <option value="inactive">Vô hiệu</option>
                  </select>
                  <button onClick={() => { setEditingEmp(null); setIsEmpModalOpen(true); }} className="bg-primary text-white px-4 py-2 rounded-lg flex items-center gap-2 text-xs font-bold hover:bg-primary/90 transition-all shadow-sm">
                    <Plus className="w-4 h-4" /> Thêm NV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low/50 border-b border-outline-variant/15">
                      <th className="px-5 py-3.5 text-[11px] font-black uppercase tracking-widest text-outline">Mã NV</th>
                      <th className="px-5 py-3.5 text-[11px] font-black uppercase tracking-widest text-outline">Họ và Tên</th>
                      <th className="px-5 py-3.5 text-[11px] font-black uppercase tracking-widest text-outline">Chức Vụ</th>
                      <th className="px-5 py-3.5 text-[11px] font-black uppercase tracking-widest text-outline">Phòng Ban</th>
                      <th className="px-5 py-3.5 text-[11px] font-black uppercase tracking-widest text-outline">Trạng Thái</th>
                      <th className="px-5 py-3.5 text-[11px] font-black uppercase tracking-widest text-outline text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/8">
                    {loading ? (
                      <tr><td colSpan={6} className="px-5 py-16 text-center">
                        <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" />
                        <p className="text-sm text-on-surface-variant mt-3">Đang tải...</p>
                      </td></tr>
                    ) : filteredEmployees.length === 0 ? (
                      <tr><td colSpan={6} className="px-5 py-16 text-center">
                        <Users className="w-10 h-10 text-outline mx-auto mb-2 opacity-30" />
                        <p className="text-sm text-on-surface-variant font-medium">Không có nhân viên</p>
                        {selectedDeptId && <button onClick={() => setSelectedDeptId(null)} className="text-primary text-xs font-bold mt-1 hover:underline">Xem tất cả</button>}
                      </td></tr>
                    ) : paginatedEmployees.map(emp => (
                      <tr key={emp.id} className="hover:bg-surface-container-low/50 transition-colors group">
                        <td className="px-5 py-3.5">
                          <span className="text-sm font-mono font-bold text-primary">{emp.employeeCode}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                              <span className="text-sm font-black text-primary">{emp.fullName?.[0] || '?'}</span>
                            </div>
                            <div>
                              <div className="text-sm font-bold text-on-surface">{emp.fullName}</div>
                              {emp.email && <div className="text-[11px] text-on-surface-variant">{emp.email}</div>}
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="text-sm font-medium text-on-surface">{emp.position || 'Chuyên viên'}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className="text-sm text-on-surface-variant font-medium">{getDeptName(emp.departmentId)}</span>
                        </td>
                        <td className="px-5 py-3.5">
                          <span className={cn(
                            "inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                            emp.isActive !== false ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"
                          )}>
                            {emp.isActive !== false ? 'Hoạt động' : 'Vô hiệu'}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => { setEditingEmp(emp); setIsEmpModalOpen(true); }} className="p-1.5 hover:bg-primary/10 rounded-lg text-primary transition-colors" title="Chỉnh sửa thông tin">
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleResetEmpPassword(emp.id)} className="p-1.5 hover:bg-amber-100 rounded-lg text-amber-600 transition-colors" title="Đặt lại mật khẩu về mặc định (Tamquan@123)">
                              <RotateCcw className="w-4 h-4" />
                            </button>
                            <button onClick={() => handleToggleEmpStatus(emp)} className={cn("p-1.5 rounded-lg transition-colors", emp.isActive !== false ? "hover:bg-amber-100 text-amber-600" : "hover:bg-green-100 text-green-600")} title={emp.isActive !== false ? 'Vô hiệu hóa' : 'Kích hoạt'}>
                              {emp.isActive !== false ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                            </button>
                            <button onClick={() => setDeleteTarget({ type: 'employee', id: emp.id, name: emp.fullName })} className="p-1.5 hover:bg-red-100 rounded-lg text-red-600 transition-colors" title="Xóa nhân viên khỏi hệ thống">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-5 border-t border-outline-variant/10 flex justify-between items-center">
                <div className="text-sm text-on-surface-variant font-medium">
                  Hiển thị {filteredEmployees.length === 0 ? 0 : (empPage - 1) * ITEMS_PER_PAGE + 1} - {Math.min(empPage * ITEMS_PER_PAGE, filteredEmployees.length)} của {filteredEmployees.length} nhân sự
                </div>
                {empTotalPages > 1 && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setEmpPage(p => Math.max(1, p - 1))}
                      disabled={empPage === 1}
                      className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface-variant font-bold text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-surface-container-low transition-colors"
                    >
                      ‹ Trước
                    </button>
                    {Array.from({ length: empTotalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setEmpPage(page)}
                        className={cn(
                          "w-8 h-8 rounded-lg text-xs font-bold transition-all",
                          page === empPage ? "bg-primary text-white shadow-md" : "bg-surface-container text-on-surface-variant hover:bg-surface-container-low"
                        )}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => setEmpPage(p => Math.min(empTotalPages, p + 1))}
                      disabled={empPage === empTotalPages}
                      className="px-3 py-1.5 rounded-lg bg-surface-container text-on-surface-variant font-bold text-xs disabled:opacity-30 disabled:cursor-not-allowed hover:bg-surface-container-low transition-colors"
                    >
                      Sau ›
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <DepartmentModal isOpen={isDeptModalOpen} onClose={() => { setIsDeptModalOpen(false); setEditingDept(null); }} onSubmit={handleDeptSubmit} editData={editingDept} isLoading={isSubmitting} />
      <EmployeeModal isOpen={isEmpModalOpen} onClose={() => { setIsEmpModalOpen(false); setEditingEmp(null); }} onSubmit={handleEmpSubmit} onResetPassword={handleResetEmpPassword} editData={editingEmp} departments={departments} isLoading={isSubmitting} />
      <ConfirmDeleteModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title={deleteTarget?.type === 'department' ? 'Xác nhận xóa phòng ban' : 'Xác nhận xóa cán bộ'}
        message={
          deleteTarget?.type === 'department'
            ? `Bạn có chắc chắn muốn xóa phòng ban "${deleteTarget?.name}" không? Hệ thống sẽ kiểm tra đảm bảo phòng ban không còn cán bộ hoặc nhiệm vụ trước khi thực hiện xóa.`
            : `Bạn có chắc chắn muốn xóa cán bộ "${deleteTarget?.name}" ra khỏi hệ thống không? Tất cả dữ liệu liên quan đến tài khoản này sẽ bị xóa vĩnh viễn.`
        }
        isLoading={isSubmitting}
      />

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </>
  );
}
