import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Activity, Filter, Search, Calendar, User, TrendingUp } from 'lucide-react';

interface ActivityLog {
  id: string;
  user_id: string;
  activity_type: string;
  metadata: any;
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

interface UserInsight {
  user_id: string;
  email: string;
  totalActivities: number;
  lastActive: string;
  activityTypes: Record<string, number>;
  avgSessionDuration: number;
}

export default function ActivityLogs() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [insights, setInsights] = useState<UserInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<'logs' | 'insights'>('logs');
  const [filters, setFilters] = useState({
    activityType: '',
    userId: '',
    startDate: '',
    endDate: ''
  });
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (view === 'logs') {
      fetchLogs();
    } else {
      fetchInsights();
    }
  }, [view, filters]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      let query = supabase
        .from('user_activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (filters.activityType) {
        query = query.eq('activity_type', filters.activityType);
      }
      if (filters.userId) {
        query = query.eq('user_id', filters.userId);
      }
      if (filters.startDate) {
        query = query.gte('created_at', filters.startDate);
      }
      if (filters.endDate) {
        query = query.lte('created_at', filters.endDate);
      }

      const { data, error } = await query;
      if (error) throw error;

      setLogs(data || []);
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchInsights = async () => {
    try {
      setLoading(true);

      const { data: logsData, error: logsError } = await supabase
        .from('user_activity_logs')
        .select('*')
        .order('created_at', { ascending: false });

      if (logsError) throw logsError;

      const { data: profilesData, error: profilesError } = await supabase
        .from('user_profiles')
        .select('user_id, email');

      if (profilesError) throw profilesError;

      const userMap = new Map(profilesData?.map(p => [p.user_id, p.email]));
      const userActivities: Record<string, ActivityLog[]> = {};

      logsData?.forEach(log => {
        if (!userActivities[log.user_id]) {
          userActivities[log.user_id] = [];
        }
        userActivities[log.user_id].push(log);
      });

      const insightsData: UserInsight[] = Object.entries(userActivities).map(([userId, activities]) => {
        const activityTypes: Record<string, number> = {};
        activities.forEach(act => {
          activityTypes[act.activity_type] = (activityTypes[act.activity_type] || 0) + 1;
        });

        const sessions = activities.filter(a => a.activity_type === 'login').length;
        const totalDuration = activities.reduce((sum, act) => {
          if (act.metadata?.duration) {
            return sum + act.metadata.duration;
          }
          return sum;
        }, 0);

        return {
          user_id: userId,
          email: userMap.get(userId) || 'Unknown',
          totalActivities: activities.length,
          lastActive: activities[0]?.created_at || '',
          activityTypes,
          avgSessionDuration: sessions > 0 ? totalDuration / sessions : 0
        };
      });

      insightsData.sort((a, b) => b.totalActivities - a.totalActivities);
      setInsights(insightsData);
    } catch (error) {
      console.error('Error fetching insights:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActivityColor = (type: string) => {
    const colors: Record<string, string> = {
      login: 'bg-green-500/20 text-green-400 border-green-500',
      logout: 'bg-gray-500/20 text-gray-400 border-gray-500',
      exam_start: 'bg-blue-500/20 text-blue-400 border-blue-500',
      exam_complete: 'bg-purple-500/20 text-purple-400 border-purple-500',
      answer: 'bg-yellow-500/20 text-yellow-400 border-yellow-500',
      badge_earned: 'bg-orange-500/20 text-orange-400 border-orange-500'
    };
    return colors[type] || 'bg-gray-500/20 text-gray-400 border-gray-500';
  };

  const filteredLogs = logs.filter(log =>
    searchTerm === '' ||
    log.activity_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredInsights = insights.filter(insight =>
    searchTerm === '' ||
    insight.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400">Loading activity data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Activity className="w-8 h-8" />
          Activity Logs & User Insights
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => setView('logs')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              view === 'logs' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            Activity Logs
          </button>
          <button
            onClick={() => setView('insights')}
            className={`px-4 py-2 rounded-lg transition-colors ${
              view === 'insights' ? 'bg-blue-600 text-white' : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
            }`}
          >
            User Insights
          </button>
        </div>
      </div>

      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <div className="flex gap-4 mb-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={view === 'logs' ? 'Search logs...' : 'Search users...'}
              className="w-full pl-10 bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {view === 'logs' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <select
              value={filters.activityType}
              onChange={(e) => setFilters({ ...filters, activityType: e.target.value })}
              className="bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            >
              <option value="">All Activity Types</option>
              <option value="login">Login</option>
              <option value="logout">Logout</option>
              <option value="exam_start">Exam Start</option>
              <option value="exam_complete">Exam Complete</option>
              <option value="answer">Answer</option>
            </select>

            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            />

            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="bg-gray-700 text-white rounded-lg px-4 py-2 border border-gray-600 focus:border-blue-500 focus:outline-none"
            />

            <button
              onClick={() => setFilters({ activityType: '', userId: '', startDate: '', endDate: '' })}
              className="bg-gray-700 text-white rounded-lg px-4 py-2 hover:bg-gray-600 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {view === 'logs' ? (
        <div className="space-y-3">
          {filteredLogs.map((log) => (
            <div key={log.id} className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getActivityColor(log.activity_type)}`}>
                      {log.activity_type}
                    </span>
                    <span className="text-gray-400 text-sm">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    <div className="text-gray-300">
                      <span className="text-gray-500">User ID:</span> {log.user_id.substring(0, 8)}...
                    </div>
                    {log.ip_address && (
                      <div className="text-gray-300">
                        <span className="text-gray-500">IP:</span> {log.ip_address}
                      </div>
                    )}
                    {log.metadata && Object.keys(log.metadata).length > 0 && (
                      <div className="text-gray-300 md:col-span-2">
                        <span className="text-gray-500">Metadata:</span>{' '}
                        {JSON.stringify(log.metadata, null, 2)}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}

          {filteredLogs.length === 0 && (
            <div className="text-center py-12">
              <Activity className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">No activity logs found</p>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {filteredInsights.map((insight) => (
            <div key={insight.user_id} className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1">{insight.email}</h3>
                  <p className="text-sm text-gray-400">
                    Last active: {new Date(insight.lastActive).toLocaleString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-blue-400">{insight.totalActivities}</p>
                  <p className="text-xs text-gray-400">Total Activities</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(insight.activityTypes).map(([type, count]) => (
                  <div key={type} className="bg-gray-700 rounded-lg p-3">
                    <p className="text-gray-400 text-xs mb-1 capitalize">{type.replace('_', ' ')}</p>
                    <p className="text-white font-semibold text-lg">{count}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {filteredInsights.length === 0 && (
            <div className="text-center py-12">
              <TrendingUp className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400">No user insights available</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
