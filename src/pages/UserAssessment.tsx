import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { User, Exam, Question } from '../types';
import { 
  Play, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ChevronRight, 
  ArrowRight,
  ShieldCheck,
  Timer,
  HelpCircle,
  X
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';
import { apiGetExams, apiGetQuestions, apiSubmitExam } from '../api';

export default function UserAssessment({ user, onLogout }: { user: User; onLogout: () => void }) {
  const navigate = useNavigate();
  const [exams, setExams] = useState<Exam[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isTakingExam, setIsTakingExam] = useState(false);
  const [currentExam, setCurrentExam] = useState<Exam | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(900); // 15 mins

  useEffect(() => {
    const fetchExams = async () => {
      const data = await apiGetExams();
      setExams(data.filter((e: Exam) => e.status === 'published'));
    };
    fetchExams();
  }, []);

  useEffect(() => {
    let timer: any;
    if (isTakingExam && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0) {
      handleSubmit();
    }
    return () => clearInterval(timer);
  }, [isTakingExam, timeLeft]);

  const startExam = async (exam: Exam) => {
    const questionData = await apiGetQuestions(exam.id);
    setQuestions(questionData);
    setCurrentExam(exam);
    setIsTakingExam(true);
    setCurrentQuestionIndex(0);
    setAnswers({});
    setTimeLeft(900);
  };

  const handleAnswer = (questionId: string, optionId: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmit = async () => {
    const result = await apiSubmitExam(currentExam?.id || '', answers);
    
    localStorage.setItem('lastResult', JSON.stringify({
      score: result.score,
      total: result.total,
      passed: result.passed,
      examTitle: currentExam?.title
    }));
    
    navigate('/user/result');
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (isTakingExam && currentExam) {
    const currentQuestion = questions[currentQuestionIndex];
    return (
      <div className="fixed inset-0 bg-surface z-[100] flex flex-col">
        {/* Exam Header */}
        <header className="h-20 bg-surface-container-lowest border-b border-outline-variant/20 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-6">
            <div className="w-10 h-10 atrium-gradient rounded-lg flex items-center justify-center">
              <ShieldCheck className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-black text-on-surface tracking-tight">{currentExam.title}</h1>
              <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest">Đang thực hiện bài thi</p>
            </div>
          </div>

          <div className="flex items-center gap-8">
            <div className="flex items-center gap-3 bg-error/10 px-4 py-2 rounded-xl border border-error/20">
              <Timer className="w-5 h-5 text-error animate-pulse" />
              <span className="text-lg font-black text-error font-mono">{formatTime(timeLeft)}</span>
            </div>
            <button 
              onClick={() => { if(confirm('Bạn có chắc chắn muốn thoát? Kết quả sẽ không được lưu.')) setIsTakingExam(false); }}
              className="p-2 hover:bg-surface-container rounded-lg transition-colors"
            >
              <X className="w-6 h-6 text-on-surface-variant" />
            </button>
          </div>
        </header>

        {/* Exam Body */}
        <div className="flex-grow flex overflow-hidden">
          {/* Question List Sidebar */}
          <aside className="w-80 bg-surface-container-low border-r border-outline-variant/20 p-6 overflow-y-auto hidden lg:block">
            <h3 className="text-sm font-black text-on-surface-variant uppercase tracking-widest mb-6">Danh sách câu hỏi</h3>
            <div className="grid grid-cols-5 gap-3">
              {questions.map((_, i) => (
                <button 
                  key={i}
                  onClick={() => setCurrentQuestionIndex(i)}
                  className={cn(
                    "w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm transition-all",
                    currentQuestionIndex === i ? "bg-primary text-white shadow-lg" : 
                    answers[questions[i].id] ? "bg-primary/20 text-primary" : "bg-white text-on-surface-variant border border-outline-variant/20"
                  )}
                >
                  {i + 1}
                </button>
              ))}
            </div>
            <div className="mt-12 p-6 bg-primary/5 rounded-2xl border border-primary/10">
              <HelpCircle className="w-8 h-8 text-primary mb-4" />
              <h4 className="font-bold text-primary mb-2">Cần trợ giúp?</h4>
              <p className="text-xs text-on-surface-variant leading-relaxed">Nếu gặp sự cố kỹ thuật, vui lòng liên hệ giám thị hoặc bộ phận hỗ trợ qua số 1900 1234.</p>
            </div>
          </aside>

          {/* Question Content */}
          <main className="flex-grow p-8 md:p-12 overflow-y-auto bg-surface-container-lowest custom-scrollbar">
            <div className="max-w-3xl mx-auto space-y-12">
              <div className="space-y-4">
                <div className="text-primary font-black uppercase tracking-widest text-sm">Câu hỏi {currentQuestionIndex + 1} / {questions.length}</div>
                <h2 className="text-3xl font-black text-on-surface leading-tight">{currentQuestion.text}</h2>
              </div>

              <div className="space-y-4">
                {currentQuestion.options.map((option) => (
                  <button 
                    key={option.id}
                    onClick={() => handleAnswer(currentQuestion.id, option.id)}
                    className={cn(
                      "w-full text-left p-6 rounded-2xl border-2 transition-all flex items-center gap-6 group",
                      answers[currentQuestion.id] === option.id 
                        ? "border-primary bg-primary/5 shadow-md" 
                        : "border-outline-variant/20 hover:border-primary/50 hover:bg-surface-container-low"
                    )}
                  >
                    <div className={cn(
                      "w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold shrink-0 transition-colors",
                      answers[currentQuestion.id] === option.id ? "bg-primary border-primary text-white" : "border-outline-variant/40 text-outline group-hover:border-primary/50"
                    )}>
                      {option.id.toUpperCase()}
                    </div>
                    <span className={cn(
                      "text-lg font-bold transition-colors",
                      answers[currentQuestion.id] === option.id ? "text-primary" : "text-on-surface-variant group-hover:text-on-surface"
                    )}>
                      {option.text}
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex justify-between items-center pt-12 border-t border-outline-variant/10">
                <button 
                  disabled={currentQuestionIndex === 0}
                  onClick={() => setCurrentQuestionIndex(prev => prev - 1)}
                  className="px-8 py-4 rounded-xl font-bold text-on-surface-variant hover:bg-surface-container disabled:opacity-30 transition-all"
                >
                  Câu trước
                </button>
                {currentQuestionIndex === questions.length - 1 ? (
                  <button 
                    onClick={handleSubmit}
                    className="px-12 py-4 bg-primary text-white rounded-xl font-black text-lg shadow-xl shadow-primary/20 hover:bg-primary-container transition-all active:scale-95"
                  >
                    Nộp bài thi
                  </button>
                ) : (
                  <button 
                    onClick={() => setCurrentQuestionIndex(prev => prev + 1)}
                    className="px-12 py-4 bg-primary text-white rounded-xl font-black text-lg shadow-xl shadow-primary/20 hover:bg-primary-container transition-all flex items-center gap-2 group"
                  >
                    Tiếp theo
                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <Layout user={user} onLogout={onLogout} title="Kỳ thi của tôi">
      <div className="max-w-5xl mx-auto space-y-12">
        {/* Welcome Section */}
        <div className="atrium-gradient p-12 rounded-3xl text-white relative overflow-hidden shadow-2xl">
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-white/20 text-xs font-black uppercase tracking-widest">Hệ thống đánh giá</div>
            <h2 className="text-4xl font-black tracking-tight">Chào mừng, {user.name}</h2>
            <p className="text-lg opacity-90 max-w-2xl leading-relaxed">
              Bạn đang công tác tại <span className="font-bold underline">{user.department}</span>. 
              Vui lòng hoàn thành các bài thi kỹ năng số định kỳ để đảm bảo tiêu chuẩn công vụ.
            </p>
            <div className="flex gap-4 pt-4">
              <div className="bg-white/10 px-6 py-4 rounded-2xl border border-white/10">
                <div className="text-2xl font-black">02</div>
                <div className="text-[10px] uppercase font-bold opacity-60">Kỳ thi đang mở</div>
              </div>
              <div className="bg-white/10 px-6 py-4 rounded-2xl border border-white/10">
                <div className="text-2xl font-black">95%</div>
                <div className="text-[10px] uppercase font-bold opacity-60">Điểm trung bình</div>
              </div>
            </div>
          </div>
          <ShieldCheck className="absolute -right-12 -bottom-12 w-64 h-64 text-white/10 rotate-12" />
        </div>

        {/* Exams List */}
        <div className="space-y-6">
          <h3 className="text-2xl font-black text-on-surface tracking-tight">Kỳ thi đang diễn ra</h3>
          <div className="grid gap-6">
            {exams.map((exam) => (
              <div key={exam.id} className="card-floating p-8 flex flex-col md:flex-row gap-8 items-center group hover:shadow-xl transition-all border border-outline-variant/10">
                <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center shrink-0 group-hover:bg-primary transition-colors">
                  <ClipboardCheck className="w-10 h-10 text-primary group-hover:text-white transition-colors" />
                </div>
                <div className="flex-grow space-y-2 text-center md:text-left">
                  <div className="flex flex-wrap gap-3 justify-center md:justify-start mb-2">
                    <span className="px-3 py-1 rounded-full bg-green-100 text-green-700 text-[10px] font-black uppercase tracking-widest">Đang diễn ra</span>
                    <span className="px-3 py-1 rounded-full bg-surface-container text-on-surface-variant text-[10px] font-black uppercase tracking-widest">{exam.code}</span>
                  </div>
                  <h4 className="text-2xl font-black text-on-surface group-hover:text-primary transition-colors">{exam.title}</h4>
                  <p className="text-on-surface-variant max-w-2xl">{exam.description}</p>
                  <div className="flex flex-wrap gap-6 pt-4 justify-center md:justify-start">
                    <div className="flex items-center gap-2 text-sm font-bold text-on-surface-variant">
                      <Clock className="w-4 h-4 text-primary" />
                      Thời gian: 15 phút
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold text-on-surface-variant">
                      <HelpCircle className="w-4 h-4 text-primary" />
                      Số câu: {exam.totalQuestions} câu
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold text-on-surface-variant">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      Điểm đạt: {exam.passingScore}%
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => startExam(exam)}
                  className="px-8 py-4 bg-primary text-white rounded-xl font-black text-lg shadow-lg shadow-primary/20 hover:bg-primary-container transition-all flex items-center gap-3 shrink-0 active:scale-95"
                >
                  <Play className="w-5 h-5 fill-current" />
                  Vào thi ngay
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Instructions */}
        <div className="bg-surface-container-low p-8 rounded-3xl border border-outline-variant/20">
          <div className="flex gap-6 items-start">
            <AlertCircle className="w-8 h-8 text-primary shrink-0" />
            <div className="space-y-4">
              <h4 className="text-xl font-black text-on-surface">Lưu ý quan trọng</h4>
              <ul className="space-y-3 text-on-surface-variant font-medium">
                <li className="flex gap-3 items-start">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0"></div>
                  Mỗi cán bộ có tối đa 03 lượt thực hiện cho mỗi kỳ thi.
                </li>
                <li className="flex gap-3 items-start">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0"></div>
                  Hệ thống sẽ tự động nộp bài khi hết thời gian quy định.
                </li>
                <li className="flex gap-3 items-start">
                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0"></div>
                  Kết quả sẽ được lưu vào hồ sơ năng lực số cá nhân và báo cáo cho lãnh đạo đơn vị.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

function ClipboardCheck(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="m9 14 2 2 4-4" />
    </svg>
  )
}
