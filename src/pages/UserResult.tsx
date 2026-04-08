import React, { useEffect, useState } from 'react';
import Layout from '../components/Layout';
import { User } from '../types';
import { 
  Trophy, 
  XCircle, 
  CheckCircle2, 
  ArrowRight, 
  RotateCcw, 
  FileText, 
  Share2,
  Download,
  BarChart3,
  BookOpen
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

export default function UserResult({ user, onLogout }: { user: User; onLogout: () => void }) {
  const navigate = useNavigate();
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    const saved = localStorage.getItem('lastResult');
    if (saved) {
      setResult(JSON.parse(saved));
    } else {
      navigate('/user/assessment');
    }
  }, [navigate]);

  if (!result) return null;

  const chartData = [
    { name: 'Đúng', value: result.score },
    { name: 'Sai', value: 100 - result.score },
  ];

  const COLORS = [result.passed ? '#16a34a' : '#003f87', '#edeeef'];

  return (
    <Layout user={user} onLogout={onLogout} title="Kết quả đánh giá">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Result Hero */}
        <div className={cn(
          "p-12 rounded-3xl text-center relative overflow-hidden shadow-2xl",
          result.passed ? "bg-green-600 text-white" : "atrium-gradient text-white"
        )}>
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-white/20 rounded-full mb-4">
              {result.passed ? <Trophy className="w-12 h-12" /> : <XCircle className="w-12 h-12" />}
            </div>
            <h2 className="text-4xl font-black tracking-tight">
              {result.passed ? 'Chúc mừng! Bạn đã đạt chuẩn' : 'Rất tiếc! Bạn chưa đạt chuẩn'}
            </h2>
            <p className="text-xl opacity-90 max-w-xl mx-auto leading-relaxed">
              Bạn đã hoàn thành bài thi <span className="font-bold">"{result.examTitle}"</span> với kết quả như sau:
            </p>
            
            <div className="flex justify-center gap-12 py-8">
              <div className="text-center">
                <div className="text-6xl font-black mb-2">{result.score}%</div>
                <div className="text-xs font-black uppercase tracking-widest opacity-70">Điểm số</div>
              </div>
              <div className="w-px bg-white/20"></div>
              <div className="text-center">
                <div className="text-6xl font-black mb-2">{result.total}</div>
                <div className="text-xs font-black uppercase tracking-widest opacity-70">Câu hỏi</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-4 pt-4">
              {result.passed ? (
                <button className="px-8 py-4 bg-white text-green-700 rounded-xl font-black text-lg shadow-xl hover:bg-green-50 transition-all flex items-center gap-2">
                  <Download className="w-5 h-5" />
                  Tải chứng nhận số
                </button>
              ) : (
                <button 
                  onClick={() => navigate('/user/learning')}
                  className="px-8 py-4 bg-white text-primary rounded-xl font-black text-lg shadow-xl hover:bg-surface-container transition-all flex items-center gap-2"
                >
                  <BookOpen className="w-5 h-5" />
                  Ôn luyện ngay
                </button>
              )}
              <button 
                onClick={() => navigate('/user/assessment')}
                className="px-8 py-4 bg-white/20 text-white border border-white/30 rounded-xl font-black text-lg hover:bg-white/30 transition-all flex items-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                Thực hiện lại
              </button>
            </div>
          </div>
          <BarChart3 className="absolute -right-12 -bottom-12 w-64 h-64 text-white/10 rotate-12" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Skill Analysis */}
          <div className="card-floating p-8">
            <h3 className="text-xl font-black text-on-surface mb-8 flex items-center gap-3">
              <BarChart3 className="text-primary w-6 h-6" />
              Phân tích năng lực
            </h3>
            <div className="space-y-8">
              {[
                { name: 'Kiến thức Chuyển đổi số', score: 85, color: 'bg-primary' },
                { name: 'An toàn thông tin', score: 40, color: 'bg-error' },
                { name: 'Kỹ năng sử dụng phần mềm', score: 92, color: 'bg-green-600' },
                { name: 'Dữ liệu số', score: 70, color: 'bg-amber-600' },
              ].map((skill, i) => (
                <div key={i} className="space-y-2">
                  <div className="flex justify-between text-sm font-bold">
                    <span className="text-on-surface">{skill.name}</span>
                    <span className={cn(skill.score >= 80 ? "text-green-600" : "text-error")}>{skill.score}%</span>
                  </div>
                  <div className="h-3 bg-surface-container rounded-full overflow-hidden">
                    <div 
                      className={cn("h-full transition-all duration-1000", skill.color)} 
                      style={{ width: `${skill.score}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-12 p-6 bg-surface-container-low rounded-2xl border border-outline-variant/10">
              <p className="text-sm text-on-surface-variant leading-relaxed italic">
                "Dựa trên kết quả, bạn cần tập trung ôn tập mảng <span className="font-bold text-error">An toàn thông tin</span>. Hệ thống đã chuẩn bị sẵn lộ trình học tập dành riêng cho bạn."
              </p>
            </div>
          </div>

          {/* Visual Summary */}
          <div className="card-floating p-8 flex flex-col items-center justify-center">
            <h3 className="text-xl font-black text-on-surface mb-8 w-full">Tỷ lệ hoàn thành</h3>
            <div className="h-64 w-64 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={80}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-4xl font-black text-on-surface">{result.score}%</div>
                <div className="text-[10px] font-black uppercase tracking-widest text-outline">Độ chính xác</div>
              </div>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-8 w-full">
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full bg-primary"></div>
                  <span className="text-2xl font-black text-on-surface">{result.total}</span>
                </div>
                <div className="text-[10px] font-black uppercase tracking-widest text-outline">Tổng câu hỏi</div>
              </div>
              <div className="text-center">
                <div className="flex items-center justify-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full bg-green-600"></div>
                  <span className="text-2xl font-black text-on-surface">{Math.round(result.total * (result.score / 100))}</span>
                </div>
                <div className="text-[10px] font-black uppercase tracking-widest text-outline">Câu trả lời đúng</div>
              </div>
            </div>
          </div>
        </div>

        {/* Next Steps */}
        <div className="flex flex-wrap gap-4 justify-center pt-8">
          <button 
            onClick={() => navigate('/user/assessment')}
            className="px-8 py-4 bg-surface-container-highest text-on-surface font-bold rounded-xl hover:bg-surface-variant transition-all flex items-center gap-2"
          >
            Quay lại danh sách kỳ thi
          </button>
          <button className="px-8 py-4 bg-primary text-white font-bold rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-container transition-all flex items-center gap-2">
            Xem chi tiết đáp án
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </Layout>
  );
}
