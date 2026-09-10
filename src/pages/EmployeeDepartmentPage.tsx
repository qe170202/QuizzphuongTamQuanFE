import React, { useState, useEffect } from 'react';
import { Users, Calendar, ClipboardList, Plus, Clock, User as UserIcon } from 'lucide-react';
import { 
  apiGetDepartmentEmployees, 
  apiGetMyDepartmentSchedules,
  apiGetDepartmentTasks,
  apiCreateDepartmentTask
} from '../api';
import type { Employee, WorkSchedule, Task } from '../types';

export default function EmployeeDepartmentPage() {
  const [activeTab, setActiveTab] = useState<'employees' | 'schedules' | 'tasks'>('employees');
  
  // Data
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', assignedToEmployeeId: '', priority: 'Normal', dueDate: '', maxScore: 10, description: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'employees') {
        const data = await apiGetDepartmentEmployees();
        setEmployees(data);
      } else if (activeTab === 'schedules') {
        const res = await apiGetMyDepartmentSchedules({ pageSize: 50 });
        setSchedules(res.ok ? res.data : []);
      } else if (activeTab === 'tasks') {
        const res = await apiGetDepartmentTasks();
        if (res.ok && res.data) {
          setTasks(res.data.items || res.data || []);
        }
      }
      // Fetch employees anyway for select options in modals
      if (employees.length === 0 && activeTab !== 'employees') {
        apiGetDepartmentEmployees().then(setEmployees);
      }
    } catch (err) {
      console.error(err);
      alert('Không thể tải dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await apiCreateDepartmentTask({
      ...taskForm,
      assignedToEmployeeId: Number(taskForm.assignedToEmployeeId)
    });
    setSaving(false);
    if (res.ok) {
      alert('Giao nhiệm vụ thành công');
      setShowTaskModal(false);
      setTaskForm({ title: '', assignedToEmployeeId: '', priority: 'Normal', dueDate: '', maxScore: 10, description: '' });
      fetchData();
    } else {
      alert(res.message || 'Lỗi tạo nhiệm vụ');
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    alert('Vui lòng dùng trang Lịch Công Tác riêng để quản lý lịch.');
  };

  return (
    <div className="space-y-6 relative">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight">Quản Lý Phòng Ban</h1>
          <p className="text-gray-500 mt-1">Dành cho Trưởng/Phó phòng và Văn thư</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-2 flex gap-2 overflow-x-auto">
        <button 
          onClick={() => setActiveTab('employees')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'employees' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          <Users className="w-5 h-5" /> Nhân Viên
        </button>
        <button 
          onClick={() => setActiveTab('schedules')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'schedules' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          <Calendar className="w-5 h-5" /> Lịch Công Tác
        </button>
        <button 
          onClick={() => setActiveTab('tasks')}
          className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-sm transition-all whitespace-nowrap ${activeTab === 'tasks' ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          <ClipboardList className="w-5 h-5" /> Nhiệm Vụ
        </button>
      </div>

      {/* Content */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-400">Đang tải dữ liệu...</div>
        ) : (
          <>
            {activeTab === 'employees' && (
              <div className="p-6">
                <h3 className="text-lg font-bold mb-4">Danh sách nhân viên trong phòng</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {employees.map(emp => (
                    <div key={emp.id} className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 flex items-center gap-4 hover:border-indigo-200 transition-colors">
                      <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-lg">
                        {emp.fullName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-gray-800">{emp.fullName}</div>
                        <div className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                          <UserIcon className="w-3 h-3" /> {emp.position || 'Chuyên viên'}
                        </div>
                      </div>
                    </div>
                  ))}
                  {employees.length === 0 && <div className="col-span-full text-center py-8 text-gray-500">Chưa có nhân viên nào</div>}
                </div>
              </div>
            )}

            {activeTab === 'schedules' && (
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold">Lịch công tác phòng ban</h3>
                </div>
                {schedules.length === 0 ? (
                  <div className="text-center py-12 text-gray-500 border border-dashed rounded-xl border-gray-200">Không có lịch công tác nào trong tuần này</div>
                ) : (
                  <div className="space-y-3">
                    {schedules.map(sch => (
                      <div key={sch.id} className="p-4 rounded-xl border border-gray-100 flex items-center justify-between hover:border-indigo-200 transition-colors">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">{sch.session}</span>
                            {sch.startTime && <span className="text-xs text-gray-400">{sch.startTime.substring(0,5)}</span>}
                          </div>
                          <div className="font-bold text-gray-800">{sch.content}</div>
                          <div className="text-sm text-gray-500 mt-1">Ngày: {new Date(sch.scheduleDate).toLocaleDateString('vi-VN')}</div>
                          {sch.chairman && <div className="text-xs text-indigo-600 mt-1">Chủ trì: {sch.chairman}</div>}
                          {sch.location && <div className="text-xs text-gray-500">📍 {sch.location}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'tasks' && (
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold">Nhiệm vụ phòng ban</h3>
                  <button className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-indigo-700" onClick={() => setShowTaskModal(true)}>
                    <Plus className="w-4 h-4" /> Giao Nhiệm Vụ
                  </button>
                </div>
                {tasks.length === 0 ? (
                  <div className="text-center py-12 text-gray-500 border border-dashed rounded-xl border-gray-200">Không có nhiệm vụ nào</div>
                ) : (
                  <div className="space-y-3">
                    {tasks.map(task => (
                      <div key={task.id} className="p-4 rounded-xl border border-gray-100 flex items-center justify-between hover:border-indigo-200 transition-colors">
                        <div>
                          <div className="font-bold text-gray-800 flex items-center gap-2">
                            {task.title}
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{task.taskCode}</span>
                          </div>
                          <div className="text-sm text-gray-500 mt-1 flex items-center gap-4">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> Hạn: {task.dueDate ? new Date(task.dueDate).toLocaleDateString('vi-VN') : 'Không có'}</span>
                            <span className="flex items-center gap-1"><UserIcon className="w-3 h-3"/> {task.assignedToName}</span>
                          </div>
                        </div>
                        <div>
                           <span className={`px-2 py-1 rounded-full text-xs font-bold ${task.status === 'Completed' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                             {task.status === 'Completed' ? 'Hoàn thành' : 'Đang xử lý'}
                           </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Create Task Modal */}
      {showTaskModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b font-bold text-lg">Giao Nhiệm Vụ Mới</div>
            <form onSubmit={handleCreateTask} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Tên nhiệm vụ *</label>
                <input required className="w-full border border-gray-300 rounded-md px-3 py-2" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Cán bộ thực hiện *</label>
                <select required className="w-full border border-gray-300 rounded-md px-3 py-2" value={taskForm.assignedToEmployeeId} onChange={e => setTaskForm(f => ({ ...f, assignedToEmployeeId: e.target.value }))}>
                  <option value="">-- Chọn cán bộ --</option>
                  {employees.map(e => <option key={e.id} value={e.id}>{e.fullName} ({e.position || 'Chuyên viên'})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Hạn chót</label>
                  <input type="date" className="w-full border border-gray-300 rounded-md px-3 py-2" value={taskForm.dueDate} onChange={e => setTaskForm(f => ({ ...f, dueDate: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Mức độ</label>
                  <select className="w-full border border-gray-300 rounded-md px-3 py-2" value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}>
                    <option value="Normal">Bình thường</option>
                    <option value="High">Cao</option>
                    <option value="Low">Thấp</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Mô tả thêm</label>
                <textarea rows={3} className="w-full border border-gray-300 rounded-md px-3 py-2" value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))}></textarea>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t">
                <button type="button" className="px-4 py-2 border rounded-lg text-sm font-medium" onClick={() => setShowTaskModal(false)}>Hủy</button>
                <button type="submit" disabled={saving} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium disabled:opacity-50">{saving ? 'Đang lưu...' : 'Lưu nhiệm vụ'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
