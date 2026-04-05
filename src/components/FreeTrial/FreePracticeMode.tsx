import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { checkUserAccess, incrementFreeQuestions, getFreeQuestionsStatus } from '../../lib/freeTrialAccess';
import { FreeTrialPaywall } from './FreeTrialPaywall';
import { CheckCircle, XCircle, Lock, Loader2 } from 'lucide-react';
import { AccessDeniedModal } from '../Exam/AccessDeniedModal';

interface Question {
  id: string;
  english_text: string;
  option_a_english: string;
  option_b_english: string;
  option_c_english: string;
  option_d_english: string;
  correct_answer: string;
  explanation_english: string;
  category: string;
}

export function FreePracticeMode() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [hasAnswered, setHasAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [questionsUsed, setQuestionsUsed] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showAccessDenied, setShowAccessDenied] = useState(false);
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      initializePracticeMode();
    } else {
      setShowAccessDenied(true);
      setLoading(false);
    }
  }, [user]);

  const initializePracticeMode = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const accessCheck = await checkUserAccess(user.id);

      if (accessCheck.access === 'none') {
        setShowPaywall(true);
        setLoading(false);
        return;
      }

      if (accessCheck.access === 'subscribed') {
        setShowAccessDenied(true);
        setLoading(false);
        return;
      }

      const status = await getFreeQuestionsStatus(user.id);
      setQuestionsUsed(status.used);

      if (status.exhausted) {
        setShowPaywall(true);
        setLoading(false);
        return;
      }

      const previousAnswers = await loadPreviousAnswers();
      setUsedQuestionIds(previousAnswers);

      await loadNextQuestion(previousAnswers);
    } catch (error) {
      console.error('Error initializing practice mode:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadPreviousAnswers = async (): Promise<string[]> => {
    if (!user) return [];

    try {
      const { data } = await supabase
        .from('user_answers')
        .select('question_id')
        .eq('user_id', user.id)
        .not('question_id', 'is', null);

      return data ? data.map(a => a.question_id) : [];
    } catch (error) {
      console.error('Error loading previous answers:', error);
      return [];
    }
  };

  const loadNextQuestion = async (excludeIds: string[]) => {
    try {
      let query = supabase
        .from('question_bank')
        .select('*')
        .eq('difficulty', 'Easy')
        .eq('is_active', true);

      if (excludeIds.length > 0) {
        query = query.not('id', 'in', `(${excludeIds.map(id => `'${id}'`).join(',')})`);
      }

      const { data, error } = await query.limit(20);

      if (error) throw error;

      if (!data || data.length === 0) {
        setShowPaywall(true);
        return;
      }

      const randomQuestion = data[Math.floor(Math.random() * data.length)];
      setCurrentQuestion(randomQuestion);
      setSelectedAnswer(null);
      setHasAnswered(false);
    } catch (error) {
      console.error('Error loading question:', error);
    }
  };

  const handleAnswerSelect = (answer: string) => {
    if (hasAnswered) return;
    setSelectedAnswer(answer);
  };

  const handleSubmitAnswer = async () => {
    if (!selectedAnswer || !currentQuestion || !user || hasAnswered) return;

    const correct = selectedAnswer === currentQuestion.correct_answer;
    setIsCorrect(correct);
    setHasAnswered(true);

    if (correct) {
      setTotalCorrect(prev => prev + 1);
    }

    try {
      await supabase.from('user_answers').insert({
        user_id: user.id,
        question_id: currentQuestion.id,
        selected_answer: selectedAnswer,
        is_correct: correct,
        answered_at: new Date().toISOString()
      });

      const success = await incrementFreeQuestions(user.id);

      if (success) {
        const newUsed = questionsUsed + 1;
        setQuestionsUsed(newUsed);

        if (newUsed >= 10) {
          setTimeout(() => {
            setShowPaywall(true);
          }, 2000);
        }
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
    }
  };

  const handleNextQuestion = () => {
    if (!currentQuestion) return;

    const newUsedIds = [...usedQuestionIds, currentQuestion.id];
    setUsedQuestionIds(newUsedIds);
    loadNextQuestion(newUsedIds);
  };

  if (showAccessDenied) {
    return (
      <AccessDeniedModal
        onClose={() => window.location.href = '/'}
        message="Free practice is only for new users. Please use the full exam mode with your subscription."
      />
    );
  }

  if (showPaywall) {
    return (
      <FreeTrialPaywall
        correctAnswers={totalCorrect}
        totalQuestions={questionsUsed}
      />
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">Loading your free practice questions...</p>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">No questions available</p>
        </div>
      </div>
    );
  }

  const options = [
    { key: 'A', text: currentQuestion.option_a_english },
    { key: 'B', text: currentQuestion.option_b_english },
    { key: 'C', text: currentQuestion.option_c_english },
    { key: 'D', text: currentQuestion.option_d_english }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Progress Bar */}
        <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              Free Questions Progress
            </span>
            <span className="text-sm font-bold text-blue-600">
              {questionsUsed}/10 used
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all duration-300"
              style={{ width: `${(questionsUsed / 10) * 100}%` }}
            />
          </div>
          <div className="mt-2 text-sm text-gray-600">
            {totalCorrect} correct answers so far
          </div>
        </div>

        {/* Question Card */}
        <div className="bg-white rounded-xl shadow-lg p-8 mb-6">
          <div className="mb-6">
            <div className="text-sm text-gray-500 mb-2">
              Category: {currentQuestion.category || 'General'}
            </div>
            <h2 className="text-2xl font-bold text-gray-900 leading-relaxed">
              {currentQuestion.english_text}
            </h2>
          </div>

          {/* Options */}
          <div className="space-y-3 mb-6">
            {options.map((option) => {
              const isSelected = selectedAnswer === option.key;
              const isCorrectAnswer = hasAnswered && option.key === currentQuestion.correct_answer;
              const isWrongAnswer = hasAnswered && isSelected && !isCorrectAnswer;

              return (
                <button
                  key={option.key}
                  onClick={() => handleAnswerSelect(option.key)}
                  disabled={hasAnswered}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    isCorrectAnswer
                      ? 'border-green-500 bg-green-50'
                      : isWrongAnswer
                      ? 'border-red-500 bg-red-50'
                      : isSelected
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-blue-300 hover:bg-gray-50'
                  } ${hasAnswered ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                          isCorrectAnswer
                            ? 'bg-green-500 text-white'
                            : isWrongAnswer
                            ? 'bg-red-500 text-white'
                            : isSelected
                            ? 'bg-blue-500 text-white'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {option.key}
                      </div>
                      <span className="text-gray-900">{option.text}</span>
                    </div>
                    {hasAnswered && isCorrectAnswer && (
                      <CheckCircle className="w-6 h-6 text-green-500" />
                    )}
                    {hasAnswered && isWrongAnswer && (
                      <XCircle className="w-6 h-6 text-red-500" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Explanation (Blurred for free users) */}
          {hasAnswered && currentQuestion.explanation_english && (
            <div className="relative bg-gray-50 rounded-lg p-6 border-2 border-gray-200">
              <div className="absolute inset-0 bg-white/80 backdrop-blur-md flex items-center justify-center rounded-lg z-10">
                <div className="text-center">
                  <Lock className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-gray-700 font-medium">Upgrade to see full explanation</p>
                </div>
              </div>
              <div className="blur-sm select-none">
                <h3 className="font-bold text-gray-900 mb-2">Explanation:</h3>
                <p className="text-gray-700">{currentQuestion.explanation_english}</p>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6">
            {!hasAnswered ? (
              <button
                onClick={handleSubmitAnswer}
                disabled={!selectedAnswer}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-bold py-4 rounded-lg transition-colors"
              >
                Submit Answer
              </button>
            ) : (
              <div className="space-y-3">
                <div
                  className={`p-4 rounded-lg text-center font-medium ${
                    isCorrect
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  {isCorrect ? 'Correct!' : 'Incorrect'}
                </div>
                {questionsUsed < 10 && (
                  <button
                    onClick={handleNextQuestion}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-lg transition-colors"
                  >
                    Next Question ({10 - questionsUsed} remaining)
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
