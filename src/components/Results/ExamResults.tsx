import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import {
  Trophy,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Languages,
  BookOpen,
  Share2,
} from 'lucide-react';
import { ShareableResultCard } from '../SocialShare/ShareableResultCard';

interface ExamResultsProps {
  sessionId: string;
  onClose: () => void;
}

interface QuestionResult {
  id: bigint;
  question_zh: string;
  question_py: string | null;
  question_en: string | null;
  opt_a_zh: string;
  opt_a_py: string | null;
  opt_a_en: string | null;
  opt_b_zh: string;
  opt_b_py: string | null;
  opt_b_en: string | null;
  opt_c_zh: string;
  opt_c_py: string | null;
  opt_c_en: string | null;
  opt_d_zh: string;
  opt_d_py: string | null;
  opt_d_en: string | null;
  answer: string;
  explanation_zh: string | null;
  explanation_py: string | null;
  explanation_en: string | null;
  topic: string;
  difficulty: string;
  selected_answer: string | null;
  is_correct: boolean;
  time_spent_seconds: number;
}

interface BreakdownCell {
  correct: number;
  total: number;
}

export function ExamResults({ sessionId, onClose }: ExamResultsProps) {
  const { user } = useAuth();
  const [sessionData, setSessionData] = useState<any>(null);
  const [questionResults, setQuestionResults] = useState<QuestionResult[]>([]);
  const [breakdown, setBreakdown] = useState<Record<string, Record<string, BreakdownCell>>>({});
  const [loading, setLoading] = useState(true);
  const [showPinyin, setShowPinyin] = useState(false);
  const [showEnglish, setShowEnglish] = useState(false);
  const [expandedQuestion, setExpandedQuestion] = useState<string | null>(null);
  const [userName, setUserName] = useState('CSCA Student');

  useEffect(() => {
    if (user) {
      loadResults();
    }
  }, [user, sessionId]);

  const loadResults = async () => {
    if (!user) return;

    try {
      const { data: session } = await supabase
        .from('exam_sessions')
        .select('*')
        .eq('id', sessionId)
        .single();

      if (!session) {
        throw new Error('Session not found');
      }

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle();

      if (profile?.full_name) {
        setUserName(profile.full_name);
      }

      const { data: answers } = await supabase
        .from('user_answers')
        .select('question_id, selected_answer, is_correct, time_spent_seconds')
        .eq('session_id', sessionId);

      const questionIds = answers?.map((a) => a.question_id) || [];

      const { data: questions } = await supabase
        .from('question_bank')
        .select('*')
        .in('id', questionIds);

      const results: QuestionResult[] = (questions || []).map((q) => {
        const answer = answers?.find((a) => a.question_id === q.id);
        return {
          ...q,
          selected_answer: answer?.selected_answer || null,
          is_correct: answer?.is_correct || false,
          time_spent_seconds: answer?.time_spent_seconds || 0,
        };
      });

      const breakdownData: Record<string, Record<string, BreakdownCell>> = {};

      results.forEach((q) => {
        if (!breakdownData[q.topic]) {
          breakdownData[q.topic] = {};
        }
        if (!breakdownData[q.topic][q.difficulty]) {
          breakdownData[q.topic][q.difficulty] = { correct: 0, total: 0 };
        }
        breakdownData[q.topic][q.difficulty].total += 1;
        if (q.is_correct) {
          breakdownData[q.topic][q.difficulty].correct += 1;
        }
      });

      setSessionData(session);
      setQuestionResults(results);
      setBreakdown(breakdownData);
      setLoading(false);
    } catch (error) {
      console.error('Error loading results:', error);
      setLoading(false);
    }
  };

  const calculateDifficultyBreakdown = () => {
    const difficultyBreakdown = {
      Easy: { correct: 0, total: 0 },
      Medium: { correct: 0, total: 0 },
      Hard: { correct: 0, total: 0 },
    };

    questionResults.forEach((q) => {
      const difficulty = q.difficulty as 'Easy' | 'Medium' | 'Hard';
      if (difficultyBreakdown[difficulty]) {
        difficultyBreakdown[difficulty].total += 1;
        if (q.is_correct) {
          difficultyBreakdown[difficulty].correct += 1;
        }
      }
    });

    return difficultyBreakdown;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 flex items-center justify-center">
        <div className="text-blue-900 text-xl">Loading results...</div>
      </div>
    );
  }

  if (!sessionData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center">
        <div className="text-red-900 text-xl">Session not found</div>
      </div>
    );
  }

  const scorePercentage = sessionData.score_percentage || 0;
  const predictedScore = sessionData.predicted_csca_score || 0;
  const wasAutoSubmitted = sessionData.was_auto_submitted || false;
  const tabSwitchCount = sessionData.tab_switch_count || 0;
  const examMode = sessionData.exam_mode || 'exam';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {wasAutoSubmitted && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-red-600 text-white p-4 rounded-lg mb-6 flex items-center gap-3"
          >
            <AlertTriangle className="w-6 h-6 flex-shrink-0" />
            <div>
              <p className="font-bold">Sesi ini dikumpulkan otomatis</p>
              <p className="text-sm">
                Tab switch violations: {tabSwitchCount}
              </p>
            </div>
          </motion.div>
        )}

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-6">
          <div className="text-center mb-8">
            <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h1 className="text-4xl font-bold text-gray-900 mb-2">Exam Results</h1>
            <p className="text-gray-600">
              {examMode === 'exam' ? 'Exam Mode' : 'Practice Mode'}
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 text-center">
              <h3 className="text-sm font-medium text-blue-700 mb-2">Score</h3>
              <p className="text-4xl font-bold text-blue-900">{scorePercentage.toFixed(1)}%</p>
              <p className="text-sm text-blue-600 mt-2">
                {sessionData.correct_answers} / {sessionData.total_questions} correct
              </p>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 text-center">
              <h3 className="text-sm font-medium text-purple-700 mb-2">Predicted CSCA Score</h3>
              <p className="text-4xl font-bold text-purple-900">{predictedScore.toFixed(0)}</p>
              <p className="text-sm text-purple-600 mt-2">out of 10,000</p>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 text-center">
              <h3 className="text-sm font-medium text-green-700 mb-2">Performance</h3>
              <p className="text-4xl font-bold text-green-900">
                {scorePercentage >= 80 ? 'Excellent' : scorePercentage >= 60 ? 'Good' : 'Keep Practicing'}
              </p>
              <TrendingUp className="w-8 h-8 text-green-600 mx-auto mt-2" />
            </div>
          </div>

          <div className="border-t border-gray-200 pt-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Breakdown by Topic & Difficulty</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-4 py-3 text-left font-semibold text-gray-700">Topic</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-700">Easy</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-700">Medium</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-700">Hard</th>
                    <th className="px-4 py-3 text-center font-semibold text-gray-700">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(breakdown).map(([topic, difficulties]) => {
                    const total = Object.values(difficulties).reduce(
                      (sum, cell) => sum + cell.total,
                      0
                    );
                    const correct = Object.values(difficulties).reduce(
                      (sum, cell) => sum + cell.correct,
                      0
                    );
                    const percentage = ((correct / total) * 100).toFixed(0);

                    return (
                      <tr key={topic} className="border-b border-gray-200 hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-900">{topic}</td>
                        <td className="px-4 py-3 text-center">
                          {difficulties.Easy ? (
                            <span
                              className={`inline-block px-2 py-1 rounded ${
                                difficulties.Easy.correct === difficulties.Easy.total
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {difficulties.Easy.correct}/{difficulties.Easy.total}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {difficulties.Medium ? (
                            <span
                              className={`inline-block px-2 py-1 rounded ${
                                difficulties.Medium.correct === difficulties.Medium.total
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {difficulties.Medium.correct}/{difficulties.Medium.total}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {difficulties.Hard ? (
                            <span
                              className={`inline-block px-2 py-1 rounded ${
                                difficulties.Hard.correct === difficulties.Hard.total
                                  ? 'bg-green-100 text-green-800'
                                  : 'bg-yellow-100 text-yellow-800'
                              }`}
                            >
                              {difficulties.Hard.correct}/{difficulties.Hard.total}
                            </span>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center font-bold">
                          {correct}/{total} ({percentage}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Question Review</h2>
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
          </div>

          <div className="space-y-4">
            {questionResults.map((q, idx) => {
              const qId = q.id.toString();
              const isExpanded = expandedQuestion === qId;
              const isSlowAnswer = q.time_spent_seconds > 90;

              return (
                <div
                  key={qId}
                  className={`border-2 rounded-lg ${
                    q.is_correct ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
                  }`}
                >
                  <div
                    className="p-4 cursor-pointer"
                    onClick={() => setExpandedQuestion(isExpanded ? null : qId)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3 flex-1">
                        {q.is_correct ? (
                          <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-1" />
                        ) : (
                          <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-1" />
                        )}
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">
                            Question {idx + 1}: {q.question_zh}
                          </p>
                          <div className="flex items-center gap-4 mt-2 text-sm text-gray-600">
                            <span className="px-2 py-1 bg-white rounded">
                              {q.topic}
                            </span>
                            <span className="px-2 py-1 bg-white rounded">
                              {q.difficulty}
                            </span>
                            <span
                              className={`flex items-center gap-1 px-2 py-1 rounded ${
                                isSlowAnswer ? 'bg-yellow-100 text-yellow-800' : 'bg-white'
                              }`}
                            >
                              <Clock className="w-4 h-4" />
                              {q.time_spent_seconds}s
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="border-t border-gray-300 p-4 bg-white"
                    >
                      <div className="space-y-4">
                        {showPinyin && q.question_py && (
                          <p className="text-gray-600 italic">{q.question_py}</p>
                        )}
                        {showEnglish && q.question_en && (
                          <p className="text-blue-700">{q.question_en}</p>
                        )}

                        <div className="grid grid-cols-1 gap-2">
                          {['A', 'B', 'C', 'D'].map((option) => {
                            const optZh = `opt_${option.toLowerCase()}_zh` as keyof QuestionResult;
                            const optPy = `opt_${option.toLowerCase()}_py` as keyof QuestionResult;
                            const optEn = `opt_${option.toLowerCase()}_en` as keyof QuestionResult;
                            const isCorrectOption = option === q.answer;
                            const isSelectedOption = option === q.selected_answer;

                            return (
                              <div
                                key={option}
                                className={`p-3 rounded border-2 ${
                                  isCorrectOption
                                    ? 'border-green-500 bg-green-50'
                                    : isSelectedOption
                                    ? 'border-red-500 bg-red-50'
                                    : 'border-gray-200'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold">
                                    {option}. {q[optZh] as string}
                                  </span>
                                  {isCorrectOption && (
                                    <span className="text-green-600 text-sm font-bold">Correct</span>
                                  )}
                                  {isSelectedOption && !isCorrectOption && (
                                    <span className="text-red-600 text-sm font-bold">Your Answer</span>
                                  )}
                                </div>
                                {showPinyin && q[optPy] && (
                                  <p className="text-sm text-gray-500 italic mt-1">{q[optPy] as string}</p>
                                )}
                                {showEnglish && q[optEn] && (
                                  <p className="text-sm text-gray-600 mt-1">{q[optEn] as string}</p>
                                )}
                              </div>
                            );
                          })}
                        </div>

                        {(q.explanation_zh || q.explanation_en || q.explanation_py) && (
                          <div className="border-t border-gray-300 pt-4">
                            <div className="flex items-center gap-2 mb-2">
                              <BookOpen className="w-5 h-5 text-blue-600" />
                              <h5 className="font-semibold text-gray-900">Explanation</h5>
                            </div>
                            <div className="space-y-2">
                              {q.explanation_zh && <p className="text-gray-800">{q.explanation_zh}</p>}
                              {showPinyin && q.explanation_py && (
                                <p className="text-gray-600 italic">{q.explanation_py}</p>
                              )}
                              {showEnglish && q.explanation_en && (
                                <p className="text-blue-700">{q.explanation_en}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {sessionData.share_token && (
          <div className="mt-8">
            <div className="bg-white rounded-2xl shadow-xl p-8">
              <div className="flex items-center gap-3 mb-6">
                <Share2 className="w-6 h-6 text-blue-600" />
                <h2 className="text-2xl font-bold text-gray-900">Share Your Results</h2>
              </div>

              <ShareableResultCard
                userName={userName}
                subject={sessionData.set_id?.includes('Math') ? 'Mathematics' : sessionData.set_id?.includes('Chem') ? 'Chemistry' : 'Physics'}
                score={scorePercentage}
                predictedScore={predictedScore}
                easyCorrect={calculateDifficultyBreakdown().Easy.correct}
                easyTotal={calculateDifficultyBreakdown().Easy.total}
                mediumCorrect={calculateDifficultyBreakdown().Medium.correct}
                mediumTotal={calculateDifficultyBreakdown().Medium.total}
                hardCorrect={calculateDifficultyBreakdown().Hard.correct}
                hardTotal={calculateDifficultyBreakdown().Hard.total}
                shareToken={sessionData.share_token}
                testDate={new Date(sessionData.submitted_at).toLocaleDateString('id-ID', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              />
            </div>
          </div>
        )}

        <div className="mt-6 text-center">
          <button
            onClick={onClose}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
