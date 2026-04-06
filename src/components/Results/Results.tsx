import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import { Trophy, Target, CheckCircle, XCircle, Clock, ArrowLeft, BookOpen, ChevronDown, ChevronUp } from 'lucide-react';

interface SessionData {
  id: string;
  score_percentage: number;
  correct_answers: number;
  total_questions: number;
  submitted_at: string | null;
  time_limit_minutes: number;
}

interface AnswerDetail {
  id: string;
  question_id: bigint;
  selected_answer: string;
  is_correct: boolean;
  question_bank: {
    question_zh: string;
    question_py: string | null;
    question_en: string | null;
    opt_a_zh: string;
    opt_b_zh: string;
    opt_c_zh: string;
    opt_d_zh: string;
    opt_a_en: string | null;
    opt_b_en: string | null;
    opt_c_en: string | null;
    opt_d_en: string | null;
    answer: string;
    explanation_zh: string | null;
    explanation_en: string | null;
  };
}

interface ResultsProps {
  sessionId?: string;
  onBack: () => void;
}

export function Results({ sessionId, onBack }: ResultsProps) {
  const { user } = useAuth();
  const [session, setSession] = useState<SessionData | null>(null);
  const [answers, setAnswers] = useState<AnswerDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    if (user && sessionId) loadResults();
  }, [sessionId, user]);

  const loadResults = async () => {
    setLoading(true);
    try {
      // Load session
      const { data: sessionData } = await supabase
        .from('exam_sessions')
        .select('id, score_percentage, correct_answers, total_questions, submitted_at, time_limit_minutes')
        .eq('id', sessionId)
        .maybeSingle();

      if (sessionData) setSession(sessionData);

      // Load answers with question details
      const { data: answersData } = await supabase
        .from('user_answers')
        .select(`
          id,
          question_id,
          selected_answer,
          is_correct,
          question_bank (
            question_zh,
            question_py,
            question_en,
            opt_a_zh,
            opt_b_zh,
            opt_c_zh,
            opt_d_zh,
            opt_a_en,
            opt_b_en,
            opt_c_en,
            opt_d_en,
            answer,
            explanation_zh,
            explanation_en
          )
        `)
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (answersData) setAnswers(answersData as any);
    } catch (err) {
      console.error('Error loading results:', err);
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-green-50 border-green-200';
    if (score >= 60) return 'bg-yellow-50 border-yellow-200';
    return 'bg-red-50 border-red-200';
  };

  const getScoreMessage = (score: number) => {
    if (score >= 80) return '🎉 Excellent! Keep it up!';
    if (score >= 60) return '👍 Good effort! Keep practicing!';
    return '💪 Keep studying! You can do it!';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#C62828] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Session not found.</p>
          <button onClick={onBack} className="px-4 py-2 bg-[#C62828] text-white rounded-lg">
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  const score = Math.round(session.score_percentage || 0);
  const correctAnswers = session.correct_answers || 0;
  const totalQuestions = session.total_questions || 0;
  const incorrectAnswers = totalQuestions - correctAnswers;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-gray-600 hover:text-[#C62828] transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Dashboard</span>
          </button>
          <h1 className="text-xl font-bold text-[#212121]">Exam Results</h1>
          <div className="w-32" />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">

        {/* Score Card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
          <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
            <div className="bg-gradient-to-r from-[#C62828] to-[#D4AF37] p-8 text-white text-center">
              <Trophy className="w-16 h-16 mx-auto mb-4 text-white" />
              <h2 className="text-3xl font-bold mb-2">Exam Complete!</h2>
              <p className="text-white/80">{getScoreMessage(score)}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-6">
              <div className={`border-2 rounded-xl p-4 text-center ${getScoreBg(score)}`}>
                <Target className="w-6 h-6 mx-auto mb-2 text-gray-600" />
                <div className={`text-3xl font-bold ${getScoreColor(score)}`}>{score}%</div>
                <p className="text-xs text-gray-600 mt-1">Overall Score</p>
              </div>

              <div className="border-2 border-green-200 bg-green-50 rounded-xl p-4 text-center">
                <CheckCircle className="w-6 h-6 mx-auto mb-2 text-green-600" />
                <div className="text-3xl font-bold text-green-600">{correctAnswers}</div>
                <p className="text-xs text-gray-600 mt-1">Correct</p>
              </div>

              <div className="border-2 border-red-200 bg-red-50 rounded-xl p-4 text-center">
                <XCircle className="w-6 h-6 mx-auto mb-2 text-red-600" />
                <div className="text-3xl font-bold text-red-600">{incorrectAnswers}</div>
                <p className="text-xs text-gray-600 mt-1">Incorrect</p>
              </div>

              <div className="border-2 border-gray-200 bg-gray-50 rounded-xl p-4 text-center">
                <Clock className="w-6 h-6 mx-auto mb-2 text-blue-600" />
                <div className="text-3xl font-bold text-gray-900">{totalQuestions}</div>
                <p className="text-xs text-gray-600 mt-1">Total Questions</p>
              </div>
            </div>

            {/* Share */}
            <div className="px-6 pb-6">
              <div className="bg-gradient-to-r from-[#FFF8E7] to-[#F5E6CA] rounded-xl p-4 border border-[#D4AF37]/30">
                <p className="text-sm font-semibold text-[#212121] mb-2">📢 Share your results:</p>
                <p className="text-sm text-gray-600 mb-3">
                  I scored {score}% on CSCA Gateway! 🎯 Practice for CSCA exam at cscagateway.com
                </p>
                <div className="flex flex-wrap gap-2">
  <button
    onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`I scored ${score}% on CSCA Gateway! 🎯 Practice for CSCA exam at https://cscagateway.com`)}`, '_blank')}
    className="px-3 py-2 bg-green-500 text-white rounded-lg text-sm font-semibold hover:bg-green-600"
  >
    📱 WhatsApp
  </button>
  <button
    onClick={() => window.open(`https://t.me/share/url?url=https://cscagateway.com&text=${encodeURIComponent(`I scored ${score}% on CSCA Gateway! 🎯`)}`, '_blank')}
    className="px-3 py-2 bg-sky-500 text-white rounded-lg text-sm font-semibold hover:bg-sky-600"
  >
    ✈️ Telegram
  </button>
  <button
    onClick={() => window.open(`https://www.facebook.com/sharer/sharer.php?u=https://cscagateway.com&quote=${encodeURIComponent(`I scored ${score}% on CSCA Gateway! 🎯`)}`, '_blank')}
    className="px-3 py-2 bg-blue-700 text-white rounded-lg text-sm font-semibold hover:bg-blue-800"
  >
    📘 Facebook
  </button>
  <button
    onClick={() => window.open(`https://www.instagram.com/`, '_blank')}
    className="px-3 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg text-sm font-semibold hover:opacity-90"
  >
    📸 Instagram
  </button>
  <button
    onClick={() => window.open(`https://www.tiktok.com/`, '_blank')}
    className="px-3 py-2 bg-black text-white rounded-lg text-sm font-semibold hover:bg-gray-800"
  >
    🎵 TikTok
  </button>
  <button
    onClick={() => navigator.clipboard.writeText(`I scored ${score}% on CSCA Gateway! 🎯 https://cscagateway.com`).then(() => alert('Copied!'))}
    className="px-3 py-2 bg-[#C62828] text-white rounded-lg text-sm font-semibold hover:bg-[#A61F1F]"
  >
    📋 Copy
  </button>
</div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Question Review */}
        {answers.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <button
                onClick={() => setShowReview(!showReview)}
                className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <BookOpen className="w-6 h-6 text-[#C62828]" />
                  <div className="text-left">
                    <h3 className="text-xl font-bold text-[#212121]">Question Review</h3>
                    <p className="text-sm text-gray-500">Review your answers and explanations</p>
                  </div>
                </div>
                {showReview ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
              </button>

              {showReview && (
                <div className="border-t border-gray-200 p-6 space-y-4">
                  {answers.map((answer, index) => {
                    const q = answer.question_bank;
                    if (!q) return null;

                    const opts: Record<string, { zh: string; en: string | null }> = {
                      A: { zh: q.opt_a_zh, en: q.opt_a_en },
                      B: { zh: q.opt_b_zh, en: q.opt_b_en },
                      C: { zh: q.opt_c_zh, en: q.opt_c_en },
                      D: { zh: q.opt_d_zh, en: q.opt_d_en },
                    };

                    return (
                      <div key={answer.id} className={`border-2 rounded-xl p-5 ${answer.is_correct ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-sm font-bold text-gray-500">Q{index + 1}</span>
                          {answer.is_correct
                            ? <span className="flex items-center gap-1 text-green-700 text-sm font-semibold"><CheckCircle className="w-4 h-4" /> Correct</span>
                            : <span className="flex items-center gap-1 text-red-700 text-sm font-semibold"><XCircle className="w-4 h-4" /> Incorrect</span>
                          }
                        </div>

                        <p className="font-medium text-gray-900 mb-1">{q.question_zh}</p>
                        {q.question_en && <p className="text-sm text-gray-600 mb-3">{q.question_en}</p>}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 mb-3">
                          {Object.entries(opts).map(([key, opt]) => {
                            const isCorrect = q.answer === key;
                            const isUser = answer.selected_answer === key;
                            return (
                              <div key={key} className={`p-3 rounded-lg border-2 text-sm ${
                                isCorrect ? 'border-green-500 bg-green-100' :
                                isUser && !answer.is_correct ? 'border-red-500 bg-red-100' :
                                'border-gray-200 bg-white'
                              }`}>
                                <span className="font-bold mr-2">{key}.</span>
                                {opt.zh}
                                {opt.en && <span className="text-gray-500 ml-1">({opt.en})</span>}
                                {isCorrect && <CheckCircle className="w-4 h-4 text-green-600 inline ml-1" />}
                                {isUser && !answer.is_correct && <XCircle className="w-4 h-4 text-red-600 inline ml-1" />}
                              </div>
                            );
                          })}
                        </div>

                        {!answer.is_correct && (q.explanation_zh || q.explanation_en) && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                            <p className="text-xs font-semibold text-blue-700 mb-1">💡 Explanation:</p>
                            {q.explanation_zh && <p className="text-sm text-gray-800">{q.explanation_zh}</p>}
                            {q.explanation_en && <p className="text-sm text-gray-600 mt-1">{q.explanation_en}</p>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

      </div>
    </div>
  );
}
