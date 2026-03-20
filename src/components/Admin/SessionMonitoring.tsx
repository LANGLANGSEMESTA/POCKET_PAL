import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Clock, User, BookOpen, CheckCircle, XCircle, AlertTriangle, Calendar, Award } from 'lucide-react';
import { motion } from 'framer-motion';

interface ExamSession {
  id: string;
  created_at: string;
  submitted_at?: string;
  user_id: string;
  set_id: string;
  completed: boolean;
  score_percentage?: number;
  correct_answers?: number;
  total_questions: number;
  time_limit_minutes: number;
  was_auto_submitted: boolean;
  university_name?: string;
  major_name?: string;
  profiles?: { full_name: string; email: string };
  question_sets?: { name: string };
}

export function SessionMonitoring() {
  const [sessions, setSessions] = useState<ExamSession[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<ExamSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'completed' | 'in-progress' | 'auto-submitted'>('all');

  useEffect(() => {
    loadSessions();
  }, []);

  useEffect(() => {
    filterSessions();
  }, [filter, sessions]);

  const loadSessions = async () => {
    try {
      const { data } = await supabase
        .from('exam_sessions')
        .select(`
          *,
          profiles(full_name, email),
          question_sets(name)
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      setSessions(data || []);
      setFilteredSessions(data || []);
    } catch (error) {
      console.error('Error loading sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterSessions = () => {
    let filtered = sessions;

    switch (filter) {
      case 'completed':
        filtered = sessions.filter(s => s.completed && !s.was_auto_submitted);
        break;
      case 'in-progress':
        filtered = sessions.filter(s => !s.completed);
        break;
      case 'auto-submitted':
        filtered = sessions.filter(s => s.was_auto_submitted);
        break;
    }

    setFilteredSessions(filtered);
  };

  const getSessionDuration = (session: ExamSession) => {
    if (!session.submitted_at) return 'In Progress';

    const start = new Date(session.created_at);
    const end = new Date(session.submitted_at);
    const durationMinutes = Math.floor((end.getTime() - start.getTime()) / 60000);

    return `${durationMinutes} min`;
  };

  const getStatusBadge = (session: ExamSession) => {
    if (!session.completed) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
          <Clock className="w-4 h-4" />
          In Progress
        </span>
      );
    }

    if (session.was_auto_submitted) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-sm font-semibold">
          <AlertTriangle className="w-4 h-4" />
          Auto-Submitted
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
        <CheckCircle className="w-4 h-4" />
        Completed
      </span>
    );
  };

  const getScoreBadge = (score?: number) => {
    if (score === undefined) return <span className="text-gray-400">N/A</span>;

    let colorClass = 'bg-red-100 text-red-700';
    if (score >= 80) colorClass = 'bg-green-100 text-green-700';
    else if (score >= 60) colorClass = 'bg-yellow-100 text-yellow-700';

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 ${colorClass} rounded-full text-sm font-bold`}>
        <Award className="w-4 h-4" />
        {score.toFixed(1)}%
      </span>
    );
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-8 text-center">
        <div className="text-gray-600">Loading sessions...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-xl p-6">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold text-gray-900">Exam Sessions</h3>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filter === 'all'
                  ? 'bg-[#1a365d] text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              All ({sessions.length})
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filter === 'completed'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Completed ({sessions.filter(s => s.completed && !s.was_auto_submitted).length})
            </button>
            <button
              onClick={() => setFilter('in-progress')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filter === 'in-progress'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              In Progress ({sessions.filter(s => !s.completed).length})
            </button>
            <button
              onClick={() => setFilter('auto-submitted')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filter === 'auto-submitted'
                  ? 'bg-orange-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Auto-Submitted ({sessions.filter(s => s.was_auto_submitted).length})
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-300">
                <th className="text-left p-4 font-bold text-gray-700">Student</th>
                <th className="text-left p-4 font-bold text-gray-700">Question Set</th>
                <th className="text-left p-4 font-bold text-gray-700">University/Major</th>
                <th className="text-center p-4 font-bold text-gray-700">Score</th>
                <th className="text-center p-4 font-bold text-gray-700">Duration</th>
                <th className="text-center p-4 font-bold text-gray-700">Status</th>
                <th className="text-left p-4 font-bold text-gray-700">Started</th>
              </tr>
            </thead>
            <tbody>
              {filteredSessions.map((session) => (
                <motion.tr
                  key={session.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#1a365d] rounded-full flex items-center justify-center text-white font-bold">
                        {session.profiles?.full_name?.charAt(0).toUpperCase() || 'U'}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{session.profiles?.full_name || 'Unknown'}</p>
                        <p className="text-xs text-gray-500">{session.profiles?.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <BookOpen className="w-4 h-4 text-gray-400" />
                      <span className="font-semibold text-gray-900">
                        {session.question_sets?.name || 'Unknown Set'}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="text-sm">
                      <p className="font-semibold text-gray-900">{session.university_name || 'N/A'}</p>
                      <p className="text-gray-600">{session.major_name || 'N/A'}</p>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    {getScoreBadge(session.score_percentage)}
                    {session.completed && (
                      <p className="text-xs text-gray-500 mt-1">
                        {session.correct_answers}/{session.total_questions}
                      </p>
                    )}
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Clock className="w-4 h-4 text-gray-400" />
                      <span className="font-semibold text-gray-900">{getSessionDuration(session)}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Limit: {session.time_limit_minutes}m</p>
                  </td>
                  <td className="p-4 text-center">{getStatusBadge(session)}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      <div className="text-sm">
                        <p className="font-semibold text-gray-900">
                          {new Date(session.created_at).toLocaleDateString()}
                        </p>
                        <p className="text-gray-600">
                          {new Date(session.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredSessions.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <BookOpen className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-semibold">No sessions found</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">Total Sessions</p>
              <p className="text-3xl font-bold text-gray-900">{sessions.length}</p>
            </div>
            <BookOpen className="w-12 h-12 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">Completed</p>
              <p className="text-3xl font-bold text-green-600">
                {sessions.filter(s => s.completed && !s.was_auto_submitted).length}
              </p>
            </div>
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">In Progress</p>
              <p className="text-3xl font-bold text-blue-600">
                {sessions.filter(s => !s.completed).length}
              </p>
            </div>
            <Clock className="w-12 h-12 text-blue-500" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 font-semibold mb-1">Auto-Submitted</p>
              <p className="text-3xl font-bold text-orange-600">
                {sessions.filter(s => s.was_auto_submitted).length}
              </p>
            </div>
            <AlertTriangle className="w-12 h-12 text-orange-500" />
          </div>
        </div>
      </div>
    </div>
  );
}
