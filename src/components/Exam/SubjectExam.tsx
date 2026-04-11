import { useEffect, useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { MathText } from '../MathText';
import { initializeExam, ExamQuestion, LanguageMode, incrementFreeQuestionsUsed } from '../../lib/examQuestionFetcher';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, ChevronRight, ChevronLeft, Flag, CheckCircle, AlertTriangle, Languages } from 'lucide-react';

interface SubjectExamProps {
  subject: 'Mathematics' | 'Chemistry' | 'Physics';
  onComplete: (sessionId: string) => void;
  onExit: () => void;
}

const QUESTION_TIME = 75; // detik per soal (60 menit ÷ 48 soal ≈ 75 detik)

export function SubjectExam({ subject, onComplete, onExit }: SubjectExamProps) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [sessionId, setSessionId] = useState<string>('');
  const [languageMode, setLanguageMode] = useState<LanguageMode>('CN');
  const [isFreeTrialMode, setIsFreeTrialMode] = useState(false);
  const [showPinyin, setShowPinyin] = useState(true);
  const [showEnglish, setShowEnglish] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [showComboModal, setShowComboModal] = useState(false);
  const [questionTimeLeft, setQuestionTimeLeft] = useState<Record<number, number>>({});
  const timerRef = useRef<NodeJS.Timeout>();
  const questionTimerRef = useRef<NodeJS.Timeout>();
  const submittedRef = useRef(false);

  const currentQuestion = questions[currentQuestionIndex];

  // ── Load exam on mount ──
  useEffect(() => {
    if (user) loadExam();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (questionTimerRef.current) clearInterval(questionTimerRef.current);
    };
  }, [user]);

  // ── Anticheat: deteksi pindah window/tab ──
  useEffect(() => {
    if (!sessionId) return;
    const handleBlur = () => {
      const newCount = tabSwitchCount + 1;
      setTabSwitchCount(newCount);
      supabase.from('exam_sessions').update({ tab_switch_count: newCount }).eq('id', sessionId).then();
      if (newCount >= 3) handleSubmit(true);
    };
    window.addEventListener('blur', handleBlur);
    return () => window.removeEventListener('blur', handleBlur);
  }, [sessionId, tabSwitchCount]);

  // ── Anticheat: blok klik kanan ──
  useEffect(() => {
    if (!sessionId) return;
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();
    document.addEventListener('contextmenu', handleContextMenu);
    return () => document.removeEventListener('contextmenu', handleContextMenu);
  }, [sessionId]);

  // ── Anticheat: blok keyboard shortcut berbahaya ──
  useEffect(() => {
    if (!sessionId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.key === 'u') ||
        (e.ctrlKey && e.key === 'c') ||
        (e.ctrlKey && e.shiftKey && e.key === 'I') ||
        (e.ctrlKey && e.shiftKey && e.key === 'J')
      ) {
        e.preventDefault();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [sessionId]);

  // ── Anticheat: blok copy teks soal ──
  useEffect(() => {
    if (!sessionId) return;
    const handleCopy = (e: ClipboardEvent) => e.preventDefault();
    document.addEventListener('copy', handleCopy);
    return () => document.removeEventListener('copy', handleCopy);
  }, [sessionId]);

  // ── Timer 60 menit ──
  useEffect(() => {
    if (timeRemaining === null || !sessionId) return;
    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev === null || prev <= 1) { handleSubmit(true); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [sessionId, timeRemaining !== null]);

  // ── Timer per soal (pause saat pindah, lanjut saat balik) ──
  useEffect(() => {
    if (!sessionId || questions.length === 0) return;
    if (questionTimerRef.current) clearInterval(questionTimerRef.current);

    const qId = questions[currentQuestionIndex]?.id;
    if (!qId) return;

    setQuestionTimeLeft(prev => ({
      ...prev,
      [qId]: prev[qId] !== undefined ? prev[qId] : QUESTION_TIME
    }));

    questionTimerRef.current = setInterval(() => {
      setQuestionTimeLeft(prev => {
        const current = prev[qId] ?? QUESTION_TIME;
        if (current <= 0) return prev;
        return { ...prev, [qId]: current - 1 };
      });
    }, 1000);

    return () => { if (questionTimerRef.current) clearInterval(questionTimerRef.current); };
  }, [currentQuestionIndex, sessionId, questions.length]);

  const loadExam = async (comboLang?: 'CN' | 'EN') => {
    if (!user) return;

    if (!comboLang) {
      const { data: sub } = await supabase
        .from('user_subscriptions')
        .select('language_mode')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (sub?.language_mode === 'COMBO') {
        setShowComboModal(true);
        setLoading(false);
        return;
      }
    }

    try {
      setLoading(true);
      setError('');
      const result = await initializeExam(user.id, subject, comboLang);
      setQuestions(result.questions);
      setSessionId(result.sessionId);
      setLanguageMode(result.languageMode);
      setIsFreeTrialMode(result.isFreeTrialMode);
      setTimeRemaining(result.isFreeTrialMode ? 20 * 60 : 60 * 60);
      if (result.languageMode === 'CN') { setShowPinyin(true); setShowEnglish(true); }
      else { setShowPinyin(false); setShowEnglish(false); }
    } catch (err: any) {
      setError(err.message || 'Failed to load exam');
      setTimeout(() => onExit(), 3000);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (!sessionId || !user || submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    if (timerRef.current) clearInterval(timerRef.current);
    if (questionTimerRef.current) clearInterval(questionTimerRef.current);

    let correctCount = 0;
    for (const question of questions) {
      const selectedAnswer = answers[question.id.toString()] || null;
      const isCorrect = selectedAnswer === question.answer;
      if (isCorrect) correctCount++;

      await supabase.from('user_answers').insert({
        session_id: sessionId, user_id: user.id, question_id: question.id,
        selected_answer: selectedAnswer, is_correct: isCorrect,
        was_marked_for_review: markedForReview.has(question.id.toString()),
      });

      if (!isCorrect && selectedAnswer) {
        const { data: existing } = await supabase.from('mistake_library')
          .select('times_incorrect').eq('user_id', user.id).eq('question_id', question.id).maybeSingle();
        if (existing) {
          await supabase.from('mistake_library')
            .update({ times_incorrect: existing.times_incorrect + 1, last_attempted: new Date().toISOString() })
            .eq('user_id', user.id).eq('question_id', question.id);
        } else {
          await supabase.from('mistake_library').insert({
            user_id: user.id, question_id: question.id, times_incorrect: 1, last_attempted: new Date().toISOString(),
          });
        }
      }
    }

    const scorePercentage = questions.length > 0 ? (correctCount / questions.length) * 100 : 0;
    const predictedScore = Math.round(scorePercentage);
    await supabase.from('exam_sessions').update({
      submitted_at: new Date().toISOString(), correct_answers: correctCount,
      score_percentage: scorePercentage, predicted_csca_score: predictedScore,
      completed: true, was_auto_submitted: autoSubmit,
    }).eq('id', sessionId);

    if (isFreeTrialMode) await incrementFreeQuestionsUsed(user.id, questions.length);
    onComplete(sessionId);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // ─── COMBO Modal ───
  if (showComboModal) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FFF8E7] to-[#F5E6CA] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-[#C62828] to-[#D4AF37] rounded-2xl flex items-center justify-center mx-auto mb-6">
            <Languages className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-[#212121] mb-2">Choose Language</h2>
          <p className="text-gray-500 mb-8">Your COMBO plan supports both languages. Which would you like for this session?</p>
          <div className="space-y-3">
            <button
              onClick={() => { setShowComboModal(false); loadExam('CN'); }}
              className="w-full py-4 px-6 bg-gradient-to-r from-red-600 to-red-700 text-white rounded-xl font-bold text-lg hover:opacity-90 transition-all flex items-center justify-center gap-3"
            >
              <span className="text-2xl">🇨🇳</span>
              <div className="text-left">
                <div>Mandarin (CN)</div>
                <div className="text-sm font-normal opacity-80">Chinese + Pinyin + English</div>
              </div>
            </button>
            <button
              onClick={() => { setShowComboModal(false); loadExam('EN'); }}
              className="w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold text-lg hover:opacity-90 transition-all flex items-center justify-center gap-3"
            >
              <span className="text-2xl">🌍</span>
              <div className="text-left">
                <div>English (EN)</div>
                <div className="text-sm font-normal opacity-80">English only</div>
              </div>
            </button>
          </div>
          <button onClick={onExit} className="mt-6 text-gray-400 hover:text-gray-600 text-sm">
            ← Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  // ─── Loading ───
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#FFF8E7] to-[#F5E6CA] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#C62828] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-[#C62828] text-xl font-semibold mb-2">Loading {subject} exam...</div>
          <div className="text-gray-600">Please wait while we prepare your questions</div>
        </div>
      </div>
    );
  }

  // ─── Error ───
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl max-w-md">
          <AlertTriangle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-900 mb-2">Unable to Start Exam</h2>
          <p className="text-red-700 mb-6">{error}</p>
          <button onClick={onExit} className="px-6 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700">Return to Dashboard</button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600 text-xl">No questions available</div>
      </div>
    );
  }

  if (submitting) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#C62828] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <div className="text-xl font-semibold text-gray-700">Submitting your answers...</div>
        </div>
      </div>
    );
  }

  const questionId = currentQuestion.id.toString();
  const isEN = languageMode === 'EN';
  const qTimeLeft = questionTimeLeft[currentQuestion.id] ?? QUESTION_TIME;
  const qTimePct = (qTimeLeft / QUESTION_TIME) * 100;
  const qIsWarning = qTimeLeft <= 20 && qTimeLeft > 0;
  const qIsExpired = qTimeLeft <= 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FFF8E7] to-[#F5E6CA]">
      <AnimatePresence>
        {tabSwitchCount > 0 && tabSwitchCount < 3 && (
          <motion.div initial={{ opacity: 0, y: -50 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3">
            <AlertTriangle className="w-6 h-6" />
            <div>
              <p className="font-bold">Warning: Tab Switch Detected!</p>
              <p className="text-sm">{tabSwitchCount}/3 warnings. Exam auto-submits after 3.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-xl font-bold text-[#C62828]">{subject} — CSCA Practice</h2>
              <p className="text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of {questions.length} · {currentQuestion.topic} · {currentQuestion.difficulty}
                {isFreeTrialMode && <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-700 rounded text-xs font-bold">Free Trial</span>}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {languageMode === 'CN' && (
                <div className="flex items-center gap-2">
                  <button onClick={() => setShowPinyin(!showPinyin)} className={`px-3 py-1 rounded-lg text-sm font-semibold transition-colors ${showPinyin ? 'bg-[#C62828] text-white' : 'bg-gray-200 text-gray-700'}`}>
                    <Languages className="w-4 h-4 inline mr-1" />Pinyin
                  </button>
                  <button onClick={() => setShowEnglish(!showEnglish)} className={`px-3 py-1 rounded-lg text-sm font-semibold transition-colors ${showEnglish ? 'bg-[#C62828] text-white' : 'bg-gray-200 text-gray-700'}`}>
                    <Languages className="w-4 h-4 inline mr-1" />EN
                  </button>
                </div>
              )}
              {languageMode === 'CN' && <span className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-bold">Trilingual</span>}
              {languageMode === 'EN' && <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-bold">English</span>}
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl font-mono font-bold text-lg ${(timeRemaining || 0) < 300 ? 'bg-red-100 text-red-700' : 'bg-[#C62828]/10 text-[#C62828]'}`}>
                <Clock className="w-5 h-5" />
                {timeRemaining !== null ? formatTime(timeRemaining) : '--:--'}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6">
        {/* Question Card */}
        <motion.div key={questionId} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="bg-white rounded-2xl shadow-lg p-8 mb-4">

          {/* Timer per soal */}
          <div className="mb-5">
            <div className="flex justify-between items-center mb-1.5">
              <span className="text-xs text-gray-400 font-medium">Waktu per soal</span>
              <span className={`text-xs font-bold ${qIsExpired ? 'text-red-600' : qIsWarning ? 'text-orange-500' : 'text-gray-500'}`}>
                {qIsExpired ? 'Waktu habis' : `${qTimeLeft}s`}
              </span>
            </div>
            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${qIsExpired ? 'bg-red-500' : qIsWarning ? 'bg-orange-400' : 'bg-[#C62828]'}`}
                style={{ width: `${qTimePct}%` }}
              />
            </div>
            {qIsExpired && (
              <p className="text-xs text-red-500 mt-1">Time suggested for this question has passed</p>
            )}
          </div>

          <div className="mb-6">
            {isEN ? (
              <MathText text={currentQuestion.question_en || currentQuestion.question_zh} className="text-xl font-semibold text-gray-900 block" />
            ) : (
              <>
                <MathText text={currentQuestion.question_zh} className="text-xl font-semibold text-gray-900 mb-2 block" />
                {showPinyin && currentQuestion.question_py &&
                  String(currentQuestion.question_py).trim() !== String(currentQuestion.question_zh).trim() && (
                  <MathText text={currentQuestion.question_py} className="text-base text-gray-500 italic mb-2 block" />
                )}
                {showEnglish && currentQuestion.question_en &&
                  String(currentQuestion.question_en).trim() !== String(currentQuestion.question_zh).trim() && (
                  <MathText text={currentQuestion.question_en} className="text-base text-blue-700 block" />
                )}
              </>
            )}
          </div>

          <div className="space-y-3">
            {(['A', 'B', 'C', 'D'] as const).map((option) => {
              const optZh = `opt_${option.toLowerCase()}_zh` as keyof ExamQuestion;
              const optPy = `opt_${option.toLowerCase()}_py` as keyof ExamQuestion;
              const optEn = `opt_${option.toLowerCase()}_en` as keyof ExamQuestion;
              const isSelected = answers[questionId] === option;
              return (
                <div key={option} onClick={() => setAnswers({ ...answers, [questionId]: option })}
                  className={`border-2 rounded-xl p-4 cursor-pointer transition-all ${isSelected ? 'border-[#C62828] bg-[#C62828]/5' : 'border-gray-200 hover:border-gray-400 bg-white'}`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${isSelected ? 'bg-[#C62828] text-white' : 'bg-gray-100 text-gray-600'}`}>
                      {option}
                    </div>
                    <div className="flex-1">
                      {isEN ? (
                        <MathText text={(currentQuestion[optEn] as string) || (currentQuestion[optZh] as string)} className="text-gray-900 block" />
                      ) : (
                        <>
                          <MathText text={currentQuestion[optZh] as string} className="font-medium text-gray-900 block" />
                          {showPinyin && currentQuestion[optPy] &&
                            String(currentQuestion[optPy]).trim() !== String(currentQuestion[optZh]).trim() && (
                            <MathText text={currentQuestion[optPy] as string} className="text-sm text-gray-500 italic mt-0.5 block" />
                          )}
                          {showEnglish && currentQuestion[optEn] &&
                            String(currentQuestion[optEn]).trim() !== String(currentQuestion[optZh]).trim() && (
                            <MathText text={currentQuestion[optEn] as string} className="text-sm text-blue-600 mt-0.5 block" />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex justify-between items-center">
            <button
              onClick={() => setMarkedForReview(prev => {
                const updated = new Set(prev);
                if (updated.has(questionId)) updated.delete(questionId);
                else updated.add(questionId);
                return updated;
              })}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${markedForReview.has(questionId) ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              <Flag className="w-4 h-4" />
              {markedForReview.has(questionId) ? 'Marked' : 'Mark for Review'}
            </button>
            <span className="text-sm text-gray-500">{Object.keys(answers).length}/{questions.length} answered</span>
          </div>
        </motion.div>

        {/* Navigation */}
        <div className="flex justify-between items-center bg-white rounded-2xl shadow-lg p-4 mb-4">
          <button onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))} disabled={currentQuestionIndex === 0}
            className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed">
            <ChevronLeft className="w-5 h-5" />Previous
          </button>
          {currentQuestionIndex === questions.length - 1 ? (
            <button onClick={() => { if (confirm('Submit your exam? You cannot change answers after submitting.')) handleSubmit(false); }}
              className="flex items-center gap-2 px-6 py-2 bg-green-600 text-white rounded-xl font-semibold hover:bg-green-700">
              <CheckCircle className="w-5 h-5" />Submit Exam
            </button>
          ) : (
            <button onClick={() => setCurrentQuestionIndex(prev => Math.min(questions.length - 1, prev + 1))}
              className="flex items-center gap-2 px-4 py-2 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F]">
              Next<ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Question Navigator */}
        <div className="bg-white rounded-2xl shadow-lg p-4">
          <h4 className="font-semibold text-gray-700 mb-3 text-sm">Question Navigator</h4>
          <div className="flex flex-wrap gap-2">
            {questions.map((q, idx) => {
              const qId = q.id.toString();
              const isAnswered = !!answers[qId];
              const isMarked = markedForReview.has(qId);
              const isCurrent = idx === currentQuestionIndex;
              return (
                <button key={qId} onClick={() => setCurrentQuestionIndex(idx)}
                  className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                    isCurrent ? 'bg-[#C62828] text-white ring-2 ring-[#C62828]/30' :
                    isAnswered && isMarked ? 'bg-yellow-200 text-yellow-800' :
                    isAnswered ? 'bg-green-100 text-green-800' :
                    isMarked ? 'bg-yellow-50 text-yellow-700' :
                    'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}>
                  {idx + 1}
                </button>
              );
            })}
          </div>
          <div className="flex gap-4 mt-3 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-green-100 rounded inline-block"></span>Answered</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-yellow-100 rounded inline-block"></span>Marked</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-gray-100 rounded inline-block"></span>Unanswered</span>
          </div>
        </div>
      </div>
    </div>
  );
}
