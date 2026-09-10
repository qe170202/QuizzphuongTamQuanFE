import React, { useState, useEffect } from 'react';
import { Download, FileSpreadsheet, Filter, Calendar, Building2, CheckCircle, Clock, AlertTriangle, Search } from 'lucide-react';
import { apiGetDepartments } from '../api';

const authHeaders = () => {
  const token = localStorage.getItem('auth_token');
  return { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
};

const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'Pending', label: 'Chờ tiếp nhận' },
  { value: 'InProgress', label: 'Đang thực hiện' },
  { value: 'Completed', label: 'Đã hoàn thành' },
  { value: 'Rejected', label: 'Trả lại yêu cầu' },
];

export default function AdminReports() {
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDept, setSelectedDept] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');
  
  const [reportData, setReportData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    apiGetDepartments().then(setDepartments);
  }, []);

  const loadReportData = async () => {
    setIsLoading(true);
    const qs = new URLSearchParams();
    if (selectedDept) qs.append('departmentId', selectedDept);
    if (selectedStatus) qs.append('status', selectedStatus);
    if (fromDate) qs.append('fromDate', fromDate);
    if (toDate) qs.append('toDate', toDate);

    try {
      const res = await fetch(`/api/admin/reports/tasks-summary?${qs.toString()}`, {
        headers: authHeaders()
      });
      const json = await res.json().catch(() => null);
      if (json?.success) {
        setReportData(json.data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReportData();
  }, [selectedDept, selectedStatus, fromDate, toDate]);

  const handleExportExcel = async () => {
    setIsExporting(true);
    const qs = new URLSearchParams();
    if (selectedDept) qs.append('departmentId', selectedDept);
    if (selectedStatus) qs.append('status', selectedStatus);
    if (fromDate) qs.append('fromDate', fromDate);
    if (toDate) qs.append('toDate', toDate);

    const token = localStorage.getItem('auth_token');
    try {
      const res = await fetch(`/api/admin/reports/tasks-summary/export-excel?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = window.URL.createObjectURL(blob);
      a.download = `BaoCao_TongHop_NhiemVu_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
    } catch (err) {
      alert('Không thể xuất báo cáo Excel, vui lòng thử lại.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Báo Cáo & Thống Kê Nhiệm Vụ</h1>
          <p className="text-gray-500 text-sm mt-1">
            Tổng hợp và trích xuất dữ liệu tiến độ thực hiện nhiệm vụ của các phòng ban UBND Phường Tam Quan
          </p>
        </div>
        <button
          onClick={handleExportExcel}
          disabled={isExporting}
          className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition shadow-sm self-start md:self-auto"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>{isExporting ? 'Đang xuất Excel...' : 'Xuất Báo Cáo Excel'}</span>
        </button>
      </div>

      {/* Bộ lọc */}
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
        <div className="flex items-center gap-2 mb-4 text-gray-700 font-semibold text-sm">
          <Filter className="w-4 h-4 text-blue-600" />
          <span>Bộ Lọc Dữ Liệu Báo Cáo</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Phòng ban
            </label>
            <select
              value={selectedDept}
              onChange={e => setSelectedDept(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            >
              <option value="">Tất cả phòng ban</option>
              {departments.map(d => (
                <option key={d.id} value={d.id}>{d.departmentName}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Trạng thái
            </label>
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            >
              {STATUS_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Từ ngày
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={e => setFromDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">
              Đến ngày
            </label>
            <input
              type="date"
              value={toDate}
              onChange={e => setToDate(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            />
          </div>
        </div>
      </div>

      {/* Thẻ tóm tắt theo bộ lọc */}
      {reportData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Tổng số nhiệm vụ</p>
              <p className="text-2xl font-bold text-gray-800 mt-1">{reportData.totalTasks}</p>
            </div>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
              <Filter className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Đang thực hiện</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{reportData.inProgressTasks}</p>
            </div>
            <div className="p-2.5 bg-blue-50 text-blue-600 rounded-lg">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Hoàn thành ({reportData.completionRate}%)</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{reportData.completedTasks}</p>
            </div>
            <div className="p-2.5 bg-green-50 text-green-600 rounded-lg">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase">Quá hạn</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{reportData.overdueTasks}</p>
            </div>
            <div className="p-2.5 bg-red-50 text-red-600 rounded-lg">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {/* Bảng Xem Trước Dữ Liệu Báo Cáo */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50/70 flex justify-between items-center">
          <div>
            <h3 className="font-bold text-gray-800">Dữ Liệu Chi Tiết Báo Cáo</h3>
            <p className="text-xs text-gray-500 mt-0.5">Danh sách các nhiệm vụ thỏa mãn điều kiện lọc</p>
          </div>
          {reportData?.tasks && (
            <span className="text-xs font-semibold text-gray-500 bg-white px-3 py-1 rounded-full border border-gray-200">
              Tổng: {reportData.tasks.length} bản ghi
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          {isLoading ? (
            <div className="py-16 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="text-xs text-gray-400 mt-2">Đang tải dữ liệu báo cáo...</p>
            </div>
          ) : reportData?.tasks && reportData.tasks.length > 0 ? (
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 text-left">Mã NV</th>
                  <th className="px-4 py-3 text-left">Tiêu đề nhiệm vụ</th>
                  <th className="px-4 py-3 text-left">Phòng ban</th>
                  <th className="px-4 py-3 text-left">Cán bộ phụ trách</th>
                  <th className="px-4 py-3 text-left">Hạn chót</th>
                  <th className="px-4 py-3 text-left">Trạng thái</th>
                  <th className="px-4 py-3 text-left">Ngày tạo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {reportData.tasks.map((t: any) => (
                  <tr key={t.id} className="hover:bg-gray-50/80 transition">
                    <td className="px-4 py-3 font-semibold text-gray-700 text-xs">{t.taskCode}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-sm truncate" title={t.title}>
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
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        t.status === 'Completed' ? 'bg-green-100 text-green-700' :
                        t.status === 'InProgress' ? 'bg-blue-100 text-blue-700' :
                        t.status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {t.status === 'Completed' ? 'Đã hoàn thành' :
                         t.status === 'InProgress' ? 'Đang làm' :
                         t.status === 'Rejected' ? 'Trả lại' : 'Chờ xử lý'}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-gray-500">
                      {t.createdAt ? new Date(t.createdAt).toLocaleDateString('vi-VN') : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-16 text-gray-400 text-sm">
              Không có nhiệm vụ nào phù hợp với điều kiện lọc đã chọn.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
