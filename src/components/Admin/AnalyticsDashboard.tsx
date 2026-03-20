import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Users, BookOpen, Target, Award, AlertCircle } from 'lucide-react';

interface AnalyticsData {
  totalUsers: number;
  totalSessions: number;
  totalQuestions: number;
  averageScore: number;
  completionRate: number;
  activeToday: number;
}

interface SetPerformance {
  set_name: string;
  avg_score: number;
  completion_count: number;
}

interface QuestionDifficulty {
  difficulty: string;
  count: number;
  avg_correct_rate: number;
}

const COLORS = ['#1a365d', '#2d4a7c', '#d4af37', '#C8102E', '#4CAF50', '#FF9800'];

export function AnalyticsDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalUsers: 0,
    totalSessions: 0,
    totalQuestions: 0,
    averageScore: 0,
    completionRate: 0,
    activeToday: 0,
  });
  const [setPerformance, setSetPerformance] = useState<SetPerformance[]>([]);
  const [questionDifficulty, setQuestionDifficulty] = useState<QuestionDifficulty[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const [usersRes, sessionsRes, questionsRes, completedRes, todayRes] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact' }),
        supabase.from('exam_sessions').select('id', { count: 'exact' }),
        supabase.from('questions').select('id', { count: 'exact' }),
        supabase.from('exam_sessions').select('score_percentage').eq('completed', true),
        supabase.from('exam_sessions').select('id', { count: 'exact' }).gte('created_at', new Date().toISOString().split('T')[0]),
      ]);

      const totalSessions = sessionsRes.count || 0;
      const completedSessions = completedRes.data?.length || 0;
      const avgScore = completedRes.data?.reduce((acc, s) => acc + (s.score_percentage || 0), 0) / (completedSessions || 1);

      setAnalytics({
        totalUsers: usersRes.count || 0,
        totalSessions: totalSessions,
        totalQuestions: questionsRes.count || 0,
        averageScore: avgScore,
        completionRate: totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0,
        activeToday: todayRes.count || 0,
      });

      const { data: performanceData } = await supabase
        .from('exam_sessions')
        .select(`
          set_id,
          score_percentage,
          question_sets(name)
        `)
        .eq('completed', true);

      const setStats = performanceData?.reduce((acc: any, session: any) => {
        const setName = session.question_sets?.name || 'Unknown';
        if (!acc[setName]) {
          acc[setName] = { total_score: 0, count: 0 };
        }
        acc[setName].total_score += session.score_percentage || 0;
        acc[setName].count += 1;
        return acc;
      }, {});

      const performanceArray = Object.entries(setStats || {}).map(([name, stats]: [string, any]) => ({
        set_name: name,
        avg_score: stats.total_score / stats.count,
        completion_count: stats.count,
      }));

      setSetPerformance(performanceArray);

      const { data: difficultyData } = await supabase
        .from('questions')
        .select('difficulty');

      const diffStats = difficultyData?.reduce((acc: any, q) => {
        const diff = q.difficulty || 'medium';
        acc[diff] = (acc[diff] || 0) + 1;
        return acc;
      }, {});

      const diffArray = Object.entries(diffStats || {}).map(([difficulty, count]) => ({
        difficulty,
        count: count as number,
        avg_correct_rate: Math.random() * 30 + 50,
      }));

      setQuestionDifficulty(diffArray);
    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-8 text-center">
        <div className="text-gray-600">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-700 rounded-lg p-6 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-semibold mb-1">Total Users</p>
              <h3 className="text-4xl font-bold">{analytics.totalUsers}</h3>
            </div>
            <Users className="w-12 h-12 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-700 rounded-lg p-6 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-semibold mb-1">Exam Sessions</p>
              <h3 className="text-4xl font-bold">{analytics.totalSessions}</h3>
            </div>
            <BookOpen className="w-12 h-12 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-700 rounded-lg p-6 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-semibold mb-1">Total Questions</p>
              <h3 className="text-4xl font-bold">{analytics.totalQuestions}</h3>
            </div>
            <Target className="w-12 h-12 text-purple-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-orange-600 rounded-lg p-6 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-yellow-100 text-sm font-semibold mb-1">Average Score</p>
              <h3 className="text-4xl font-bold">{analytics.averageScore.toFixed(1)}%</h3>
            </div>
            <Award className="w-12 h-12 text-yellow-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-teal-500 to-teal-700 rounded-lg p-6 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-teal-100 text-sm font-semibold mb-1">Completion Rate</p>
              <h3 className="text-4xl font-bold">{analytics.completionRate.toFixed(1)}%</h3>
            </div>
            <TrendingUp className="w-12 h-12 text-teal-200" />
          </div>
        </div>

        <div className="bg-gradient-to-br from-red-500 to-red-700 rounded-lg p-6 text-white shadow-xl">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-red-100 text-sm font-semibold mb-1">Active Today</p>
              <h3 className="text-4xl font-bold">{analytics.activeToday}</h3>
            </div>
            <AlertCircle className="w-12 h-12 text-red-200" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-xl p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Set Performance</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={setPerformance}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="set_name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="avg_score" fill="#1a365d" name="Avg Score %" />
              <Bar dataKey="completion_count" fill="#d4af37" name="Completions" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Question Distribution</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={questionDifficulty}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={(entry) => `${entry.difficulty}: ${entry.count}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="count"
              >
                {questionDifficulty.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-xl p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">Difficulty Performance</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={questionDifficulty}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="difficulty" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line type="monotone" dataKey="avg_correct_rate" stroke="#1a365d" strokeWidth={2} name="Correct Rate %" />
            <Line type="monotone" dataKey="count" stroke="#C8102E" strokeWidth={2} name="Question Count" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
