import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar, Plus, Pencil, Trash2, Loader2, ChevronLeft, ChevronRight,
  X, Save, AlertCircle, CheckCircle2, FileText, Info, Users, MapPin, Clock,
  Check, Upload
} from 'lucide-react';
import {
  apiGetMyDepartmentSchedules,
  apiCreateEmployeeSchedule,
  apiUpdateEmployeeSchedule,
  apiDeleteEmployeeSchedule,
  apiGetDepartmentEmployees,
  apiUploadEmployeeScheduleAttachment,
  apiDownloadEmployeeScheduleAttachment,
} from '../api';
import type { WorkSchedule, Employee } from '../types';

// ─────────────────────────────────────────────────────────────────
// Constants & helpers
// ─────────────────────────────────────────────────────────────────
const SESSIONS = ['Sáng', 'Chiều', 'Tối', 'Cả ngày'] as const;

const SESSION_COLORS: Record<string, string> = {
  'Sáng': 'bg-amber-50 border-amber-300 text-amber-800',
  'Chiều': 'bg-sky-50 border-sky-300 text-sky-800',
  'Tối': 'bg-violet-50 border-violet-300 text-violet-800',
  'Cả ngày': 'bg-emerald-50 border-emerald-300 text-emerald-800',
};

const SESSION_BADGE: Record<string, string> = {
  'Sáng': 'bg-amber-100 text-amber-700',
  'Chiều': 'bg-sky-100 text-sky-700',
  'Tối': 'bg-violet-100 text-violet-700',
  'Cả ngày': 'bg-emerald-100 text-emerald-700',
};

const STATUS_COLORS: Record<string, string> = {
  'Scheduled': 'bg-indigo-50 text-indigo-700',
  'Completed': 'bg-green-50 text-green-700',
  'Cancelled': 'bg-red-50 text-red-700',
};
const STATUS_LABELS: Record<string, string> = {
  'Scheduled': 'Dự kiến',
  'Completed': 'Hoàn thành',
  'Cancelled': 'Đã hủy',
};

function formatTime(t?: string) {
  if (!t) return '';
  return t.substring(0, 5);
}

function toDateStr(d: Date) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getOriginalFileName(attendeesStr: string) {
  if (!attendeesStr) return '';
  if (attendeesStr.startsWith('file:')) {
    const parts = attendeesStr.split(':');
    if (parts.length >= 3) return parts.slice(2).join(':'); // filename could have colons
  }
  // Fallback for old MinIO paths if any still exist in DB
  if (attendeesStr.startsWith('schedules/')) {
    const parts = attendeesStr.split('/');
    let fileName = parts.pop() || '';
    if (fileName.length > 33 && fileName[32] === '_') {
      return fileName.substring(33);
    }
    return fileName;
  }
  return attendeesStr;
}

function getFileId(attendeesStr: string) {
  if (attendeesStr.startsWith('file:')) {
    return attendeesStr.split(':')[1];
  }
  return attendeesStr; // fallback for old MinIO paths
}

function getWeekDays(base: Date): Date[] {
  const d = new Date(base);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d);
  monday.setDate(diff);
  monday.setHours(0, 0, 0, 0);
  return Array.from({ length: 7 }, (_, i) => {
    const nd = new Date(monday);
    nd.setDate(monday.getDate() + i);
    return nd;
  });
}

// ─────────────────────────────────────────────────────────────────
// Get user info from localStorage
// ─────────────────────────────────────────────────────────────────
function getUserInfo() {
  try {
    const u = JSON.parse(localStorage.getItem('user') ?? '{}');
    const pos: string = u.position ?? '';
    const isManager = pos === 'Trưởng phòng' || pos === 'Phó trưởng phòng' || pos === 'Văn thư';
    return { position: pos, isManager, deptName: u.department ?? u.departmentName ?? '' };
  } catch { return { position: '', isManager: false, deptName: '' }; }
}

// ─────────────────────────────────────────────────────────────────
// Form Modal
// ─────────────────────────────────────────────────────────────────
type FormData = {
  scheduleDate: string; session: string; startTime: string;
  content: string; chairman: string; location: string; attendees: string; status: string;
};
const EMPTY: FormData = {
  scheduleDate: toDateStr(new Date()),
  session: 'Sáng', startTime: '', content: '', chairman: '', location: '', attendees: '', status: 'Scheduled',
};

interface ModalProps {
  editItem: WorkSchedule | null;
  employees: Employee[];
  onClose: () => void;
  onSaved: () => void;
  onViewPdf?: (url: string) => void;
}

function ScheduleModal({ editItem, employees, onClose, onSaved, onViewPdf }: ModalProps) {
  const [form, setForm] = useState<FormData>(() =>
    editItem ? {
      scheduleDate: editItem.scheduleDate.split('T')[0],
      session: editItem.session,
      startTime: editItem.startTime ? formatTime(editItem.startTime) : '',
      content: editItem.content,
      chairman: editItem.chairman ?? '',
      location: editItem.location ?? '',
      attendees: editItem.attendees ?? '',
      status: editItem.status,
    } : { ...EMPTY }
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  // Custom multi-select state
  const [showChairDropdown, setShowChairDropdown] = useState(false);
  const [chairSearch, setChairSearch] = useState('');
  const selectedChairmen = form.chairman ? form.chairman.split(',').map(s => s.trim()).filter(Boolean) : [];

  const toggleChairman = (name: string) => {
    let newSelected = [...selectedChairmen];
    if (newSelected.includes(name)) newSelected = newSelected.filter(n => n !== name);
    else newSelected.push(name);
    setForm(f => ({ ...f, chairman: newSelected.join(', ') }));
  };

  const filteredEmployees = employees.filter(e =>
    e.fullName.toLowerCase().includes(chairSearch.toLowerCase()) ||
    (e.position && e.position.toLowerCase().includes(chairSearch.toLowerCase()))
  );

  const set = (k: keyof FormData, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = async () => {
    if (!form.content.trim()) { setError('Vui lòng nhập Nội dung.'); return; }
    setError(''); setSaving(true);
    let attendeesUrl = form.attendees.trim();

    if (attachmentFile) {
      const uploadRes = await apiUploadEmployeeScheduleAttachment(attachmentFile);
      if (!uploadRes.ok) {
        setError(uploadRes.message ?? 'Lỗi upload giấy mời');
        setSaving(false);
        return;
      }
      attendeesUrl = `file:${uploadRes.fileId}:${attachmentFile.name}`;
    }

    const payload = {
      scheduleDate: form.scheduleDate,
      session: form.session,
      startTime: form.startTime ? form.startTime + ':00' : undefined,
      content: form.content.trim(),
      chairman: form.chairman.trim() || undefined,
      location: form.location.trim() || undefined,
      attendees: attendeesUrl || undefined,
      ...(editItem ? { status: form.status } : {}),
    };
    const res = editItem
      ? await apiUpdateEmployeeSchedule(editItem.id, payload as any)
      : await apiCreateEmployeeSchedule(payload);
    setSaving(false);
    if (res.ok) { onSaved(); onClose(); }
    else setError((res as any).message ?? 'Có lỗi xảy ra');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in-up"
        style={{ animationDuration: '0.3s' }}
        onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 bg-white relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500"></div>
          <h2 className="text-lg font-black text-gray-900 flex items-center gap-2.5">
            <Calendar className="w-5 h-5 text-indigo-600" />
            {editItem ? 'Chỉnh sửa lịch công tác' : 'Thêm mục lịch công tác'}
          </h2>
          <button onClick={onClose} className="p-2 bg-gray-50 text-gray-400 hover:text-gray-800 hover:bg-gray-200 rounded-full transition shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 p-6 bg-slate-50/80 space-y-5">
          {error && (
            <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3 shadow-sm">
              <AlertCircle className="w-5 h-5 shrink-0" /> <span className="font-medium">{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-white p-4.5 rounded-xl border border-gray-100 shadow-sm hover:border-indigo-100 transition-colors">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                <Calendar className="w-4 h-4 text-indigo-400" /> Ngày *
              </label>
              <input type="date" value={form.scheduleDate} onChange={e => set('scheduleDate', e.target.value)}
                className="w-full bg-slate-50/50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-gray-800 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
            </div>
            <div className="bg-white p-4.5 rounded-xl border border-gray-100 shadow-sm hover:border-indigo-100 transition-colors">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                <Clock className="w-4 h-4 text-indigo-400" /> Buổi *
              </label>
              <select value={form.session} onChange={e => set('session', e.target.value)}
                className="w-full bg-slate-50/50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-gray-800 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all">
                {SESSIONS.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="bg-white p-4.5 rounded-xl border border-gray-100 shadow-sm hover:border-indigo-100 transition-colors">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                <Clock className="w-4 h-4 text-indigo-400" /> Giờ bắt đầu
              </label>
              <input type="time" value={form.startTime} onChange={e => set('startTime', e.target.value)}
                className="w-full bg-slate-50/50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-gray-800 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all" />
            </div>
            <div className="bg-white p-4.5 rounded-xl border border-gray-100 shadow-sm hover:border-emerald-100 transition-colors">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                <MapPin className="w-4 h-4 text-emerald-400" /> Địa điểm
              </label>
              <input value={form.location} onChange={e => set('location', e.target.value)}
                placeholder="Phòng họp, địa chỉ..."
                className="w-full bg-slate-50/50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-gray-800 focus:bg-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all placeholder:font-normal placeholder:text-gray-400" />
            </div>
          </div>

          <div className="bg-white p-4.5 rounded-xl border border-gray-100 shadow-sm hover:border-indigo-100 transition-colors">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
              <Info className="w-4 h-4 text-indigo-400" /> Nội dung công việc *
            </label>
            <textarea rows={3} value={form.content} onChange={e => set('content', e.target.value)}
              placeholder="Mô tả chi tiết nội dung..."
              className="w-full bg-slate-50/50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-gray-800 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all resize-none leading-relaxed placeholder:font-normal placeholder:text-gray-400" />
          </div>

          <div className="bg-white p-4.5 rounded-xl border border-gray-100 shadow-sm hover:border-blue-100 transition-colors relative">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
              <Users className="w-4 h-4 text-blue-400" /> Chủ trì
            </label>
            <div
              className="w-full bg-slate-50/50 border border-gray-200 rounded-lg px-3 py-2 min-h-[46px] flex flex-wrap gap-2 cursor-text items-center focus-within:bg-white focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-all"
              onClick={() => setShowChairDropdown(true)}
            >
              {selectedChairmen.map(name => (
                <span key={name} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-md text-xs font-bold shadow-sm">
                  {name}
                  <button type="button" onClick={(e) => { e.stopPropagation(); toggleChairman(name); }} className="hover:text-red-500 hover:bg-blue-100 rounded-full p-0.5 transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={chairSearch}
                placeholder={selectedChairmen.length === 0 ? "Chọn hoặc nhập người chủ trì..." : ""}
                onChange={e => {
                  setChairSearch(e.target.value);
                  setShowChairDropdown(true);
                }}
                onKeyDown={e => {
                  if (e.key === 'Enter' && chairSearch.trim()) {
                    e.preventDefault();
                    toggleChairman(chairSearch.trim());
                    setChairSearch('');
                  }
                }}
                onFocus={() => setShowChairDropdown(true)}
                className="flex-1 min-w-[160px] outline-none text-sm font-semibold text-gray-800 bg-transparent py-1 placeholder:font-normal placeholder:text-gray-400"
              />
            </div>

            {/* Dropdown */}
            {showChairDropdown && (
              <div className="absolute z-10 w-full mt-1.5 left-0 bg-white border border-gray-200 rounded-xl shadow-xl max-h-56 overflow-y-auto">
                <div className="p-1.5">
                  {filteredEmployees.length === 0 ? (
                    <div className="px-3 py-3 text-sm text-gray-500 italic text-center">Không tìm thấy thành viên</div>
                  ) : filteredEmployees.map(emp => {
                    const isSelected = selectedChairmen.includes(emp.fullName);
                    return (
                      <div
                        key={emp.id}
                        onClick={() => toggleChairman(emp.fullName)}
                        className={`flex items-center justify-between px-3 py-2.5 text-sm rounded-lg cursor-pointer transition-colors mb-0.5 last:mb-0 ${isSelected ? 'bg-blue-50 text-blue-700 font-semibold' : 'hover:bg-gray-50 text-gray-700'}`}
                      >
                        <div>
                          <div>{emp.fullName}</div>
                          <div className={`text-[10px] mt-0.5 ${isSelected ? 'text-blue-500' : 'text-gray-400'}`}>{emp.position}</div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {showChairDropdown && (
              <div className="fixed inset-0 z-0" onClick={() => setShowChairDropdown(false)} />
            )}
          </div>

          <div className="bg-white p-4.5 rounded-xl border border-gray-100 shadow-sm hover:border-violet-100 transition-colors">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
              <FileText className="w-4 h-4 text-violet-400" /> Giấy mời / Tham dự (Tùy chọn)
            </label>
            {form.attendees && (form.attendees.startsWith('schedules/') || form.attendees.startsWith('file:')) && !attachmentFile ? (
              <div className="flex items-center gap-3 p-3.5 border border-indigo-100 rounded-xl bg-indigo-50/50">
                <div className="p-2 bg-white rounded-lg shrink-0 border border-indigo-100 shadow-sm">
                  <FileText className="w-4 h-4 text-indigo-600" />
                </div>
                <button
                  type="button"
                  onClick={() => onViewPdf && onViewPdf(getFileId(form.attendees))}
                  className="text-sm text-indigo-700 font-bold hover:underline flex-1 text-left break-all leading-snug"
                >
                  {getOriginalFileName(form.attendees)}
                </button>
                <button type="button" onClick={() => set('attendees', '')} className="text-gray-400 hover:text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors" title="Xóa file">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="relative">
                <input
                  type="file"
                  accept=".pdf"
                  onChange={e => {
                    if (e.target.files && e.target.files[0]) {
                      setAttachmentFile(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="flex items-center gap-3 p-3.5 w-full border border-dashed border-gray-300 rounded-xl text-sm cursor-pointer hover:bg-gray-50 hover:border-indigo-400 transition-all group"
                >
                  <div className="p-2 bg-gray-100 group-hover:bg-indigo-50 rounded-lg shrink-0 transition-colors">
                    <Upload className="w-4 h-4 text-gray-500 group-hover:text-indigo-600" />
                  </div>
                  <span className={`flex-1 font-semibold ${attachmentFile ? "text-indigo-700" : "text-gray-500"}`}>
                    {attachmentFile ? attachmentFile.name : "Nhấn để tải lên file PDF giấy mời..."}
                  </span>
                </label>
                {attachmentFile && (
                  <button type="button" onClick={(e) => { e.preventDefault(); setAttachmentFile(null); }} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500 p-1 hover:bg-red-50 rounded-lg transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            )}
            {form.attendees && !form.attendees.startsWith('schedules/') && !form.attendees.startsWith('file:') && !attachmentFile && (
              <div className="mt-3 text-sm text-gray-700 border border-gray-200 bg-gray-50 p-3 rounded-lg flex items-start gap-3">
                <Info className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="font-semibold text-xs text-gray-500 mb-1">Nội dung text cũ:</div>
                  <div className="whitespace-pre-wrap">{form.attendees}</div>
                </div>
                <button type="button" onClick={() => set('attendees', '')} className="text-red-500 hover:bg-red-50 p-1.5 rounded text-xs font-semibold">Xóa</button>
              </div>
            )}
          </div>

          {editItem && (
            <div className="bg-white p-4.5 rounded-xl border border-gray-100 shadow-sm hover:border-indigo-100 transition-colors">
              <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2.5">
                <Check className="w-4 h-4 text-indigo-400" /> Trạng thái
              </label>
              <select value={form.status} onChange={e => set('status', e.target.value)}
                className="w-full bg-slate-50/50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm font-semibold text-gray-800 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all">
                <option value="Scheduled">Dự kiến</option>
                <option value="Completed">Hoàn thành</option>
                <option value="Cancelled">Đã hủy</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t bg-gray-50 rounded-b-2xl">
          <button onClick={onClose} className="px-5 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50">Hủy</button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50">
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
function ScheduleDetailModal({ item, onClose, onViewPdf }: { item: WorkSchedule | null, onClose: () => void, onViewPdf: (url: string) => void }) {
  if (!item) return null;
  
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col overflow-hidden" onClick={e => e.stopPropagation()}>
        
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-5 border-b border-gray-100 bg-white relative">
          <div className="absolute top-0 left-0 w-full h-1 bg-indigo-500"></div>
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
              <Calendar className="w-4 h-4 text-indigo-500" />
              {new Date(item.scheduleDate).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}
            </div>
          </div>
          <button onClick={onClose} className="p-2 bg-gray-50 text-gray-400 hover:text-gray-800 hover:bg-gray-200 rounded-full transition shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto max-h-[60vh] bg-slate-50/80 space-y-4">
          
          {/* Chủ trì Block */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4.5 flex gap-4 items-start hover:border-blue-200 hover:shadow-md transition-all duration-300">
            <div className="w-11 h-11 rounded-full bg-blue-50/80 flex items-center justify-center shrink-0 border border-blue-100">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div className="flex-1 pt-0.5 min-w-0">
              <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Chủ trì</h4>
              <div className="text-[15px] font-semibold text-gray-800 leading-snug">{item.chairman || <span className="text-gray-400 italic font-normal">Chưa xác định</span>}</div>
            </div>
          </div>

          {/* Địa điểm Block */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4.5 flex gap-4 items-start hover:border-emerald-200 hover:shadow-md transition-all duration-300">
            <div className="w-11 h-11 rounded-full bg-emerald-50/80 flex items-center justify-center shrink-0 border border-emerald-100">
              <MapPin className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="flex-1 pt-0.5 min-w-0">
              <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Địa điểm</h4>
              <div className="text-[15px] font-semibold text-gray-800 leading-snug">{item.location || <span className="text-gray-400 italic font-normal">Chưa xác định</span>}</div>
            </div>
          </div>

          {/* Thành phần tham dự Block */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4.5 flex gap-4 items-start hover:border-violet-200 hover:shadow-md transition-all duration-300">
            <div className="w-11 h-11 rounded-full bg-violet-50/80 flex items-center justify-center shrink-0 border border-violet-100">
              <Info className="w-5 h-5 text-violet-600" />
            </div>
            <div className="flex-1 pt-0.5 min-w-0">
              <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Thành phần tham dự</h4>
              {item.attendees && (item.attendees.startsWith('schedules/') || item.attendees.startsWith('file:')) ? (
                <button onClick={() => onViewPdf(getFileId(item.attendees!))} className="mt-2.5 flex items-start gap-3 p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/50 hover:bg-indigo-100 hover:border-indigo-200 transition-all duration-300 w-full text-left group shadow-sm">
                  <div className="p-2 bg-white rounded-lg shrink-0 border border-indigo-100 group-hover:scale-110 transition-transform shadow-sm mt-0.5">
                    <FileText className="w-4 h-4 text-indigo-600" />
                  </div>
                  <span className="font-bold text-sm text-indigo-800 flex-1 group-hover:underline break-words break-all leading-snug">{getOriginalFileName(item.attendees)}</span>
                </button>
              ) : (
                <div className="text-[15px] font-semibold text-gray-800 whitespace-pre-wrap leading-relaxed mt-1">{item.attendees || <span className="text-gray-400 italic font-normal">Không có thông tin</span>}</div>
              )}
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
export default function UserSchedule() {
  const { isManager, position, deptName } = getUserInfo();

  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [filterSession, setFilterSession] = useState('');
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState<WorkSchedule | null>(null);
  const [viewItem, setViewItem] = useState<WorkSchedule | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [viewPdfUrl, setViewPdfUrl] = useState<string | null>(null);

  const handleViewPdf = async (objectKey: string) => {
    setIsLoading(true);
    const res = await apiDownloadEmployeeScheduleAttachment(objectKey);
    setIsLoading(false);
    if (res.ok && res.url) {
      setViewPdfUrl(res.url);
    } else {
      showToast(res.message || 'Không thể tải file.', 'err');
    }
  };

  const days = getWeekDays(currentWeek);
  const startDate = toDateStr(days[0]);
  const endDate = toDateStr(days[6]);

  const showToast = (msg: string, type: 'ok' | 'err') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchSchedules = useCallback(async () => {
    setIsLoading(true);
    const res = await apiGetMyDepartmentSchedules({
      startDate, endDate,
      session: filterSession || undefined,
      pageSize: 200,
    });
    setSchedules(res.ok ? res.data : []);
    setIsLoading(false);
  }, [startDate, endDate, filterSession]);

  useEffect(() => { fetchSchedules(); }, [fetchSchedules]);

  useEffect(() => {
    if (isManager) {
      apiGetDepartmentEmployees().then(data => {
        if (Array.isArray(data)) setEmployees(data);
      });
    }
  }, [isManager]);

  const handleDelete = async (id: number) => {
    const res = await apiDeleteEmployeeSchedule(id);
    if (res.ok) { showToast('Đã xóa lịch thành công.', 'ok'); fetchSchedules(); }
    else showToast((res as any).message ?? 'Không thể xóa.', 'err');
    setDeleteId(null);
  };

  // Group by day
  const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ Nhật'];
  const todayStr = toDateStr(new Date());

  const groupedByDay = days.map((date, i) => ({
    date, dayLabel: dayNames[i],
    schedules: schedules
      .filter(s => s.scheduleDate.split('T')[0] === toDateStr(date))
      .sort((a, b) => {
        const order = ['Sáng', 'Chiều', 'Tối', 'Cả ngày'];
        return order.indexOf(a.session) - order.indexOf(b.session);
      }),
  }));

  const hasSchedules = schedules.length > 0;

  return (
    <div className="space-y-5">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg text-sm font-medium
          ${toast.type === 'ok' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast.type === 'ok' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          {toast.msg}
        </div>
      )}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up {
          animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          opacity: 0;
        }
      `}</style>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center gap-3">
            <Calendar className="w-7 h-7 text-indigo-600" />
            Lịch Công Tác Phòng Ban
          </h1>
          <p className="text-gray-500 text-sm mt-0.5 sm:ml-10">
            {deptName ? `Phòng: ${deptName}` : 'Lịch công tác của phòng bạn'}
            {position && <span className="ml-2 text-indigo-600 font-medium">· {position}</span>}
          </p>
        </div>
        {isManager && (
          <button onClick={() => { setEditItem(null); setShowModal(true); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-xl hover:bg-indigo-700 shadow-sm transition">
            <Plus className="w-4 h-4" /> Thêm lịch
          </button>
        )}
      </div>

      {/* Week nav + filter */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1">
          <button onClick={() => { const d = new Date(currentWeek); d.setDate(d.getDate() - 7); setCurrentWeek(d); }}
            className="p-1.5 rounded-lg border border-gray-300 hover:bg-gray-100">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-gray-700 min-w-[220px] text-center">
            {days[0].toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} –{' '}
            {days[6].toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
          </span>
          <button onClick={() => { const d = new Date(currentWeek); d.setDate(d.getDate() + 7); setCurrentWeek(d); }}
            className="p-1.5 rounded-lg border border-gray-300 hover:bg-gray-100">
            <ChevronRight className="w-4 h-4" />
          </button>
          <button onClick={() => setCurrentWeek(new Date())}
            className="ml-1 px-3 py-1 text-xs font-medium bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100">
            Tuần này
          </button>
        </div>
        <div className="ml-auto">
          <select value={filterSession} onChange={e => setFilterSession(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">Tất cả buổi</option>
            {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex justify-center py-20 bg-white rounded-xl shadow-sm">
          <Loader2 className="w-10 h-10 animate-spin text-indigo-500" />
        </div>
      ) : !hasSchedules ? (
        <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-gray-100">
          <Calendar className="w-14 h-14 text-gray-200 mx-auto mb-3" />
          <p className="text-gray-400 font-medium">Không có lịch công tác trong tuần này.</p>
          {isManager && (
            <button onClick={() => { setEditItem(null); setShowModal(true); }}
              className="mt-4 flex items-center gap-2 px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 mx-auto transition">
              <Plus className="w-4 h-4" /> Thêm lịch mới
            </button>
          )}
        </div>
      ) : (
        /* Calendar Table */
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="grid grid-cols-7 border-b bg-gray-50">
            {groupedByDay.map(({ date, dayLabel }, i) => {
              const isToday = toDateStr(date) === todayStr;
              return (
                <div key={i} className={`px-3 py-3 text-center border-r last:border-r-0 ${isToday ? 'bg-indigo-600 text-white' : ''}`}>
                  <div className={`text-xs font-semibold mb-1 ${isToday ? 'text-indigo-100' : 'text-gray-500'}`}>
                    {dayLabel}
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
                  ${isToday ? 'bg-indigo-50/30' : 'bg-white'}`}>
                  {daySchedules.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-xs text-gray-300 italic">Trống</div>
                  ) : daySchedules.map((sch, idx) => (
                    <div key={sch.id}
                      onClick={() => setViewItem(sch)}
                      style={{ 
                        animationDelay: `${(i * 0.05) + (idx * 0.03)}s`,
                        borderLeftWidth: '4px',
                        borderLeftColor: sch.session === 'Sáng' ? '#f59e0b' : sch.session === 'Chiều' ? '#0ea5e9' : sch.session === 'Tối' ? '#8b5cf6' : '#10b981'
                      }}
                      className={`rounded-xl border p-3 text-xs cursor-pointer hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:-translate-y-1 hover:border-indigo-300 transition-all duration-300 group relative animate-fade-in-up ${SESSION_COLORS[sch.session] ?? 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                      {/* Buổi badge */}
                      <div className="font-bold text-[10px] mb-2 uppercase tracking-wider bg-white/40 inline-block px-1.5 py-0.5 rounded shadow-sm opacity-90 border border-white/20">
                        {sch.session}{sch.startTime ? ` · ${formatTime(sch.startTime)}` : ''}
                      </div>
                      
                      {/* Nội dung */}
                      <div className="font-bold leading-relaxed mb-2 text-[13px] text-gray-900 break-words whitespace-pre-wrap">{sch.content}</div>
                      
                      {/* Thêm một đường gạch ngang mờ nếu có các thông tin phụ */}
                      {(sch.chairman || sch.location || sch.attendees) && (
                        <div className="h-px bg-gray-900/5 my-2 w-full"></div>
                      )}

                      <div className="space-y-1.5 text-[11px] font-medium text-gray-700 mt-1">
                        {/* Chủ trì */}
                        {sch.chairman && <div className="flex items-start gap-1.5"><span className="shrink-0 text-gray-500/80">👤</span> <span className="break-words leading-snug pt-0.5">{sch.chairman}</span></div>}
                        {/* Địa điểm */}
                        {sch.location && <div className="flex items-start gap-1.5"><span className="shrink-0 text-gray-500/80">📍</span> <span className="break-words leading-snug pt-0.5">{sch.location}</span></div>}
                        {/* Tham dự (Text) */}
                        {sch.attendees && !sch.attendees.startsWith('schedules/') && !sch.attendees.startsWith('file:') && (
                          <div className="flex items-start gap-1.5"><span className="shrink-0 text-gray-500/80">👥</span> <span className="break-words leading-snug pt-0.5">{sch.attendees}</span></div>
                        )}
                      </div>

                      {/* Giấy mời / Tham dự (File Đính Kèm) */}
                      {sch.attendees && (sch.attendees.startsWith('schedules/') || sch.attendees.startsWith('file:')) && (
                        <button
                          onClick={(e) => { e.stopPropagation(); handleViewPdf(getFileId(sch.attendees!)); }}
                          className="flex items-start gap-1.5 mt-2.5 font-bold hover:underline opacity-100 text-blue-700 w-full text-left break-all bg-blue-50/50 p-2 rounded-lg border border-blue-100/50 hover:bg-blue-100 hover:shadow-sm transition-all"
                        >
                          <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span className="leading-snug">{getOriginalFileName(sch.attendees)}</span>
                        </button>
                      )}
                      {/* Status */}
                      {sch.status !== 'Scheduled' && (
                        <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[9px] font-semibold ${STATUS_COLORS[sch.status]}`}>
                          {STATUS_LABELS[sch.status]}
                        </span>
                      )}
                      {/* Actions */}
                      {isManager && (
                        <div className="absolute top-1 right-1 hidden group-hover:flex gap-1" onClick={e => e.stopPropagation()}>
                          <button onClick={() => { setEditItem(sch); setShowModal(true); }}
                            className="p-1 bg-white rounded shadow-sm hover:bg-indigo-50 text-indigo-600">
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button onClick={() => setDeleteId(sch.id)}
                            className="p-1 bg-white rounded shadow-sm hover:bg-red-50 text-red-500">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-2 text-xs text-gray-500 items-center">
        <span className="text-gray-400">Buổi:</span>
        {SESSIONS.map(s => (
          <span key={s} className={`px-2 py-1 rounded-full font-medium ${SESSION_BADGE[s]}`}>{s}</span>
        ))}
        {isManager && (
          <span className="ml-auto text-gray-400 flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> Bạn có quyền thêm/sửa/xóa lịch
          </span>
        )}
      </div>

      {/* Delete Confirm */}
      {deleteId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-80 text-center">
            <Trash2 className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="font-bold text-gray-800 text-lg mb-2">Xác nhận xóa</h3>
            <p className="text-gray-500 text-sm mb-5">Mục lịch này sẽ bị xóa vĩnh viễn.</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteId(null)}
                className="flex-1 py-2 text-sm font-medium border border-gray-300 rounded-xl hover:bg-gray-50">Hủy</button>
              <button onClick={() => handleDelete(deleteId!)}
                className="flex-1 py-2 text-sm font-medium bg-red-600 text-white rounded-xl hover:bg-red-700">Xóa</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <ScheduleModal
          editItem={editItem}
          employees={employees}
          onClose={() => setShowModal(false)}
          onSaved={() => { fetchSchedules(); showToast(editItem ? 'Cập nhật thành công.' : 'Thêm lịch thành công.', 'ok'); }}
          onViewPdf={handleViewPdf}
        />
      )}

      {/* Modal Xem Chi Tiết */}
      {viewItem && (
        <ScheduleDetailModal 
          item={viewItem} 
          onClose={() => setViewItem(null)} 
          onViewPdf={handleViewPdf}
        />
      )}

      {/* PDF Viewer Modal */}
      {viewPdfUrl && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b bg-gray-50">
              <div className="flex items-center gap-4">
                <h3 className="font-bold text-gray-800">Xem văn bản đính kèm</h3>
                <a href={viewPdfUrl} target="_blank" rel="noreferrer" className="text-sm text-blue-600 hover:underline"> Mở thẻ mới </a>
                <a href={viewPdfUrl} download="GiayMoi.pdf" className="text-sm text-blue-600 hover:underline"> Tải xuống </a>
              </div>
              <button onClick={() => setViewPdfUrl(null)} className="p-1 hover:bg-gray-200 rounded text-gray-500 hover:text-gray-800 transition">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 bg-gray-100">
              <object data={viewPdfUrl} type="application/pdf" className="w-full h-full border-0">
                <iframe src={viewPdfUrl} className="w-full h-full border-0" title="PDF Viewer" />
              </object>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
