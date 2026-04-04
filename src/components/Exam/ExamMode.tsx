import { useEffect, useState, useRef } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { initializeExam, ExamQuestion } from '../../lib/examQuestionFetcher';
import { useQuestionStopwatch } from '../../hooks/useQuestionStopwatch';
import { Watermark } from '../Watermark';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  ChevronRight,
  Flag,
  CheckCircle,
  AlertTriangle,
  Languages,
  Maximize,
} from 'lucide-react';

const generateClientSideToken = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

interface ExamModeProps {
  subject: 'Mathematics' | 'Chemistry' | 'Physics';
  onComplete: (sessionId: string) => void;
  onExit: () => void;
}

export function ExamMode({ subject, onComplete, onExit }: ExamModeProps) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionTimes, setQuestionTimes] = useState<Record<string, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [timeRemaining, setTimeRemaining] = useState(3600);
  const [sessionId, setSessionId] = useState<string>('');
  const [showPinyin, setShowPinyin] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [tabSwitchCount, setTabSwitchCount] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [warningMessage, setWarningMessage] = useState('');
  const timerRef = useRef<NodeJS.Timeout>();
  const warningTimeoutRef = useRef<NodeJS.Timeout>();

  const currentQuestion = questions[currentQuestionIndex];
  const questionId = currentQuestion?.id.toString();
  const { elapsed, getElapsedTime, formatTime } = useQuestionStopwatch(questionId);

  useEffect(() => {
    if (user) {
      loadExam();
      setupAntiCheat();
      requestFullscreen();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (warningTimeoutRef.current) clearTimeout(warningTimeoutRef.current);
      cleanupAntiCheat();
    };
  }, [user]);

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
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [timeRemaining, sessionId]);

  const requestFullscreen = () => {
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch(() => {
        console.log('Fullscreen request denied');
      });
    }
  };

  const setupAntiCheat = () => {
    const handleVisibilityChange = () => {
      if (document.hidden && sessionId) {
        incrementTabSwitch('Tab switch detected');
      }
    };

    const handleBlur = () => {
      if (sessionId) {
        incrementTabSwitch('Window lost focus');
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const handleCopy = (e: ClipboardEvent) => {
      e.preventDefault();
    };

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && sessionId) {
        incrementTabSwitch('Exited fullscreen');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('cut', handleCopy);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => cleanupAntiCheat();
  };

  const cleanupAntiCheat = () => {
    document.removeEventListener('visibilitychange', () => {});
    window.removeEventListener('blur', () => {});
    document.removeEventListener('contextmenu', () => {});
    document.removeEventListener('copy', () => {});
    document.removeEventListener('cut', () => {});
    document.removeEventListener('fullscreenchange', () => {});
  };

  const incrementTabSwitch = (reason: string) => {
    const newCount = tabSwitchCount + 1;
    setTabSwitchCount(newCount);

    supabase
      .from('exam_sessions')
      .update({ tab_switch_count: newCount })
      .eq('id', sessionId)
      .then();

    if (newCount >= 3) {
      handleSubmit(true);
    } else {
      showWarningMessage(`Peringatan ${newCount}/3: Jangan tinggalkan halaman ujian!`);
    }
  };

  const showWarningMessage = (message: string) => {
    setWarningMessage(message);
    setShowWarning(true);

    if (warningTimeoutRef.current) {
      clearTimeout(warningTimeoutRef.current);
    }

    warningTimeoutRef.current = setTimeout(() => {
      setShowWarning(false);
    }, 5000);
  };

  const loadExam = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError('');

      const { questions: examQuestions, sessionId: newSessionId } = await initializeExam(
        user.id,
        subject
      );

      await supabase
        .from('exam_sessions')
        .update({ exam_mode: 'exam' })
        .eq('id', newSessionId);

      setQuestions(examQuestions);
      setSessionId(newSessionId);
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

  const saveQuestionTime = (qId: string, timeSpent: number) => {
    setQuestionTimes((prev) => ({
      ...prev,
      [qId]: timeSpent,
    }));
  };

  const handleNavigate = (newIndex: number) => {
    if (questionId) {
      const timeSpent = getElapsedTime();
      saveQuestionTime(questionId, timeSpent);
    }
    setCurrentQuestionIndex(newIndex);
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (!sessionId || !user) return;

    if (timerRef.current) clearInterval(timerRef.current);

    if (questionId) {
      const timeSpent = getElapsedTime();
      saveQuestionTime(questionId, timeSpent);
    }

    let correctCount = 0;

    for (const question of questions) {
      const qId = question.id.toString();
      const selectedAnswer = answers[qId];
      const isCorrect = selectedAnswer === question.answer;
      const timeSpent = questionTimes[qId] || 0;

      if (isCorrect) correctCount++;

      await supabase.from('user_answers').insert({
        session_id: sessionId,
        user_id: user.id,
        question_id: question.id,
        selected_answer: selectedAnswer || null,
        is_correct: isCorrect,
        was_marked_for_review: markedForReview.has(qId),
        time_spent_sec: timeSpent,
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
    const predictedScore = scorePercentage * 100;

    const { data: tokenData } = await supabase.rpc('generate_share_token');
    const shareToken = tokenData || generateClientSideToken();

    await supabase
      .from('exam_sessions')
      .update({
        submitted_at: new Date().toISOString(),
        correct_answers: correctCount,
        score_percentage: scorePercentage,
        predicted_csca_score: predictedScore,
        completed: true,
        was_auto_submitted: autoSubmit,
        tab_switch_count: tabSwitchCount,
        share_token: shareToken,
      })
      .eq('id', sessionId);

    if (document.fullscreenElement) {
      document.exitFullscreen();
    }

    onComplete(sessionId);
  };

  const formatGlobalTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-blue-900 text-xl mb-4">Loading {subject} exam...</div>
          <div className="text-gray-600">Generating 48 questions</div>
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
      <Watermark />

      <AnimatePresence>
        {showWarning && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-1/2 transform -translate-x-1/2 z-50 bg-red-600 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center space-x-3 max-w-md"
          >
            <AlertTriangle className="w-6 h-6 flex-shrink-0" />
            <div>
              <p className="font-bold">Anti-Cheat Warning</p>
              <p className="text-sm">{warningMessage}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="bg-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-blue-900">
                {subject} CSCA Exam - EXAM MODE
              </h2>
              <p className="text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of {questions.length}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Topic: {currentQuestion.topic} | Difficulty: {currentQuestion.difficulty}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowPinyin(!showPinyin)}
                  className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                    showPinyin ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  <Languages className="w-4 h-4 inline mr-1" />
                  Pinyin
                </button>
                <button
                  onClick={() => setShowEnglish(!showEnglish)}
                  className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                    showEnglish ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  <Languages className="w-4 h-4 inline mr-1" />
                  English
                </button>
              </div>

              <div className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-purple-100 text-purple-700">
                <Clock className="w-5 h-5" />
                <div className="text-right">
                  <div className="text-xs font-medium">This Question</div>
                  <div className="font-mono font-bold">{formatTime(elapsed)}</div>
                </div>
              </div>

              <div
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg ${
                  timeRemaining < 600 ? 'bg-red-100 text-red-700 animate-pulse' : 'bg-blue-100 text-blue-700'
                }`}
              >
                <Clock className="w-5 h-5" />
                <div className="text-right">
                  <div className="text-xs font-medium">Time Remaining</div>
                  <div className="font-mono font-bold text-lg">{formatGlobalTime(timeRemaining)}</div>
                </div>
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
            <h3 className="text-2xl font-bold text-gray-900 mb-2">{currentQuestion.question_zh}</h3>
            {showPinyin && currentQuestion.question_py && (
              <p className="text-lg text-gray-600 mb-2">{currentQuestion.question_py}</p>
            )}
            {showEnglish && currentQuestion.question_en && (
              <p className="text-lg text-blue-700">{currentQuestion.question_en}</p>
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
                onClick={() => handleNavigate(currentQuestionIndex + 1)}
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
                  onClick={() => handleNavigate(idx)}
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
