import React, { useState, useEffect } from 'react';
import { ClipboardList, CheckCircle, Clock, AlertTriangle, Calendar, ChevronRight, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiGetMyDepartmentSchedules } from '../api';

const authHeaders = () => {
  const token = localStorage.getItem('auth_token');
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
};

export default function UserDashboard() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [schedules, setSchedules] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  useEffect(() => {
    Promise.all([
      fetch('/api/employee/tasks?pageSize=50', { headers: authHeaders() })
        .then(r => r.json())
        .catch(() => null),
      apiGetMyDepartmentSchedules({ pageSize: 10 })
    ]).then(([tasksRes, schedRes]) => {
      if (tasksRes?.success && tasksRes.data?.items) {
        setTasks(tasksRes.data.items);
      }
      if (schedRes?.ok && schedRes.data) {
        setSchedules(schedRes.data);
      }
      setIsLoading(false);
    });
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const now = new Date();
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter(t => t.status === 'Completed').length;
  const inProgressTasks = tasks.filter(t => t.status === 'InProgress').length;
  const pendingTasks = tasks.filter(t => t.status === 'Pending').length;
  const overdueTasks = tasks.filter(t => t.status !== 'Completed' && t.dueDate && new Date(t.dueDate) < now).length;
  const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Danh sách các nhiệm vụ chưa hoàn thành, ưu tiên sắp hết hạn
  const activeTasks = tasks
    .filter(t => t.status !== 'Completed')
    .sort((a, b) => {
      const da = a.dueDate ? new Date(a.dueDate).getTime() : Infinity;
      const db = b.dueDate ? new Date(b.dueDate).getTime() : Infinity;
      return da - db;
    })
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header Chào Mừng */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-blue-600 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="relative z-10">
          <span className="inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-semibold uppercase tracking-wider backdrop-blur-sm mb-2">
            Cổng Cán Bộ • {user.department || user.departmentName || 'UBND Phường Tam Quan'}
          </span>
          <h1 className="text-2xl md:text-3xl font-black">
            Xin chào, {user.name || 'Đồng chí'}!
          </h1>
          <p className="text-indigo-100 text-sm mt-1 max-w-xl">
            Chào mừng bạn đến với Hệ thống theo dõi nhiệm vụ. Hãy theo dõi các công việc được giao và cập nhật tiến độ kịp thời.
          </p>
        </div>
        <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none transform translate-x-6 translate-y-6">
          <ClipboardList className="w-64 h-64 text-white" />
        </div>
      </div>

      {/* 4 Thẻ Thống Kê Nhiệm Vụ Cá Nhân */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Được giao</p>
            <p className="text-2xl font-black text-gray-800 mt-1">{totalTasks}</p>
            <p className="text-xs text-indigo-600 font-semibold mt-0.5">{pendingTasks} việc chờ tiếp nhận</p>
          </div>
          <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
            <ClipboardList className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Đang thực hiện</p>
            <p className="text-2xl font-black text-blue-600 mt-1">{inProgressTasks}</p>
            <p className="text-xs text-gray-500 mt-0.5">Cần cập nhật tiến độ</p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Đã hoàn thành</p>
            <p className="text-2xl font-black text-green-600 mt-1">{completedTasks}</p>
            <p className="text-xs text-green-600 font-semibold mt-0.5">Đạt {completionRate}% tổng số</p>
          </div>
          <div className="p-3 bg-green-50 text-green-600 rounded-xl">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">Quá hạn xử lý</p>
            <p className="text-2xl font-black text-red-600 mt-1">{overdueTasks}</p>
            <p className="text-xs text-red-500 font-semibold mt-0.5">Cần giải quyết ngay</p>
          </div>
          <div className="p-3 bg-red-50 text-red-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Grid: Nhiệm vụ cần làm & Lịch công tác tuần này */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Cột trái: Nhiệm vụ cần làm ngay */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
            <div>
              <h2 className="font-bold text-gray-800">Nhiệm Vụ Cần Xử Lý Ngay</h2>
              <p className="text-xs text-gray-500">Các công việc đang thực hiện hoặc sắp tới hạn</p>
            </div>
            <Link to="/user/tasks" className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1">
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-4 flex-1">
            {activeTasks.length > 0 ? (
              <div className="space-y-3">
                {activeTasks.map(t => {
                  const isTaskOverdue = t.dueDate && new Date(t.dueDate) < now;
                  return (
                    <Link
                      key={t.id}
                      to="/user/tasks"
                      className="block p-4 rounded-xl border border-gray-100 hover:border-indigo-300 hover:shadow-sm transition bg-white"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <span className="text-xs font-mono text-indigo-600 font-semibold mr-2">{t.taskCode}</span>
                          <h3 className="text-sm font-bold text-gray-800 inline">{t.title}</h3>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                          isTaskOverdue ? 'bg-red-100 text-red-700' :
                          t.status === 'InProgress' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {isTaskOverdue ? 'Quá hạn' : t.status === 'InProgress' ? 'Đang làm' : 'Chờ tiếp nhận'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-gray-500 mt-3 pt-2 border-t border-gray-50">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Hạn: {t.dueDate ? new Date(t.dueDate).toLocaleDateString('vi-VN') : 'Không thời hạn'}
                        </span>
                        <span className="text-indigo-600 font-semibold">Cập nhật tiến độ →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2 opacity-60" />
                <p className="font-semibold text-gray-600">Bạn đã hoàn thành tất cả nhiệm vụ được giao!</p>
                <p className="text-xs text-gray-400 mt-0.5">Tuyệt vời! Hiện tại không có nhiệm vụ nào tồn đọng.</p>
              </div>
            )}
          </div>
        </div>

        {/* Cột phải: Lịch công tác tuần này */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
            <div>
              <h2 className="font-bold text-gray-800 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                Lịch Công Tác Tuần Này
              </h2>
              <p className="text-xs text-gray-500">Lịch trình các cuộc họp và công tác của phòng ban</p>
            </div>
            <Link to="/user/schedule" className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center gap-1">
              <span>Xem lịch</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-4 flex-1">
            {schedules.length > 0 ? (
              <div className="space-y-3">
                {schedules.slice(0, 5).map((s: any) => (
                  <div key={s.id} className="p-3 rounded-lg border border-gray-100 bg-gray-50/50">
                    <div className="flex items-center justify-between text-xs font-semibold text-indigo-700 mb-1">
                      <span>{s.scheduleDate ? new Date(s.scheduleDate).toLocaleDateString('vi-VN') : ''} • {s.session}</span>
                      {s.startTime && <span className="bg-indigo-100 px-1.5 py-0.5 rounded text-indigo-800">{s.startTime}</span>}
                    </div>
                    <p className="text-sm font-medium text-gray-800">{s.content}</p>
                    {(s.location || s.chairman) && (
                      <div className="text-xs text-gray-500 mt-1 flex flex-wrap gap-x-3">
                        {s.location && <span>📍 {s.location}</span>}
                        {s.chairman && <span>👤 Chủ trì: {s.chairman}</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-400">
                <Calendar className="w-10 h-10 mx-auto mb-2 opacity-40 text-gray-400" />
                <p className="text-sm">Chưa có lịch công tác nào trong tuần này.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
