import { useEffect, useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { initializeExam, ExamQuestion, LanguageMode } from '../../lib/examQuestionFetcher';
import { awardXP } from '../../lib/gamification';
import { Watermark } from '../Watermark';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  ChevronRight,
  Flag,
  CheckCircle,
  AlertTriangle,
  Languages,
} from 'lucide-react';

interface SubjectExamProps {
  subject: 'Mathematics' | 'Chemistry' | 'Physics';
  onComplete: (sessionId: string) => void;
  onExit: () => void;
}

export function SubjectExam({ subject, onComplete, onExit }: SubjectExamProps) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [timeRemaining, setTimeRemaining] = useState(3600);
  const [sessionId, setSessionId] = useState<string>('');
  const [languageMode, setLanguageMode] = useState<LanguageMode>('CN');
  const [showPinyin, setShowPinyin] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const timerRef = useRef<NodeJS.Timeout>();

  const currentQuestion = questions[currentQuestionIndex];

  const shouldShowLanguageToggles = languageMode === 'CN';
  const shouldShowOnlyEnglish = languageMode === 'EN';

  useEffect(() => {
    if (user) {
      loadExam();
    }

    const handleVisibilityChange = () => {
      if (document.hidden && sessionId) {
        const newCount = tabSwitchCount + 1;
        setTabSwitchCount(newCount);

        supabase
          .from('exam_sessions')
          .update({ tab_switch_count: newCount })
          .eq('id', sessionId)
          .then();

        if (newCount >= 3) {
          handleSubmit(true);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [user, sessionId, tabSwitchCount]);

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

      return () => {
        if (timerRef.current) {
          clearInterval(timerRef.current);
        }
      };
    }
  }, [timeRemaining, sessionId]);

  const loadExam = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError('');

      const { questions: examQuestions, sessionId: newSessionId, languageMode: mode } = await initializeExam(
        user.id,
        subject
      );

      setQuestions(examQuestions);
      setSessionId(newSessionId);
      setLanguageMode(mode);

      if (mode === 'CN') {
        setShowPinyin(true);
        setShowEnglish(true);
      } else if (mode === 'EN') {
        setShowPinyin(false);
        setShowEnglish(false);
      }

      setLoading(false);
    } catch (err: any) {
      console.error('Error loading exam:', err);
      setError(err.message || 'Failed to load exam');
      setLoading(false);

      setTimeout(() => {
        onExit();
      }, 3000);
    }
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (!sessionId || !user) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    let correctCount = 0;

    for (const question of questions) {
      const selectedAnswer = answers[question.id.toString()];
      const isCorrect = selectedAnswer === question.answer;

      if (isCorrect) correctCount++;

      await supabase.from('user_answers').insert({
        session_id: sessionId,
        user_id: user.id,
        question_id: question.id,
        selected_answer: selectedAnswer || null,
        is_correct: isCorrect,
        was_marked_for_review: markedForReview.has(question.id.toString()),
      });

      if (!isCorrect && selectedAnswer) {
        const { data: existing } = await supabase
          .from('mistake_library')
          .select('times_incorrect')
          .eq('user_id', user.id)
          .eq('question_id', question.id)
          .maybeSingle();

        if (existing) {
          await supabase
            .from('mistake_library')
            .update({
              times_incorrect: existing.times_incorrect + 1,
              last_attempted: new Date().toISOString(),
            })
            .eq('user_id', user.id)
            .eq('question_id', question.id);
        } else {
          await supabase.from('mistake_library').insert({
            user_id: user.id,
            question_id: question.id,
            times_incorrect: 1,
            last_attempted: new Date().toISOString(),
          });
        }
      }
    }

    const scorePercentage = (correctCount / questions.length) * 100;
    const predictedScore = 200 + (scorePercentage / 100) * 600;

    await supabase
      .from('exam_sessions')
      .update({
        submitted_at: new Date().toISOString(),
        correct_answers: correctCount,
        score_percentage: scorePercentage,
        predicted_csca_score: predictedScore,
        completed: true,
        was_auto_submitted: autoSubmit,
      })
      .eq('id', sessionId);

    await awardXP(user.id, 'exam_completed', sessionId, {
      score: scorePercentage,
      correctCount,
      totalQuestions: questions.length,
    });

    if (scorePercentage === 100) {
      await awardXP(user.id, 'perfect_score', sessionId, {});
    }

    onComplete(sessionId);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-blue-900 text-xl mb-4">Loading {subject} exam...</div>
          <div className="text-gray-600">Generating 48 questions with optimal distribution</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-lg shadow-xl">
          <AlertTriangle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-900 mb-2">Unable to Start Exam</h2>
          <p className="text-red-700 mb-4">{error}</p>
          <button
            onClick={onExit}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
        <div className="text-blue-900 text-xl">No questions available</div>
      </div>
    );
  }

  const questionId = currentQuestion.id.toString();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
      <Watermark />

      <AnimatePresence>
        {tabSwitchCount > 0 && tabSwitchCount < 3 && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center space-x-3"
          >
            <AlertTriangle className="w-6 h-6" />
            <div>
              <p className="font-bold">Warning: Tab Switch Detected!</p>
              <p className="text-sm">
                {tabSwitchCount}/3 warnings. Exam will auto-submit after 3 warnings.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-blue-900">{subject} CSCA Exam</h2>
              <p className="text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of {questions.length}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Topic: {currentQuestion.topic} | Difficulty: {currentQuestion.difficulty}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              {shouldShowLanguageToggles && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowPinyin(!showPinyin)}
                    className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                      showPinyin ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    <Languages className="w-4 h-4 inline mr-1" />
                    Pinyin
                  </button>
                  <button
                    onClick={() => setShowEnglish(!showEnglish)}
                    className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                      showEnglish ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    <Languages className="w-4 h-4 inline mr-1" />
                    English
                  </button>
                </div>
              )}
              {languageMode === 'CN' && (
                <div className="px-3 py-1 bg-gradient-to-r from-red-500 to-yellow-500 text-white rounded-lg text-xs font-bold">
                  Trilingual Mode
                </div>
              )}
              {languageMode === 'EN' && (
                <div className="px-3 py-1 bg-blue-500 text-white rounded-lg text-xs font-bold">
                  English Only
                </div>
              )}
              <div
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${
                  timeRemaining < 300 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
                }`}
              >
                <Clock className="w-5 h-5" />
                <span className="font-mono font-bold text-lg">{formatTime(timeRemaining)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <motion.div
          key={questionId}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-lg shadow-xl p-8 mb-6"
        >
          <div className="mb-6">
            {shouldShowOnlyEnglish ? (
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                {currentQuestion.question_en || currentQuestion.question_zh}
              </h3>
            ) : (
              <>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{currentQuestion.question_zh}</h3>
                {showPinyin && currentQuestion.question_py && (
                  <p className="text-lg text-gray-600 mb-2">{currentQuestion.question_py}</p>
                )}
                {showEnglish && currentQuestion.question_en && (
                  <p className="text-lg text-blue-700">{currentQuestion.question_en}</p>
                )}
              </>
            )}
          </div>

          {currentQuestion.image_url && (
            <img
              src={currentQuestion.image_url}
              alt="Question diagram"
              className="max-w-full h-auto mb-6 rounded"
            />
          )}

          <div className="space-y-3">
            {['A', 'B', 'C', 'D'].map((option) => {
              const optZh = `opt_${option.toLowerCase()}_zh` as keyof ExamQuestion;
              const optPy = `opt_${option.toLowerCase()}_py` as keyof ExamQuestion;
              const optEn = `opt_${option.toLowerCase()}_en` as keyof ExamQuestion;
              const isSelected = answers[questionId] === option;

              return (
                <div
                  key={option}
                  className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                    isSelected ? 'border-blue-600 bg-blue-50' : 'border-gray-200 hover:border-gray-400'
                  }`}
                  onClick={() => setAnswers({ ...answers, [questionId]: option })}
                >
                  <label className="flex items-center cursor-pointer">
                    <input
                      type="radio"
                      name={questionId}
                      value={option}
                      checked={isSelected}
                      onChange={() => setAnswers({ ...answers, [questionId]: option })}
                      className="w-5 h-5 text-blue-600 mr-3"
                    />
                    <div>
                      {shouldShowOnlyEnglish ? (
                        <span className="font-semibold text-gray-900">
                          {option}. {(currentQuestion[optEn] as string) || (currentQuestion[optZh] as string)}
                        </span>
                      ) : (
                        <>
                          <span className="font-semibold text-gray-900">
                            {option}. {currentQuestion[optZh] as string}
                          </span>
                          {showPinyin && currentQuestion[optPy] && (
                            <p className="text-sm text-gray-500 mt-0.5 italic">
                              {currentQuestion[optPy] as string}
                            </p>
                          )}
                          {showEnglish && currentQuestion[optEn] && (
                            <p className="text-sm text-gray-600 mt-1">
                              {currentQuestion[optEn] as string}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </label>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-between items-center">
            <button
              onClick={() =>
                setMarkedForReview((prev) => {
                  const updated = new Set(prev);
                  if (updated.has(questionId)) {
                    updated.delete(questionId);
                  } else {
                    updated.add(questionId);
                  }
                  return updated;
                })
              }
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                markedForReview.has(questionId)
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Flag className="w-5 h-5" />
              <span>{markedForReview.has(questionId) ? 'Marked' : 'Mark for Review'}</span>
            </button>
          </div>
        </motion.div>

        <div className="flex justify-between items-center bg-white rounded-lg shadow-xl p-6">
          <div className="text-sm text-gray-600">
            {Object.keys(answers).length} of {questions.length} answered
          </div>

          <div className="flex space-x-4">
            {currentQuestionIndex === questions.length - 1 ? (
              <button
                onClick={() => {
                  if (confirm('Are you sure you want to submit your exam?')) {
                    handleSubmit(false);
                  }
                }}
                className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                <CheckCircle className="w-5 h-5" />
                <span>Submit Exam</span>
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestionIndex((prev) => prev + 1)}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 bg-white rounded-lg shadow-xl p-6">
          <h4 className="font-semibold text-gray-900 mb-3">Question Navigator</h4>
          <div className="grid grid-cols-12 gap-2">
            {questions.map((q, idx) => {
              const qId = q.id.toString();
              const isAnswered = !!answers[qId];
              const isMarked = markedForReview.has(qId);
              const isCurrent = idx === currentQuestionIndex;

              return (
                <button
                  key={qId}
                  onClick={() => setCurrentQuestionIndex(idx)}
                  className={`w-10 h-10 rounded font-semibold transition-all ${
                    isCurrent
                      ? 'bg-blue-600 text-white ring-2 ring-blue-300'
                      : isAnswered && isMarked
                      ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                      : isAnswered
                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                      : isMarked
                      ? 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
