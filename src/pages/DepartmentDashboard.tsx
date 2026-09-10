import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, ClipboardCheck, TrendingUp, AlertCircle, Calendar, Clock, Trophy, Folders } from 'lucide-react';
import { apiGetDepartmentEmployees, apiGetDepartmentTasks, apiGetMyDepartmentSchedules, apiGetDepartmentTaskCategories } from '../api';
import type { Employee, Task, WorkSchedule, TaskCategory } from '../types';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';

function getUserInfo() {
  try {
    const u = JSON.parse(localStorage.getItem('user') ?? '{}');
    return { deptName: u.department ?? u.departmentName ?? '' };
  } catch { return { deptName: '' }; }
}

function toDateStr(d: Date) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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

const COLORS = ['#4f46e5', '#10b981', '#f59e0b', '#ef4444', '#6366f1'];

export default function DepartmentDashboard() {
  const { deptName } = getUserInfo();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [categories, setCategories] = useState<TaskCategory[]>([]);
  const [schedules, setSchedules] = useState<WorkSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const days = getWeekDays(new Date());
        const startDate = toDateStr(days[0]);
        const endDate = toDateStr(days[6]);

        const [empData, taskRes, scheduleRes, catData] = await Promise.all([
          apiGetDepartmentEmployees(),
          apiGetDepartmentTasks({ pageSize: 500 }),
          apiGetMyDepartmentSchedules({ startDate, endDate, pageSize: 50 }),
          apiGetDepartmentTaskCategories()
        ]);

        setEmployees(empData || []);
        setCategories(catData || []);

        if (taskRes.ok && taskRes.data?.items) {
          setTasks(taskRes.data.items);
        } else if (taskRes.ok && Array.isArray(taskRes.data)) {
          setTasks(taskRes.data);
        }

        if (scheduleRes.ok && scheduleRes.data) {
          setSchedules(scheduleRes.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const completedTasks = tasks.filter(t => t.status === 'Completed').length;
  const overdueTasks = tasks.filter(t => t.isOverdue).length;
  const inProgressTasks = tasks.filter(t => t.status === 'InProgress').length;
  const pendingTasks = tasks.filter(t => t.status === 'Pending').length;
  const totalTasks = tasks.length;

  const stats = [
    { label: 'Nhân viên trong phòng', value: employees.length, icon: Users, color: 'bg-indigo-600' },
    { label: 'Tổng nhiệm vụ', value: totalTasks, icon: ClipboardCheck, color: 'bg-blue-600' },
    { label: 'Đã hoàn thành', value: completedTasks, icon: TrendingUp, color: 'bg-green-600' },
    { label: 'Trễ hạn', value: overdueTasks, icon: AlertCircle, color: 'bg-red-600' },
  ];

  // Prepare Chart Data
  const taskStatusData = [
    { name: 'Hoàn thành', value: completedTasks },
    { name: 'Đang làm', value: inProgressTasks },
    { name: 'Chờ xử lý', value: pendingTasks },
    { name: 'Trễ hạn', value: overdueTasks }
  ].filter(d => d.value > 0);

  // Calculate Top Employees
  const employeeTaskStats = employees.map(emp => {
    const empTasks = tasks.filter(t => t.assignedToEmployeeId === emp.id);
    const completed = empTasks.filter(t => t.status === 'Completed').length;
    return {
      id: emp.id,
      name: emp.fullName,
      position: emp.position,
      total: empTasks.length,
      completed,
      score: completed * 10 + empTasks.length // Simple scoring logic for top ranking
    };
  }).sort((a, b) => b.score - a.score);

  const topEmployees = employeeTaskStats.slice(0, 5);

  if (loading) {
    return <div className="flex justify-center py-20"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div></div>;
  }

  const displayDeptName = deptName || (employees.length > 0 ? employees[0].departmentName : '');

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes slideUpFade {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-slide-up {
          animation: slideUpFade 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards;
          opacity: 0;
        }
      `}</style>

      <div className="flex justify-between items-end animate-slide-up" style={{ animationDelay: '0s' }}>
        <div>
          <h1 className="text-2xl font-black text-gray-800">Dashboard Lãnh Đạo</h1>
          <p className="text-sm text-gray-500 mt-1 font-medium">
            Tổng quan hoạt động của phòng {displayDeptName ? <span className="text-indigo-600 font-bold">{displayDeptName}</span> : ''}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div
            key={i}
            className="group bg-white rounded-2xl p-5 shadow-sm border-t-4 border-t-transparent border border-gray-100 flex items-center gap-4 hover:-translate-y-1.5 hover:shadow-xl hover:border-t-indigo-500 hover:border-indigo-100 transition-all duration-300 animate-slide-up cursor-default"
            style={{ animationDelay: `${0.1 + i * 0.1}s` }}
          >
            <div className={`${stat.color} p-3.5 rounded-xl text-white shadow-sm group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}>
              <stat.icon className="w-6 h-6" />
            </div>
            <div>
              <div className="text-2xl font-black text-gray-800">{stat.value}</div>
              <div className="text-sm font-bold text-gray-500 group-hover:text-indigo-600 transition-colors">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Biểu đồ trạng thái nhiệm vụ */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border-t-4 border-t-blue-500 border-x border-b border-gray-100 lg:col-span-1 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-slide-up" style={{ animationDelay: '0.4s' }}>
          <h3 className="text-base font-black text-gray-800 mb-2">Thống Kê Nhiệm Vụ</h3>
          <div className="flex-1 min-h-[250px]">
            {taskStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={taskStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {taskStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">Chưa có dữ liệu nhiệm vụ</div>
            )}
          </div>
        </div>

        {/* Lịch công tác tuần bản mini */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border-t-4 border-t-indigo-500 border-x border-b border-gray-100 lg:col-span-2 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-slide-up" style={{ animationDelay: '0.5s' }}>
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-500" />
              <h3 className="text-lg font-black text-gray-800">Lịch Công Tác Tuần </h3>
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[320px] pr-2 custom-scrollbar">
            {schedules.length > 0 ? (
              schedules.slice(0, 10).map(sch => {
                const dateObj = new Date(sch.scheduleDate);
                const isToday = toDateStr(dateObj) === toDateStr(new Date());

                return (
                  <div key={sch.id} className={`group flex gap-3 p-3 rounded-xl border transition-all duration-300 hover:shadow-md hover:scale-[1.01] hover:border-indigo-300 cursor-default ${isToday ? 'border-indigo-200 bg-indigo-50/50' : 'border-gray-100 bg-gray-50'}`}>
                    <div className={`flex flex-col items-center justify-center w-12 shrink-0 transition-colors ${isToday ? 'text-indigo-700' : 'text-gray-500 group-hover:text-indigo-600'}`}>
                      <span className="text-[10px] font-bold uppercase">{dateObj.toLocaleDateString('vi-VN', { weekday: 'short' })}</span>
                      <span className="text-lg font-black">{dateObj.getDate()}</span>
                    </div>
                    <div className="w-px bg-gray-200 group-hover:bg-indigo-200 transition-colors"></div>
                    <div className="flex-1 min-w-0 py-0.5">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`text-[10px] font-bold border px-1.5 py-0.5 rounded transition-colors ${isToday ? 'bg-indigo-100 border-indigo-200 text-indigo-700' : 'bg-white border-gray-200 text-gray-600 group-hover:border-indigo-200 group-hover:text-indigo-600'}`}>{sch.session}</span>
                        {sch.startTime && <span className="text-[10px] text-gray-500 flex items-center gap-0.5"><Clock className="w-3 h-3" /> {sch.startTime.substring(0, 5)}</span>}
                      </div>
                      <div className="font-bold text-gray-800 text-sm leading-snug line-clamp-2 group-hover:text-indigo-900 transition-colors">{sch.content}</div>
                      {sch.chairman && <div className="text-xs text-gray-500 mt-1 truncate">Chủ trì: <span className="font-medium text-gray-700 group-hover:text-indigo-700 transition-colors">{sch.chairman}</span></div>}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center h-40 text-gray-400">
                <Calendar className="w-8 h-8 mb-2 opacity-20" />
                <p className="text-sm">Tuần này chưa có lịch công tác</p>
              </div>
            )}
            {schedules.length > 10 && (
              <div className="text-center pt-2">
                <span className="text-xs text-indigo-600 font-bold cursor-pointer hover:underline">Xem thêm {schedules.length - 10} lịch khác trong trang chi tiết</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Phân bổ theo mảng hồ sơ */}
      {categories.length > 0 && (
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 animate-slide-up" style={{ animationDelay: '0.55s' }}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Folders className="w-5 h-5 text-indigo-600" />
              <h3 className="text-lg font-black text-gray-800">Phân Bổ Theo Mảng Hồ Sơ Chuyên Môn</h3>
            </div>
            <Link to="/user/department-tasks" className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1">
              Chi tiết phân bổ nhiệm vụ →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            {categories.map(c => {
              const catTasks = tasks.filter(t => t.taskCategoryId === c.id);
              const completedCount = catTasks.filter(t => t.status === 'Completed').length;
              const catColor = c.color || '#6366f1';
              const percent = catTasks.length > 0 ? Math.round((completedCount / catTasks.length) * 100) : 0;
              return (
                <div key={c.id} className="p-4 rounded-xl border border-gray-100 bg-gray-50/50 hover:bg-white hover:shadow-md transition-all">
                  <div className="flex items-center justify-between mb-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: catColor }} />
                    <span className="text-xs font-mono font-bold text-gray-400">[{c.code || 'MẢNG'}]</span>
                  </div>
                  <h4 className="font-bold text-gray-800 text-sm mb-1 truncate" title={c.name}>{c.name}</h4>
                  <div className="text-xs text-gray-500 mb-2 truncate">{c.description || 'Hồ sơ chuyên môn'}</div>
                  <div className="flex justify-between items-center text-xs font-bold mb-1">
                    <span className="text-gray-600">{catTasks.length} nhiệm vụ</span>
                    <span style={{ color: catColor }}>{percent}% hoàn thành</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                    <div className="h-1.5 rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: catColor }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top nhân viên */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border-t-4 border-t-yellow-400 border-x border-b border-gray-100 lg:col-span-1 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all duration-300 animate-slide-up" style={{ animationDelay: '0.6s' }}>
          <div className="flex items-center gap-2 mb-5">
            <Trophy className="w-5 h-5 text-yellow-500" />
            <h3 className="text-lg font-black text-gray-800">Top Nhân Viên Trong Phòng</h3>
          </div>
          <div className="space-y-4 flex-1">
            {topEmployees.map((emp, idx) => (
              <div key={emp.id} className="group flex items-center gap-3 p-3 bg-gray-50 hover:bg-indigo-50 hover:shadow-md hover:scale-[1.02] transition-all duration-300 rounded-xl border border-gray-100/50 cursor-default">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black shrink-0 transition-transform group-hover:scale-110 ${idx === 0 ? 'bg-yellow-100 text-yellow-700 shadow-sm' : idx === 1 ? 'bg-gray-200 text-gray-700' : idx === 2 ? 'bg-orange-100 text-orange-800' : 'bg-indigo-100 text-indigo-700'}`}>
                  #{idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-gray-800 text-sm truncate group-hover:text-indigo-700 transition-colors">{emp.name}</div>
                  <div className="text-xs text-gray-500 truncate">{emp.position || 'Chuyên viên'}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-gray-600">Nhiệm vụ</div>
                  <div className="text-sm font-black text-indigo-600">{emp.completed} <span className="text-gray-400 font-medium">/ {emp.total}</span></div>
                </div>
              </div>
            ))}
            {topEmployees.length === 0 && <div className="text-center text-gray-500 py-4 text-sm">Chưa có dữ liệu nhân viên</div>}
          </div>
        </div>

        {/* Biểu đồ nhiệm vụ theo nhân viên */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 lg:col-span-2 flex flex-col">
          <h3 className="text-base font-black text-gray-800 mb-2">Tiến Độ Theo Nhân Viên</h3>
          <div className="flex-1 min-h-[250px] w-full">
            {employeeTaskStats.some(e => e.total > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={employeeTaskStats.slice(0, 10)} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-30} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f8fafc' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="total" name="Tổng NV" fill="#94a3b8" radius={[4, 4, 0, 0]} barSize={20} />
                  <Bar dataKey="completed" name="Hoàn thành" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">Chưa có dữ liệu</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
