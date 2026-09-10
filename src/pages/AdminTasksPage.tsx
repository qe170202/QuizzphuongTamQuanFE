import React, { useState, useEffect, useCallback } from 'react';
import { PlusCircle, Search, Loader2, CheckCircle, Clock, AlertTriangle, XCircle, Eye } from 'lucide-react';
import { apiGetEmployees, apiGetDepartments } from '../api';

const authHeaders = () => {
  const token = localStorage.getItem('auth_token');
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
};

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  Pending:    { label: 'Chờ xử lý',  color: 'bg-yellow-100 text-yellow-800' },
  InProgress: { label: 'Đang làm',   color: 'bg-blue-100 text-blue-800' },
  Completed:  { label: 'Hoàn thành', color: 'bg-green-100 text-green-800' },
  Rejected:   { label: 'Trả lại',    color: 'bg-red-100 text-red-800' },
  Overdue:    { label: 'Trễ hạn',    color: 'bg-orange-100 text-orange-800' },
};

const PRIORITY_COLOR: Record<string, string> = {
  High: 'border-l-red-500', Normal: 'border-l-blue-400', Low: 'border-l-gray-300'
};

export default function AdminTasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [keyword, setKeyword] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', assignedToEmployeeId: '', departmentId: '', priority: 'Normal', dueDate: '', description: '', sourceType: 'KhoiLuong' });
  const [saving, setSaving] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [taskDetail, setTaskDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusForm, setStatusForm] = useState({ status: '', rejectionReason: '' });
  const [showStatusForm, setShowStatusForm] = useState(false);
  const pageSize = 15;

  useEffect(() => {
    apiGetEmployees().then(setEmployees);
    apiGetDepartments().then(setDepartments);
  }, []);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    const q = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (filterStatus) q.append('status', filterStatus);
    if (filterDept) q.append('departmentId', filterDept);
    if (keyword) q.append('keyword', keyword);
    const res = await fetch(`/api/admin/tasks?${q}`, { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (json?.success) { setTasks(json.data?.items ?? []); setTotal(json.data?.totalCount ?? 0); }
    setIsLoading(false);
  }, [page, filterStatus, filterDept, keyword]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    const res = await fetch('/api/admin/tasks', { method: 'POST', headers: authHeaders(), body: JSON.stringify({ ...form, assignedToEmployeeId: +form.assignedToEmployeeId, departmentId: +form.departmentId, dueDate: form.dueDate || null }) });
    const json = await res.json().catch(() => null);
    setSaving(false);
    if (json?.success) { setShowCreate(false); setForm({ title: '', assignedToEmployeeId: '', departmentId: '', priority: 'Normal', dueDate: '', description: '', sourceType: 'KhoiLuong' }); fetchTasks(); }
    else alert(json?.message || 'Lỗi tạo nhiệm vụ');
  };

  const openDetail = async (task: any) => {
    setSelectedTask(task); setDetailLoading(true); setShowStatusForm(false);
    const res = await fetch(`/api/admin/tasks/${task.id}`, { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (json?.success) setTaskDetail(json.data);
    setDetailLoading(false);
  };

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/tasks/${taskDetail.id}/status`, { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({ status: statusForm.status, rejectionReason: statusForm.rejectionReason || null }) });
    const json = await res.json().catch(() => null);
    if (json?.success) { setShowStatusForm(false); setTaskDetail(json.data); fetchTasks(); }
    else alert(json?.message || 'Lỗi cập nhật');
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div><h1 className="text-2xl font-bold text-gray-800">Quản Lý Nhiệm Vụ</h1><p className="text-sm text-gray-500">Tổng: {total} nhiệm vụ</p></div>
        <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-sm">
          <PlusCircle className="w-5 h-5" /> Giao nhiệm vụ mới
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Tìm tên, mã NV..." value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-md text-sm" />
        </div>
        <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="border border-gray-300 rounded-md px-3 py-2 text-sm">
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select value={filterDept} onChange={e => { setFilterDept(e.target.value); setPage(1); }} className="border border-gray-300 rounded-md px-3 py-2 text-sm">
          <option value="">Tất cả phòng ban</option>
          {departments.map(d => <option key={d.id} value={d.id}>{d.departmentName}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>{['Mã', 'Tên Nhiệm Vụ', 'Mảng Hồ Sơ', 'Cán Bộ', 'Trạng Thái', 'Tiến Độ', 'Hạn Chót', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {tasks.map(t => {
                  const st = STATUS_MAP[t.status] ?? { label: t.status, color: 'bg-gray-100 text-gray-600' };
                  const catColor = t.taskCategoryColor || '#6366f1';
                  return (
                    <tr key={t.id} className={`hover:bg-gray-50 border-l-4 ${PRIORITY_COLOR[t.priority] ?? 'border-l-gray-300'}`}>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500 whitespace-nowrap">{t.taskCode}</td>
                      <td className="px-4 py-3"><div className="font-medium text-gray-900 max-w-xs truncate">{t.title}</div>
                        {t.isOverdue && <span className="text-xs text-red-500">⚠ Trễ hạn</span>}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {t.taskCategoryName ? (
                          <span 
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-bold border"
                            style={{
                              backgroundColor: `${catColor}15`,
                              color: catColor,
                              borderColor: `${catColor}30`
                            }}
                          >
                            📁 {t.taskCategoryName}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs italic">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{t.assignedToName}</td>
                      <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${st.color}`}>{st.label}</span></td>
                      <td className="px-4 py-3">
                        {t.latestProgress != null ? (
                          <div className="flex items-center gap-2"><div className="w-16 bg-gray-200 rounded-full h-1.5"><div className="bg-blue-500 h-1.5 rounded-full" style={{ width: `${t.latestProgress}%` }} /></div>
                            <span className="text-xs text-gray-600">{t.latestProgress}%</span></div>
                        ) : <span className="text-gray-400 text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">{t.dueDate ? new Date(t.dueDate).toLocaleDateString('vi-VN') : '—'}</td>
                      <td className="px-4 py-3">
                        <button onClick={() => openDetail(t)} className="p-1.5 text-blue-600 hover:bg-blue-50 rounded" title="Xem chi tiết"><Eye className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200">
            <span className="text-sm text-gray-500">Trang {page}/{totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 border rounded text-sm disabled:opacity-40">Trước</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 border rounded text-sm disabled:opacity-40">Sau</button>
            </div>
          </div>
        )}
      </div>

      {/* Create Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b font-bold text-lg">Giao Nhiệm Vụ Mới</div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div><label className="block text-sm font-medium mb-1">Tên nhiệm vụ *</label>
                <input required className="w-full border rounded-md px-3 py-2 text-sm" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} /></div>
              <div className="grid grid-cols-2 gap-4">
                <div><label className="block text-sm font-medium mb-1">Cán bộ *</label>
                  <select required className="w-full border rounded-md px-3 py-2 text-sm" value={form.assignedToEmployeeId} onChange={e => setForm(f => ({ ...f, assignedToEmployeeId: e.target.value }))}>
                    <option value="">-- Chọn --</option>{employees.map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}</select></div>
                <div><label className="block text-sm font-medium mb-1">Phòng ban *</label>
                  <select required className="w-full border rounded-md px-3 py-2 text-sm" value={form.departmentId} onChange={e => setForm(f => ({ ...f, departmentId: e.target.value }))}>
                    <option value="">-- Chọn --</option>{departments.map(d => <option key={d.id} value={d.id}>{d.departmentName}</option>)}</select></div>
                <div><label className="block text-sm font-medium mb-1">Độ ưu tiên</label>
                  <select className="w-full border rounded-md px-3 py-2 text-sm" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                    <option value="High">Cao</option><option value="Normal">Thường</option><option value="Low">Thấp</option></select></div>
                <div><label className="block text-sm font-medium mb-1">Hạn chót</label>
                  <input type="datetime-local" className="w-full border rounded-md px-3 py-2 text-sm" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} /></div>
                <div><label className="block text-sm font-medium mb-1">Nguồn việc</label>
                  <select className="w-full border rounded-md px-3 py-2 text-sm" value={form.sourceType} onChange={e => setForm(f => ({ ...f, sourceType: e.target.value }))}>
                    <option value="KhoiLuong">Kế hoạch công tác</option><option value="VanBan">Văn bản chỉ đạo</option>
                    <option value="LanhDao">Lãnh đạo giao</option><option value="HoSo">Hồ sơ chuyên môn</option></select></div>
              </div>
              <div><label className="block text-sm font-medium mb-1">Mô tả</label>
                <textarea rows={2} className="w-full border rounded-md px-3 py-2 text-sm" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} /></div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 border rounded-lg text-sm">Hủy</button>
                <button type="submit" disabled={saving} className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm disabled:opacity-50">{saving ? 'Đang lưu...' : 'Giao nhiệm vụ'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b flex justify-between items-center">
              <h2 className="font-bold text-lg">Chi Tiết Nhiệm Vụ</h2>
              <button onClick={() => { setSelectedTask(null); setTaskDetail(null); setShowStatusForm(false); }} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
            </div>
            {detailLoading ? <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div> : taskDetail && (
              <div className="p-6 space-y-5">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500">Mã:</span> <span className="font-mono">{taskDetail.taskCode}</span></div>
                  <div><span className="text-gray-500">Trạng thái:</span> <span className={`ml-1 px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_MAP[taskDetail.status]?.color}`}>{STATUS_MAP[taskDetail.status]?.label}</span></div>
                  <div><span className="text-gray-500">Cán bộ:</span> <strong className="ml-1">{taskDetail.assignedToName}</strong></div>
                  <div><span className="text-gray-500">Hạn:</span> <span className="ml-1">{taskDetail.dueDate ? new Date(taskDetail.dueDate).toLocaleDateString('vi-VN') : '—'}</span></div>
                  {taskDetail.taskCategoryName && (
                    <div className="col-span-2">
                      <span className="text-gray-500">Mảng hồ sơ:</span>
                      <span 
                        className="ml-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-xs font-bold border"
                        style={{
                          backgroundColor: `${taskDetail.taskCategoryColor || '#6366f1'}15`,
                          color: taskDetail.taskCategoryColor || '#6366f1',
                          borderColor: `${taskDetail.taskCategoryColor || '#6366f1'}30`
                        }}
                      >
                        📁 {taskDetail.taskCategoryName}
                      </span>
                    </div>
                  )}
                  <div className="col-span-2"><span className="text-gray-500">Tên:</span> <strong className="ml-1">{taskDetail.title}</strong></div>
                  {taskDetail.description && <div className="col-span-2 text-gray-600">{taskDetail.description}</div>}
                </div>

                {taskDetail.progresses?.length > 0 && (
                  <div><h3 className="font-semibold text-gray-700 mb-2">Lịch Sử Tiến Độ</h3>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto">
                      {taskDetail.progresses.map((p: any) => (
                        <div key={p.id} className="flex items-center gap-3 text-sm bg-gray-50 rounded p-2">
                          <span className="font-bold text-blue-600 w-10">{p.progressPercent}%</span>
                          <span className="flex-1 text-gray-600">{p.note}</span>
                          <span className="text-gray-400 text-xs">{new Date(p.createdAt).toLocaleDateString('vi-VN')}</span>
                        </div>
                      ))}</div></div>
                )}

                {taskDetail.evidences?.length > 0 && (
                  <div><h3 className="font-semibold text-gray-700 mb-2">Minh Chứng ({taskDetail.evidences.length})</h3>
                    <div className="space-y-1.5">
                      {taskDetail.evidences.map((e: any) => (
                        <div key={e.id} className="flex justify-between items-center bg-blue-50 rounded p-2 text-sm">
                          <span className="text-blue-700 font-medium">{e.fileName}</span>
                          {e.downloadUrl && <a href={e.downloadUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline text-xs">Tải xuống</a>}
                        </div>
                      ))}</div></div>
                )}

                {taskDetail.status !== 'Completed' && (
                  <div className="border-t pt-4">
                    {!showStatusForm ? (
                      <button onClick={() => setShowStatusForm(true)} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">Duyệt / Trả lại / Cập nhật</button>
                    ) : (
                      <form onSubmit={handleStatusChange} className="space-y-3">
                        <select required className="w-full border rounded-md px-3 py-2 text-sm" value={statusForm.status} onChange={e => setStatusForm(f => ({ ...f, status: e.target.value }))}>
                          <option value="">-- Chọn trạng thái mới --</option>
                          <option value="InProgress">Đang thực hiện</option>
                          <option value="Completed">Duyệt hoàn thành</option>
                          <option value="Rejected">Trả lại</option>
                        </select>
                        {statusForm.status === 'Rejected' && <input placeholder="Lý do trả lại..." className="w-full border rounded px-3 py-2 text-sm" value={statusForm.rejectionReason} onChange={e => setStatusForm(f => ({ ...f, rejectionReason: e.target.value }))} />}
                        <div className="flex gap-2">
                          <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm">Xác nhận</button>
                          <button type="button" onClick={() => setShowStatusForm(false)} className="px-4 py-2 border rounded-lg text-sm">Hủy</button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
