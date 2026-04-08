import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Shield, Zap, Clock, UserCheck, BarChart3, Settings2, Globe, Mail, Phone } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface">
      {/* TopNavBar */}
      <nav className="fixed top-0 w-full z-50 glass-nav">
        <div className="flex justify-between items-center px-8 h-20 w-full max-w-7xl mx-auto">
          <div className="text-2xl font-black tracking-tight text-primary font-headline">Bình dân học vụ số</div>
          <div className="hidden md:flex items-center space-x-8 font-headline font-medium">
            <a className="text-primary border-b-2 border-primary pb-1 cursor-pointer" href="#">Khóa học</a>
            <a className="text-on-surface-variant hover:text-primary transition-colors" href="#">Tài liệu</a>
            <a className="text-on-surface-variant hover:text-primary transition-colors" href="#">Kỳ thi</a>
            <a className="text-on-surface-variant hover:text-primary transition-colors" href="#">Tin tức</a>
            <a className="text-on-surface-variant hover:text-primary transition-colors" href="#">Trợ giúp</a>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="bg-primary hover:bg-primary-container text-on-primary px-6 py-2.5 rounded-lg transition-all font-semibold shadow-sm">
              Đăng nhập
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-20">
        {/* Hero Section */}
        <section className="relative min-h-[80vh] flex items-center overflow-hidden bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-8 grid lg:grid-cols-2 gap-12 items-center relative z-10">
            <div className="space-y-8">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-bold tracking-wide uppercase">
                Sáng kiến Chuyển đổi số Quốc gia
              </div>
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-black leading-[1.1] text-primary tracking-tight">
                Nâng cao kỹ năng số cho cán bộ, công chức
              </h1>
              <p className="text-xl text-on-surface-variant leading-relaxed max-w-xl">
                Nền tảng kiểm tra và đánh giá kỹ năng số định kỳ theo phong trào Bình dân học vụ số hiện đại.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/login" className="px-8 py-4 bg-primary text-on-primary rounded-lg font-bold text-lg hover:shadow-xl transition-all active:scale-95">
                  Bắt đầu làm bài
                </Link>
                <button className="px-8 py-4 bg-surface-container-highest text-primary rounded-lg font-bold text-lg hover:bg-surface-variant transition-all">
                  Tìm hiểu quy trình
                </button>
              </div>
            </div>
            <div className="relative">
              <div className="absolute -top-12 -right-12 w-64 h-64 bg-primary-fixed rounded-full blur-3xl opacity-40"></div>
              <div className="absolute -bottom-12 -left-12 w-48 h-48 bg-tertiary-fixed rounded-full blur-3xl opacity-30"></div>
              <div className="relative rounded-2xl overflow-hidden shadow-2xl">
                <img 
                  src="https://picsum.photos/seed/gov-tech/800/600" 
                  alt="Hero illustration" 
                  className="w-full aspect-[4/3] object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-12 bg-surface-container-lowest relative">
          <div className="max-w-7xl mx-auto px-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 py-8 border-y border-outline-variant/20">
              <div className="text-center md:text-left">
                <div className="text-4xl font-black text-primary">1,200+</div>
                <div className="text-on-surface-variant font-medium">Cán bộ tham gia</div>
              </div>
              <div className="text-center">
                <div className="text-4xl font-black text-primary">98%</div>
                <div className="text-on-surface-variant font-medium">Tỷ lệ hoàn thành</div>
              </div>
              <div className="text-center md:text-right">
                <div className="text-4xl font-black text-primary">24</div>
                <div className="text-on-surface-variant font-medium">Phòng ban</div>
              </div>
            </div>
          </div>
        </section>

        {/* Value Proposition */}
        <section className="py-24 bg-surface">
          <div className="max-w-7xl mx-auto px-8">
            <div className="text-center mb-16 space-y-4">
              <h2 className="text-4xl font-black text-on-surface tracking-tight">Giá trị cốt lõi</h2>
              <p className="text-on-surface-variant max-w-2xl mx-auto">Chúng tôi kiến tạo môi trường học tập và đánh giá tối ưu cho cán bộ nhà nước.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="bg-surface-container-lowest p-10 rounded-2xl shadow-sm border border-outline-variant/10 hover:shadow-lg transition-shadow">
                <div className="w-14 h-14 bg-primary/10 rounded-xl flex items-center justify-center mb-6">
                  <Shield className="text-primary w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-on-surface">Tiêu chuẩn hóa</h3>
                <p className="text-on-surface-variant leading-relaxed">
                  Nội dung bài thi được thiết kế dựa trên các khung năng lực số chuẩn quốc tế và quy định hiện hành của Chính phủ.
                </p>
              </div>
              <div className="bg-primary p-10 rounded-2xl shadow-xl text-on-primary transform md:-translate-y-4">
                <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center mb-6">
                  <Settings2 className="text-on-primary w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold mb-4">Tự động hóa</h3>
                <p className="opacity-90 leading-relaxed">
                  Quy trình đăng ký, thi và chấm điểm hoàn toàn tự động, đảm bảo tính khách quan và minh bạch tuyệt đối.
                </p>
              </div>
              <div className="bg-surface-container-lowest p-10 rounded-2xl shadow-sm border border-outline-variant/10 hover:shadow-lg transition-shadow">
                <div className="w-14 h-14 bg-tertiary/10 rounded-xl flex items-center justify-center mb-6">
                  <Clock className="text-tertiary w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-on-surface">Liên tục & Kịp thời</h3>
                <p className="text-on-surface-variant leading-relaxed">
                  Hệ thống cập nhật liên tục các kiến thức công nghệ mới nhất, giúp cán bộ bắt kịp xu thế chuyển đổi số.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How it Works */}
        <section className="py-24 bg-surface-container-low">
          <div className="max-w-7xl mx-auto px-8">
            <div className="flex flex-col lg:flex-row gap-16 items-start">
              <div className="lg:w-1/3">
                <h2 className="text-4xl font-black text-on-surface tracking-tight mb-6">Lộ trình 4 bước đơn giản</h2>
                <p className="text-on-surface-variant mb-8 leading-relaxed">Bắt đầu hành trình nâng cao năng lực số chỉ trong vài phút với quy trình tối ưu hóa trải nghiệm người dùng.</p>
              </div>
              <div className="lg:w-2/3 grid grid-cols-1 sm:grid-cols-2 gap-8">
                {[
                  { step: '01', title: 'Đăng nhập hệ thống', desc: 'Sử dụng tài khoản nội bộ do cơ quan cung cấp để truy cập an toàn.' },
                  { step: '02', title: 'Thực hiện bài thi', desc: 'Hoàn thành bộ câu hỏi trong 15 phút tập trung cao độ.' },
                  { step: '03', title: 'Nhận kết quả tức thì', desc: 'Hệ thống AI phân tích và trả về báo cáo năng lực ngay lập tức.' },
                  { step: '04', title: 'Hoàn thiện kỹ năng', desc: 'Học lại theo gợi ý nếu chưa đạt tiêu chuẩn để hoàn thiện mình.' }
                ].map((item, i) => (
                  <div key={i} className="bg-surface-container-lowest p-8 rounded-xl flex gap-6 items-start border-l-4 border-primary">
                    <span className="text-4xl font-black text-primary/20">{item.step}</span>
                    <div>
                      <h4 className="text-xl font-bold mb-2">{item.title}</h4>
                      <p className="text-sm text-on-surface-variant">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-surface-container-lowest border-t border-outline-variant/20 py-12">
        <div className="max-w-7xl mx-auto px-8 grid md:grid-cols-2 gap-12">
          <div className="space-y-6">
            <div className="text-2xl font-black text-primary">Bình dân học vụ số</div>
            <p className="text-on-surface-variant max-w-md">© 2024 Cổng thông tin Bình dân học vụ số. Bản quyền thuộc Bộ Thông tin và Truyền thông.</p>
            <div className="flex gap-4">
              <Globe className="text-primary cursor-pointer" />
              <Mail className="text-primary cursor-pointer" />
              <Phone className="text-primary cursor-pointer" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-8">
            <div>
              <h5 className="font-bold text-primary mb-4 uppercase tracking-wider text-xs">Liên kết</h5>
              <ul className="space-y-3 text-sm text-on-surface-variant">
                <li><a className="hover:underline" href="#">Điều khoản sử dụng</a></li>
                <li><a className="hover:underline" href="#">Chính sách bảo mật</a></li>
                <li><a className="hover:underline" href="#">Liên hệ</a></li>
              </ul>
            </div>
            <div>
              <h5 className="font-bold text-primary mb-4 uppercase tracking-wider text-xs">Pháp lý</h5>
              <p className="text-xs text-on-surface-variant">Giấy phép số: 123/GP-BTTTT cấp ngày 01/01/2024. Chịu trách nhiệm chính: Cục Chuyển đổi số Quốc gia.</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
