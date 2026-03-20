import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, User, Mail, Calendar, Award, TrendingUp, Ban, CheckCircle, Filter } from 'lucide-react';
import { motion } from 'framer-motion';

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  total_sessions?: number;
  avg_score?: number;
  is_banned?: boolean;
}

export function UserManagement() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'banned'>('all');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchTerm, filterStatus, users]);

  const loadUsers = async () => {
    try {
      const { data: authUsers } = await supabase.auth.admin.listUsers();

      const userIds = authUsers?.users.map(u => u.id) || [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .in('id', userIds);

      const { data: sessions } = await supabase
        .from('exam_sessions')
        .select('user_id, score_percentage')
        .eq('completed', true);

      const userStats = sessions?.reduce((acc: any, session) => {
        if (!acc[session.user_id]) {
          acc[session.user_id] = { total: 0, count: 0 };
        }
        acc[session.user_id].total += session.score_percentage || 0;
        acc[session.user_id].count += 1;
        return acc;
      }, {});

      const enrichedUsers = authUsers?.users.map(authUser => {
        const profile = profiles?.find(p => p.id === authUser.id);
        const stats = userStats?.[authUser.id];

        return {
          id: authUser.id,
          email: authUser.email || '',
          full_name: profile?.full_name || 'N/A',
          created_at: authUser.created_at,
          total_sessions: stats?.count || 0,
          avg_score: stats ? stats.total / stats.count : 0,
          is_banned: authUser.banned_until ? new Date(authUser.banned_until) > new Date() : false,
        };
      }) || [];

      setUsers(enrichedUsers);
      setFilteredUsers(enrichedUsers);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = users;

    if (searchTerm) {
      filtered = filtered.filter(
        u =>
          u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          u.full_name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterStatus === 'active') {
      filtered = filtered.filter(u => !u.is_banned);
    } else if (filterStatus === 'banned') {
      filtered = filtered.filter(u => u.is_banned);
    }

    setFilteredUsers(filtered);
  };

  const toggleBanUser = async (userId: string, currentlyBanned: boolean) => {
    try {
      if (currentlyBanned) {
        await supabase.auth.admin.updateUserById(userId, {
          ban_duration: 'none',
        });
      } else {
        const banUntil = new Date();
        banUntil.setFullYear(banUntil.getFullYear() + 10);
        await supabase.auth.admin.updateUserById(userId, {
          ban_duration: banUntil.toISOString(),
        });
      }

      await loadUsers();
    } catch (error) {
      console.error('Error toggling ban:', error);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg p-8 text-center">
        <div className="text-gray-600">Loading users...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-xl p-6">
        <div className="flex flex-col md:flex-row gap-4 mb-6">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by email or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border-2 border-gray-300 rounded-lg focus:border-[#1a365d] focus:outline-none"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => setFilterStatus('all')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filterStatus === 'all'
                  ? 'bg-[#1a365d] text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Filter className="w-4 h-4 inline mr-1" />
              All
            </button>
            <button
              onClick={() => setFilterStatus('active')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filterStatus === 'active'
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Active
            </button>
            <button
              onClick={() => setFilterStatus('banned')}
              className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                filterStatus === 'banned'
                  ? 'bg-red-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Banned
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-300">
                <th className="text-left p-4 font-bold text-gray-700">User</th>
                <th className="text-left p-4 font-bold text-gray-700">Email</th>
                <th className="text-left p-4 font-bold text-gray-700">Joined</th>
                <th className="text-center p-4 font-bold text-gray-700">Sessions</th>
                <th className="text-center p-4 font-bold text-gray-700">Avg Score</th>
                <th className="text-center p-4 font-bold text-gray-700">Status</th>
                <th className="text-center p-4 font-bold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <motion.tr
                  key={user.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="border-b border-gray-200 hover:bg-gray-50 transition-colors"
                >
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#1a365d] rounded-full flex items-center justify-center text-white font-bold">
                        {user.full_name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-semibold text-gray-900">{user.full_name}</span>
                    </div>
                  </td>
                  <td className="p-4 text-gray-700">
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400" />
                      {user.email}
                    </div>
                  </td>
                  <td className="p-4 text-gray-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-gray-400" />
                      {new Date(user.created_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <TrendingUp className="w-4 h-4 text-blue-500" />
                      <span className="font-semibold text-gray-900">{user.total_sessions}</span>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <Award className="w-4 h-4 text-yellow-500" />
                      <span className="font-semibold text-gray-900">
                        {user.avg_score ? user.avg_score.toFixed(1) : '0.0'}%
                      </span>
                    </div>
                  </td>
                  <td className="p-4 text-center">
                    {user.is_banned ? (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-semibold">
                        <Ban className="w-4 h-4" />
                        Banned
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-semibold">
                        <CheckCircle className="w-4 h-4" />
                        Active
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => toggleBanUser(user.id, user.is_banned || false)}
                      className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
                        user.is_banned
                          ? 'bg-green-600 text-white hover:bg-green-700'
                          : 'bg-red-600 text-white hover:bg-red-700'
                      }`}
                    >
                      {user.is_banned ? 'Unban' : 'Ban'}
                    </button>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredUsers.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <User className="w-16 h-16 mx-auto mb-4 text-gray-300" />
            <p className="text-lg font-semibold">No users found</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-xl p-6">
        <h3 className="text-xl font-bold text-gray-900 mb-4">User Statistics</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 rounded-lg p-4 border-2 border-blue-200">
            <p className="text-sm text-blue-700 font-semibold mb-1">Total Users</p>
            <p className="text-3xl font-bold text-blue-900">{users.length}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border-2 border-green-200">
            <p className="text-sm text-green-700 font-semibold mb-1">Active Users</p>
            <p className="text-3xl font-bold text-green-900">
              {users.filter(u => !u.is_banned).length}
            </p>
          </div>
          <div className="bg-red-50 rounded-lg p-4 border-2 border-red-200">
            <p className="text-sm text-red-700 font-semibold mb-1">Banned Users</p>
            <p className="text-3xl font-bold text-red-900">
              {users.filter(u => u.is_banned).length}
            </p>
          </div>
          <div className="bg-yellow-50 rounded-lg p-4 border-2 border-yellow-200">
            <p className="text-sm text-yellow-700 font-semibold mb-1">Avg Platform Score</p>
            <p className="text-3xl font-bold text-yellow-900">
              {(
                users.reduce((acc, u) => acc + (u.avg_score || 0), 0) / (users.length || 1)
              ).toFixed(1)}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
