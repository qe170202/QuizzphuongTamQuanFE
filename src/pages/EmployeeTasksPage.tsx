import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { PlusCircle, Clock, CheckCircle, CheckCircle2, AlertTriangle, AlertCircle, Info, Eye, Upload, Loader2, Tag, Calendar, Paperclip, X, FileText, Check } from 'lucide-react';
import FileUploader from '../components/FileUploader';
import EvidenceList from '../components/EvidenceList';
import { apiGetDepartmentTaskCategories, apiSelfDeclareTask } from '../api';
import { TaskCategory } from '../types';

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

const PRIORITY_MAP: Record<string, { label: string; color: string }> = {
  Low:    { label: 'Thấp',      color: 'bg-gray-100 text-gray-700' },
  Medium: { label: 'Thường',    color: 'bg-blue-50 text-blue-700' },
  Normal: { label: 'Thường',    color: 'bg-blue-50 text-blue-700' },
  High:   { label: 'Cao',       color: 'bg-amber-50 text-amber-700' },
  Urgent: { label: 'Khẩn cấp',  color: 'bg-red-50 text-red-700' },
};

export default function EmployeeTasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [taskDetail, setTaskDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'detail' | 'progress' | 'evidence'>('detail');
  const [progressForm, setProgressForm] = useState({ progressPercent: '', note: '' });
  const [savingProgress, setSavingProgress] = useState(false);
  const pageSize = 10;

  // Categories & Self-Declaration State
  const [categories, setCategories] = useState<TaskCategory[]>([]);
  const [showDeclareModal, setShowDeclareModal] = useState(false);
  const [declareForm, setDeclareForm] = useState({
    title: '',
    taskCategoryId: '',
    priority: 'Normal',
    startDate: new Date().toISOString().substring(0, 10),
    dueDate: '',
    maxScore: '10',
    description: '',
  });
  const [declareFiles, setDeclareFiles] = useState<File[]>([]);
  const [declaring, setDeclaring] = useState(false);
  const [previewingFileId, setPreviewingFileId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  // Toast notifications
  const [toasts, setToasts] = useState<Array<{ id: number; message: string; type: 'success' | 'error' | 'info'; title?: string }>>([]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success', title?: string) => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type, title }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: number) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const cats = await apiGetDepartmentTaskCategories();
      setCategories(cats);
    } catch {
      // Ignored
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    const q = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (filterStatus) q.append('status', filterStatus);
    const res = await fetch(`/api/employee/tasks?${q}`, { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (json?.success) { setTasks(json.data?.items ?? []); setTotal(json.data?.totalCount ?? 0); }
    setIsLoading(false);
  }, [page, filterStatus]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const openDetail = async (task: any) => {
    setSelectedTask(task); setActiveTab('detail'); setDetailLoading(true);
    const res = await fetch(`/api/employee/tasks/${task.id}`, { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (json?.success) setTaskDetail(json.data);
    setDetailLoading(false);
  };

  const refreshDetail = async () => {
    if (!taskDetail) return;
    const res = await fetch(`/api/employee/tasks/${taskDetail.id}`, { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (json?.success) setTaskDetail(json.data);
  };

  const handleAddProgress = async (e: React.FormEvent) => {
    e.preventDefault(); setSavingProgress(true);
    const res = await fetch(`/api/employee/tasks/${taskDetail.id}/progress`, { method: 'POST', headers: authHeaders(), body: JSON.stringify({ progressPercent: +progressForm.progressPercent, note: progressForm.note }) });
    const json = await res.json().catch(() => null);
    setSavingProgress(false);
    if (json?.success) {
      setProgressForm({ progressPercent: '', note: '' });
      refreshDetail();
      fetchTasks();
      showToast('Cập nhật tiến độ thành công.', 'success');
    } else {
      showToast(json?.message || 'Lỗi cập nhật tiến độ', 'error');
    }
  };

  // Self-Declare Task Submit
  const handleDeclareSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!declareForm.title.trim()) {
      showToast('Vui lòng nhập tên nhiệm vụ.', 'error', 'Thiếu thông tin');
      return;
    }
    setDeclaring(true);

    const uploadedSourceRefs: string[] = [];
    const token = localStorage.getItem('auth_token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    if (declareFiles.length > 0) {
      try {
        for (const file of declareFiles) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('module', 'tasks');
          const uploadRes = await fetch('/api/files/upload', { method: 'POST', headers, body: formData });
          if (!uploadRes.ok) throw new Error();
          const uploadJson = await uploadRes.json();
          uploadedSourceRefs.push(`file:${uploadJson.id}:${file.name}`);
        }
      } catch {
        setDeclaring(false);
        showToast('Lỗi tải file đính kèm khởi tạo. Vui lòng kiểm tra dung lượng hoặc thử lại.', 'error', 'Lỗi tệp');
        return;
      }
    }

    const payload = {
      title: declareForm.title.trim(),
      description: declareForm.description ? declareForm.description.trim() : undefined,
      taskCategoryId: declareForm.taskCategoryId ? +declareForm.taskCategoryId : null,
      priority: declareForm.priority,
      startDate: declareForm.startDate ? new Date(declareForm.startDate).toISOString() : null,
      dueDate: declareForm.dueDate ? new Date(declareForm.dueDate).toISOString() : null,
      maxScore: declareForm.maxScore ? +declareForm.maxScore : 10,
      sourceReference: uploadedSourceRefs.length > 0 ? uploadedSourceRefs.join('|') : undefined,
    };

    const res = await apiSelfDeclareTask(payload);
    setDeclaring(false);
    if (res.ok) {
      setShowDeclareModal(false);
      setDeclareForm({
        title: '',
        taskCategoryId: '',
        priority: 'Normal',
        startDate: new Date().toISOString().substring(0, 10),
        dueDate: '',
        maxScore: '10',
        description: '',
      });
      setDeclareFiles([]);
      fetchTasks();
      showToast('Tự khai báo nhiệm vụ thành công! Trưởng phòng sẽ nhận được thông tin để theo dõi.', 'success', 'Thành công');
    } else {
      showToast(res.message || 'Lỗi khi khai báo nhiệm vụ', 'error', 'Thất bại');
    }
  };

  const handlePreviewFile = async (e: React.MouseEvent, fileId: string) => {
    e.preventDefault();
    setPreviewingFileId(fileId);
    try {
      const res = await fetch(`/api/files/${fileId}/download`, { headers: authHeaders() });
      if (!res.ok) throw new Error('Cannot fetch file');
      const blob = await res.blob();
      const fileType = blob.type || 'application/pdf';
      const fileBlob = new Blob([blob], { type: fileType });
      const url = window.URL.createObjectURL(fileBlob);
      setPreviewUrl(url);
    } catch {
      showToast('Không thể xem file lúc này. Vui lòng thử lại sau.', 'error', 'Lỗi tệp');
    } finally {
      setPreviewingFileId(null);
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight flex items-center gap-2.5">
            <span className="w-2.5 h-6 bg-blue-600 rounded-full"></span>
            Nhiệm Vụ Của Tôi
          </h1>
          <p className="text-sm text-gray-500 mt-1">Tổng cộng: <strong className="text-gray-700">{total}</strong> nhiệm vụ được giao và tự khai báo</p>
        </div>
        <button
          onClick={() => {
            setDeclareForm({
              title: '',
              taskCategoryId: '',
              priority: 'Normal',
              startDate: new Date().toISOString().substring(0, 10),
              dueDate: '',
              maxScore: '10',
              description: '',
            });
            setDeclareFiles([]);
            setShowDeclareModal(true);
          }}
          className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-sm shrink-0 active:scale-95"
        >
          <PlusCircle className="w-4 h-4" />
          <span>+ Tự khai báo nhiệm vụ</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white p-3 rounded-xl border border-gray-100 flex gap-2 flex-wrap shadow-sm">
        {['', 'Pending', 'InProgress', 'Completed', 'Overdue', 'Rejected'].map(s => (
          <button key={s} onClick={() => { setFilterStatus(s); setPage(1); }}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${filterStatus === s ? 'bg-blue-600 text-white shadow-sm' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>
            {s === '' ? 'Tất cả' : STATUS_MAP[s]?.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tasks.map(task => {
            const st = STATUS_MAP[task.status] ?? { label: task.status, color: 'bg-gray-100 text-gray-600' };
            const overdue = task.isOverdue;
            return (
              <div key={task.id} className={`bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-all cursor-pointer ${overdue ? 'border-red-200' : 'border-gray-100'}`}
                onClick={() => openDetail(task)}>
                <div className="flex justify-between items-start gap-2 mb-2.5">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-bold text-gray-800 text-sm line-clamp-2">{task.title}</h3>
                      {task.isSelfReported && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                          📝 Tự khai báo
                        </span>
                      )}
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold whitespace-nowrap ${st.color}`}>{st.label}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                  <span className="font-mono text-gray-400 font-medium">{task.taskCode}</span>
                  {task.taskCategoryName && (
                    <span 
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-bold border"
                      style={{
                        backgroundColor: `${task.taskCategoryColor || '#3b82f6'}15`,
                        color: task.taskCategoryColor || '#3b82f6',
                        borderColor: `${task.taskCategoryColor || '#3b82f6'}30`
                      }}
                    >
                      📁 {task.taskCategoryName}
                    </span>
                  )}
                </div>

                {task.latestProgress != null && (
                  <div className="mb-3">
                    <div className="flex justify-between text-xs text-gray-500 mb-1.5 font-medium"><span>Tiến độ thực hiện</span><span className="font-bold text-blue-600">{task.latestProgress}%</span></div>
                    <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden"><div className="bg-blue-600 h-2 rounded-full transition-all" style={{ width: `${task.latestProgress}%` }} /></div>
                  </div>
                )}

                <div className="flex justify-between items-center text-xs text-gray-500 pt-2 border-t border-gray-50">
                  <span className={overdue ? 'text-red-500 font-bold flex items-center gap-1' : 'flex items-center gap-1'}>
                    <Clock className="w-3.5 h-3.5" />
                    {task.dueDate ? `Hạn: ${new Date(task.dueDate).toLocaleDateString('vi-VN')}` : 'Không thời hạn'}
                  </span>
                  {task.maxScore != null && <span className="font-medium text-gray-600">Điểm: <strong>{task.maxScore}</strong></span>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tasks.length === 0 && !isLoading && (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
          <FileText className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-gray-700">Chưa có nhiệm vụ nào</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">Bạn có thể bấm nút "+ Tự khai báo nhiệm vụ" ở trên để chủ động báo cáo các đầu việc của mình.</p>
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex justify-center gap-2 pt-2">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3.5 py-1.5 border border-gray-200 rounded-xl text-xs font-bold disabled:opacity-40 bg-white">Trước</button>
          <span className="px-3.5 py-1.5 text-xs font-bold text-gray-600">Trang {page}/{totalPages}</span>
          <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3.5 py-1.5 border border-gray-200 rounded-xl text-xs font-bold disabled:opacity-40 bg-white">Sau</button>
        </div>
      )}

      {/* Detail Modal */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto border border-gray-100">
            <div className="px-6 py-4 border-b flex justify-between items-center bg-gray-50/50">
              <h2 className="font-black text-gray-800 text-lg flex items-center gap-2">
                <span className="w-2 h-5 bg-blue-600 rounded-full"></span>
                Chi Tiết Nhiệm Vụ
              </h2>
              <button onClick={() => { setSelectedTask(null); setTaskDetail(null); }} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 text-sm font-bold">✕</button>
            </div>

            {/* Tabs */}
            <div className="flex border-b bg-gray-50/30 px-6">
              {[['detail', 'Thông Tin'], ['progress', 'Cập Nhật Tiến Độ'], ['evidence', 'Minh Chứng']].map(([key, label]) => (
                <button key={key} onClick={() => setActiveTab(key as any)}
                  className={`py-3 px-4 text-xs font-bold border-b-2 transition-colors ${activeTab === key ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
                  {label}
                </button>
              ))}
            </div>

            {detailLoading ? <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-blue-500" /></div> : taskDetail && (
              <div className="p-6">
                {activeTab === 'detail' && (
                  <div className="space-y-4 text-sm">
                    {taskDetail.isSelfReported && (
                      <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 flex items-center gap-2.5 text-amber-800 text-xs font-bold shadow-xs">
                        <span className="text-base">📝</span>
                        <div>
                          <span className="block font-bold">Nhiệm vụ tự khai báo</span>
                          <span className="text-[11px] font-medium text-amber-700">Nhiệm vụ do bạn tự khai báo và cập nhật tiến độ cho Trưởng phòng theo dõi.</span>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-3 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                      <div><span className="text-gray-400 text-xs font-medium block">Mã nhiệm vụ</span> <span className="font-mono font-bold text-gray-700">{taskDetail.taskCode}</span></div>
                      <div><span className="text-gray-400 text-xs font-medium block">Trạng thái</span> <span className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${STATUS_MAP[taskDetail.status]?.color}`}>{STATUS_MAP[taskDetail.status]?.label}</span></div>
                      <div><span className="text-gray-400 text-xs font-medium block">Hạn chót</span> <span className="font-semibold text-gray-700">{taskDetail.dueDate ? new Date(taskDetail.dueDate).toLocaleDateString('vi-VN') : '—'}</span></div>
                      <div><span className="text-gray-400 text-xs font-medium block">Điểm tối đa</span> <span className="font-semibold text-gray-700">{taskDetail.maxScore ?? '—'}</span></div>
                      
                      {taskDetail.taskCategoryName && (
                        <div className="col-span-2 pt-1 border-t border-gray-100">
                          <span className="text-gray-400 text-xs font-medium block mb-1">Mảng hồ sơ công việc</span>
                          <span 
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border"
                            style={{
                              backgroundColor: `${taskDetail.taskCategoryColor || '#3b82f6'}15`,
                              color: taskDetail.taskCategoryColor || '#3b82f6',
                              borderColor: `${taskDetail.taskCategoryColor || '#3b82f6'}30`
                            }}
                          >
                            📁 {taskDetail.taskCategoryName}
                          </span>
                        </div>
                      )}
                      {taskDetail.achievedScore && <div><span className="text-gray-400 text-xs font-medium block">Điểm đạt được</span> <span className="font-black text-green-600">{taskDetail.achievedScore}</span></div>}
                    </div>

                    <div>
                      <span className="text-gray-400 text-xs font-medium block mb-1">Tên nhiệm vụ</span>
                      <div className="font-bold text-gray-800 bg-white p-3 rounded-xl border border-gray-100">{taskDetail.title}</div>
                    </div>

                    {taskDetail.description && (
                      <div>
                        <span className="text-gray-400 text-xs font-medium block mb-1">Mô tả chi tiết</span>
                        <div className="bg-gray-50 rounded-xl p-3.5 text-gray-700 whitespace-pre-wrap text-xs leading-relaxed border border-gray-100">{taskDetail.description}</div>
                      </div>
                    )}

                    {/* Initial Attached Files */}
                    {taskDetail.sourceReference && taskDetail.sourceReference.includes('file:') && (
                      <div>
                        <span className="text-gray-400 text-xs font-medium block mb-1.5">Tài liệu / Nguồn việc đính kèm ban đầu</span>
                        <div className="space-y-2">
                          {taskDetail.sourceReference.split('|').filter((r: string) => r.includes('file:')).map((ref: string, idx: number) => {
                            const fileId = ref.split(':')[1];
                            const fileName = ref.split(':')[2] || 'Tài liệu đính kèm';
                            return (
                              <div 
                                key={idx}
                                onClick={(e) => handlePreviewFile(e, fileId)}
                                className="flex items-center justify-between p-3 bg-blue-50/60 hover:bg-blue-100/80 border border-blue-100 rounded-xl cursor-pointer transition-colors"
                              >
                                <div className="flex items-center gap-2.5 text-blue-800">
                                  <Paperclip className="w-4 h-4 text-blue-600 shrink-0" />
                                  <span className="text-xs font-bold truncate max-w-sm">{fileName}</span>
                                </div>
                                <div className="text-blue-600 bg-white p-1 rounded-lg border border-blue-200">
                                  {previewingFileId === fileId ? <Loader2 className="w-4 h-4 animate-spin" /> : <Eye className="w-4 h-4" />}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {taskDetail.rejectionReason && taskDetail.status === 'Rejected' && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-red-700">
                        <strong className="block text-xs uppercase font-bold mb-1">Lý do trả lại:</strong>
                        <p className="text-xs leading-relaxed">{taskDetail.rejectionReason}</p>
                      </div>
                    )}
                  </div>
                )}

                {activeTab === 'progress' && (
                  <div className="space-y-4">
                    {taskDetail.status !== 'Completed' && taskDetail.status !== 'Rejected' && (
                      <form onSubmit={handleAddProgress} className="bg-blue-50/60 rounded-xl p-4 border border-blue-100 space-y-3">
                        <h3 className="font-bold text-blue-900 text-xs uppercase tracking-wider">Cập nhật tiến độ mới</h3>
                        <div className="flex items-center gap-3">
                          <input type="number" min={0} max={100} required placeholder="%" className="w-24 border border-blue-200 rounded-xl px-3 py-2 text-sm bg-white font-bold text-blue-700"
                            value={progressForm.progressPercent} onChange={e => setProgressForm(f => ({ ...f, progressPercent: e.target.value }))} />
                          <span className="text-xs text-gray-600 font-semibold">% Hoàn thành</span>
                        </div>
                        <textarea rows={2} placeholder="Ghi chú kết quả, khó khăn hoặc nội dung đã hoàn thành..." className="w-full border border-blue-200 rounded-xl px-3 py-2 text-xs bg-white resize-y"
                          value={progressForm.note} onChange={e => setProgressForm(f => ({ ...f, note: e.target.value }))} />
                        <button type="submit" disabled={savingProgress} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50 shadow-sm">
                          {savingProgress ? 'Đang lưu...' : 'Lưu tiến độ'}
                        </button>
                      </form>
                    )}
                    <div className="space-y-2">
                      {(taskDetail.progresses ?? []).map((p: any) => (
                        <div key={p.id} className="flex items-center gap-3 text-xs bg-gray-50 border border-gray-100 rounded-xl p-3">
                          <span className="font-black text-blue-600 w-12 bg-blue-50 py-1 text-center rounded-lg">{p.progressPercent}%</span>
                          <span className="flex-1 text-gray-700 font-medium">{p.note || '—'}</span>
                          <span className="text-gray-400 text-[11px] whitespace-nowrap">{new Date(p.createdAt).toLocaleDateString('vi-VN')}</span>
                        </div>
                      ))}
                      {(!taskDetail.progresses || taskDetail.progresses.length === 0) && <p className="text-xs text-gray-400 italic text-center py-6">Chưa có cập nhật tiến độ nào.</p>}
                    </div>
                  </div>
                )}

                {activeTab === 'evidence' && (
                  <div className="space-y-4">
                    {taskDetail.status !== 'Completed' && taskDetail.status !== 'Rejected' && (
                      <FileUploader taskId={taskDetail.id} onUploadSuccess={refreshDetail} />
                    )}
                    <EvidenceList taskId={taskDetail.id} evidences={taskDetail.evidences ?? []} onDeleteSuccess={refreshDetail}
                      canDelete={taskDetail.status !== 'Completed' && taskDetail.status !== 'Rejected'} />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Tự Khai Báo Nhiệm Vụ */}
      {showDeclareModal && createPortal(
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-xs flex items-center justify-center z-[100] p-4 transition-opacity duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden border border-white/20 animate-fade-in-up flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-sm">
                  📝
                </div>
                <div>
                  <h2 className="font-black text-gray-800 text-base">Tự Khai Báo Nhiệm Vụ Mới</h2>
                  <p className="text-xs text-gray-500">Chủ động đăng ký công việc để Trưởng phòng theo dõi & ghi nhận điểm</p>
                </div>
              </div>
              <button 
                onClick={() => setShowDeclareModal(false)} 
                className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-red-500 hover:text-white transition-colors font-bold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleDeclareSubmit} className="p-6 overflow-y-auto space-y-4 text-sm flex-1">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                  Tên nhiệm vụ / Công việc <span className="text-red-500">*</span>
                </label>
                <textarea 
                  required 
                  rows={2} 
                  maxLength={500}
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                  placeholder="Ví dụ: Xử lý hồ sơ người có công tháng 10, Khảo sát cơ sở y tế xã..."
                  value={declareForm.title}
                  onChange={e => setDeclareForm(f => ({ ...f, title: e.target.value }))}
                />
              </div>

              {/* Mảng hồ sơ công việc */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-gray-50/50 p-4 rounded-xl border border-gray-100">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-blue-600" /> Mảng hồ sơ công việc
                  </label>
                  <select 
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                    value={declareForm.taskCategoryId}
                    onChange={e => setDeclareForm(f => ({ ...f, taskCategoryId: e.target.value }))}
                  >
                    <option value="">-- Chưa phân mảng hồ sơ --</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>
                        📁 {c.name} {c.code ? `(${c.code})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                    Mức độ ưu tiên
                  </label>
                  <select 
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:ring-2 focus:ring-blue-500 bg-white font-medium"
                    value={declareForm.priority}
                    onChange={e => setDeclareForm(f => ({ ...f, priority: e.target.value }))}
                  >
                    <option value="Normal">Bình thường</option>
                    <option value="Low">Thấp</option>
                    <option value="High">Ưu tiên cao</option>
                    <option value="Urgent">Khẩn cấp</option>
                  </select>
                </div>
              </div>

              {/* Thời hạn & Điểm */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-gray-500" /> Ngày bắt đầu
                  </label>
                  <input 
                    type="date"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-500 font-medium"
                    value={declareForm.startDate}
                    onChange={e => setDeclareForm(f => ({ ...f, startDate: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-gray-500" /> Hạn hoàn thành
                  </label>
                  <input 
                    type="date"
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-500 font-medium"
                    value={declareForm.dueDate}
                    onChange={e => setDeclareForm(f => ({ ...f, dueDate: e.target.value }))}
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                    Điểm số dự kiến
                  </label>
                  <input 
                    type="number"
                    min={1}
                    max={100}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs bg-white focus:ring-2 focus:ring-blue-500 font-bold text-blue-600"
                    value={declareForm.maxScore}
                    onChange={e => setDeclareForm(f => ({ ...f, maxScore: e.target.value }))}
                  />
                </div>
              </div>

              {/* File đính kèm khởi tạo */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5 flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 text-blue-600" /> Tài liệu đính kèm ban đầu (tùy chọn)
                </label>
                <input 
                  type="file" 
                  multiple
                  className="w-full border border-dashed border-gray-300 rounded-xl px-3 py-2.5 text-xs text-gray-600 bg-gray-50/50 hover:bg-gray-100 cursor-pointer file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-100 file:text-blue-700 hover:file:bg-blue-200"
                  onChange={e => {
                    if (e.target.files) {
                      setDeclareFiles(Array.from(e.target.files));
                    }
                  }}
                />
                {declareFiles.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    {declareFiles.map((f, i) => (
                      <div key={i} className="flex justify-between items-center text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg border border-blue-100">
                        <span className="truncate max-w-[280px]">📎 {f.name}</span>
                        <button type="button" onClick={() => setDeclareFiles(files => files.filter((_, idx) => idx !== i))} className="text-red-500 hover:text-red-700 font-bold ml-2">✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Mô tả chi tiết */}
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                  Nội dung / Mô tả công việc cụ thể
                </label>
                <textarea 
                  rows={3} 
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
                  placeholder="Ghi rõ kế hoạch triển khai, mục tiêu đầu ra hoặc căn cứ thực hiện..."
                  value={declareForm.description}
                  onChange={e => setDeclareForm(f => ({ ...f, description: e.target.value }))}
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-gray-100">
                <button 
                  type="button" 
                  onClick={() => setShowDeclareModal(false)}
                  disabled={declaring}
                  className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors"
                >
                  Hủy
                </button>
                <button 
                  type="submit" 
                  disabled={declaring}
                  className="flex-[2] px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs shadow-md hover:shadow transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {declaring ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  <span>{declaring ? 'Đang gửi khai báo...' : 'Gửi Khai Báo Nhiệm Vụ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* File Preview Modal */}
      {previewUrl && createPortal(
        <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-xs flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[85vh] flex flex-col overflow-hidden border border-white/20">
            <div className="px-5 py-3 border-b flex justify-between items-center bg-gray-50">
              <span className="font-bold text-gray-700 text-sm">Xem trước tài liệu</span>
              <button 
                onClick={() => {
                  window.URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                }} 
                className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-200 hover:bg-red-500 hover:text-white text-xs font-bold transition-colors"
              >
                ✕
              </button>
            </div>
            <div className="flex-1 bg-gray-100 p-2">
              <iframe src={previewUrl} className="w-full h-full rounded-xl border border-gray-200" title="Tài liệu" />
            </div>
          </div>
        </div>,
        document.body
      )}
      {/* Toast Notification Container (Top-right corner) */}
      {createPortal(
        <div className="fixed top-5 right-5 z-[250] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
          {toasts.map(t => (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-2xl border backdrop-blur-md transition-all duration-300 animate-in slide-in-from-top-4 fade-in ${
                t.type === 'success'
                  ? 'bg-emerald-50/95 border-emerald-200 text-emerald-950 shadow-emerald-900/15'
                  : t.type === 'error'
                  ? 'bg-rose-50/95 border-rose-200 text-rose-950 shadow-rose-900/15'
                  : 'bg-blue-50/95 border-blue-200 text-blue-950 shadow-blue-900/15'
              }`}
            >
              <div className={`p-2 rounded-xl shrink-0 mt-0.5 shadow-sm ${
                t.type === 'success' ? 'bg-emerald-600 text-white' : t.type === 'error' ? 'bg-rose-600 text-white' : 'bg-blue-600 text-white'
              }`}>
                {t.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : t.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <Info className="w-4 h-4" />}
              </div>
              <div className="flex-1 min-w-0">
                {t.title && <h4 className="font-bold text-xs uppercase tracking-wider mb-0.5 opacity-90">{t.title}</h4>}
                <p className="text-xs font-semibold leading-relaxed break-words">{t.message}</p>
              </div>
              <button
                onClick={() => removeToast(t.id)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-lg hover:bg-black/5 transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}
