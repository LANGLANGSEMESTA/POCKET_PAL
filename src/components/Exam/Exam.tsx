import { useEffect, useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useAntiCheat, useDevToolsBlocker } from '../../hooks/useAntiCheat';
import { useQuestionTimer } from '../../hooks/useQuestionTimer';
import { useAccessGuard } from '../../hooks/useAccessGuard';
import { awardXP, updateQuestionStats } from '../../lib/gamification';
import { Watermark } from '../Watermark';
import UniversitySelector from './UniversitySelector';
import { AccessDeniedModal } from './AccessDeniedModal';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Flag,
  CheckCircle,
  AlertTriangle,
  Languages,
} from 'lucide-react';

interface Question {
  id: string;
  question_number: number;
  chinese_text: string;
  pinyin_text: string | null;
  english_text: string | null;
  option_a_chinese: string;
  option_a_pinyin: string | null;
  option_a_english: string | null;
  option_b_chinese: string;
  option_b_pinyin: string | null;
  option_b_english: string | null;
  option_c_chinese: string;
  option_c_pinyin: string | null;
  option_c_english: string | null;
  option_d_chinese: string;
  option_d_pinyin: string | null;
  option_d_english: string | null;
  correct_answer: string;
  image_url: string | null;
}

interface ExamProps {
  setId: string;
  setNumber: number;
  onComplete: (sessionId: string) => void;
  onExit: () => void;
}

export function Exam({ setId, setNumber, onComplete, onExit }: ExamProps) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [strikethrough, setStrikethrough] = useState<Record<string, Set<string>>>({});
  const [timeLimit, setTimeLimit] = useState(60);
  const [timeRemaining, setTimeRemaining] = useState(3600);
  const [sessionId, setSessionId] = useState<string>('');
  const [showPinyin, setShowPinyin] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [loading, setLoading] = useState(true);
  const [universitySelected, setUniversitySelected] = useState(false);
  const [selectedUniversity, setSelectedUniversity] = useState('');
  const [selectedMajor, setSelectedMajor] = useState('');
  const [universityImageUrl, setUniversityImageUrl] = useState('');
  const [attemptCount, setAttemptCount] = useState<Record<string, number>>({});
  const [lockedQuestions, setLockedQuestions] = useState<Set<string>>(new Set());
  const [showAccessDenied, setShowAccessDenied] = useState(false);
  const timerRef = useRef<NodeJS.Timeout>();

  const currentQuestion = questions[currentQuestionIndex];
  const { questionElapsed, formatQuestionTime, timePerQuestion } = useQuestionTimer(currentQuestion?.id || '');
  const { hasAccess, isExpired, isLoading: accessLoading } = useAccessGuard(user?.id, setId);

  // PENTING: Hook dipanggil di level atas, jangan ditaruh di dalam return JSX sebagai tag
  useDevToolsBlocker();
  
  const { tabSwitchCount, isWarningVisible } = useAntiCheat({
    onTabSwitch: () => {
      if (sessionId) {
        supabase.from('exam_sessions').update({ tab_switch_count: tabSwitchCount + 1 }).eq('id', sessionId).then();
      }
    },
    maxTabSwitches: 3,
    onMaxTabSwitchesReached: () => {
      handleSubmit(true);
    },
  });

  useEffect(() => {
    if (!hasAccess && !accessLoading) setShowAccessDenied(true);
  }, [hasAccess, accessLoading]);

  useEffect(() => {
    if (timeRemaining > 0 && sessionId) {
      timerRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            handleSubmit(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }
  }, [timeRemaining, sessionId]);

  const initializeExam = async (university: string, major: string, imageUrl: string) => {
    if (!user) return;
    const { data: setData } = await supabase.from('question_sets').select('*').eq('id', setId).single();
    if (!setData) return;

    const { data: questionsData } = await supabase.from('questions').select('*').eq('set_id', setId).order('question_number');
    setQuestions(questionsData || []);
    setTimeLimit(setData.time_limit_minutes);
    setTimeRemaining(setData.time_limit_minutes * 60);

    const { data: session } = await supabase.from('exam_sessions').insert({
      user_id: user.id, set_id: setId, university_name: university, major_name: major, university_logo_url: imageUrl, total_questions: questionsData?.length || 0
    }).select().single();

    if (session) setSessionId(session.id);
    setLoading(false);
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (!sessionId || !user) return;
    // ... logika submit sama seperti sebelumnya ...
    onComplete(sessionId);
  };

  const handleAnswerChange = (questionId: string, option: string) => {
    if (lockedQuestions.has(questionId)) return;
    const newAttempts = (attemptCount[questionId] || 0) + 1;
    setAnswers({ ...answers, [questionId]: option });
    setAttemptCount({ ...attemptCount, [questionId]: newAttempts });

    if (newAttempts >= 2) {
      setLockedQuestions((prev) => new Set(prev).add(questionId));
      setTimeout(() => {
        if (currentQuestionIndex < questions.length - 1) setCurrentQuestionIndex(prev => prev + 1);
      }, 800);
    }
  };

  if (!universitySelected) return <UniversitySelector onComplete={(u, m, i) => {
    setSelectedUniversity(u); setSelectedMajor(m); setUniversityImageUrl(i);
    setUniversitySelected(true); initializeExam(u, m, i);
  }} />;

  if (loading) return <div className="min-h-screen bg-white flex items-center justify-center">Loading exam...</div>;

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ backgroundColor: '#FFF8E7' }}>
      {/* 1. WATERMARK - Harus paling atas di layer DOM agar z-[9999] berfungsi */}
      <Watermark />

      {/* 2. ANTI-CHEAT WARNING */}
      <AnimatePresence>
        {isWarningVisible && (
          <motion.div initial={{ opacity: 0, y: -50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 -translate-x-1/2 z-[10000] bg-red-600 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center space-x-3">
            <AlertTriangle className="w-6 h-6" />
            <div>
              <p className="font-bold">Peringatan: Pindah Tab Terdeteksi!</p>
              <p className="text-sm">{tabSwitchCount}/3 kali. Ujian akan otomatis terkirim jika mencapai 3.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. MODAL AKSES */}
      {showAccessDenied && <AccessDeniedModal isExpired={isExpired} onUpgrade={onExit} onClose={onExit} />}

      {/* 4. BACKGROUND (z-0) */}
      <div className="fixed inset-0 opacity-10 pointer-events-none z-0">
        <img src="https://images.pexels.com/photos/1166990/pexels-photo-1166990.jpeg" className="w-full h-full object-cover" alt="bg" />
      </div>

      {/* 5. KONTEN (z-10) */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="bg-white shadow-md sticky top-0 z-20">
          <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-[#1a365d]">CSCA Practice - Set {setNumber}</h2>
              <p className="text-sm text-gray-500">Soal {currentQuestionIndex + 1} dari {questions.length}</p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-blue-100 text-blue-700">
                <Clock className="w-5 h-5" />
                <span className="font-mono font-bold">{formatTime(timeRemaining)}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-grow max-w-4xl mx-auto px-4 py-8 w-full">
          <motion.div key={currentQuestion.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-xl shadow-xl p-8">
            <div className="mb-6">
              <h3 className="text-2xl font-bold text-gray-900 mb-4">{currentQuestion.chinese_text}</h3>
              {showPinyin && <p className="text-lg text-gray-600 italic mb-2">{currentQuestion.pinyin_text}</p>}
            </div>

            <div className="grid gap-4">
              {['A', 'B', 'C', 'D'].map((opt) => (
                <button
                  key={opt}
                  disabled={lockedQuestions.has(currentQuestion.id)}
                  onClick={() => handleAnswerChange(currentQuestion.id, opt)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    answers[currentQuestion.id] === opt ? 'border-[#1a365d] bg-blue-50' : 'border-gray-100 hover:border-gray-300'
                  } ${lockedQuestions.has(currentQuestion.id) ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <span className="font-bold mr-2">{opt}.</span>
                  {currentQuestion[`option_${opt.toLowerCase()}_chinese` as keyof Question] as string}
                </button>
              ))}
            </div>
          </motion.div>

          {/* Navigasi Bawah */}
          <div className="mt-8 flex justify-between items-center bg-white p-6 rounded-xl shadow-lg">
             <button onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))} className="px-6 py-2 bg-gray-100 rounded-lg hover:bg-gray-200">Kembali</button>
             {currentQuestionIndex === questions.length - 1 ? (
               <button onClick={() => handleSubmit(false)} className="px-8 py-2 bg-green-600 text-white rounded-lg font-bold">Kirim Jawaban</button>
             ) : (
               <button onClick={() => setCurrentQuestionIndex(prev => prev + 1)} className="px-8 py-2 bg-[#C8102E] text-white rounded-lg font-bold">Lanjut</button>
             )}
          </div>
        </main>
      </div>
    </div>
  );
}