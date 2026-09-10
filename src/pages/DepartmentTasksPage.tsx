import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { PlusCircle, Search, Loader2, Edit, Trash2, Eye, Folders, FolderPlus, Tag, Check, X, Layers, CheckCircle2, AlertCircle, Info } from 'lucide-react';
import { 
  apiGetDepartmentEmployees, 
  apiGetDepartmentTasks, 
  apiCreateDepartmentTask, 
  apiUpdateDepartmentTask, 
  apiDeleteDepartmentTask,
  apiGetDepartmentTaskCategories,
  apiCreateDepartmentTaskCategory,
  apiUpdateDepartmentTaskCategory,
  apiDeleteDepartmentTaskCategory
} from '../api';
import type { TaskCategory } from '../types';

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

const PRESET_COLORS = [
  { name: 'Xanh lá', value: '#10b981' },
  { name: 'Xanh dương', value: '#3b82f6' },
  { name: 'Đỏ hồng', value: '#ef4444' },
  { name: 'Tím', value: '#8b5cf6' },
  { name: 'Vàng cam', value: '#f59e0b' },
  { name: 'Xanh ngọc', value: '#06b6d4' },
  { name: 'Hồng phấn', value: '#ec4899' },
  { name: 'Chàm', value: '#6366f1' },
];

export default function DepartmentTasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [employees, setEmployees] = useState<any[]>([]);
  const [categories, setCategories] = useState<TaskCategory[]>([]);
  
  // Filters
  const [filterStatus, setFilterStatus] = useState('');
  const [filterEmployeeId, setFilterEmployeeId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | number>('');
  const [keyword, setKeyword] = useState('');
  
  // Create / Edit Task Modal State
  const [showCreate, setShowCreate] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState({ 
    title: '', 
    assignedToEmployeeId: '', 
    taskCategoryId: '',
    priority: 'Normal', 
    dueDate: '', 
    maxScore: '10', 
    description: '', 
    sourceType: 'File' 
  });
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [existingSourceRefs, setExistingSourceRefs] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  
  // Detail Modal State
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [taskDetail, setTaskDetail] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  
  // Status Change State
  const [statusForm, setStatusForm] = useState({ status: '', rejectionReason: '', achievedScore: '' });
  const [showStatusForm, setShowStatusForm] = useState(false);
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

  // Category Management Modal State
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [categoryEditId, setCategoryEditId] = useState<number | null>(null);
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    code: '',
    description: '',
    color: '#10b981',
    displayOrder: 0
  });
  const [categorySaving, setCategorySaving] = useState(false);

  const pageSize = 15;

  const fetchCategories = useCallback(async () => {
    try {
      const cats = await apiGetDepartmentTaskCategories();
      setCategories(cats);
    } catch (err) {
      console.error('Lỗi nạp danh mục:', err);
    }
  }, []);

  useEffect(() => {
    apiGetDepartmentEmployees().then(setEmployees);
    fetchCategories();
  }, [fetchCategories]);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    const qs = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (filterStatus) qs.append('status', filterStatus);
    if (keyword) qs.append('keyword', keyword);
    if (filterEmployeeId) qs.append('assignedToEmployeeId', filterEmployeeId);
    if (selectedCategoryId !== '') {
      qs.append('taskCategoryId', selectedCategoryId === 'none' ? '0' : String(selectedCategoryId));
    }
    
    const res = await fetch(`/api/employee/tasks/department?${qs}`, { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (json?.success) { 
      setTasks(json.data?.items ?? []); 
      setTotal(json.data?.totalCount ?? 0); 
    }
    setIsLoading(false);
  }, [page, filterStatus, keyword, filterEmployeeId, selectedCategoryId]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  // ── Task Create / Edit Handlers ──────────────────────────────
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true);
    
    const uploadedSourceRefs: string[] = [];
    const token = localStorage.getItem('auth_token');
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;

    if (sourceFiles.length > 0) {
      try {
        for (const file of sourceFiles) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('module', 'tasks');
          const uploadRes = await fetch('/api/files/upload', { method: 'POST', headers, body: formData });
          if (!uploadRes.ok) throw new Error();
          const uploadJson = await uploadRes.json();
          uploadedSourceRefs.push(`file:${uploadJson.id}:${file.name}`);
        }
      } catch (err) {
        setSaving(false); showToast('Lỗi upload file đính kèm', 'error'); return;
      }
    }

    const finalRefs = [...existingSourceRefs, ...uploadedSourceRefs];
    const payload = { 
      ...form, 
      assignedToEmployeeId: +form.assignedToEmployeeId, 
      taskCategoryId: form.taskCategoryId ? +form.taskCategoryId : null,
      maxScore: +form.maxScore, 
      dueDate: form.dueDate || null,
      sourceReference: finalRefs.length > 0 ? finalRefs.join('|') : undefined
    };

    const res = editId ? await apiUpdateDepartmentTask(editId, payload) : await apiCreateDepartmentTask(payload);
    
    if (res.ok) { 
      setSaving(false);
      setShowCreate(false); 
      setForm({ 
        title: '', 
        assignedToEmployeeId: '', 
        taskCategoryId: '', 
        priority: 'Normal', 
        dueDate: '', 
        maxScore: '10', 
        description: '', 
        sourceType: 'File' 
      }); 
      setSourceFiles([]);
      setExistingSourceRefs([]);
      setEditId(null);
      fetchTasks(); 
      fetchCategories();
      showToast(editId ? 'Cập nhật nhiệm vụ thành công!' : 'Giao nhiệm vụ mới thành công!', 'success');
    } else {
      setSaving(false);
      showToast(res.message || 'Lỗi lưu nhiệm vụ', 'error');
    }
  };

  const handleEditClick = async (t: any, e: React.MouseEvent) => {
    e.stopPropagation();
    
    const res = await fetch(`/api/employee/tasks/department/${t.id}`, { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (!json?.success) {
      showToast('Không thể tải thông tin nhiệm vụ để chỉnh sửa.', 'error');
      return;
    }
    const detail = json.data;
    
    let formattedDueDate = '';
    if (detail.dueDate) {
      formattedDueDate = detail.dueDate.substring(0, 16); // YYYY-MM-DDThh:mm
    }

    setForm({
      title: detail.title,
      assignedToEmployeeId: String(detail.assignedToEmployeeId || ''),
      taskCategoryId: detail.taskCategoryId ? String(detail.taskCategoryId) : '',
      priority: detail.priority,
      dueDate: formattedDueDate,
      maxScore: String(detail.maxScore || 10),
      description: detail.description || '',
      sourceType: 'File'
    });
    setExistingSourceRefs(detail.sourceReference ? detail.sourceReference.split('|').filter(Boolean) : []);
    setEditId(detail.id);
    setShowCreate(true);
  };

  const handleDeleteClick = async (t: any, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Bạn có chắc muốn xóa nhiệm vụ "${t.title}"?`)) return;
    const res = await apiDeleteDepartmentTask(t.id);
    if (res.ok) {
      fetchTasks();
      fetchCategories();
      showToast(`Đã xóa nhiệm vụ "${t.title}" thành công.`, 'success');
    } else {
      showToast(res.message || 'Lỗi xóa nhiệm vụ', 'error');
    }
  };

  const openDetail = async (task: any) => {
    setSelectedTask(task); setDetailLoading(true); setShowStatusForm(false);
    const res = await fetch(`/api/employee/tasks/department/${task.id}`, { headers: authHeaders() });
    const json = await res.json().catch(() => null);
    if (json?.success) setTaskDetail(json.data);
    setDetailLoading(false);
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
    } catch (error) {
      showToast('Không thể xem file lúc này. Vui lòng thử lại sau.', 'error');
    } finally {
      setPreviewingFileId(null);
    }
  };

  const handleStatusChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/employee/tasks/department/${taskDetail.id}/status`, { 
      method: 'PATCH', 
      headers: authHeaders(), 
      body: JSON.stringify({ status: statusForm.status, rejectionReason: statusForm.rejectionReason || null, achievedScore: statusForm.achievedScore ? +statusForm.achievedScore : null }) 
    });
    const json = await res.json().catch(() => null);
    if (json?.success) { 
      setShowStatusForm(false); 
      setTaskDetail(json.data); 
      fetchTasks(); 
      fetchCategories();
      showToast('Cập nhật trạng thái nhiệm vụ thành công!', 'success');
    } else {
      showToast(json?.message || 'Lỗi cập nhật', 'error');
    }
  };

  // ── Category CRUD Handlers ──────────────────────────────────
  const resetCategoryForm = () => {
    setCategoryEditId(null);
    setCategoryForm({
      name: '',
      code: '',
      description: '',
      color: '#10b981',
      displayOrder: categories.length + 1
    });
  };

  const handleEditCategory = (cat: TaskCategory) => {
    setCategoryEditId(cat.id);
    setCategoryForm({
      name: cat.name,
      code: cat.code || '',
      description: cat.description || '',
      color: cat.color || '#10b981',
      displayOrder: cat.displayOrder || 0
    });
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryForm.name.trim()) {
      showToast('Vui lòng nhập tên danh mục hồ sơ.', 'error');
      return;
    }

    setCategorySaving(true);
    let res;
    if (categoryEditId) {
      res = await apiUpdateDepartmentTaskCategory(categoryEditId, categoryForm);
    } else {
      res = await apiCreateDepartmentTaskCategory(categoryForm);
    }
    setCategorySaving(false);

    if (res.ok) {
      resetCategoryForm();
      fetchCategories();
      fetchTasks();
      showToast(categoryEditId ? 'Cập nhật mảng hồ sơ thành công!' : 'Tạo mảng hồ sơ mới thành công!', 'success');
    } else {
      showToast(res.message || 'Lỗi lưu danh mục hồ sơ.', 'error');
    }
  };

  const handleDeleteCategory = async (cat: TaskCategory) => {
    if (!window.confirm(`Bạn có chắc muốn xóa mảng hồ sơ "${cat.name}"?\n(Các nhiệm vụ thuộc mảng này sẽ chuyển về Chưa phân loại)`)) return;
    const res = await apiDeleteDepartmentTaskCategory(cat.id);
    if (res.ok) {
      if (selectedCategoryId === cat.id) setSelectedCategoryId('');
      fetchCategories();
      fetchTasks();
      showToast(`Đã xóa mảng hồ sơ "${cat.name}".`, 'success');
    } else {
      showToast(res.message || 'Lỗi xóa danh mục hồ sơ.', 'error');
    }
  };

  const totalPages = Math.ceil(total / pageSize);

  const departmentName = React.useMemo(() => {
    if (employees.length > 0 && employees[0].departmentName) {
      return employees[0].departmentName;
    }
    try {
      const u = JSON.parse(localStorage.getItem('user') ?? '{}');
      return u.departmentName ?? u.department ?? 'Phòng ban của tôi';
    } catch { return 'Phòng ban của tôi'; }
  }, [employees]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(15px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-up {
          animation: fadeInUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-100 font-black">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black text-gray-900 tracking-tight">Theo Dõi & Phân Bổ Nhiệm Vụ</h1>
              <p className="text-sm text-gray-500 font-medium">{departmentName}</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button 
            onClick={() => { resetCategoryForm(); setShowCategoryModal(true); }} 
            className="flex items-center gap-2 px-4 py-2 bg-white text-indigo-700 border border-indigo-200 rounded-xl hover:bg-indigo-50 shadow-sm font-bold transition-all text-sm"
          >
            <Folders className="w-4 h-4 text-indigo-600" /> Quản lý danh mục ({categories.length})
          </button>
          <button 
            onClick={() => { 
              setEditId(null); 
              setExistingSourceRefs([]); 
              setSourceFiles([]); 
              setForm({ 
                title: '', 
                assignedToEmployeeId: '', 
                taskCategoryId: selectedCategoryId !== 'none' && selectedCategoryId ? String(selectedCategoryId) : '',
                priority: 'Normal', 
                dueDate: '', 
                maxScore: '10', 
                description: '', 
                sourceType: 'File' 
              }); 
              setShowCreate(true); 
            }} 
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-200 font-bold transition-all text-sm"
          >
            <PlusCircle className="w-4 h-4" /> Giao nhiệm vụ mới
          </button>
        </div>
      </div>

      {/* Category Pills Filter Bar */}
      <div className="bg-white p-3.5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-2 flex-wrap min-w-max">
          <span className="text-xs font-black uppercase text-gray-400 tracking-wider flex items-center gap-1.5 mr-1 shrink-0">
            <Tag className="w-3.5 h-3.5 text-indigo-500" /> Mảng hồ sơ:
          </span>
          
          <button
            onClick={() => { setSelectedCategoryId(''); setPage(1); }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm ${
              selectedCategoryId === '' 
                ? 'bg-indigo-600 text-white shadow-indigo-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <span>Tất cả</span>
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${selectedCategoryId === '' ? 'bg-indigo-700 text-white' : 'bg-gray-200 text-gray-600'}`}>
              {total}
            </span>
          </button>

          {categories.map(c => {
            const isSelected = String(selectedCategoryId) === String(c.id);
            const count = c.taskCount ?? 0;
            const catColor = c.color || '#6366f1';
            return (
              <button
                key={c.id}
                onClick={() => { setSelectedCategoryId(isSelected ? '' : c.id); setPage(1); }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm border ${
                  isSelected 
                    ? 'text-white border-transparent' 
                    : 'bg-white hover:bg-gray-50 text-gray-700 border-gray-200'
                }`}
                style={isSelected ? { backgroundColor: catColor } : {}}
              >
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: isSelected ? '#ffffff' : catColor }} />
                <span>{c.name}</span>
                {c.code && <span className={`text-[10px] font-mono ${isSelected ? 'text-white/80' : 'text-gray-400'}`}>[{c.code}]</span>}
                <span 
                  className="px-1.5 py-0.5 rounded-full text-[10px] font-black"
                  style={isSelected ? { backgroundColor: 'rgba(0,0,0,0.25)', color: '#fff' } : { backgroundColor: '#f3f4f6', color: '#4b5563' }}
                >
                  {count}
                </span>
              </button>
            );
          })}

          <button
            onClick={() => { setSelectedCategoryId(selectedCategoryId === 'none' ? '' : 'none'); setPage(1); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm border ${
              selectedCategoryId === 'none' 
                ? 'bg-gray-800 text-white border-transparent' 
                : 'bg-white hover:bg-gray-50 text-gray-500 border-dashed border-gray-300'
            }`}
          >
            <span>Chưa phân mảng</span>
          </button>
        </div>

        <button
          onClick={() => { resetCategoryForm(); setShowCategoryModal(true); }}
          className="text-xs text-indigo-600 hover:text-indigo-800 font-bold shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-indigo-50 transition-colors"
        >
          <FolderPlus className="w-3.5 h-3.5" /> + Tạo mảng
        </button>
      </div>

      {/* Search & Filter Controls */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-wrap gap-3">
        <div className="relative flex-[2] min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input placeholder="Tìm tên, mã nhiệm vụ..." value={keyword} onChange={e => { setKeyword(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500" />
        </div>
        <select value={selectedCategoryId} onChange={e => { setSelectedCategoryId(e.target.value); setPage(1); }} className="flex-1 min-w-[180px] border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 bg-white font-medium">
          <option value="">-- Mọi mảng hồ sơ --</option>
          {categories.map(c => <option key={c.id} value={c.id}>📁 {c.name} {c.code ? `(${c.code})` : ''}</option>)}
          <option value="none">⚠️ Chưa phân mảng</option>
        </select>
        <select value={filterEmployeeId} onChange={e => { setFilterEmployeeId(e.target.value); setPage(1); }} className="flex-1 min-w-[180px] border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 bg-white">
          <option value="">Tất cả cán bộ</option>
          {employees.map(e => <option key={e.id} value={e.id}>{e.fullName} - {e.employeeCode}</option>)}
        </select>
        <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }} className="flex-1 min-w-[150px] border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 bg-white">
          <option value="">Tất cả trạng thái</option>
          {Object.entries(STATUS_MAP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
      </div>

      {/* Task List Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-indigo-500" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-100/80">
                <tr>{['Mã', 'Tên Nhiệm Vụ', 'Mảng Hồ Sơ', 'Cán Bộ', 'Trạng Thái', 'Tiến Độ', 'Hạn Chót', ''].map(h => (
                  <th key={h} className="px-4 py-3.5 text-left text-xs font-black text-gray-600 uppercase tracking-wider">{h}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {tasks.map((t, index) => {
                  const st = STATUS_MAP[t.status] ?? { label: t.status, color: 'bg-gray-100 text-gray-600' };
                  const catColor = t.taskCategoryColor || '#6366f1';
                  return (
                    <tr key={t.id} onClick={() => openDetail(t)} style={{ animationDelay: `${index * 0.04}s` }} className={`animate-fade-in-up opacity-0 group cursor-pointer hover:bg-white hover:shadow-[0_8px_30px_rgb(0,0,0,0.12)] hover:-translate-y-1 relative z-0 hover:z-10 transition-all duration-300 border-l-4 ${PRIORITY_COLOR[t.priority] ?? 'border-l-gray-300'}`}>
                      <td className="px-4 py-4 font-mono text-xs text-gray-500 whitespace-nowrap group-hover:text-indigo-600 transition-colors">{t.taskCode}</td>
                      <td className="px-4 py-3 min-w-[240px] max-w-sm">
                        <div className="flex items-start gap-1.5 flex-wrap">
                          <span className="font-bold text-gray-800 text-xs leading-relaxed whitespace-pre-wrap flex-1">{t.title}</span>
                          {t.isSelfReported && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 shrink-0" title="Nhiệm vụ do cán bộ tự khai báo">
                              📝 Tự khai báo
                            </span>
                          )}
                        </div>
                        {t.isOverdue && <span className="text-[10px] uppercase font-bold text-red-500 mt-1 block">⚠ Trễ hạn</span>}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {t.taskCategoryName ? (
                          <span 
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border shadow-xs"
                            style={{
                              backgroundColor: `${catColor}15`,
                              color: catColor,
                              borderColor: `${catColor}35`
                            }}
                          >
                            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: catColor }}></span>
                            <span className="truncate max-w-[150px]">{t.taskCategoryName}</span>
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs italic bg-gray-50 px-2 py-0.5 rounded-md border border-gray-100">Chưa phân mảng</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-600 whitespace-nowrap">{t.assignedToName}</td>
                      <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${st.color}`}>{st.label}</span></td>
                      <td className="px-4 py-3">
                        {t.latestProgress != null ? (
                          <div className="flex items-center gap-2"><div className="w-16 bg-gray-100 rounded-full h-2"><div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${t.latestProgress}%` }} /></div>
                            <span className="text-xs font-bold text-gray-600">{t.latestProgress}%</span></div>
                        ) : <span className="text-gray-400 text-xs">—</span>}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500 font-medium whitespace-nowrap">{t.dueDate ? new Date(t.dueDate).toLocaleDateString('vi-VN') : '—'}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={(e) => handleEditClick(t, e)} className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-md transition-colors" title="Chỉnh sửa"><Edit className="w-4 h-4" /></button>
                          <button onClick={(e) => handleDeleteClick(t, e)} className="p-1.5 text-red-600 hover:bg-red-100 rounded-md transition-colors" title="Xóa"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {tasks.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center py-12 text-gray-400">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Folders className="w-8 h-8 text-gray-300" />
                        <span>Không có nhiệm vụ nào {selectedCategoryId ? 'trong mảng này' : ''}</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50/50">
            <span className="text-sm font-medium text-gray-500">
              Hiển thị <span className="font-bold text-gray-900">{tasks.length}</span> / <span className="font-bold text-gray-900">{total}</span> nhiệm vụ
            </span>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-lg text-gray-500 hover:bg-gray-50 hover:text-indigo-600 disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-gray-500 transition-colors shadow-sm">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              
              {(() => {
                let pages = [];
                if (totalPages <= 7) {
                  for (let i = 1; i <= totalPages; i++) pages.push(i);
                } else {
                  if (page <= 4) pages = [1, 2, 3, 4, 5, '...', totalPages];
                  else if (page >= totalPages - 3) pages = [1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
                  else pages = [1, '...', page - 1, page, page + 1, '...', totalPages];
                }
                return pages.map((p, i) => 
                  p === '...' ? (
                    <span key={`dots-${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400">...</span>
                  ) : (
                    <button 
                      key={p} 
                      onClick={() => setPage(p as number)}
                      className={`w-8 h-8 flex items-center justify-center rounded-lg text-sm font-bold transition-all shadow-sm ${page === p ? 'bg-indigo-600 text-white border-transparent' : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-indigo-600'} border`}
                    >
                      {p}
                    </button>
                  )
                );
              })()}

              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-8 h-8 flex items-center justify-center bg-white border border-gray-200 rounded-lg text-gray-500 hover:bg-gray-50 hover:text-indigo-600 disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-gray-500 transition-colors shadow-sm">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Task Modal */}
      {showCreate && createPortal(
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-[100] p-4 transition-opacity duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-fade-in-up border border-white/20">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/80">
              <h2 className="font-black text-gray-800 flex items-center gap-2">
                <span className="w-2 h-5 bg-indigo-600 rounded-full"></span> {editId ? 'Chỉnh Sửa Nhiệm Vụ' : 'Giao Nhiệm Vụ Mới'}
              </h2>
              <button onClick={() => setShowCreate(false)} className="w-8 h-8 flex items-center justify-center rounded-full bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-colors font-bold">✕</button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Tên nhiệm vụ <span className="text-red-500">*</span></label>
                <textarea required rows={2} maxLength={1000} className="w-full border border-gray-200 bg-gray-50/30 hover:bg-white rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-y shadow-sm" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Nhập tên hoặc trích yếu nhiệm vụ..." />
              </div>

              {/* Phân loại mảng hồ sơ & Cán bộ */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50/40 p-5 rounded-2xl border border-gray-100">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-sm font-bold text-gray-700 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-indigo-600" /> Mảng hồ sơ công việc
                    </label>
                    <button 
                      type="button" 
                      onClick={() => { resetCategoryForm(); setShowCategoryModal(true); }}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-bold"
                    >
                      + Thêm mảng
                    </button>
                  </div>
                  <select 
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm font-medium"
                    value={form.taskCategoryId} 
                    onChange={e => setForm(f => ({ ...f, taskCategoryId: e.target.value }))}
                  >
                    <option value="">-- Chưa phân mảng hồ sơ --</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>📁 {c.name} {c.code ? `[${c.code}]` : ''}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Cán bộ thực hiện <span className="text-red-500">*</span></label>
                  <select required className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm transition-colors" value={form.assignedToEmployeeId} onChange={e => setForm(f => ({ ...f, assignedToEmployeeId: e.target.value }))}>
                    <option value="">-- Chọn cán bộ --</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.fullName}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Độ ưu tiên</label>
                  <select className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm transition-colors" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                    <option value="High">🔴 Cao</option><option value="Normal">🟡 Thường</option><option value="Low">🟢 Thấp</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Hạn chót</label>
                  <input type="datetime-local" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm transition-colors" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">Điểm tối đa</label>
                  <input type="number" min={1} max={100} className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm transition-colors" value={form.maxScore} onChange={e => setForm(f => ({ ...f, maxScore: e.target.value }))} />
                </div>

                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-sm font-bold text-gray-700 mb-2">Nguồn việc (Tải file đính kèm)</label>
                  
                  {existingSourceRefs.length > 0 && (
                    <div className="mb-3 space-y-2">
                      {existingSourceRefs.map((ref, idx) => (
                        <div key={idx} className="p-2.5 bg-indigo-50/80 border border-indigo-100 rounded-xl flex justify-between items-center text-sm shadow-sm transition-all">
                          <div className="flex items-center gap-2 text-indigo-700 font-bold overflow-hidden">
                            <span className="text-lg leading-none shrink-0">📁</span>
                            <span className="truncate">{ref.split(':')[2] || 'Tài liệu hiện tại'}</span>
                          </div>
                          <button type="button" onClick={() => setExistingSourceRefs(prev => prev.filter(r => r !== ref))} className="text-red-500 hover:text-white hover:bg-red-500 rounded-lg p-1.5 font-bold text-xs uppercase tracking-wide transition-colors shrink-0 ml-2">Xóa bỏ</button>
                        </div>
                      ))}
                    </div>
                  )}

                  {sourceFiles.length > 0 && (
                    <div className="mb-3 space-y-2">
                      {sourceFiles.map((f, idx) => (
                        <div key={idx} className="p-2.5 bg-green-50/80 border border-green-100 rounded-xl flex justify-between items-center text-sm shadow-sm transition-all">
                          <div className="flex items-center gap-2 text-green-700 font-bold overflow-hidden">
                            <span className="text-lg leading-none shrink-0">📄</span>
                            <span className="truncate">{f.name}</span>
                          </div>
                          <button type="button" onClick={() => setSourceFiles(prev => prev.filter((_, i) => i !== idx))} className="text-red-500 hover:text-white hover:bg-red-500 rounded-lg p-1.5 font-bold text-xs uppercase tracking-wide transition-colors shrink-0 ml-2">Xóa bỏ</button>
                        </div>
                      ))}
                    </div>
                  )}

                  <input type="file" multiple className="block w-full text-sm text-gray-500 file:mr-4 file:py-2.5 file:px-5 file:rounded-xl file:border-0 file:text-sm file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 hover:file:text-indigo-800 transition-all border border-gray-200 rounded-xl bg-white shadow-sm cursor-pointer" onChange={e => {
                     const newFiles = Array.from(e.target.files || []);
                     setSourceFiles(prev => [...prev, ...newFiles]);
                     e.target.value = '';
                  }} />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Mô tả chi tiết</label>
                <textarea rows={3} className="w-full border border-gray-200 bg-gray-50/30 hover:bg-white rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Nhập thêm chi tiết công việc..." />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button type="button" onClick={() => setShowCreate(false)} className="px-6 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-bold transition-colors">Hủy</button>
                <button type="submit" disabled={saving} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold transition-colors shadow-md shadow-indigo-200 disabled:opacity-60 flex items-center gap-2">
                  {saving ? <><Loader2 className="w-4 h-4 animate-spin" /> Đang lưu...</> : (editId ? 'Lưu thay đổi' : 'Giao nhiệm vụ')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Task Detail Modal */}
      {selectedTask && createPortal(
        <div className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm flex items-center justify-center z-[100] p-4 transition-opacity duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto animate-fade-in-up border border-white/20">
            <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50 sticky top-0 z-10">
              <h2 className="font-black text-xl text-gray-800 flex items-center gap-2">
                <span className="w-2 h-6 bg-indigo-600 rounded-full"></span> Chi Tiết Nhiệm Vụ
              </h2>
              <button onClick={() => { setSelectedTask(null); setTaskDetail(null); setShowStatusForm(false); }} className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-200/50 text-gray-500 hover:bg-gray-200 hover:text-gray-700 transition-colors font-bold">✕</button>
            </div>
            {detailLoading ? <div className="flex justify-center py-20"><Loader2 className="w-10 h-10 animate-spin text-indigo-500" /></div> : taskDetail && (
              <div className="p-6 md:p-8 space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-gray-50/50 p-5 rounded-2xl border border-gray-100/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)]">
                  <div><span className="text-gray-500 font-bold block mb-1 text-xs">Mã NV</span> <span className="font-mono text-sm font-black text-gray-800 bg-white px-2.5 py-1 rounded-lg border border-gray-200 shadow-sm">{taskDetail.taskCode}</span></div>
                  <div><span className="text-gray-500 font-bold block mb-1 text-xs">Trạng thái</span> <span className={`px-2.5 py-1 rounded-lg text-[11px] font-black uppercase shadow-sm border border-white/50 ${STATUS_MAP[taskDetail.status]?.color}`}>{STATUS_MAP[taskDetail.status]?.label}</span></div>
                  <div><span className="text-gray-500 font-bold block mb-1 text-xs">Người thực hiện</span> <strong className="text-indigo-700 text-sm">{taskDetail.assignedToName}</strong></div>
                  <div><span className="text-gray-500 font-bold block mb-1 text-xs">Hạn chót</span> <span className="font-bold text-gray-800 text-sm">{taskDetail.dueDate ? new Date(taskDetail.dueDate).toLocaleDateString('vi-VN') : '—'}</span></div>
                  
                  {/* Mảng hồ sơ công việc */}
                  <div className="col-span-2 md:col-span-4 pt-2">
                    <span className="text-gray-500 font-bold block mb-1 text-xs uppercase tracking-wider">Mảng hồ sơ chuyên môn</span>
                    {taskDetail.taskCategoryName ? (
                      <span 
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border shadow-xs"
                        style={{
                          backgroundColor: `${taskDetail.taskCategoryColor || '#6366f1'}15`,
                          color: taskDetail.taskCategoryColor || '#6366f1',
                          borderColor: `${taskDetail.taskCategoryColor || '#6366f1'}40`
                        }}
                      >
                        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: taskDetail.taskCategoryColor || '#6366f1' }}></span>
                        📁 {taskDetail.taskCategoryName}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs italic">Chưa phân mảng hồ sơ</span>
                    )}
                  </div>

                  {taskDetail.isSelfReported && (
                    <div className="col-span-2 md:col-span-4 bg-amber-50/90 border border-amber-200 rounded-xl p-3 flex items-center gap-2.5 text-amber-800 text-xs font-bold shadow-xs">
                      <span className="text-base">📝</span>
                      <div>
                        <span className="block font-bold">Nhiệm vụ tự khai báo</span>
                        <span className="text-[11px] font-medium text-amber-700">Nhiệm vụ này do chính cán bộ tự chủ động đề xuất và khai báo để theo dõi tiến độ.</span>
                      </div>
                    </div>
                  )}

                  <div className="col-span-2 md:col-span-4 pt-3 border-t border-gray-200 mt-1">
                    <span className="text-gray-500 font-bold block mb-1.5 text-xs uppercase tracking-wider">Tên nhiệm vụ</span>
                    <strong className="text-sm font-semibold text-gray-800 leading-relaxed block bg-white p-3.5 rounded-xl border border-gray-100 shadow-sm">{taskDetail.title}</strong>
                  </div>
                </div>

                {taskDetail.description && (
                  <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100/60 shadow-[inset_0_2px_4px_rgba(0,0,0,0.02)]">
                    <span className="text-gray-500 font-bold block mb-2 text-xs uppercase tracking-wider">Mô tả chi tiết</span>
                    <div className="text-gray-700 leading-relaxed bg-white p-4 rounded-xl border border-gray-100 shadow-sm whitespace-pre-wrap text-sm">{taskDetail.description}</div>
                  </div>
                )}
                
                {taskDetail.sourceReference && taskDetail.sourceReference.includes('file:') && (
                  <div className="space-y-3">
                    {taskDetail.sourceReference.split('|').filter(Boolean).map((ref: string, idx: number) => {
                      const fileId = ref.split(':')[1];
                      const fileName = ref.split(':')[2] || 'Tài liệu đính kèm';
                      return (
                        <div 
                          key={idx}
                          onClick={(e) => handlePreviewFile(e, fileId)}
                          className="flex items-center justify-between p-3.5 bg-blue-50/50 hover:bg-blue-100 border border-blue-100/50 hover:border-blue-300 rounded-2xl cursor-pointer transition-all duration-200 group"
                          title="Click để xem trước tài liệu"
                        >
                          <div className="flex items-center gap-3 text-blue-800">
                            <span className="text-xl bg-blue-100 w-10 h-10 flex items-center justify-center rounded-xl shadow-sm">📁</span>
                            <div>
                              <span className="font-bold text-sm block mb-0.5">Nguồn việc đính kèm {idx + 1}</span>
                              <span className="text-xs font-medium text-blue-600 truncate max-w-[200px] sm:max-w-xs block" title={fileName}>{fileName}</span>
                            </div>
                          </div>
                          <div className="text-blue-500 bg-white p-2 rounded-xl shadow-sm border border-blue-100">
                            {previewingFileId === fileId ? <Loader2 className="w-5 h-5 animate-spin" /> : <Eye className="w-5 h-5" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {taskDetail.progresses?.length > 0 && (
                  <div><h3 className="font-black text-gray-800 mb-3 flex items-center gap-2"><span className="w-1.5 h-4 bg-indigo-500 rounded-full"></span> Lịch Sử Tiến Độ</h3>
                    <div className="space-y-2 max-h-40 overflow-y-auto pr-2">
                      {taskDetail.progresses.map((p: any) => (
                        <div key={p.id} className="flex items-center gap-3 text-sm bg-white border border-gray-100 rounded-xl p-3 shadow-sm">
                          <span className="font-black text-indigo-600 w-12 bg-indigo-50 text-center py-1 rounded-lg">{p.progressPercent}%</span>
                          <span className="flex-1 text-gray-700 font-medium">{p.note}</span>
                          <span className="text-gray-400 text-xs font-medium">{new Date(p.createdAt).toLocaleDateString('vi-VN')}</span>
                        </div>
                      ))}</div></div>
                )}

                {taskDetail.evidences?.length > 0 && (
                  <div><h3 className="font-black text-gray-800 mb-3 flex items-center gap-2"><span className="w-1.5 h-4 bg-blue-500 rounded-full"></span> Minh Chứng Đính Kèm</h3>
                    <div className="space-y-2">
                      {taskDetail.evidences.map((e: any) => (
                        <div key={e.id} className="flex justify-between items-center bg-blue-50/50 border border-blue-100 rounded-xl p-3 text-sm hover:shadow-sm transition-all">
                          <span className="text-blue-800 font-bold flex items-center gap-2">📄 {e.fileName}</span>
                          {e.downloadUrl && <a href={e.downloadUrl} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 bg-white text-blue-600 font-bold rounded-lg border border-blue-200 hover:bg-blue-600 hover:text-white transition-colors text-xs">Tải xuống</a>}
                        </div>
                      ))}</div></div>
                )}

                {taskDetail.status !== 'Completed' && (
                  <div className="border-t border-gray-100 pt-6 mt-4">
                    {!showStatusForm ? (
                      <button onClick={() => setShowStatusForm(true)} className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition-colors shadow-sm">
                        Cập nhật trạng thái / Duyệt nhiệm vụ
                      </button>
                    ) : (
                      <form onSubmit={handleStatusChange} className="bg-gray-50 p-5 rounded-xl border border-gray-200 space-y-4">
                        <h4 className="font-black text-gray-800 mb-2">Cập Nhật Trạng Thái</h4>
                        <select required className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-indigo-500 bg-white" value={statusForm.status} onChange={e => setStatusForm(f => ({ ...f, status: e.target.value }))}>
                          <option value="">-- Chọn trạng thái mới --</option>
                          <option value="InProgress">Đang thực hiện (Trả lại trạng thái)</option>
                          <option value="Completed">Duyệt hoàn thành</option>
                          <option value="Rejected">Trả lại làm lại</option>
                        </select>
                        {statusForm.status === 'Completed' && <input type="number" placeholder="Nhập điểm đạt được (tùy chọn)" className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium bg-white" value={statusForm.achievedScore} onChange={e => setStatusForm(f => ({ ...f, achievedScore: e.target.value }))} />}
                        {statusForm.status === 'Rejected' && <input placeholder="Nhập lý do trả lại..." className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-medium bg-white" value={statusForm.rejectionReason} onChange={e => setStatusForm(f => ({ ...f, rejectionReason: e.target.value }))} />}
                        <div className="flex gap-3 pt-2">
                          <button type="button" onClick={() => setShowStatusForm(false)} className="flex-1 sm:flex-none px-5 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 rounded-xl text-sm font-bold transition-colors">Hủy</button>
                          <button type="submit" className="flex-1 sm:flex-none px-6 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-xl text-sm font-bold transition-colors shadow-sm">Xác nhận lưu</button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>,
        document.body
      )}

      {/* Category Management Modal (Quản lý Danh Mục Hồ Sơ Công Việc) */}
      {showCategoryModal && createPortal(
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm flex items-center justify-center z-[110] p-4 transition-opacity duration-300">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-fade-in-up border border-white/20 max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/80 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
                  <Folders className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-black text-gray-800 text-base">Quản Lý Danh Mục Hồ Sơ Công Việc</h2>
                  <p className="text-xs text-gray-500">{departmentName}</p>
                </div>
              </div>
              <button 
                onClick={() => setShowCategoryModal(false)} 
                className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-red-500 hover:text-white transition-colors font-bold"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 flex-1">
              {/* Form thêm mới / sửa danh mục */}
              <form onSubmit={handleSaveCategory} className="bg-indigo-50/40 p-5 rounded-2xl border border-indigo-100 space-y-4 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-indigo-900 flex items-center gap-1.5">
                    {categoryEditId ? <><Edit className="w-4 h-4" /> Chỉnh Sửa Mảng Hồ Sơ</> : <><FolderPlus className="w-4 h-4" /> Thêm Mảng Hồ Sơ Mới</>}
                  </h3>
                  {categoryEditId && (
                    <button 
                      type="button" 
                      onClick={resetCategoryForm}
                      className="text-xs text-indigo-600 hover:underline font-bold"
                    >
                      Hủy sửa (Tạo mới)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Tên mảng / danh mục công việc <span className="text-red-500">*</span>
                    </label>
                    <input 
                      type="text" 
                      required 
                      value={categoryForm.name} 
                      onChange={e => setCategoryForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="Ví dụ: Người có công, Giáo dục, Y tế..." 
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Mã viết tắt (tùy chọn)
                    </label>
                    <input 
                      type="text" 
                      value={categoryForm.code} 
                      onChange={e => setCategoryForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                      placeholder="Ví dụ: NCC, GD, YT..." 
                      maxLength={10}
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 bg-white font-mono uppercase"
                    />
                  </div>

                  {/* Bảng màu sắc */}
                  <div className="col-span-1 sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-2">
                      Màu sắc nhận diện huy hiệu
                    </label>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      {PRESET_COLORS.map(c => (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => setCategoryForm(f => ({ ...f, color: c.value }))}
                          className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform ${
                            categoryForm.color === c.value ? 'scale-125 ring-2 ring-offset-2 ring-indigo-500 shadow-sm' : 'hover:scale-110'
                          }`}
                          style={{ backgroundColor: c.value }}
                          title={c.name}
                        >
                          {categoryForm.color === c.value && <Check className="w-4 h-4 text-white drop-shadow" />}
                        </button>
                      ))}
                      <input 
                        type="color" 
                        value={categoryForm.color} 
                        onChange={e => setCategoryForm(f => ({ ...f, color: e.target.value }))}
                        className="w-7 h-7 rounded-full cursor-pointer border-0 p-0"
                        title="Tùy chỉnh mã màu"
                      />
                    </div>
                  </div>

                  <div className="col-span-1 sm:col-span-2">
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Mô tả phạm vi mảng công việc
                    </label>
                    <input 
                      type="text" 
                      value={categoryForm.description} 
                      onChange={e => setCategoryForm(f => ({ ...f, description: e.target.value }))}
                      placeholder="Mô tả các nhiệm vụ thuộc mảng hồ sơ này..." 
                      className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:ring-2 focus:ring-indigo-500 bg-white"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2.5 pt-2">
                  {categoryEditId && (
                    <button 
                      type="button" 
                      onClick={resetCategoryForm}
                      className="px-4 py-2 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-bold transition-colors"
                    >
                      Hủy
                    </button>
                  )}
                  <button 
                    type="submit" 
                    disabled={categorySaving}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors shadow-sm flex items-center gap-1.5"
                  >
                    {categorySaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    {categoryEditId ? 'Cập nhật mảng' : 'Thêm mảng hồ sơ'}
                  </button>
                </div>
              </form>

              {/* Danh sách các danh mục hiện có */}
              <div>
                <h3 className="text-xs font-black text-gray-500 uppercase tracking-wider mb-3">
                  Danh sách mảng hồ sơ hiện tại ({categories.length})
                </h3>

                {categories.length === 0 ? (
                  <div className="text-center py-8 bg-gray-50 rounded-2xl border border-dashed border-gray-200 text-gray-400 text-sm">
                    Chưa có danh mục hồ sơ nào. Hãy thêm mảng đầu tiên ở trên!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {categories.map(c => {
                      const catColor = c.color || '#6366f1';
                      return (
                        <div 
                          key={c.id} 
                          className="flex items-center justify-between p-3.5 bg-white border border-gray-200 rounded-2xl hover:shadow-sm transition-all"
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <span 
                              className="w-4 h-4 rounded-full shrink-0 shadow-xs" 
                              style={{ backgroundColor: catColor }} 
                            />
                            <div className="overflow-hidden">
                              <div className="flex items-center gap-2">
                                <strong className="text-sm font-bold text-gray-900">{c.name}</strong>
                                {c.code && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-gray-100 text-gray-600">
                                    {c.code}
                                  </span>
                                )}
                              </div>
                              {c.description && (
                                <p className="text-xs text-gray-500 truncate max-w-md">{c.description}</p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span 
                              className="px-2.5 py-1 rounded-xl text-xs font-black"
                              style={{ backgroundColor: `${catColor}15`, color: catColor }}
                            >
                              {c.taskCount ?? 0} nhiệm vụ
                            </span>

                            <div className="flex items-center gap-1">
                              <button 
                                onClick={() => handleEditCategory(c)} 
                                className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                title="Sửa mảng này"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button 
                                onClick={() => handleDeleteCategory(c)} 
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Xóa mảng này"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 flex justify-end shrink-0">
              <button 
                onClick={() => setShowCategoryModal(false)}
                className="px-5 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-xl text-xs font-bold transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Document Preview Modal */}
      {previewUrl && createPortal(
        <div className="fixed inset-0 bg-gray-900/90 backdrop-blur-sm flex items-center justify-center z-[200] p-4 md:p-8 transition-opacity duration-300">
          <div className="bg-white w-full max-w-6xl h-full max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-in-up border border-white/10">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/90 sticky top-0 z-10">
              <h3 className="font-black text-gray-800 flex items-center gap-2 text-lg">
                <span className="w-2 h-5 bg-indigo-600 rounded-full"></span> Trình Xem Tài Liệu
              </h3>
              <button 
                onClick={() => { URL.revokeObjectURL(previewUrl); setPreviewUrl(null); }} 
                className="w-8 h-8 flex items-center justify-center rounded-full bg-red-50 text-red-500 hover:bg-red-500 hover:text-white transition-colors font-bold shadow-sm"
              >✕</button>
            </div>
            <div className="flex-1 bg-gray-200">
              <iframe src={previewUrl} className="w-full h-full border-none" title="Document Preview" />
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
                  : 'bg-indigo-50/95 border-indigo-200 text-indigo-950 shadow-indigo-900/15'
              }`}
            >
              <div className={`p-2 rounded-xl shrink-0 mt-0.5 shadow-sm ${
                t.type === 'success' ? 'bg-emerald-600 text-white' : t.type === 'error' ? 'bg-rose-600 text-white' : 'bg-indigo-600 text-white'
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
