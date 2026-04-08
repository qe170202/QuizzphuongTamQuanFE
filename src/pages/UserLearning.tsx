import React, { useState } from 'react';
import Layout from '../components/Layout';
import { User } from '../types';
import { 
  BookOpen, 
  PlayCircle, 
  CheckCircle2, 
  Clock, 
  ChevronRight, 
  Search,
  Filter,
  Star,
  Lock,
  ArrowRight,
  FileText,
  Video,
  Download
} from 'lucide-react';
import { cn } from '../lib/utils';

const courses = [
  { id: '1', title: 'Kiến thức cơ bản về Chuyển đổi số', category: 'Lý thuyết', duration: '45 phút', lessons: 12, progress: 100, image: 'https://picsum.photos/seed/digital1/400/250' },
  { id: '2', title: 'An toàn thông tin trong môi trường số', category: 'Bảo mật', duration: '60 phút', lessons: 8, progress: 45, image: 'https://picsum.photos/seed/security/400/250' },
  { id: '3', title: 'Kỹ năng khai thác dữ liệu số', category: 'Kỹ năng', duration: '90 phút', lessons: 15, progress: 0, image: 'https://picsum.photos/seed/data/400/250' },
  { id: '4', title: 'Sử dụng các nền tảng số dùng chung', category: 'Thực hành', duration: '30 phút', lessons: 5, progress: 0, image: 'https://picsum.photos/seed/platform/400/250' },
];

export default function UserLearning({ user, onLogout }: { user: User; onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState('all');

  return (
    <Layout user={user} onLogout={onLogout} title="Học tập & Ôn luyện">
      <div className="space-y-8">
        {/* Search & Filter */}
        <div className="flex flex-wrap gap-4 justify-between items-center">
          <div className="flex gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-outline" />
              <input 
                type="text" 
                placeholder="Tìm khóa học, tài liệu..."
                className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl pl-10 pr-4 py-3 w-80 focus:ring-2 focus:ring-primary text-sm shadow-sm"
              />
            </div>
            <div className="flex bg-surface-container-lowest p-1 rounded-xl border border-outline-variant/20 shadow-sm">
              {['all', 'learning', 'completed'].map((tab) => (
                <button 
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all",
                    activeTab === tab ? "bg-primary text-white shadow-md" : "text-on-surface-variant hover:bg-surface-container"
                  )}
                >
                  {tab === 'all' ? 'Tất cả' : tab === 'learning' ? 'Đang học' : 'Hoàn thành'}
                </button>
              ))}
            </div>
          </div>
          <button className="bg-surface-container-lowest border border-outline-variant/20 px-4 py-3 rounded-xl flex items-center gap-2 text-sm font-bold text-on-surface-variant hover:bg-surface-container transition-colors shadow-sm">
            <Filter className="w-5 h-5" />
            Chuyên mục
          </button>
        </div>

        {/* Featured Course */}
        <div className="card-floating overflow-hidden flex flex-col lg:flex-row border border-outline-variant/10">
          <div className="lg:w-1/2 relative">
            <img 
              src="https://picsum.photos/seed/featured/800/500" 
              alt="Featured Course" 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-8">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary text-white text-[10px] font-black uppercase tracking-widest mb-4 w-fit">Gợi ý cho bạn</div>
              <h2 className="text-3xl font-black text-white mb-2">An toàn thông tin nâng cao 2024</h2>
              <p className="text-white/80 max-w-md">Khóa học chuyên sâu về bảo mật dữ liệu và phòng chống tấn công mạng trong cơ quan nhà nước.</p>
            </div>
          </div>
          <div className="lg:w-1/2 p-8 flex flex-col justify-center space-y-8">
            <div className="grid grid-cols-2 gap-8">
              <div className="space-y-1">
                <div className="text-xs font-black uppercase tracking-widest text-outline">Thời lượng</div>
                <div className="text-lg font-bold text-on-surface">120 phút</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-black uppercase tracking-widest text-outline">Số bài học</div>
                <div className="text-lg font-bold text-on-surface">18 bài</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-black uppercase tracking-widest text-outline">Trình độ</div>
                <div className="text-lg font-bold text-on-surface">Nâng cao</div>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-black uppercase tracking-widest text-outline">Đánh giá</div>
                <div className="flex items-center gap-1 text-lg font-bold text-amber-500">
                  <Star className="w-5 h-5 fill-current" />
                  4.9
                </div>
              </div>
            </div>
            <div className="pt-4">
              <button className="w-full atrium-gradient text-white py-4 rounded-xl font-black text-lg shadow-xl shadow-primary/20 hover:bg-primary-container transition-all flex items-center justify-center gap-3 active:scale-95">
                <PlayCircle className="w-6 h-6" />
                Bắt đầu học ngay
              </button>
            </div>
          </div>
        </div>

        {/* Course Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {courses.map((course) => (
            <div key={course.id} className="card-floating flex flex-col group hover:-translate-y-1 transition-all overflow-hidden border border-outline-variant/10">
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={course.image} 
                  alt={course.title} 
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-4 left-4">
                  <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-sm text-[10px] font-black uppercase tracking-widest text-primary shadow-sm">
                    {course.category}
                  </span>
                </div>
                {course.progress === 100 && (
                  <div className="absolute top-4 right-4">
                    <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center shadow-lg">
                      <CheckCircle2 className="w-5 h-5 text-white" />
                    </div>
                  </div>
                )}
              </div>
              
              <div className="p-6 flex-grow flex flex-col">
                <h3 className="text-lg font-black text-on-surface mb-4 group-hover:text-primary transition-colors line-clamp-2 min-h-[3.5rem]">
                  {course.title}
                </h3>
                
                <div className="flex justify-between items-center text-xs font-bold text-on-surface-variant mb-6">
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4 text-primary" />
                    {course.duration}
                  </div>
                  <div className="flex items-center gap-1">
                    <BookOpen className="w-4 h-4 text-primary" />
                    {course.lessons} bài
                  </div>
                </div>

                <div className="mt-auto space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-outline">
                      <span>Tiến độ</span>
                      <span>{course.progress}%</span>
                    </div>
                    <div className="h-1.5 bg-surface-container rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full transition-all duration-1000", course.progress === 100 ? "bg-green-600" : "bg-primary")} 
                        style={{ width: `${course.progress}%` }}
                      ></div>
                    </div>
                  </div>
                  
                  <button className={cn(
                    "w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2",
                    course.progress === 100 
                      ? "bg-surface-container text-on-surface-variant hover:bg-primary hover:text-white" 
                      : "bg-primary/10 text-primary hover:bg-primary hover:text-white shadow-sm"
                  )}>
                    {course.progress === 100 ? 'Xem lại' : course.progress > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Resources Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 card-floating p-8">
            <h3 className="text-xl font-black text-on-surface mb-8">Tài liệu tham khảo mới nhất</h3>
            <div className="space-y-4">
              {[
                { title: 'Cẩm nang Chuyển đổi số 2024 (Bản cập nhật)', type: 'PDF', size: '4.2 MB', icon: FileText },
                { title: 'Hướng dẫn sử dụng Hệ thống Quản lý văn bản', type: 'Video', size: '15:20', icon: Video },
                { title: 'Quy định về An toàn thông tin mạng cơ sở', type: 'PDF', size: '1.8 MB', icon: FileText },
                { title: 'Bộ câu hỏi ôn tập Kỹ năng số cơ bản', type: 'DOCX', size: '512 KB', icon: FileText },
              ].map((doc, i) => (
                <div key={i} className="flex items-center gap-4 p-4 rounded-2xl hover:bg-surface-container-low transition-all cursor-pointer group border border-transparent hover:border-outline-variant/20">
                  <div className="w-12 h-12 bg-surface-container rounded-xl flex items-center justify-center shrink-0 group-hover:bg-primary/10 transition-colors">
                    <doc.icon className="w-6 h-6 text-on-surface-variant group-hover:text-primary transition-colors" />
                  </div>
                  <div className="flex-grow">
                    <div className="text-sm font-bold text-on-surface group-hover:text-primary transition-colors">{doc.title}</div>
                    <div className="text-xs text-on-surface-variant font-medium">{doc.type} • {doc.size}</div>
                  </div>
                  <button className="p-2 hover:bg-white rounded-lg text-outline hover:text-primary transition-all">
                    <Download className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="card-floating p-8 bg-primary text-white relative overflow-hidden">
            <div className="relative z-10 h-full flex flex-col">
              <h3 className="text-2xl font-black mb-4">Bạn đã sẵn sàng?</h3>
              <p className="opacity-80 mb-8 leading-relaxed">Sau khi hoàn thành các khóa học ôn luyện, bạn có thể thực hiện bài thi đánh giá để nhận chứng chỉ số.</p>
              <div className="mt-auto space-y-4">
                <button className="w-full bg-white text-primary py-4 rounded-xl font-black text-lg shadow-xl hover:bg-surface-container transition-all">
                  Vào thi ngay
                </button>
                <div className="flex items-center justify-center gap-2 text-xs font-bold opacity-60">
                  <Lock className="w-3 h-3" />
                  Yêu cầu đăng nhập nội bộ
                </div>
              </div>
            </div>
            <Star className="absolute -right-8 -top-8 w-48 h-48 text-white/10 rotate-12" />
          </div>
        </div>
      </div>
    </Layout>
  );
}
