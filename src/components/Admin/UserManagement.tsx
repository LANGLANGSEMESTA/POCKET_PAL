import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, User, Mail, Calendar, Award, TrendingUp, Ban, CheckCircle, Filter, Key, Copy, X, Shield, ShieldOff } from 'lucide-react';
import { motion } from 'framer-motion';

interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  total_sessions?: number;
  avg_score?: number;
  is_banned?: boolean;
  is_admin?: boolean;
  package_name?: string;
  language_mode?: string;
  sessions_remaining?: number;
  expires_at?: string | null;
  free_questions_used?: number;
}

export function UserManagement() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'banned'>('all');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [resetPasswordUser, setResetPasswordUser] = useState<UserProfile | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    filterUsers();
  }, [searchTerm, filterStatus, users]);

  const loadUsers = async () => {
    try {
      const { data: profiles, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const { data: sessions } = await supabase
        .from('exam_sessions')
        .select('user_id, score_percentage')
        .eq('completed', true);

      const { data: adminUsers } = await supabase
        .from('admin_users')
        .select('user_id');

      const { data: subscriptions } = await supabase
        .from('user_subscriptions')
        .select('user_id, language_mode, sessions_remaining, expires_at, subscription_packages(name)')
        .eq('status', 'active');

      const adminUserIds = new Set(adminUsers?.map(a => a.user_id) || []);

      const subscriptionMap = new Map(
        subscriptions?.map(sub => [
          sub.user_id,
          {
            package_name: (sub.subscription_packages as any)?.name || 'Unknown',
            language_mode: sub.language_mode,
            sessions_remaining: sub.sessions_remaining,
            expires_at: sub.expires_at
          }
        ]) || []
      );

      const userStats = sessions?.reduce((acc: any, session) => {
        if (!acc[session.user_id]) {
          acc[session.user_id] = { total: 0, count: 0 };
        }
        acc[session.user_id].total += session.score_percentage || 0;
        acc[session.user_id].count += 1;
        return acc;
      }, {});

      const enrichedUsers = profiles?.map(profile => {
        const stats = userStats?.[profile.id];
        const subscription = subscriptionMap.get(profile.id);
        return {
          id: profile.id,
          email: profile.email || '',
          full_name: profile.full_name || 'N/A',
          created_at: profile.created_at,
          total_sessions: stats?.count || 0,
          avg_score: stats ? stats.total / stats.count : 0,
          is_banned: false,
          is_admin: adminUserIds.has(profile.id),
          package_name: subscription?.package_name,
          language_mode: subscription?.language_mode,
          sessions_remaining: subscription?.sessions_remaining,
          expires_at: subscription?.expires_at,
          free_questions_used: profile.free_questions_used || 0,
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
    alert('Ban feature requires server-side configuration.');
  };

  const toggleAdminRole = async (userId: string, isCurrentlyAdmin: boolean) => {
    try {
      if (isCurrentlyAdmin) {
        const { error } = await supabase
          .from('admin_users')
          .delete()
          .eq('user_id', userId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('admin_users')
          .insert({ user_id: userId });
        if (error) throw error;
      }
      loadUsers();
    } catch (error: any) {
      console.error('Error toggling admin role:', error);
      alert(error.message || 'Failed to update admin role');
    }
  };

  const handleResetPassword = async () => {
    if (!resetPasswordUser || !newPassword) return;

    setResetLoading(true);
    setResetError('');
    setResetSuccess('');

    try {
      const { error } = await supabase.rpc('admin_reset_password', {
        target_user_id: resetPasswordUser.id,
        new_password: newPassword,
      });

      if (error) throw error;

      setResetSuccess(`Password successfully reset for ${resetPasswordUser.email}`);
      setTimeout(() => {
        setShowResetPassword(false);
        setResetPasswordUser(null);
        setNewPassword('');
        setResetSuccess('');
      }, 3000);
    } catch (error: any) {
      setResetError(error.message || 'Failed to reset password. This feature requires server-side setup.');
    } finally {
      setResetLoading(false);
    }
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 12; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(password);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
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
                <th className="text-left p-3 font-bold text-gray-700 text-sm">Name</th>
                <th className="text-left p-3 font-bold text-gray-700 text-sm">Email</th>
                <th className="text-left p-3 font-bold text-gray-700 text-sm">Package</th>
                <th className="text-center p-3 font-bold text-gray-700 text-sm">Mode</th>
                <th className="text-center p-3 font-bold text-gray-700 text-sm">Sessions Left</th>
                <th className="text-center p-3 font-bold text-gray-700 text-sm">Expires</th>
                <th className="text-center p-3 font-bold text-gray-700 text-sm">Role</th>
                <th className="text-center p-3 font-bold text-gray-700 text-sm">Actions</th>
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
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 bg-[#1a365d] rounded-full flex items-center justify-center text-white font-bold text-sm">
                        {user.full_name.charAt(0).toUpperCase()}
                      </div>
                      <span className="font-semibold text-gray-900 text-sm">{user.full_name}</span>
                    </div>
                  </td>
                  <td className="p-3 text-gray-700 text-sm">
                    <div className="flex items-center gap-1">
                      <Mail className="w-3 h-3 text-gray-400" />
                      {user.email}
                    </div>
                  </td>
                  <td className="p-3 text-sm">
                    {user.package_name ? (
                      <span className="font-medium text-gray-900">{user.package_name}</span>
                    ) : (
                      <span className="text-gray-500">
                        Free: {user.free_questions_used || 0}/10
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-center text-sm">
                    {user.language_mode ? (
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        user.language_mode === 'CN'
                          ? 'bg-red-100 text-red-800'
                          : user.language_mode === 'EN'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-purple-100 text-purple-800'
                      }`}>
                        {user.language_mode}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </td>
                  <td className="p-3 text-center text-sm">
                    {user.sessions_remaining !== undefined ? (
                      <span className={`font-bold ${
                        user.sessions_remaining === 9999
                          ? 'text-green-600'
                          : user.sessions_remaining > 5
                          ? 'text-blue-600'
                          : user.sessions_remaining > 0
                          ? 'text-yellow-600'
                          : 'text-red-600'
                      }`}>
                        {user.sessions_remaining === 9999 ? '∞' : user.sessions_remaining}
                      </span>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </td>
                  <td className="p-3 text-center text-sm">
                    {user.expires_at ? (
                      <span className="text-gray-600">
                        {new Date(user.expires_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                      </span>
                    ) : user.package_name ? (
                      <span className="text-green-600 font-medium">Never</span>
                    ) : (
                      <span className="text-gray-400 text-xs">-</span>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    {user.is_admin ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                        <Shield className="w-3 h-3" />
                        Admin
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-semibold">
                        <User className="w-3 h-3" />
                        User
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => toggleAdminRole(user.id, user.is_admin || false)}
                        className={`px-3 py-2 rounded-lg font-semibold transition-colors flex items-center gap-1 ${
                          user.is_admin
                            ? 'bg-gray-600 text-white hover:bg-gray-700'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                        title={user.is_admin ? 'Remove Admin' : 'Make Admin'}
                      >
                        {user.is_admin ? <ShieldOff className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
                        {user.is_admin ? 'Remove Admin' : 'Make Admin'}
                      </button>
                      <button
                        onClick={() => {
                          setResetPasswordUser(user);
                          setShowResetPassword(true);
                          setNewPassword('');
                          setResetError('');
                          setResetSuccess('');
                        }}
                        className="px-3 py-2 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700 transition-colors flex items-center gap-1"
                        title="Reset Password"
                      >
                        <Key className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => toggleBanUser(user.id, user.is_banned || false)}
                        className={`px-3 py-2 rounded-lg font-semibold transition-colors ${
                          user.is_banned
                            ? 'bg-green-600 text-white hover:bg-green-700'
                            : 'bg-red-600 text-white hover:bg-red-700'
                        }`}
                      >
                        {user.is_banned ? 'Unban' : 'Ban'}
                      </button>
                    </div>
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

      {showResetPassword && resetPasswordUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Key className="w-6 h-6 text-blue-600" />
                Reset Password
              </h3>
              <button
                onClick={() => {
                  setShowResetPassword(false);
                  setResetPasswordUser(null);
                  setNewPassword('');
                  setResetError('');
                  setResetSuccess('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-blue-800">
                <strong>User:</strong> {resetPasswordUser.full_name}
              </p>
              <p className="text-sm text-blue-800">
                <strong>Email:</strong> {resetPasswordUser.email}
              </p>
            </div>

            {resetSuccess && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4 flex items-start gap-2">
                <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-green-800">{resetSuccess}</p>
              </div>
            )}

            {resetError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                <p className="text-sm text-red-800">{resetError}</p>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  New Password
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:outline-none"
                    placeholder="Enter new password"
                  />
                  <button
                    onClick={generateRandomPassword}
                    className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-semibold"
                  >
                    Generate
                  </button>
                </div>
              </div>

              {newPassword && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <p className="text-xs text-yellow-800 font-semibold mb-2">
                    Copy this password and send it to the user securely:
                  </p>
                  <div className="flex gap-2">
                    <code className="flex-1 bg-white px-3 py-2 rounded border border-yellow-300 text-sm font-mono">
                      {newPassword}
                    </code>
                    <button
                      onClick={() => {
                        copyToClipboard(newPassword);
                        alert('Password copied to clipboard!');
                      }}
                      className="px-3 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleResetPassword}
                  disabled={!newPassword || resetLoading}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resetLoading ? 'Resetting...' : 'Reset Password'}
                </button>
                <button
                  onClick={() => {
                    setShowResetPassword(false);
                    setResetPasswordUser(null);
                    setNewPassword('');
                    setResetError('');
                    setResetSuccess('');
                  }}
                  className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
