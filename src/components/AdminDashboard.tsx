import React, { useState, useEffect } from 'react';
import { Users, CheckCircle, Clock, AlertTriangle, Building2, ChevronRight, AlertCircle, Sparkles } from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { Link } from 'react-router-dom';
import { apiGetDashboard } from '../api';

const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444'];

const PRIORITY_BADGE: Record<string, string> = {
  High: 'bg-red-100 text-red-700 border-red-200',
  Urgent: 'bg-purple-100 text-purple-700 border-purple-200',
  Medium: 'bg-blue-100 text-blue-700 border-blue-200',
  Normal: 'bg-blue-100 text-blue-700 border-blue-200',
  Low: 'bg-gray-100 text-gray-700 border-gray-200',
};

const STATUS_TEXT: Record<string, string> = {
  Completed: 'Hoàn thành',
  InProgress: 'Đang làm',
  Pending: 'Chờ xử lý',
  Rejected: 'Trả lại',
  Overdue: 'Quá hạn'
};

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    apiGetDashboard().then(dashRes => {
      if (dashRes.ok) setDashboard(dashRes.data);
      setIsLoading(false);
    });
  }, []);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-24">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="text-center py-16 bg-white rounded-xl border border-gray-200 shadow-sm">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
        <p className="text-gray-700 font-semibold text-lg">Không thể tải dữ liệu Dashboard.</p>
        <p className="text-gray-400 text-sm mt-1">Vui lòng kiểm tra kết nối API và tải lại trang.</p>
      </div>
    );
  }

  const pieData = [
    { name: 'Hoàn thành', value: dashboard.completedTasks || 0 },
    { name: 'Đang xử lý', value: dashboard.inProgressTasks || 0 },
    { name: 'Chờ tiếp nhận', value: dashboard.pendingTasks || 0 },
    { name: 'Quá hạn', value: dashboard.overdueTasks || 0 }
  ].filter(x => x.value > 0);

  const deptData = dashboard.departmentStats || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Theo Dõi Nhiệm Vụ - Ban Lãnh Đạo</h1>
          <p className="text-gray-500 text-sm mt-1">
            Tổng quan tình hình thực hiện và tiến độ nhiệm vụ của các phòng ban UBND Phường Tam Quan
          </p>
        </div>
        <Link
          to="/admin/tasks"
          className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition shadow-sm self-start md:self-auto"
        >
          <span>Quản lý nhiệm vụ</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Thẻ thống kê 4 cột */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Cơ cấu tổ chức</p>
            <p className="text-2xl font-black text-gray-800 mt-1">
              {dashboard.totalDepartments} <span className="text-sm font-normal text-gray-400">phòng</span> / {dashboard.totalEmployees} <span className="text-sm font-normal text-gray-400">cán bộ</span>
            </p>
          </div>
          <div className="p-3 rounded-xl bg-blue-50 text-blue-600">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Tổng nhiệm vụ</p>
            <p className="text-2xl font-black text-gray-800 mt-1">{dashboard.totalTasks}</p>
            <p className="text-xs text-blue-600 font-medium mt-0.5">
              {dashboard.inProgressTasks || 0} đang làm • {dashboard.pendingTasks || 0} chờ xử lý
            </p>
          </div>
          <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Đã hoàn thành</p>
            <p className="text-2xl font-black text-green-600 mt-1">{dashboard.completedTasks}</p>
            <p className="text-xs text-green-600 font-medium mt-0.5">
              Tỷ lệ đạt: {dashboard.completionRate}%
            </p>
          </div>
          <div className="p-3 rounded-xl bg-green-50 text-green-600">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Nhiệm vụ quá hạn</p>
            <p className="text-2xl font-black text-red-600 mt-1">{dashboard.overdueTasks}</p>
            <p className="text-xs text-red-500 font-medium mt-0.5">Cần đôn đốc khẩn</p>
          </div>
          <div className="p-3 rounded-xl bg-red-50 text-red-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Biểu đồ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Biểu đồ tròn trạng thái */}
        <div className="lg:col-span-4 bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <h3 className="text-base font-bold text-gray-800 mb-2">Trạng Thái Nhiệm Vụ</h3>
          <div className="h-64 flex items-center justify-center">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: any) => [`${value} nhiệm vụ`, '']} />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-gray-400 text-sm">Chưa có dữ liệu nhiệm vụ.</p>
            )}
          </div>
        </div>

        {/* Biểu đồ cột theo phòng ban */}
        <div className="lg:col-span-8 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h3 className="text-base font-bold text-gray-800 mb-2">Tiến Độ Nhiệm Vụ Theo Phòng Ban</h3>
          <div className="h-64">
            {deptData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="departmentName" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="completedTasks" name="Đã hoàn thành" fill="#10B981" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="inProgressTasks" name="Đang thực hiện" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="overdueTasks" name="Quá hạn" fill="#EF4444" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-gray-400 text-sm">
                Chưa có dữ liệu phòng ban.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2 Bảng: Nhiệm Vụ Cần Đôn Đốc Gấp & Top Cán Bộ Tích Cực */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Nhiệm vụ cần đôn đốc */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <div>
              <h3 className="font-bold text-gray-800">Nhiệm Vụ Cần Đôn Đốc / Gần Tới Hạn</h3>
              <p className="text-xs text-gray-500 mt-0.5">Các nhiệm vụ chưa hoàn thành cần theo dõi sát sao</p>
            </div>
            <Link to="/admin/tasks" className="text-xs text-blue-600 hover:text-blue-800 font-semibold">
              Xem tất cả →
            </Link>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left">Mã NV</th>
                  <th className="px-4 py-3 text-left">Tiêu đề nhiệm vụ</th>
                  <th className="px-4 py-3 text-left">Phòng ban</th>
                  <th className="px-4 py-3 text-left">Cán bộ</th>
                  <th className="px-4 py-3 text-left">Hạn chót</th>
                  <th className="px-4 py-3 text-left">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {dashboard.urgentTasks && dashboard.urgentTasks.length > 0 ? (
                  dashboard.urgentTasks.map((t: any) => (
                    <tr key={t.id} className="hover:bg-gray-50/80 transition">
                      <td className="px-4 py-3 font-semibold text-gray-700 text-xs">{t.taskCode}</td>
                      <td className="px-4 py-3 font-medium text-gray-900 max-w-xs truncate" title={t.title}>
                        {t.title}
                      </td>
                      <td className="px-4 py-3 text-gray-600 text-xs">{t.departmentName}</td>
                      <td className="px-4 py-3 text-gray-700 text-xs font-medium">{t.assignedToName || 'Chưa giao'}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs">
                        {t.dueDate ? (
                          <span className={t.isOverdue ? 'text-red-600 font-bold' : 'text-gray-600'}>
                            {new Date(t.dueDate).toLocaleDateString('vi-VN')}
                            {t.isOverdue && ' (Trễ)'}
                          </span>
                        ) : (
                          <span className="text-gray-400">Không có hạn</span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                          t.isOverdue ? 'bg-red-100 text-red-700' :
                          t.status === 'InProgress' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {t.isOverdue ? 'Quá hạn' : (STATUS_TEXT[t.status] || t.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                      Không có nhiệm vụ nào quá hạn hoặc cần đôn đốc.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top cán bộ hoàn thành nhiều nhiệm vụ */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-gray-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Cán Bộ Tích Cực
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">Hoàn thành nhiều nhiệm vụ nhất</p>
            </div>
          </div>
          <div className="p-4 flex-1">
            {dashboard.topEmployees && dashboard.topEmployees.length > 0 ? (
              <div className="space-y-3">
                {dashboard.topEmployees.map((emp: any, index: number) => (
                  <div key={emp.employeeId} className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50/40 hover:bg-gray-50 transition">
                    <div className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                        index === 0 ? 'bg-amber-100 text-amber-800' :
                        index === 1 ? 'bg-slate-200 text-slate-700' :
                        index === 2 ? 'bg-orange-100 text-orange-800' : 'bg-gray-100 text-gray-600'
                      }`}>
                        #{index + 1}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-800">{emp.employeeName}</p>
                        <p className="text-xs text-gray-500">{emp.departmentName} • {emp.position}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2.5 py-1 bg-green-100 text-green-800 font-bold rounded-lg text-xs">
                        {emp.completedCount} việc
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex h-full items-center justify-center text-gray-400 text-sm py-8">
                Chưa có thống kê cán bộ.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
