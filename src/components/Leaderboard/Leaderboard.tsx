import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Trophy, Medal, Crown } from 'lucide-react';
import { motion } from 'framer-motion';

interface LeaderboardEntry {
  user_id: string;
  display_name: string;
  score_percentage: number;
  submitted_at: string;
  subject: string;
  rank: number;
}

interface LeaderboardProps {
  currentUserId?: string;
  currentUserSessionId?: string;
  defaultSubject?: string;
}

const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry'];

export default function Leaderboard({ currentUserId, currentUserSessionId, defaultSubject }: LeaderboardProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [currentUserRank, setCurrentUserRank] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState(defaultSubject || 'Mathematics');
  const [period, setPeriod] = useState<'all' | 'monthly'>('monthly');

  useEffect(() => {
    fetchLeaderboard();
  }, [selectedSubject, period, currentUserId]);

  const fetchLeaderboard = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .rpc('get_leaderboard', {
          limit_count: 20,
          p_subject: selectedSubject,
          p_period: period,
        });

      if (error) throw error;
      setEntries(data || []);

      if (currentUserId) {
        const userInList = data?.find((e: LeaderboardEntry) => e.user_id === currentUserId);
        if (userInList) {
          setCurrentUserRank(userInList);
        } else {
          setCurrentUserRank(null);
        }
      }
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-amber-500" />;
    return <span className="font-bold text-white text-sm">{rank}</span>;
  };

  const getRankBg = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-400 to-yellow-600';
    if (rank === 2) return 'bg-gradient-to-r from-gray-300 to-gray-500';
    if (rank === 3) return 'bg-gradient-to-r from-amber-500 to-amber-700';
    return 'bg-gradient-to-r from-blue-500 to-blue-600';
  };

  const getScoreColor = (score: number) =>
    score >= 80 ? 'text-green-600' : score >= 60 ? 'text-yellow-600' : 'text-red-500';

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6">
      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <Trophy className="w-7 h-7 text-yellow-500" />
        <h2 className="text-xl font-bold text-gray-900">Leaderboard</h2>
      </div>

      {/* Period Toggle */}
      <div className="flex gap-1 mb-4 bg-gray-100 rounded-xl p-1 w-fit">
        {(['monthly', 'all'] as const).map(p => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${
              period === p
                ? 'bg-white text-[#212121] shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {p === 'monthly' ? '📅 This Month' : '🏆 All Time'}
          </button>
        ))}
      </div>

      {/* Subject Tabs */}
      <div className="flex gap-2 mb-5 flex-wrap">
        {SUBJECTS.map(subject => (
          <button
            key={subject}
            onClick={() => setSelectedSubject(subject)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
              selectedSubject === subject
                ? 'bg-[#C62828] text-white shadow-md'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {subject === 'Mathematics' ? '📐 Math' : subject === 'Physics' ? '⚛️ Physics' : '🧪 Chemistry'}
          </button>
        ))}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center items-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#C62828]"></div>
        </div>
      ) : entries.length === 0 ? (
        <div className="text-center py-10 text-gray-500">
          <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p>Belum ada data {period === 'monthly' ? 'bulan ini' : ''}.</p>
          <p className="text-sm mt-1">Jadilah yang pertama! 🏆</p>
        </div>
      ) : (
        <div className="space-y-2">
          {entries.map((entry, index) => (
            <motion.div
              key={entry.user_id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.04 }}
              className={`flex items-center gap-4 p-4 rounded-xl transition-colors ${
                entry.user_id === currentUserId
                  ? 'bg-blue-50 border-2 border-blue-500'
                  : 'bg-gray-50 hover:bg-gray-100'
              }`}
            >
              {/* Rank */}
              <div className={`flex items-center justify-center w-10 h-10 rounded-full flex-shrink-0 ${getRankBg(entry.rank)}`}>
                {getRankIcon(entry.rank)}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-gray-900 truncate">
                  {entry.display_name}
                  {entry.user_id === currentUserId && (
                    <span className="ml-2 text-xs text-blue-600 font-normal">(You)</span>
                  )}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {new Date(entry.submitted_at).toLocaleDateString('id-ID', {
                    day: 'numeric', month: 'short', year: 'numeric',
                  })}
                </div>
              </div>

              {/* Score */}
              <div className={`text-xl font-bold flex-shrink-0 ${getScoreColor(entry.score_percentage)}`}>
                {entry.score_percentage.toFixed(1)}%
              </div>
            </motion.div>
          ))}

          {/* Current user if not in top 20 */}
          {currentUserRank && !entries.find(e => e.user_id === currentUserId) && (
            <>
              <div className="py-2 text-center text-gray-400 text-sm">• • •</div>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-4 p-4 rounded-xl bg-blue-50 border-2 border-blue-500"
              >
                <div className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-r from-blue-500 to-blue-600 flex-shrink-0">
                  <span className="font-bold text-white text-sm">{currentUserRank.rank}</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-gray-900 truncate">
                    {currentUserRank.display_name}
                    <span className="ml-2 text-xs text-blue-600 font-normal">(You)</span>
                  </div>
                </div>
                <div className={`text-xl font-bold flex-shrink-0 ${getScoreColor(currentUserRank.score_percentage)}`}>
                  {currentUserRank.score_percentage.toFixed(1)}%
                </div>
              </motion.div>
            </>
          )}
        </div>
      )}
    </div>
  );
}