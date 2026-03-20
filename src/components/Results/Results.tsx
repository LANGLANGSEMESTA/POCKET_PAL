import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import SocialShare from '../SocialShare/SocialShare';
import { ChatGPTHelper } from '../Exam/ChatGPTHelper';
import {
  Trophy,
  TrendingUp,
  Clock,
  Target,
  Award,
  ArrowLeft,
  CheckCircle,
  XCircle,
  Eye,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';

interface SessionData {
  id: string;
  started_at: string;
  score_percentage: number;
  predicted_csca_score: number;
  correct_answers: number;
  total_questions: number;
  set_id: string;
  share_token: string;
  university_name?: string;
  major_name?: string;
  university_logo_url?: string;
  question_sets: {
    title: string;
    set_number: number;
  };
}

interface CategoryPerformance {
  category: string;
  score: number;
}

interface QuestionDetail {
  id: string;
  question_number: number;
  chinese_text: string;
  english_text: string | null;
  option_a_chinese: string;
  option_a_english: string | null;
  option_b_chinese: string;
  option_b_english: string | null;
  option_c_chinese: string;
  option_c_english: string | null;
  option_d_chinese: string;
  option_d_english: string | null;
  correct_answer: string;
  user_answer: string;
  is_correct: boolean;
}

interface ResultsProps {
  sessionId?: string;
  onBack: () => void;
  onReview?: (sessionId: string) => void;
}

export function Results({ sessionId, onBack }: ResultsProps) {
  const { user } = useAuth();
  const [currentSession, setCurrentSession] = useState<SessionData | null>(null);
  const [allSessions, setAllSessions] = useState<SessionData[]>([]);
  const [categoryPerformance, setCategoryPerformance] = useState<CategoryPerformance[]>([]);
  const [userRank, setUserRank] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [questionDetails, setQuestionDetails] = useState<QuestionDetail[]>([]);
  const [showReview, setShowReview] = useState(false);

  useEffect(() => {
    loadResults();
  }, [sessionId, user]);

  const loadResults = async () => {
    if (!user) return;

    if (sessionId) {
      const { data: session } = await supabase
        .from('exam_sessions')
        .select(
          `
          *,
          question_sets (
            title,
            set_number
          )
        `
        )
        .eq('id', sessionId)
        .single();

      setCurrentSession(session);

      if (session?.id) {
        const { data: rankData } = await supabase.rpc('get_user_rank', {
          p_session_id: session.id,
        });
        if (rankData) {
          setUserRank(rankData);
        }
      }

      const { data: answers } = await supabase
        .from('user_answers')
        .select(
          `
          *,
          questions (
            category,
            question_number,
            chinese_text,
            english_text,
            option_a_chinese,
            option_a_english,
            option_b_chinese,
            option_b_english,
            option_c_chinese,
            option_c_english,
            option_d_chinese,
            option_d_english,
            correct_answer
          )
        `
        )
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true });

      if (answers) {
        const categoryMap: Record<string, { correct: number; total: number }> = {};

        const details: QuestionDetail[] = answers.map((answer: any) => ({
          id: answer.id,
          question_number: answer.questions.question_number,
          chinese_text: answer.questions.chinese_text,
          english_text: answer.questions.english_text,
          option_a_chinese: answer.questions.option_a_chinese,
          option_a_english: answer.questions.option_a_english,
          option_b_chinese: answer.questions.option_b_chinese,
          option_b_english: answer.questions.option_b_english,
          option_c_chinese: answer.questions.option_c_chinese,
          option_c_english: answer.questions.option_c_english,
          option_d_chinese: answer.questions.option_d_chinese,
          option_d_english: answer.questions.option_d_english,
          correct_answer: answer.questions.correct_answer,
          user_answer: answer.selected_answer,
          is_correct: answer.is_correct,
        }));

        setQuestionDetails(details);

        answers.forEach((answer: { is_correct: boolean; questions: { category: string } }) => {
          const category = answer.questions.category || 'General';
          if (!categoryMap[category]) {
            categoryMap[category] = { correct: 0, total: 0 };
          }
          categoryMap[category].total++;
          if (answer.is_correct) {
            categoryMap[category].correct++;
          }
        });

        const perfData = Object.entries(categoryMap).map(([category, data]) => ({
          category,
          score: Math.round((data.correct / data.total) * 100),
        }));

        setCategoryPerformance(perfData);
      }
    }

    const { data: sessions } = await supabase
      .from('exam_sessions')
      .select(
        `
        *,
        question_sets (
          title,
          set_number
        )
      `
      )
      .eq('user_id', user.id)
      .eq('completed', true)
      .order('started_at', { ascending: false })
      .limit(10);

    setAllSessions(sessions || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-black text-xl">Loading results...</div>
      </div>
    );
  }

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

  const progressData = allSessions.map((session, idx) => ({
    session: `#${allSessions.length - idx}`,
    score: session.score_percentage,
    predicted: session.predicted_csca_score,
  }));

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={onBack}
              className="flex items-center space-x-2 text-gray-700 hover:text-black transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </button>
            <h1 className="text-2xl font-bold text-black">Performance Analytics</h1>
            <div className="w-32" />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {currentSession && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="bg-white rounded-lg shadow-2xl overflow-hidden">
              <div className="bg-[#A60D1A] p-8 text-white">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <Trophy className="w-12 h-12 text-[#d4af37]" />
                    <div>
                      <h2 className="text-3xl font-bold">Exam Complete!</h2>
                      <p className="text-gray-200">
                        {currentSession.question_sets?.title || 'Practice Set'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-300">Predicted CSCA Score</p>
                    <p className="text-4xl font-bold text-[#d4af37]">
                      {Math.round(currentSession.predicted_csca_score || 0)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 p-8">
                <div className={`border-2 rounded-lg p-6 ${getScoreBg(currentSession.score_percentage)}`}>
                  <div className="flex items-center justify-between mb-2">
                    <Target className="w-8 h-8 text-gray-600" />
                    <span className={`text-3xl font-bold ${getScoreColor(currentSession.score_percentage)}`}>
                      {Math.round(currentSession.score_percentage)}%
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Overall Score</p>
                </div>

                <div className="border-2 border-gray-200 rounded-lg p-6 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                    <span className="text-3xl font-bold text-gray-900">
                      {currentSession.correct_answers}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Correct Answers</p>
                </div>

                <div className="border-2 border-gray-200 rounded-lg p-6 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <XCircle className="w-8 h-8 text-red-600" />
                    <span className="text-3xl font-bold text-gray-900">
                      {currentSession.total_questions - currentSession.correct_answers}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Incorrect Answers</p>
                </div>

                <div className="border-2 border-gray-200 rounded-lg p-6 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <Clock className="w-8 h-8 text-blue-600" />
                    <span className="text-3xl font-bold text-gray-900">
                      {currentSession.total_questions}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-gray-700">Total Questions</p>
                </div>
              </div>

              {categoryPerformance.length > 0 && (
                <div className="p-8 border-t-2 border-gray-100">
                  <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                    <Award className="w-6 h-6 mr-2 text-[#d4af37]" />
                    Category Performance Analysis
                  </h3>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={categoryPerformance}>
                        <PolarGrid stroke="#cbd5e0" />
                        <PolarAngleAxis dataKey="category" tick={{ fill: '#1a365d', fontSize: 12 }} />
                        <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#718096' }} />
                        <Radar
                          name="Performance"
                          dataKey="score"
                          stroke="#1a365d"
                          fill="#d4af37"
                          fillOpacity={0.6}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {currentSession && currentSession.share_token && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mb-8"
          >
            <SocialShare
              score={currentSession.score_percentage}
              rank={userRank}
              shareToken={currentSession.share_token}
              universityName={currentSession.university_name}
              majorName={currentSession.major_name}
              universityImageUrl={currentSession.university_logo_url}
            />
          </motion.div>
        )}

        {questionDetails.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="mb-8"
          >
            <div className="bg-white rounded-lg shadow-2xl overflow-hidden">
              <button
                onClick={() => setShowReview(!showReview)}
                className="w-full p-6 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <BookOpen className="w-6 h-6 text-black" />
                  <div className="text-left">
                    <h3 className="text-2xl font-bold text-gray-900">Question Review</h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Review your answers and get AI explanations for mistakes
                    </p>
                  </div>
                </div>
                {showReview ? (
                  <ChevronUp className="w-6 h-6 text-gray-600" />
                ) : (
                  <ChevronDown className="w-6 h-6 text-gray-600" />
                )}
              </button>

              {showReview && (
                <div className="border-t">
                  <div className="p-6 space-y-4">
                    {questionDetails.map((question, index) => (
                      <div
                        key={question.id}
                        className={`border-2 rounded-lg p-5 ${
                          question.is_correct
                            ? 'border-green-200 bg-green-50'
                            : 'border-red-200 bg-red-50'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex-1">
                            <div className="flex items-center space-x-3 mb-3">
                              <span className="text-sm font-bold text-gray-600">
                                Question #{question.question_number}
                              </span>
                              {question.is_correct ? (
                                <div className="flex items-center space-x-1 text-green-700">
                                  <CheckCircle className="w-5 h-5" />
                                  <span className="text-sm font-semibold">Correct</span>
                                </div>
                              ) : (
                                <div className="flex items-center space-x-1 text-red-700">
                                  <XCircle className="w-5 h-5" />
                                  <span className="text-sm font-semibold">Incorrect</span>
                                </div>
                              )}
                            </div>

                            <p className="text-lg text-gray-900 font-medium mb-2">
                              {question.chinese_text}
                            </p>
                            {question.english_text && (
                              <p className="text-sm text-gray-600 mb-4">{question.english_text}</p>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                              {['A', 'B', 'C', 'D'].map((option) => {
                                const optionKey = `option_${option.toLowerCase()}` as const;
                                const chineseKey = `${optionKey}_chinese` as keyof QuestionDetail;
                                const englishKey = `${optionKey}_english` as keyof QuestionDetail;
                                const isUserAnswer = question.user_answer === option;
                                const isCorrectAnswer = question.correct_answer === option;

                                return (
                                  <div
                                    key={option}
                                    className={`p-3 rounded-lg border-2 ${
                                      isCorrectAnswer
                                        ? 'border-green-500 bg-green-100'
                                        : isUserAnswer && !question.is_correct
                                        ? 'border-red-500 bg-red-100'
                                        : 'border-gray-200 bg-white'
                                    }`}
                                  >
                                    <div className="flex items-start space-x-2">
                                      <span className="font-bold text-gray-700">{option}.</span>
                                      <div className="flex-1">
                                        <p className="text-gray-900">
                                          {String(question[chineseKey])}
                                        </p>
                                        {question[englishKey] && (
                                          <p className="text-sm text-gray-600">
                                            {String(question[englishKey])}
                                          </p>
                                        )}
                                      </div>
                                      {isCorrectAnswer && (
                                        <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
                                      )}
                                      {isUserAnswer && !question.is_correct && (
                                        <XCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {!question.is_correct && (
                              <div className="flex items-center space-x-3 pt-3 border-t border-gray-300">
                                <ChatGPTHelper
                                  question={question}
                                  userAnswer={question.user_answer}
                                  questionNumber={question.question_number}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {allSessions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-lg shadow-2xl p-8 mb-8"
          >
            <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
              <TrendingUp className="w-6 h-6 mr-2 text-black" />
              Progress Over Time
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={progressData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="session" tick={{ fill: '#4a5568' }} />
                  <YAxis tick={{ fill: '#4a5568' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '2px solid #1a365d',
                      borderRadius: '8px',
                    }}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score %"
                    stroke="#1a365d"
                    strokeWidth={3}
                    dot={{ fill: '#1a365d', r: 5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    name="Predicted CSCA"
                    stroke="#d4af37"
                    strokeWidth={3}
                    dot={{ fill: '#d4af37', r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-lg shadow-2xl p-8"
        >
          <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <Eye className="w-6 h-6 mr-2 text-black" />
            Exam History
          </h3>
          <div className="space-y-4">
            {allSessions.map((session) => (
              <div
                key={session.id}
                className="border-2 border-gray-200 rounded-lg p-4 hover:border-[#1a365d] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-gray-900">
                      {session.question_sets?.title || 'Practice Set'}
                    </h4>
                    <p className="text-sm text-gray-600">
                      {new Date(session.started_at).toLocaleDateString()} at{' '}
                      {new Date(session.started_at).toLocaleTimeString()}
                    </p>
                  </div>
                  <div className="flex items-center space-x-6">
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Score</p>
                      <p className={`text-2xl font-bold ${getScoreColor(session.score_percentage)}`}>
                        {Math.round(session.score_percentage)}%
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Predicted CSCA</p>
                      <p className="text-2xl font-bold text-[#d4af37]">
                        {Math.round(session.predicted_csca_score || 0)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Results</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {session.correct_answers}/{session.total_questions}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
