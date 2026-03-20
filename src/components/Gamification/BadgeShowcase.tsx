import { useEffect, useState } from 'react';
import { Award, Lock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Badge {
  id: string;
  name: string;
  description: string;
  icon_url: string | null;
  tier: string;
  is_active: boolean;
  earned?: boolean;
  earned_at?: string;
}

export function BadgeShowcase() {
  const { user } = useAuth();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBadges();
  }, [user]);

  const fetchBadges = async () => {
    if (!user) return;

    try {
      const { data: allBadges } = await supabase
        .from('badges')
        .select('*')
        .eq('is_active', true)
        .order('tier', { ascending: false });

      const { data: userBadges } = await supabase
        .from('user_badges')
        .select('badge_id, earned_at')
        .eq('user_id', user.id);

      const userBadgeIds = new Set(userBadges?.map((b) => b.badge_id) || []);

      const badgesWithStatus = allBadges?.map((badge) => ({
        ...badge,
        earned: userBadgeIds.has(badge.id),
        earned_at: userBadges?.find((ub) => ub.badge_id === badge.id)?.earned_at,
      })) || [];

      setBadges(badgesWithStatus);
    } catch (error) {
      console.error('Error fetching badges:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'platinum':
        return 'from-cyan-400 to-blue-600';
      case 'gold':
        return 'from-yellow-400 to-orange-500';
      case 'silver':
        return 'from-gray-300 to-gray-500';
      case 'bronze':
        return 'from-amber-600 to-amber-800';
      default:
        return 'from-gray-400 to-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-6 border-2 border-blue-100 shadow-sm">
        <div className="text-center text-gray-500">Loading badges...</div>
      </div>
    );
  }

  const earnedBadges = badges.filter((b) => b.earned);
  const lockedBadges = badges.filter((b) => !b.earned);

  return (
    <div className="bg-white rounded-xl p-6 border-2 border-blue-100 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-purple-400 to-pink-500 rounded-xl shadow-lg">
            <Award className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Badges</h3>
            <p className="text-sm text-gray-500">
              {earnedBadges.length} of {badges.length} earned
            </p>
          </div>
        </div>
      </div>

      {earnedBadges.length > 0 && (
        <div className="mb-6">
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Earned</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {earnedBadges.map((badge) => (
              <div
                key={badge.id}
                className="group relative p-4 bg-gradient-to-br from-white to-gray-50 rounded-xl border-2 border-gray-200 hover:border-blue-400 hover:shadow-lg transition-all cursor-pointer"
              >
                <div
                  className={`w-12 h-12 mx-auto mb-2 bg-gradient-to-br ${getTierColor(
                    badge.tier
                  )} rounded-full flex items-center justify-center shadow-lg`}
                >
                  <Award className="w-6 h-6 text-white" />
                </div>
                <div className="text-xs font-semibold text-gray-900 text-center line-clamp-2">
                  {badge.name}
                </div>
                <div className="text-xs text-gray-500 text-center capitalize mt-1">
                  {badge.tier}
                </div>

                <div className="absolute inset-0 bg-black/80 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-center">
                  <div className="text-white text-xs font-semibold mb-1">{badge.name}</div>
                  <div className="text-white/80 text-xs">{badge.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {lockedBadges.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-gray-700 mb-3">Locked</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {lockedBadges.slice(0, 8).map((badge) => (
              <div
                key={badge.id}
                className="group relative p-4 bg-gradient-to-br from-gray-100 to-gray-200 rounded-xl border-2 border-gray-300 hover:border-gray-400 transition-all cursor-pointer opacity-60"
              >
                <div className="w-12 h-12 mx-auto mb-2 bg-gray-400 rounded-full flex items-center justify-center shadow">
                  <Lock className="w-6 h-6 text-gray-600" />
                </div>
                <div className="text-xs font-semibold text-gray-600 text-center line-clamp-2">
                  {badge.name}
                </div>
                <div className="text-xs text-gray-500 text-center capitalize mt-1">
                  {badge.tier}
                </div>

                <div className="absolute inset-0 bg-black/80 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-center">
                  <div className="text-white text-xs font-semibold mb-1">{badge.name}</div>
                  <div className="text-white/80 text-xs">{badge.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
