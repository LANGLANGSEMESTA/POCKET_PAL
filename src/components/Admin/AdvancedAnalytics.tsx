import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, Users, Target, Clock, Calendar, Award, Flame } from 'lucide-react';

interface AnalyticsData {
  totalUsers: number;
  activeUsers: number;
  avgAccuracy: number;
  avgTimePerExam: number;
  topPerformers: Array<{ email: string; score: number }>;
  subjectMastery: Array<{ subject: string; mastery: number }>;
  activityHeatmap: Array<{ hour: number; day: string; count: number }>;
  learningCurve: Array<{ date: string; avgScore: number; userCount: number }>;
  retentionData: Array<{ week: string; retained: number; total: number }>;
  streakDistribution: Array<{ range: string; count: number }>;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function AdvancedAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('month');

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);

      const now = new Date();
      const startDate = new Date();
      if (timeRange === 'week') startDate.setDate(now.getDate() - 7);
      else if (timeRange === 'month') startDate.setDate(now.getDate() - 30);
      else startDate.setFullYear(now.getFullYear() - 1);

      const [usersRes, attemptsRes, masteryRes, activityRes, streaksRes] = await Promise.all([
        supabase.from('user_profiles').select('*'),
        supabase.from('exam_attempts')
          .select('*, user_profiles(email)')
          .gte('created_at', startDate.toISOString()),
        supabase.from('topic_mastery').select('*'),
        supabase.from('user_activity_logs')
          .select('*')
          .gte('created_at', startDate.toISOString()),
        supabase.from('learning_streaks').select('*')
      ]);

      const users = usersRes.data || [];
      const attempts = attemptsRes.data || [];
      const mastery = masteryRes.data || [];
      const activities = activityRes.data || [];
      const streaks = streaksRes.data || [];

      const activeUserIds = new Set(attempts.map(a => a.user_id));

      const avgAccuracy = attempts.length > 0
        ? attempts.reduce((sum, a) => sum + a.score, 0) / attempts.length
        : 0;

      const avgTime = attempts.length > 0
        ? attempts.reduce((sum, a) => {
            const start = new Date(a.started_at);
            const end = new Date(a.completed_at || a.started_at);
            return sum + (end.getTime() - start.getTime()) / 1000 / 60;
          }, 0) / attempts.length
        : 0;

      const topPerformers = Object.entries(
        attempts.reduce((acc, a) => {
          const email = (a as any).user_profiles?.email || 'Unknown';
          if (!acc[email]) acc[email] = { total: 0, count: 0 };
          acc[email].total += a.score;
          acc[email].count += 1;
          return acc;
        }, {} as Record<string, { total: number; count: number }>)
      )
        .map(([email, { total, count }]) => ({ email, score: total / count }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 10);

      const subjectMastery = Object.values(
        mastery.reduce((acc, m) => {
          if (!acc[m.subject]) {
            acc[m.subject] = { subject: m.subject, total: 0, count: 0 };
          }
          acc[m.subject].total += m.mastery_level;
          acc[m.subject].count += 1;
          return acc;
        }, {} as Record<string, { subject: string; total: number; count: number }>)
      ).map(({ subject, total, count }) => ({ subject, mastery: total / count }));

      const heatmapData: Record<string, Record<number, number>> = {};
      activities.forEach(activity => {
        const date = new Date(activity.created_at);
        const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
        const hour = date.getHours();
        if (!heatmapData[day]) heatmapData[day] = {};
        heatmapData[day][hour] = (heatmapData[day][hour] || 0) + 1;
      });

      const activityHeatmap = Object.entries(heatmapData).flatMap(([day, hours]) =>
        Object.entries(hours).map(([hour, count]) => ({
          day,
          hour: parseInt(hour),
          count
        }))
      );

      const learningCurveData: Record<string, { total: number; count: number }> = {};
      attempts.forEach(attempt => {
        const date = new Date(attempt.created_at).toISOString().split('T')[0];
        if (!learningCurveData[date]) learningCurveData[date] = { total: 0, count: 0 };
        learningCurveData[date].total += attempt.score;
        learningCurveData[date].count += 1;
      });

      const learningCurve = Object.entries(learningCurveData)
        .map(([date, { total, count }]) => ({
          date,
          avgScore: total / count,
          userCount: count
        }))
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-30);

      const weeklyUsers: Record<string, Set<string>> = {};
      activities.forEach(activity => {
        const week = getWeekNumber(new Date(activity.created_at));
        if (!weeklyUsers[week]) weeklyUsers[week] = new Set();
        weeklyUsers[week].add(activity.user_id);
      });

      const retentionData = Object.keys(weeklyUsers)
        .sort()
        .slice(-12)
        .map((week, i, arr) => {
          const retained = i === 0 ? 0 :
            Array.from(weeklyUsers[week]).filter(uid => weeklyUsers[arr[i - 1]]?.has(uid)).length;
          return {
            week,
            retained,
            total: weeklyUsers[week].size
          };
        });

      const streakRanges = [
        { range: '0-3 days', min: 0, max: 3 },
        { range: '4-7 days', min: 4, max: 7 },
        { range: '8-14 days', min: 8, max: 14 },
        { range: '15-30 days', min: 15, max: 30 },
        { range: '30+ days', min: 31, max: Infinity }
      ];

      const streakDistribution = streakRanges.map(({ range, min, max }) => ({
        range,
        count: streaks.filter(s => s.current_streak >= min && s.current_streak <= max).length
      }));

      setData({
        totalUsers: users.length,
        activeUsers: activeUserIds.size,
        avgAccuracy,
        avgTimePerExam: avgTime,
        topPerformers,
        subjectMastery,
        activityHeatmap,
        learningCurve,
        retentionData,
        streakDistribution
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getWeekNumber = (date: Date) => {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    return `${d.getUTCFullYear()}-W${weekNo}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading analytics...</div>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">Advanced Analytics</h2>
        <div className="flex gap-2">
          {(['week', 'month', 'year'] as const).map(range => (
            <button
              key={range}
              onClick={() => setTimeRange(range)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                timeRange === range
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {range.charAt(0).toUpperCase() + range.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total Users</p>
              <p className="text-3xl font-bold text-white mt-2">{data.totalUsers}</p>
            </div>
            <Users className="w-12 h-12 text-blue-500" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Active Users</p>
              <p className="text-3xl font-bold text-white mt-2">{data.activeUsers}</p>
              <p className="text-xs text-gray-500 mt-1">
                {((data.activeUsers / data.totalUsers) * 100).toFixed(1)}% of total
              </p>
            </div>
            <TrendingUp className="w-12 h-12 text-green-500" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Avg Accuracy</p>
              <p className="text-3xl font-bold text-white mt-2">{data.avgAccuracy.toFixed(1)}%</p>
            </div>
            <Target className="w-12 h-12 text-yellow-500" />
          </div>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Avg Time/Exam</p>
              <p className="text-3xl font-bold text-white mt-2">{data.avgTimePerExam.toFixed(0)}m</p>
            </div>
            <Clock className="w-12 h-12 text-purple-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5" />
            Learning Curve
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.learningCurve}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="date" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                labelStyle={{ color: '#fff' }}
              />
              <Legend />
              <Line type="monotone" dataKey="avgScore" stroke="#3b82f6" strokeWidth={2} name="Avg Score" />
              <Line type="monotone" dataKey="userCount" stroke="#10b981" strokeWidth={2} name="User Count" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Target className="w-5 h-5" />
            Subject Mastery
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.subjectMastery}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="subject" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" domain={[0, 100]} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                labelStyle={{ color: '#fff' }}
              />
              <Bar dataKey="mastery" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            User Retention
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.retentionData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="week" stroke="#9ca3af" />
              <YAxis stroke="#9ca3af" />
              <Tooltip
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
                labelStyle={{ color: '#fff' }}
              />
              <Legend />
              <Line type="monotone" dataKey="total" stroke="#3b82f6" strokeWidth={2} name="Total Users" />
              <Line type="monotone" dataKey="retained" stroke="#10b981" strokeWidth={2} name="Retained" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Flame className="w-5 h-5" />
            Streak Distribution
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data.streakDistribution}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ range, percent }) => `${range}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="count"
              >
                {data.streakDistribution.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151' }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Award className="w-5 h-5" />
          Top Performers
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left text-gray-400 pb-3 font-medium">Rank</th>
                <th className="text-left text-gray-400 pb-3 font-medium">User</th>
                <th className="text-left text-gray-400 pb-3 font-medium">Avg Score</th>
              </tr>
            </thead>
            <tbody>
              {data.topPerformers.map((user, index) => (
                <tr key={index} className="border-b border-gray-700/50">
                  <td className="py-3 text-white font-medium">#{index + 1}</td>
                  <td className="py-3 text-white">{user.email}</td>
                  <td className="py-3">
                    <span className={`font-semibold ${
                      user.score >= 90 ? 'text-green-400' :
                      user.score >= 70 ? 'text-yellow-400' :
                      'text-red-400'
                    }`}>
                      {user.score.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
