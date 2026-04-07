import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Trophy, Medal, Crown } from 'lucide-react';
import { motion } from 'framer-motion';

interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  score_percentage: number;
  submitted_at: string;
  rank: number;
}

interface LeaderboardProps {
  currentUserId?: string;
  currentUserSessionId?: string;
}

export default function Leaderboard({ currentUserId, currentUserSessionId }: LeaderboardProps) {
  const [topTen, setTopTen] = useState<LeaderboardEntry[]>([]);
  const [currentUserRank, setCurrentUserRank] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeaderboard();
  }, [currentUserId, currentUserSessionId]);

  const fetchLeaderboard = async () => {
    try {
      const { data: leaderboardData, error: leaderboardError } = await supabase
        .rpc('get_leaderboard', { limit_count: 20 });

      if (leaderboardError) throw leaderboardError;

      setTopTen(leaderboardData || []);

      if (currentUserId && currentUserSessionId) {
        const userInTopTen = leaderboardData?.find((entry: LeaderboardEntry) => entry.user_id === currentUserId);

        if (userInTopTen) {
          setCurrentUserRank(userInTopTen);
        } else {
          const { data: rankData, error: rankError } = await supabase
            .rpc('get_user_rank', { p_session_id: currentUserSessionId });

          if (!rankError && rankData) {
            const { data: sessionData } = await supabase
              .from('exam_sessions')
              .select('user_id, display_name, score_percentage, submitted_at')
              .eq('id', currentUserSessionId)
              .single();

            if (sessionData) {
              const { data: profileData } = await supabase
                .from('user_profiles')
                .select('email')
                .eq('id', sessionData.user_id)
                .single();

              setCurrentUserRank({
                user_id: sessionData.user_id,
                display_name: sessionData.display_name || profileData?.email?.split('@')[0] || 'You',
                score_percentage: sessionData.score_percentage,
                submitted_at: sessionData.submitted_at,
                rank: rankData
              });
            }
          }
        }
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-6 h-6 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 3) return <Medal className="w-6 h-6 text-amber-600" />;
    return <Trophy className="w-5 h-5 text-blue-500" />;
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-400 to-yellow-600';
    if (rank === 2) return 'bg-gradient-to-r from-gray-300 to-gray-500';
    if (rank === 3) return 'bg-gradient-to-r from-amber-500 to-amber-700';
    return 'bg-gradient-to-r from-blue-500 to-blue-600';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center gap-3 mb-6">
        <Trophy className="w-8 h-8 text-yellow-500" />
        <h2 className="text-2xl font-bold text-gray-900">Leaderboard</h2>
      </div>

      <div className="space-y-2">
        {topTen.map((entry, index) => (
          <motion.div
            key={entry.user_id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
            className={`flex items-center gap-4 p-4 rounded-lg ${
              entry.user_id === currentUserId
                ? 'bg-blue-50 border-2 border-blue-500'
                : 'bg-gray-50 hover:bg-gray-100'
            } transition-colors`}
          >
            <div className={`flex items-center justify-center w-12 h-12 rounded-full ${getRankColor(entry.rank)} text-white font-bold`}>
              {entry.rank <= 3 ? getRankIcon(entry.rank) : entry.rank}
            </div>

            <div className="flex-1">
              <div className="font-semibold text-gray-900">
                {entry.display_name}
                {entry.user_id === currentUserId && (
                  <span className="ml-2 text-sm text-blue-600 font-normal">(You)</span>
                )}
              </div>
              <div className="text-sm text-gray-500">
                {new Date(entry.submitted_at).toLocaleDateString('id-ID', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric'
                })}
              </div>
            </div>

            <div className="text-right">
              <div className="text-2xl font-bold text-blue-600">
                {entry.score_percentage.toFixed(1)}%
              </div>
            </div>
          </motion.div>
        ))}

        {currentUserRank && !topTen.find(e => e.user_id === currentUserId) && currentUserRank.rank > 10 && (
          <>
            <div className="py-2 text-center text-gray-400">...</div>
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="flex items-center gap-4 p-4 rounded-lg bg-blue-50 border-2 border-blue-500"
            >
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold">
                {currentUserRank.rank}
              </div>

              <div className="flex-1">
                <div className="font-semibold text-gray-900">
                  {currentUserRank.display_name}
                  <span className="ml-2 text-sm text-blue-600 font-normal">(You)</span>
                </div>
                <div className="text-sm text-gray-500">
                  {new Date(currentUserRank.submitted_at).toLocaleDateString('id-ID', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}
                </div>
              </div>

              <div className="text-right">
                <div className="text-2xl font-bold text-blue-600">
                  {currentUserRank.score_percentage.toFixed(1)}%
                </div>
              </div>
            </motion.div>
          </>
        )}
      </div>

      {topTen.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          Belum ada data leaderboard. Jadilah yang pertama!
        </div>
      )}
    </div>
  );
}
