import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { fetchExamQuestions, ExamQuestion } from '../../lib/examQuestionFetcher';
import { useQuestionStopwatch } from '../../hooks/useQuestionStopwatch';
import { Watermark } from '../Watermark';
import { motion } from 'framer-motion';
import {
  Clock,
  ChevronRight,
  Flag,
  CheckCircle,
  XCircle,
  Languages,
  BookOpen,
  AlertCircle,
} from 'lucide-react';

const generateClientSideToken = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

interface PracticeModeProps {
  subject: 'Mathematics' | 'Chemistry' | 'Physics';
  onComplete: (sessionId: string) => void;
  onExit: () => void;
}

export function PracticeMode({ subject, onComplete, onExit }: PracticeModeProps) {
  const { user } = useAuth();
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionTimes, setQuestionTimes] = useState<Record<string, number>>({});
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(new Set());
  const [sessionId, setSessionId] = useState<string>('');
  const [showPinyin, setShowPinyin] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [showFeedback, setShowFeedback] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  const currentQuestion = questions[currentQuestionIndex];
  const questionId = currentQuestion?.id.toString();
  const hasAnswered = questionId ? !!answers[questionId] : false;
  const { elapsed, getElapsedTime, formatTime, stopTimer } = useQuestionStopwatch(questionId);

  useEffect(() => {
    if (user) {
      loadPractice();
    }
  }, [user]);

  const loadPractice = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError('');

      const examQuestions = await fetchExamQuestions(user.id, subject);

      const { data: session } = await supabase
        .from('exam_sessions')
        .insert({
          user_id: user.id,
          set_id: null,
          time_limit_minutes: null,
          total_questions: examQuestions.length,
          completed: false,
          exam_mode: 'practice',
        })
        .select()
        .single();

      if (!session) {
        throw new Error('Failed to create practice session');
      }

      setQuestions(examQuestions);
      setSessionId(session.id);
      setLoading(false);
    } catch (err: any) {
      console.error('Error loading practice:', err);
      setError(err.message || 'Failed to load practice mode');
      setLoading(false);

      setTimeout(() => {
        onExit();
      }, 3000);
    }
  };

  const handleAnswerSelect = (option: string) => {
    if (hasAnswered) return;

    const timeSpent = stopTimer();
    saveQuestionTime(questionId!, timeSpent);

    setAnswers({ ...answers, [questionId!]: option });

    const correct = option === currentQuestion.answer;
    setIsCorrect(correct);
    setShowFeedback(true);

    saveAnswer(questionId!, option, correct, timeSpent);
  };

  const saveQuestionTime = (qId: string, timeSpent: number) => {
    setQuestionTimes((prev) => ({
      ...prev,
      [qId]: timeSpent,
    }));
  };

  const saveAnswer = async (qId: string, selectedAnswer: string, correct: boolean, timeSpent: number) => {
    if (!user || !sessionId) return;

    const questionBigInt = questions.find((q) => q.id.toString() === qId)?.id;

    await supabase.from('user_answers').insert({
      session_id: sessionId,
      user_id: user.id,
      question_id: questionBigInt,
      selected_answer: selectedAnswer,
      is_correct: correct,
      was_marked_for_review: markedForReview.has(qId),
      time_spent_sec: timeSpent,
    });

    if (!correct) {
      const { data: existing } = await supabase
        .from('mistake_library')
        .select('times_incorrect')
        .eq('user_id', user.id)
        .eq('question_id', questionBigInt)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('mistake_library')
          .update({
            times_incorrect: existing.times_incorrect + 1,
            last_attempted: new Date().toISOString(),
          })
          .eq('user_id', user.id)
          .eq('question_id', questionBigInt);
      } else {
        await supabase.from('mistake_library').insert({
          user_id: user.id,
          question_id: questionBigInt,
          times_incorrect: 1,
          last_attempted: new Date().toISOString(),
        });
      }
    }
  };

  const handleNext = () => {
    setShowFeedback(false);
    setIsCorrect(false);

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    } else {
      completeSession();
    }
  };

  const completeSession = async () => {
    if (!sessionId || !user) return;

    const correctCount = Object.entries(answers).filter(([qId, answer]) => {
      const question = questions.find((q) => q.id.toString() === qId);
      return question && answer === question.answer;
    }).length;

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
        was_auto_submitted: false,
        share_token: shareToken,
      })
      .eq('id', sessionId);

    onComplete(sessionId);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-green-900 text-xl mb-4">Loading {subject} practice...</div>
          <div className="text-gray-600">Generating 48 questions for practice</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-lg shadow-xl">
          <AlertCircle className="w-16 h-16 text-red-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-red-900 mb-2">Unable to Start Practice</h2>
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
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center">
        <div className="text-green-900 text-xl">No questions available</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50">
      <Watermark />

      <div className="bg-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold text-green-900">
                {subject} CSCA Practice - PRACTICE MODE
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
                    showPinyin ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  <Languages className="w-4 h-4 inline mr-1" />
                  Pinyin
                </button>
                <button
                  onClick={() => setShowEnglish(!showEnglish)}
                  className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                    showEnglish ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700'
                  }`}
                >
                  <Languages className="w-4 h-4 inline mr-1" />
                  English
                </button>
              </div>

              <div className="flex items-center space-x-2 px-4 py-2 rounded-lg bg-purple-100 text-purple-700">
                <Clock className="w-5 h-5" />
                <div className="text-right">
                  <div className="text-xs font-medium">Time on Question</div>
                  <div className="font-mono font-bold">{formatTime(elapsed)}</div>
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
              const isCorrectOption = showFeedback && option === currentQuestion.answer;
              const isWrongOption = showFeedback && isSelected && !isCorrectOption;

              return (
                <div
                  key={option}
                  className={`border-2 rounded-lg p-4 transition-all ${
                    hasAnswered
                      ? 'cursor-not-allowed'
                      : 'cursor-pointer hover:border-gray-400'
                  } ${
                    isCorrectOption
                      ? 'border-green-600 bg-green-50'
                      : isWrongOption
                      ? 'border-red-600 bg-red-50'
                      : isSelected
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200'
                  }`}
                  onClick={() => !hasAnswered && handleAnswerSelect(option)}
                >
                  <label className={`flex items-center ${hasAnswered ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                    <input
                      type="radio"
                      name={questionId}
                      value={option}
                      checked={isSelected}
                      disabled={hasAnswered}
                      onChange={() => {}}
                      className="w-5 h-5 text-blue-600 mr-3"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-gray-900">
                          {option}. {currentQuestion[optZh] as string}
                        </span>
                        {isCorrectOption && <CheckCircle className="w-6 h-6 text-green-600" />}
                        {isWrongOption && <XCircle className="w-6 h-6 text-red-600" />}
                      </div>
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

          {showFeedback && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-6 p-6 rounded-lg border-2 ${
                isCorrect
                  ? 'bg-green-50 border-green-300'
                  : 'bg-red-50 border-red-300'
              }`}
            >
              <div className="flex items-start gap-3 mb-4">
                {isCorrect ? (
                  <CheckCircle className="w-8 h-8 text-green-600 flex-shrink-0" />
                ) : (
                  <XCircle className="w-8 h-8 text-red-600 flex-shrink-0" />
                )}
                <div>
                  <h4 className={`font-bold text-lg ${isCorrect ? 'text-green-900' : 'text-red-900'}`}>
                    {isCorrect ? 'Correct!' : 'Incorrect'}
                  </h4>
                  <p className={`text-sm ${isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                    {isCorrect
                      ? 'Great job! Your answer is correct.'
                      : `The correct answer is ${currentQuestion.answer}.`}
                  </p>
                </div>
              </div>

              <div className="border-t border-gray-300 pt-4">
                <div className="flex items-center gap-2 mb-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  <h5 className="font-semibold text-gray-900">Explanation</h5>
                </div>
                <div className="space-y-2">
                  {currentQuestion.explanation_zh && (
                    <p className="text-gray-800">{currentQuestion.explanation_zh}</p>
                  )}
                  {showPinyin && currentQuestion.explanation_py && (
                    <p className="text-gray-600 italic">{currentQuestion.explanation_py}</p>
                  )}
                  {showEnglish && currentQuestion.explanation_en && (
                    <p className="text-blue-700">{currentQuestion.explanation_en}</p>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          <div className="mt-6 flex justify-between items-center">
            <button
              onClick={() =>
                setMarkedForReview((prev) => {
                  const updated = new Set(prev);
                  if (updated.has(questionId!)) {
                    updated.delete(questionId!);
                  } else {
                    updated.add(questionId!);
                  }
                  return updated;
                })
              }
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                markedForReview.has(questionId!)
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <Flag className="w-5 h-5" />
              <span>{markedForReview.has(questionId!) ? 'Marked' : 'Mark for Review'}</span>
            </button>

            {hasAnswered && (
              <button
                onClick={handleNext}
                className="flex items-center space-x-2 px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                <span>{currentQuestionIndex === questions.length - 1 ? 'Finish Practice' : 'Next Question'}</span>
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </motion.div>

        <div className="bg-white rounded-lg shadow-xl p-6">
          <h4 className="font-semibold text-gray-900 mb-3">Question Navigator</h4>
          <div className="grid grid-cols-12 gap-2">
            {questions.map((q, idx) => {
              const qId = q.id.toString();
              const isAnswered = !!answers[qId];
              const isMarked = markedForReview.has(qId);
              const isCurrent = idx === currentQuestionIndex;
              const wasCorrect = isAnswered && answers[qId] === q.answer;

              return (
                <button
                  key={qId}
                  onClick={() => {
                    if (idx <= currentQuestionIndex) {
                      setCurrentQuestionIndex(idx);
                      setShowFeedback(false);
                    }
                  }}
                  disabled={idx > currentQuestionIndex}
                  className={`w-10 h-10 rounded font-semibold transition-all ${
                    isCurrent
                      ? 'bg-green-600 text-white ring-2 ring-green-300'
                      : isAnswered && !wasCorrect
                      ? 'bg-red-100 text-red-800 hover:bg-red-200'
                      : isAnswered && wasCorrect
                      ? 'bg-green-100 text-green-800 hover:bg-green-200'
                      : isMarked
                      ? 'bg-yellow-100 text-yellow-800 hover:bg-yellow-200'
                      : idx > currentQuestionIndex
                      ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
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
