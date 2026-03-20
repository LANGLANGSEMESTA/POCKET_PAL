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

  useDevToolsBlocker();

  const { tabSwitchCount, isWarningVisible } = useAntiCheat({
    onTabSwitch: () => {
      if (sessionId) {
        supabase
          .from('exam_sessions')
          .update({ tab_switch_count: tabSwitchCount + 1 })
          .eq('id', sessionId)
          .then();
      }
    },
    maxTabSwitches: 3,
    onMaxTabSwitchesReached: () => {
      handleSubmit(true);
    },
  });

  useEffect(() => {
    if (!hasAccess && !accessLoading) {
      setShowAccessDenied(true);
    }
  }, [hasAccess, accessLoading]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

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


  const initializeExam = async (university: string, major: string, imageUrl: string) => {
    if (!user) return;

    const { data: setData } = await supabase
      .from('question_sets')
      .select('time_limit_minutes, is_free')
      .eq('id', setId)
      .single();

    if (!setData) return;

    const { data: accessData } = await supabase
      .from('user_set_access')
      .select('has_access, expires_at')
      .eq('user_id', user.id)
      .eq('question_set_id', setId)
      .maybeSingle();

    let access = setData.is_free || (accessData?.has_access ?? false);

    if (access && accessData?.expires_at) {
      const expiryDate = new Date(accessData.expires_at);
      const now = new Date();
      if (now > expiryDate) {
        access = false;
        setShowAccessDenied(true);
      }
    }

    const { data: profileData } = await supabase
      .from('user_profiles')
      .select('show_pinyin, show_english')
      .eq('id', user.id)
      .maybeSingle();

    if (profileData) {
      setShowPinyin(profileData.show_pinyin ?? false);
      setShowEnglish(profileData.show_english ?? false);
    }

    const { data: questionsData } = await supabase
      .from('questions')
      .select('*')
      .eq('set_id', setId)
      .order('question_number');

    setQuestions(questionsData || []);
    setTimeLimit(setData.time_limit_minutes);
    setTimeRemaining(setData.time_limit_minutes * 60);

    const { data: session } = await supabase
      .from('exam_sessions')
      .insert({
        user_id: user.id,
        set_id: setId,
        time_limit_minutes: setData.time_limit_minutes,
        total_questions: questionsData?.length || 0,
        university_name: university,
        major_name: major,
        university_logo_url: imageUrl,
      })
      .select()
      .single();

    if (session) {
      setSessionId(session.id);
    }

    setLoading(false);
  };

  const handleUniversitySelection = (university: string, major: string, imageUrl: string) => {
    setSelectedUniversity(university);
    setSelectedMajor(major);
    setUniversityImageUrl(imageUrl);
    setUniversitySelected(true);
    initializeExam(university, major, imageUrl);
  };

  const handleSubmit = async (autoSubmit = false) => {
    if (!sessionId || !user) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    let correctCount = 0;

    for (const question of questions) {
      const selectedAnswer = answers[question.id];
      const isCorrect = selectedAnswer === question.correct_answer;
      const attempts = attemptCount[question.id] || 0;

      if (isCorrect) correctCount++;

      await supabase.from('user_answers').insert({
        session_id: sessionId,
        user_id: user.id,
        question_id: question.id,
        selected_answer: selectedAnswer || null,
        is_correct: isCorrect,
        was_marked_for_review: markedForReview.has(question.id),
        attempt_count: attempts,
      });

      await updateQuestionStats(user.id, isCorrect, question.id);

      if (!isCorrect && selectedAnswer) {
        await supabase
          .from('mistake_library')
          .upsert({
            user_id: user.id,
            question_id: question.id,
            times_incorrect: 1,
          })
          .then();
      }
    }

    const scorePercentage = (correctCount / questions.length) * 100;
    const predictedScore = 200 + (scorePercentage / 100) * 600;

    await awardXP(user.id, 'exam_completed', sessionId, {
      score: scorePercentage,
      correctCount,
      totalQuestions: questions.length,
    });

    if (scorePercentage === 100) {
      await awardXP(user.id, 'perfect_score', sessionId, {
        setNumber,
      });
    }

    const totalTime = (timeLimit * 60) - timeRemaining;

    await supabase
      .from('exam_sessions')
      .update({
        submitted_at: new Date().toISOString(),
        correct_answers: correctCount,
        score_percentage: scorePercentage,
        predicted_csca_score: predictedScore,
        completed: true,
        was_auto_submitted: autoSubmit,
        total_time_seconds: totalTime,
      })
      .eq('id', sessionId);

    // Store time per question
    await supabase
      .from('mockup_attempts')
      .insert({
        user_id: user.id,
        session_id: sessionId,
        set_id: setId,
        score: scorePercentage,
        total_time: totalTime,
        time_per_question: timePerQuestion,
      });

    onComplete(sessionId);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const toggleStrikethrough = (questionId: string, option: string) => {
    setStrikethrough((prev) => {
      const current = prev[questionId] || new Set();
      const updated = new Set(current);

      if (updated.has(option)) {
        updated.delete(option);
      } else {
        updated.add(option);
      }

      return { ...prev, [questionId]: updated };
    });
  };

  const handleAnswerChange = (questionId: string, option: string) => {
    if (lockedQuestions.has(questionId)) {
      return;
    }

    const currentAttempts = attemptCount[questionId] || 0;
    const newAttempts = currentAttempts + 1;

    setAnswers({ ...answers, [questionId]: option });
    setAttemptCount({ ...attemptCount, [questionId]: newAttempts });

    if (newAttempts >= 2) {
      setLockedQuestions((prev) => new Set(prev).add(questionId));

      setTimeout(() => {
        if (currentQuestionIndex < questions.length - 1) {
          setCurrentQuestionIndex((prev) => prev + 1);
        }
      }, 500);
    }
  };

  if (!universitySelected) {
    return <UniversitySelector onComplete={handleUniversitySelection} />;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-black text-xl">Loading exam...</div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-black text-xl">No questions available</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative" style={{ backgroundColor: '#FFF8E7' }}>
      {showAccessDenied && (
        <AccessDeniedModal
          isExpired={isExpired}
          onUpgrade={() => {
            setShowAccessDenied(false);
            onExit();
          }}
          onClose={() => {
            setShowAccessDenied(false);
            onExit();
          }}
        />
      )}

      <div className="fixed inset-0 opacity-20 pointer-events-none">
        <img
          src="https://images.pexels.com/photos/1166990/pexels-photo-1166990.jpeg"
          alt="University atmosphere"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="relative z-10">
      <Watermark />
      <useDevToolsBlocker />

      <AnimatePresence>
        {isWarningVisible && (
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
              <h2 className="text-xl font-bold text-[#1a365d]">CSCA Practice - Set {setNumber}</h2>
              <p className="text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of {questions.length}
              </p>
            </div>
            <div className="flex items-center space-x-4">
              {hasAccess && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowPinyin(!showPinyin)}
                    className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                      showPinyin
                        ? 'bg-[#1a365d] text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    <Languages className="w-4 h-4 inline mr-1" />
                    Pinyin
                  </button>
                  <button
                    onClick={() => setShowEnglish(!showEnglish)}
                    className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                      showEnglish
                        ? 'bg-[#1a365d] text-white'
                        : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                    }`}
                  >
                    <Languages className="w-4 h-4 inline mr-1" />
                    English
                  </button>
                </div>
              )}
              <div className="flex flex-col items-end bg-gradient-to-br from-green-50 to-emerald-50 px-4 py-2 rounded-lg border-2 border-green-300">
                <div className="flex items-center space-x-2">
                  <span className="text-xs font-medium text-green-700">Score:</span>
                  <span className="font-mono font-bold text-xl text-green-700">
                    {(() => {
                      const correctCount = questions.filter(q => answers[q.id] === q.correct_answer).length;
                      const currentScore = ((correctCount / questions.length) * 100).toFixed(1);
                      return currentScore;
                    })()}
                  </span>
                  <span className="text-sm font-semibold text-green-600">/</span>
                  <span className="font-mono font-bold text-xl text-emerald-600">
                    {(() => {
                      const answeredCount = Object.keys(answers).length;
                      const maxPossibleCorrect = questions.filter(q => answers[q.id] === q.correct_answer).length +
                                                  (questions.length - answeredCount);
                      const maxScore = ((maxPossibleCorrect / questions.length) * 100).toFixed(1);
                      return maxScore;
                    })()}
                  </span>
                </div>
                <span className="text-xs text-gray-600 mt-0.5">
                  {Object.keys(answers).length}/{questions.length} answered
                </span>
              </div>
              <div className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-green-100 text-green-700">
                <Clock className="w-5 h-5" />
                <span className="font-mono font-bold text-lg">{formatQuestionTime(questionElapsed)}</span>
                <span className="text-sm">per soal</span>
              </div>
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
          key={currentQuestion.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-white rounded-lg shadow-xl p-8 mb-6"
        >
          <div className="mb-6">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">{currentQuestion.chinese_text}</h3>
            {hasAccess && showPinyin && currentQuestion.pinyin_text && (
              <p className="text-lg text-gray-600 mb-2">{currentQuestion.pinyin_text}</p>
            )}
            {hasAccess && showEnglish && currentQuestion.english_text && (
              <p className="text-lg text-blue-700">{currentQuestion.english_text}</p>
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
            {lockedQuestions.has(currentQuestion.id) && (
              <div className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-4 mb-4 flex items-center space-x-3">
                <AlertTriangle className="w-6 h-6 text-yellow-600" />
                <div>
                  <p className="font-semibold text-yellow-900">Question Locked</p>
                  <p className="text-sm text-yellow-700">
                    Maximum attempts reached ({attemptCount[currentQuestion.id]}/2)
                  </p>
                </div>
              </div>
            )}

            {!lockedQuestions.has(currentQuestion.id) && attemptCount[currentQuestion.id] > 0 && (
              <div className="bg-blue-50 border-2 border-blue-400 rounded-lg p-3 mb-4 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-5 h-5 text-blue-600" />
                  <p className="text-sm font-semibold text-blue-900">
                    Attempts: {attemptCount[currentQuestion.id]}/2
                  </p>
                </div>
                <p className="text-xs text-blue-700">1 attempt remaining</p>
              </div>
            )}

            {['A', 'B', 'C', 'D'].map((option) => {
              const chineseKey = `option_${option.toLowerCase()}_chinese` as keyof Question;
              const pinyinKey = `option_${option.toLowerCase()}_pinyin` as keyof Question;
              const englishKey = `option_${option.toLowerCase()}_english` as keyof Question;
              const isSelected = answers[currentQuestion.id] === option;
              const isStruck = strikethrough[currentQuestion.id]?.has(option);
              const isLocked = lockedQuestions.has(currentQuestion.id);

              return (
                <div
                  key={option}
                  className={`border-2 rounded-lg p-4 transition-all ${
                    isLocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                  } ${
                    isSelected
                      ? 'border-[#1a365d] bg-blue-50'
                      : 'border-gray-200 hover:border-gray-400'
                  } ${isStruck ? 'opacity-40' : ''}`}
                >
                  <div className="flex items-center justify-between">
                    <label className={`flex items-center flex-1 ${isLocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                      <input
                        type="radio"
                        name={currentQuestion.id}
                        value={option}
                        checked={isSelected}
                        disabled={isLocked}
                        onChange={() => handleAnswerChange(currentQuestion.id, option)}
                        className="w-5 h-5 text-[#1a365d] mr-3 disabled:opacity-50"
                      />
                      <div className={isStruck ? 'line-through' : ''}>
                        <span className="font-semibold text-gray-900">
                          {option}. {currentQuestion[chineseKey] as string}
                        </span>
                        {hasAccess && showPinyin && currentQuestion[pinyinKey] && (
                          <p className="text-sm text-gray-500 mt-0.5 italic">
                            {currentQuestion[pinyinKey] as string}
                          </p>
                        )}
                        {hasAccess && showEnglish && currentQuestion[englishKey] && (
                          <p className="text-sm text-gray-600 mt-1">
                            {currentQuestion[englishKey] as string}
                          </p>
                        )}
                      </div>
                    </label>
                    <button
                      onClick={() => toggleStrikethrough(currentQuestion.id, option)}
                      disabled={isLocked}
                      className="ml-4 text-gray-400 hover:text-red-600 text-sm disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      {isStruck ? 'Undo' : 'Strike'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex justify-between items-center">
            <button
              onClick={() =>
                setMarkedForReview((prev) => {
                  const updated = new Set(prev);
                  if (updated.has(currentQuestion.id)) {
                    updated.delete(currentQuestion.id);
                  } else {
                    updated.add(currentQuestion.id);
                  }
                  return updated;
                })
              }
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                markedForReview.has(currentQuestion.id)
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Flag className="w-5 h-5" />
              <span>{markedForReview.has(currentQuestion.id) ? 'Marked' : 'Mark for Review'}</span>
            </button>
          </div>
        </motion.div>

        <div className="flex justify-between items-center bg-white rounded-lg shadow-xl p-6">
          <button
            disabled={true}
            className="flex items-center space-x-2 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold opacity-30 cursor-not-allowed"
          >
            <ChevronLeft className="w-5 h-5" />
            <span>Previous (Disabled)</span>
          </button>

          <div className="flex space-x-2">
            {currentQuestionIndex === questions.length - 1 && (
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
            )}
          </div>

          <button
            onClick={() => setCurrentQuestionIndex((prev) => Math.min(questions.length - 1, prev + 1))}
            disabled={currentQuestionIndex === questions.length - 1}
            className="flex items-center space-x-2 px-6 py-3 bg-[#C8102E] text-white rounded-lg font-semibold hover:bg-[#E63946] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>Next</span>
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-6 bg-white rounded-lg shadow-xl p-6">
          <h4 className="font-semibold text-gray-900 mb-3">Question Navigator</h4>
          <div className="grid grid-cols-10 gap-2">
            {questions.map((q, idx) => {
              const isAnswered = !!answers[q.id];
              const isMarked = markedForReview.has(q.id);
              const isCurrent = idx === currentQuestionIndex;
              const isLocked = lockedQuestions.has(q.id);
              const canNavigate = idx <= currentQuestionIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => canNavigate && setCurrentQuestionIndex(idx)}
                  disabled={!canNavigate}
                  className={`w-10 h-10 rounded font-semibold transition-all ${
                    isCurrent
                      ? 'bg-[#1a365d] text-white ring-2 ring-[#d4af37]'
                      : !canNavigate
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed opacity-50'
                      : isLocked
                      ? 'bg-orange-100 text-orange-800 hover:bg-orange-200'
                      : isAnswered
                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                      : isMarked
                      ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  title={
                    !canNavigate
                      ? 'Question not yet accessible'
                      : isLocked
                      ? 'Locked (Max attempts reached)'
                      : ''
                  }
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
