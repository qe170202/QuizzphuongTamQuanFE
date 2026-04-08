import React from 'react';
import Layout from '../components/Layout';
import { User } from '../types';
import { 
  Users, 
  ClipboardCheck, 
  TrendingUp, 
  AlertCircle,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Calendar
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

const data = [
  { name: 'Tháng 1', value: 400 },
  { name: 'Tháng 2', value: 300 },
  { name: 'Tháng 3', value: 600 },
  { name: 'Tháng 4', value: 800 },
  { name: 'Tháng 5', value: 500 },
  { name: 'Tháng 6', value: 900 },
];

const stats = [
  { label: 'Tổng số cán bộ', value: '1,248', icon: Users, color: 'bg-primary', trend: '+12%', isUp: true },
  { label: 'Đã hoàn thành thi', value: '856', icon: ClipboardCheck, color: 'bg-green-600', trend: '+5.4%', isUp: true },
  { label: 'Tỷ lệ đạt chuẩn', value: '92%', icon: TrendingUp, color: 'bg-amber-600', trend: '-2.1%', isUp: false },
  { label: 'Chưa đạt yêu cầu', value: '42', icon: AlertCircle, color: 'bg-error', trend: '-10%', isUp: true },
];

export default function AdminDashboard({ user, onLogout }: { user: User; onLogout: () => void }) {
  return (
    <Layout user={user} onLogout={onLogout} title="Tổng quan hệ thống">
      <div className="space-y-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <div key={i} className="card-floating p-6 group hover:-translate-y-1 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className={`${stat.color} p-3 rounded-xl shadow-lg`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
                <div className={`flex items-center gap-1 text-xs font-bold ${stat.isUp ? 'text-green-600' : 'text-error'}`}>
                  {stat.isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {stat.trend}
                </div>
              </div>
              <div className="text-3xl font-black text-on-surface mb-1">{stat.value}</div>
              <div className="text-sm font-bold text-on-surface-variant uppercase tracking-wider">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Chart */}
          <div className="lg:col-span-2 card-floating p-8">
            <div className="flex justify-between items-center mb-8">
              <div>
                <h3 className="text-xl font-black text-on-surface">Tiến độ đánh giá</h3>
                <p className="text-sm text-on-surface-variant">Thống kê số lượng cán bộ hoàn thành bài thi theo tháng</p>
              </div>
              <select className="bg-surface-container-low border-none rounded-lg px-4 py-2 text-sm font-bold focus:ring-2 focus:ring-primary">
                <option>Năm 2024</option>
                <option>Năm 2023</option>
              </select>
            </div>
            <div className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                  <defs>
                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#003f87" stopOpacity={0.1}/>
                      <stop offset="95%" stopColor="#003f87" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edeeef" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#727784', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#727784', fontSize: 12}} />
                  <Tooltip 
                    contentStyle={{backgroundColor: '#ffffff', borderRadius: '12px', border: 'none', boxShadow: '0 12px 40px rgba(0,0,0,0.1)'}}
                    itemStyle={{color: '#003f87', fontWeight: 'bold'}}
                  />
                  <Area type="monotone" dataKey="value" stroke="#003f87" strokeWidth={4} fillOpacity={1} fill="url(#colorValue)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="card-floating p-8">
            <h3 className="text-xl font-black text-on-surface mb-6">Hoạt động gần đây</h3>
            <div className="space-y-6">
              {[
                { user: 'Lê Văn Tám', action: 'Hoàn thành bài thi', time: '2 phút trước', status: 'passed' },
                { user: 'Trần Thị Hoa', action: 'Đăng ký dự thi', time: '15 phút trước', status: 'pending' },
                { user: 'Nguyễn Văn An', action: 'Cập nhật hồ sơ', time: '1 giờ trước', status: 'info' },
                { user: 'Phòng CNTT', action: 'Mở kỳ thi mới', time: '3 giờ trước', status: 'new' },
                { user: 'Hệ thống', action: 'Sao lưu dữ liệu', time: '5 giờ trước', status: 'system' },
              ].map((item, i) => (
                <div key={i} className="flex gap-4 items-start group">
                  <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center shrink-0 group-hover:bg-primary/10 transition-colors">
                    <Calendar className="w-5 h-5 text-on-surface-variant group-hover:text-primary transition-colors" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="text-sm font-bold text-on-surface truncate">{item.user}</div>
                    <div className="text-xs text-on-surface-variant mb-1">{item.action}</div>
                    <div className="text-[10px] uppercase font-black tracking-widest text-outline">{item.time}</div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-outline group-hover:text-primary transition-colors" />
                </div>
              ))}
            </div>
            <button className="w-full mt-8 py-3 rounded-xl bg-surface-container text-primary font-bold text-sm hover:bg-primary hover:text-white transition-all">
              Xem tất cả hoạt động
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}
