import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar, Plus, Pencil, Trash2, Loader2, Filter,
  ChevronLeft, ChevronRight, X, Save, AlertCircle, CheckCircle2,
  Clock, MapPin, Users, Info
} from 'lucide-react';
import {
  apiGetSchedules, apiCreateSchedule, apiUpdateSchedule, apiDeleteSchedule, apiGetDepartments
} from '../api';
import type { WorkSchedule, Department } from '../types';

// ─────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────
const SESSIONS = ['Sáng', 'Chiều', 'Tối', 'Cả ngày'] as const;

const SESSION_COLORS: Record<string, string> = {
  'Sáng': 'bg-amber-50 text-amber-700 border-amber-200',
  'Chiều': 'bg-sky-50 text-sky-700 border-sky-200',
  'Tối': 'bg-violet-50 text-violet-700 border-violet-200',
  'Cả ngày': 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const STATUS_COLORS: Record<string, string> = {
  'Scheduled': 'bg-blue-50 text-blue-700',
  'Completed': 'bg-green-50 text-green-700',
  'Cancelled': 'bg-red-50 text-red-700',
};
const STATUS_LABELS: Record<string, string> = {
  'Scheduled': 'Dự kiến',
  'Completed': 'Hoàn thành',
  'Cancelled': 'Đã hủy',
};

type FormData = {
  scheduleDate: string;
  session: string;
  startTime: string;
  content: string;
  chairman: string;
  location: string;
  attendees: string;
  departmentId: string;
  status: string;
};

function toDateStr(d: Date) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const EMPTY_FORM: FormData = {
  scheduleDate: toDateStr(new Date()),
  session: 'Sáng',
  startTime: '',
  content: '',
  chairman: '',
  location: '',
  attendees: '',
  departmentId: '',
  status: 'Scheduled',
};

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────
function formatTime(t?: string): string {
  if (!t) return '';
  return t.substring(0, 5); // HH:mm
}

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString('vi-VN', {
    weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric'
  });
}

function getWeekRange(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d);
  monday.setDate(diff);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { monday, sunday };
}


// ─────────────────────────────────────────────────────────────────
// Modal
// ─────────────────────────────────────────────────────────────────
interface ModalProps {
  editItem: WorkSchedule | null;
  departments: Department[];
  onClose: () => void;
  onSaved: () => void;
}

function ScheduleModal({ editItem, departments, onClose, onSaved }: ModalProps) {
  const [form, setForm] = useState<FormData>(() =>
    editItem ? {
      scheduleDate: editItem.scheduleDate.split('T')[0],
      session: editItem.session,
      startTime: editItem.startTime ? formatTime(editItem.startTime) : '',
      content: editItem.content,
      chairman: editItem.chairman ?? '',
      location: editItem.location ?? '',
      attendees: editItem.attendees ?? '',
      departmentId: String(editItem.departmentId),
      status: editItem.status,
    } : { ...EMPTY_FORM }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof FormData, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.content.trim()) { setError('Vui lòng nhập Nội dung.'); return; }
    if (!form.departmentId) { setError('Vui lòng chọn Phòng ban.'); return; }
    setError('');
    setSaving(true);

    const payload = {
      scheduleDate: form.scheduleDate,
      session: form.session,
      startTime: form.startTime ? form.startTime + ':00' : undefined,
      content: form.content.trim(),
      chairman: form.chairman.trim() || undefined,
      location: form.location.trim() || undefined,
      attendees: form.attendees.trim() || undefined,
      departmentId: parseInt(form.departmentId),
      ...(editItem ? { status: form.status } : {}),
    };

    const res = editItem
      ? await apiUpdateSchedule(editItem.id, payload as any)
      : await apiCreateSchedule(payload);

    setSaving(false);
    if (res.ok) { onSaved(); onClose(); }
    else setError((res as any).message ?? 'Có lỗi xảy ra');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-blue-600 to-indigo-600 rounded-t-2xl">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            {editItem ? 'Chỉnh sửa lịch công tác' : 'Thêm mục lịch công tác'}
          </h2>
          <button onClick={onClose} className="text-white/80 hover:text-white">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 px-6 py-5 space-y-4">
          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
              <AlertCircle className="w-4 h-4 shrink-0" />{error}
            </div>
          )}

          {/* Row 1: Ngày + Buổi */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">📅 Ngày <span className="text-red-500">*</span></label>
              <input type="date" value={form.scheduleDate} onChange={e => set('scheduleDate', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">🕐 Buổi <span className="text-red-500">*</span></label>
              <select value={form.session} onChange={e => set('session', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Row 2: Giờ + Phòng ban */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">⏰ Giờ bắt đầu</label>
              <input type="time" value={form.startTime} onChange={e => set('startTime', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">🏢 Phòng ban <span className="text-red-500">*</span></label>
              <select value={form.departmentId} onChange={e => set('departmentId', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">-- Chọn phòng ban --</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.departmentName}</option>)}
              </select>
            </div>
          </div>

          {/* Nội dung */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">📋 Nội dung <span className="text-red-500">*</span></label>
            <textarea rows={3} value={form.content} onChange={e => set('content', e.target.value)}
              placeholder="Mô tả nội dung cuộc họp, công việc..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>

          {/* Chủ trì + Địa điểm */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">👤 Chủ trì</label>
              <input value={form.chairman} onChange={e => set('chairman', e.target.value)}
                placeholder="Tên người chủ trì..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">📍 Địa điểm</label>
              <input value={form.location} onChange={e => set('location', e.target.value)}
                placeholder="Phòng họp, địa chỉ..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>

          {/* Tham dự */}
          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1">👥 Tham dự</label>
            <textarea rows={2} value={form.attendees} onChange={e => set('attendees', e.target.value)}
              placeholder="Danh sách người tham dự..."
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none" />
          </div>

          {/* Trạng thái (chỉ khi edit) */}
          {editItem && (
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">🔖 Trạng thái</label>
              <select value={form.status} onChange={e => set('status', e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="Scheduled">Dự kiến</option>
                <option value="Completed">Hoàn thành</option>
                <option value="Cancelled">Đã hủy</option>
              </select>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
          <button onClick={onClose} className="px-5 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition">
            Hủy
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {editItem ? 'Lưu thay đổi' : 'Thêm lịch'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// View Detail Modal
// ─────────────────────────────────────────────────────────────────
function ScheduleDetailModal({ item, onClose }: { item: WorkSchedule | null, onClose: () => void }) {
  if (!item) return null;
  
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-gray-100 bg-white relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-blue-500"></div>
          <div className="flex-1 pr-4">
            <div className="flex items-center gap-2 mb-3">
              <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider border ${SESSION_COLORS[item.session] || 'bg-gray-100 text-gray-700'}`}>
                {item.session}
              </span>
              <span className={`px-2.5 py-0.5 rounded text-[11px] font-bold uppercase tracking-wider ${STATUS_COLORS[item.status]}`}>
                {STATUS_LABELS[item.status]}
              </span>
              {item.startTime && (
                <span className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-gray-600 bg-gray-100 px-2.5 py-0.5 rounded border border-gray-200">
                  <Clock className="w-3.5 h-3.5" />
                  {formatTime(item.startTime)}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-gray-900 leading-snug">{item.content}</h2>
            <div className="text-sm font-medium text-gray-500 mt-2 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-500" />
              {new Date(item.scheduleDate).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-gray-50 text-gray-400 hover:text-gray-800 hover:bg-gray-200 rounded-full transition shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[60vh] bg-slate-50/50">
          <div className="space-y-5">
            {/* Chủ trì */}
            <div className="flex gap-4 items-start">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0 border border-blue-200">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1 pt-0.5">
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Chủ trì</h4>
                <div className="text-sm font-medium text-gray-900">{item.chairman || <span className="text-gray-400 italic font-normal">Chưa xác định</span>}</div>
              </div>
            </div>

            {/* Địa điểm */}
            <div className="flex gap-4 items-start">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 border border-emerald-200">
                <MapPin className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="flex-1 pt-0.5">
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Địa điểm</h4>
                <div className="text-sm font-medium text-gray-900">{item.location || <span className="text-gray-400 italic font-normal">Chưa xác định</span>}</div>
              </div>
            </div>

            {/* Thành phần tham dự */}
            <div className="flex gap-4 items-start">
              <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center shrink-0 border border-violet-200">
                <Info className="w-5 h-5 text-violet-600" />
              </div>
              <div className="flex-1 pt-0.5">
                <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Thành phần tham dự</h4>
                <div className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">{item.attendees || <span className="text-gray-400 italic font-normal">Không có thông tin</span>}</div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────
export default function AdminSchedule() {
  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  // Filters
  const [filterDept, setFilterDept] = useState('');
  const [filterSession, setFilterSession] = useState('');
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const { monday, sunday } = getWeekRange(currentWeek);

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WorkSchedule | null>(null);
  const [viewItem, setViewItem] = useState<WorkSchedule | null>(null);

  // Delete confirm
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const showToast = (msg: string, type: 'ok' | 'err') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchSchedules = useCallback(async () => {
    setIsLoading(true);
    const res = await apiGetSchedules({
      startDate: toDateStr(monday),
      endDate: toDateStr(sunday),
      departmentId: filterDept ? parseInt(filterDept) : undefined,
      session: filterSession || undefined,
      pageSize: 200,
    });
    setSchedules(res.ok ? (res.data as WorkSchedule[]) : []);
    setIsLoading(false);
  }, [monday.toISOString(), sunday.toISOString(), filterDept, filterSession]);

  useEffect(() => {
    apiGetDepartments().then(d => setDepartments(Array.isArray(d) ? d : []));
  }, []);

  useEffect(() => { fetchSchedules(); }, [fetchSchedules]);

  const handleDelete = async (id: number) => {
    const res = await apiDeleteSchedule(id);
    if (res.ok) { showToast('Đã xóa lịch thành công.', 'ok'); fetchSchedules(); }
    else showToast((res as any).message ?? 'Không thể xóa.', 'err');
    setDeleteId(null);
  };

  const openCreate = () => { setEditItem(null); setShowModal(true); };
  const openEdit = (item: WorkSchedule) => { setEditItem(item); setShowModal(true); };

  // Group by date then session order
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });

  const groupedByDay = days.map(day => ({
    date: day,
    schedules: schedules
      .filter(s => s.scheduleDate.split('T')[0] === toDateStr(day))
      .sort((a, b) => {
        const sessionOrder = ['Sáng', 'Chiều', 'Tối', 'Cả ngày'];
        return sessionOrder.indexOf(a.session) - sessionOrder.indexOf(b.session);
      }),
  }));

  const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];
  const todayStr = toDateStr(new Date());

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium transition-all
          ${toast.type === 'ok' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.type === 'ok' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
            <Calendar className="w-7 h-7 text-blue-600" /> Lịch Công Tác
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Quản lý lịch công tác theo phòng ban</p>
        </div>
        <button onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 shadow-sm transition">
          <Plus className="w-4 h-4" /> Thêm lịch mới
        </button>
      </div>

      {/* Controls: week nav + filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 px-4 py-3 flex flex-wrap items-center gap-3">
        {/* Week navigation */}
        <div className="flex items-center gap-1">
          <button onClick={() => { const d = new Date(currentWeek); d.setDate(d.getDate() - 7); setCurrentWeek(d); }}
            className="p-1.5 rounded-lg border border-gray-300 hover:bg-gray-100">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-gray-700 min-w-[200px] text-center">
            {monday.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} –{' '}
            {sunday.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
          </span>
          <button onClick={() => { const d = new Date(currentWeek); d.setDate(d.getDate() + 7); setCurrentWeek(d); }}
            className="p-1.5 rounded-lg border border-gray-300 hover:bg-gray-100">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button onClick={() => setCurrentWeek(new Date())}
            className="ml-1 px-3 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100">
            Tuần này
          </button>
        </div>

        <div className="flex items-center gap-2 ml-auto flex-wrap">
          <Filter className="w-4 h-4 text-gray-400" />
          <select value={filterDept} onChange={e => setFilterDept(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Tất cả phòng ban</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.departmentName}</option>)}
          </select>
          <select value={filterSession} onChange={e => setFilterSession(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Tất cả buổi</option>
            {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Calendar Table */}
      {isLoading ? (
        <div className="flex justify-center py-20 bg-white rounded-xl shadow-sm">
          <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="grid grid-cols-7 border-b bg-gray-50">
            {groupedByDay.map(({ date }, i) => {
              const isToday = toDateStr(date) === todayStr;
              return (
                <div key={i} className={`px-3 py-3 text-center border-r last:border-r-0 ${isToday ? 'bg-blue-600 text-white' : ''}`}>
                  <div className={`text-xs font-semibold mb-1 ${isToday ? 'text-blue-100' : 'text-gray-500'}`}>
                    {dayNames[i]}
                  </div>
                  <div className={`text-sm font-bold ${isToday ? 'text-white' : 'text-gray-800'}`}>
                    {date.getDate().toString().padStart(2, '0')}/{(date.getMonth() + 1).toString().padStart(2, '0')}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-7 min-h-[400px]">
            {groupedByDay.map(({ date, schedules: daySchedules }, i) => {
              const isToday = toDateStr(date) === todayStr;
              return (
                <div key={i} className={`border-r last:border-r-0 p-2 flex flex-col gap-2 min-h-[300px]
                  ${isToday ? 'bg-blue-50/30' : 'bg-white'}`}>
                  {daySchedules.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-gray-300 italic">Trống</div>
                  ) : daySchedules.map(sch => (
                    <div key={sch.id}
                      onClick={() => setViewItem(sch)}
                      className={`rounded-lg border p-2.5 text-xs cursor-pointer hover:shadow-sm transition group relative ${SESSION_COLORS[sch.session] ?? 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                      {/* Buổi badge */}
                      <div className="font-bold text-[10px] mb-1 uppercase tracking-wide opacity-70">{sch.session}{sch.startTime ? ` · ${formatTime(sch.startTime)}` : ''}</div>
                      {/* Nội dung */}
                      <div className="font-semibold leading-snug line-clamp-2 mb-1">{sch.content}</div>
                      {/* Chủ trì */}
                      {sch.chairman && <div className="opacity-70 line-clamp-1">👤 {sch.chairman}</div>}
                      {/* Địa điểm */}
                      {sch.location && <div className="opacity-70 line-clamp-1">📍 {sch.location}</div>}
                      {/* Status */}
                      {sch.status !== 'Scheduled' && (
                        <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-semibold ${STATUS_COLORS[sch.status]}`}>
                          {STATUS_LABELS[sch.status]}
                        </span>
                      )}
                      {/* Actions */}
                      <div className="absolute top-1 right-1 hidden group-hover:flex gap-1" onClick={e => e.stopPropagation()}>
                        <button onClick={() => openEdit(sch)}
                          className="p-1 bg-white rounded shadow-sm hover:bg-blue-50 text-blue-600">
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button onClick={() => setDeleteId(sch.id)}
                          className="p-1 bg-white rounded shadow-sm hover:bg-red-50 text-red-500">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-3 text-xs text-gray-500">
        {SESSIONS.map(s => (
          <span key={s} className={`px-2 py-1 rounded border ${SESSION_COLORS[s]}`}>{s}</span>
        ))}
      </div>

      {/* Delete Confirm Modal */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-80 text-center">
            <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-gray-800 text-lg mb-2">Xác nhận xóa</h3>
            <p className="text-gray-500 text-sm mb-5">Lịch công tác này sẽ bị xóa vĩnh viễn.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)}
                className="flex-1 py-2 text-sm font-medium border border-gray-300 rounded-xl hover:bg-gray-50">
                Hủy
              </button>
              <button onClick={() => handleDelete(deleteId!)}
                className="flex-1 py-2 text-sm font-medium bg-red-600 text-white rounded-xl hover:bg-red-700">
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create/Edit Modal */}
      {showModal && (
        <ScheduleModal
          editItem={editItem}
          departments={departments}
          onClose={() => setShowModal(false)}
          onSaved={() => { fetchSchedules(); showToast(editItem ? 'Cập nhật lịch thành công.' : 'Thêm lịch thành công.', 'ok'); }}
        />
      )}

      {/* View Detail Modal */}
      {viewItem && (
        <ScheduleDetailModal item={viewItem} onClose={() => setViewItem(null)} />
      )}
    </div>
  );
}
