import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { User, Exam } from '../types';
import { 
  Plus, 
  Search, 
  MoreVertical, 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  FileText,
  Copy,
  BarChart2,
  Settings,
  Eye,
  Trash2,
  Filter
} from 'lucide-react';
import { cn } from '../lib/utils';
import { apiGetExams } from '../api';

export default function AdminExams({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        const data = await apiGetExams();
        setExams(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchExams();
  }, []);

  const getStatusStyles = (status: string) => {
    switch (status) {
      case 'published': return 'bg-green-100 text-green-700 border-green-200';
      case 'drafting': return 'bg-amber-100 text-amber-700 border-amber-200';
      case 'ended': return 'bg-surface-container-high text-on-surface-variant border-outline-variant/20';
      default: return 'bg-primary-fixed text-primary border-primary-fixed-dim';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'published': return 'Đang diễn ra';
      case 'drafting': return 'Bản nháp';
      case 'ended': return 'Đã kết thúc';
      default: return 'Chờ duyệt';
    }
  };

  return (
    <Layout user={user} onLogout={onLogout} title="Quản lý kỳ thi">
      <div className="space-y-8">
        {/* Header Actions */}
        <div className="flex flex-wrap gap-4 justify-between items-center">
          <div className="flex gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-outline" />
              <input 
                type="text" 
                placeholder="Tìm kiếm kỳ thi..."
                className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl pl-10 pr-4 py-3 w-80 focus:ring-2 focus:ring-primary text-sm shadow-sm"
              />
            </div>
            <button className="bg-surface-container-lowest border border-outline-variant/20 px-4 py-3 rounded-xl flex items-center gap-2 text-sm font-bold text-on-surface-variant hover:bg-surface-container transition-colors shadow-sm">
              <Filter className="w-5 h-5" />
              Lọc trạng thái
            </button>
          </div>
          <button className="bg-primary text-white px-6 py-3 rounded-xl flex items-center gap-2 text-sm font-bold hover:bg-primary-container transition-all shadow-lg shadow-primary/20">
            <Plus className="w-5 h-5" />
            Tạo kỳ thi mới
          </button>
        </div>

        {/* Exams Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {exams.map((exam) => (
            <div key={exam.id} className="card-floating flex flex-col group hover:-translate-y-1 transition-all overflow-hidden border border-outline-variant/10">
              <div className="p-6 flex-grow">
                <div className="flex justify-between items-start mb-4">
                  <div className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                    getStatusStyles(exam.status)
                  )}>
                    {getStatusLabel(exam.status)}
                  </div>
                  <button className="p-1 hover:bg-surface-container rounded-lg transition-colors">
                    <MoreVertical className="w-5 h-5 text-outline" />
                  </button>
                </div>
                
                <h3 className="text-xl font-black text-on-surface mb-2 group-hover:text-primary transition-colors line-clamp-2 min-h-[3.5rem]">
                  {exam.title}
                </h3>
                <p className="text-sm text-on-surface-variant line-clamp-2 mb-6">
                  {exam.description}
                </p>

                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="font-medium">{exam.startDate} - {exam.endDate}</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-on-surface-variant">
                    <FileText className="w-4 h-4 text-primary" />
                    <span className="font-medium">{exam.totalQuestions} câu hỏi • {exam.passingScore}% để đạt</span>
                  </div>
                </div>

                {exam.status !== 'drafting' && (
                  <div className="mt-6 pt-6 border-t border-outline-variant/10">
                    <div className="flex justify-between text-xs font-black uppercase tracking-widest text-outline mb-2">
                      <span>Tiến độ</span>
                      <span>{exam.attempts} / {exam.totalAttempts} cán bộ</span>
                    </div>
                    <div className="h-2 bg-surface-container rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary transition-all duration-1000" 
                        style={{ width: `${(exam.attempts! / exam.totalAttempts!) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                )}
              </div>

              <div className="bg-surface-container-low p-4 flex gap-2">
                <button className="flex-grow bg-white border border-outline-variant/20 py-2 rounded-lg text-xs font-bold text-on-surface-variant hover:bg-primary hover:text-white hover:border-primary transition-all flex items-center justify-center gap-2">
                  <Eye className="w-4 h-4" />
                  Xem chi tiết
                </button>
                <button className="flex-grow bg-white border border-outline-variant/20 py-2 rounded-lg text-xs font-bold text-on-surface-variant hover:bg-primary hover:text-white hover:border-primary transition-all flex items-center justify-center gap-2">
                  <BarChart2 className="w-4 h-4" />
                  Báo cáo
                </button>
                <button className="p-2 bg-white border border-outline-variant/20 rounded-lg text-on-surface-variant hover:text-error hover:border-error transition-all">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          {/* Empty State / Add Card */}
          <button className="card-floating border-2 border-dashed border-outline-variant/30 flex flex-col items-center justify-center p-12 group hover:border-primary/50 transition-all bg-transparent">
            <div className="w-16 h-16 bg-surface-container rounded-full flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
              <Plus className="w-8 h-8 text-outline group-hover:text-primary transition-colors" />
            </div>
            <span className="text-lg font-black text-on-surface-variant group-hover:text-primary transition-colors">Tạo kỳ thi mới</span>
            <p className="text-sm text-outline text-center mt-2">Bắt đầu thiết kế bộ câu hỏi và thiết lập thời gian thi</p>
          </button>
        </div>
      </div>
    </Layout>
  );
}
