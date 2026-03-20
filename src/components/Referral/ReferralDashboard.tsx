import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getUserReferralStats, getReferralLink, getMyReferrals, ReferralStats } from '../../lib/referral';
import { Gift, Users, Award, Copy, Check, TrendingUp } from 'lucide-react';

export function ReferralDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [referralLink, setReferralLink] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    const [statsData, referralsData] = await Promise.all([
      getUserReferralStats(user.id),
      getMyReferrals(user.id),
    ]);

    if (statsData) {
      setStats(statsData);
      const link = await getReferralLink(statsData.referralCode);
      setReferralLink(link);
    }

    setReferrals(referralsData);
    setLoading(false);
  };

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy:', error);
    }
  };

  if (loading || !stats) {
    return (
      <div className="bg-white rounded-xl p-6 border-2 border-blue-100 shadow-sm">
        <div className="text-center text-gray-500">Loading referral data...</div>
      </div>
    );
  }

  const progressPercentage = (stats.progressToNextReward / 3) * 100;

  return (
    <div className="space-y-6">
      {/* Referral Link Card */}
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border-2 border-blue-200 shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl shadow-lg">
            <Gift className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-900">Your Referral Code</h3>
            <p className="text-sm text-gray-600">Share with friends to earn rewards!</p>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 mb-4">
          <div className="text-sm text-gray-600 mb-2">Your unique code:</div>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-gray-50 px-4 py-3 rounded-lg border-2 border-gray-200">
              <div className="text-2xl font-bold text-blue-600 tracking-wider text-center">
                {stats.referralCode}
              </div>
            </div>
            <button
              onClick={copyToClipboard}
              className="px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
            >
              {copied ? (
                <>
                  <Check className="w-5 h-5" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-5 h-5" />
                  Copy
                </>
              )}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4">
          <div className="text-sm text-gray-600 mb-2">Share this link:</div>
          <div className="flex items-center gap-3">
            <div className="flex-1 bg-gray-50 px-4 py-2 rounded-lg border border-gray-200 overflow-hidden">
              <div className="text-sm text-gray-700 truncate">{referralLink}</div>
            </div>
            <button
              onClick={copyToClipboard}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 border-2 border-blue-100 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="w-5 h-5 text-blue-600" />
            </div>
            <div className="text-sm font-medium text-gray-600">Total Referrals</div>
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.totalReferrals}</div>
          <div className="text-xs text-gray-500 mt-1">People who signed up</div>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-green-100 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div className="text-sm font-medium text-gray-600">Paid Referrals</div>
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.paidReferrals}</div>
          <div className="text-xs text-gray-500 mt-1">Who made purchases</div>
        </div>

        <div className="bg-white rounded-xl p-6 border-2 border-purple-100 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Award className="w-5 h-5 text-purple-600" />
            </div>
            <div className="text-sm font-medium text-gray-600">Rewards Earned</div>
          </div>
          <div className="text-3xl font-bold text-gray-900">{stats.rewardsEarned}</div>
          <div className="text-xs text-gray-500 mt-1">Free question sets</div>
        </div>
      </div>

      {/* Progress to Next Reward */}
      <div className="bg-white rounded-xl p-6 border-2 border-blue-100 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="text-lg font-bold text-gray-900">Progress to Next Reward</h4>
            <p className="text-sm text-gray-600">
              {stats.progressToNextReward} / 3 paid referrals
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-blue-600">
              {3 - stats.progressToNextReward}
            </div>
            <div className="text-xs text-gray-500">more needed</div>
          </div>
        </div>

        <div className="relative">
          <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-cyan-500 rounded-full transition-all duration-500"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-gray-500 text-center">
            {stats.progressToNextReward > 0
              ? `Great progress! Keep sharing your referral link.`
              : `Refer 3 friends who purchase to earn a free question set!`}
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl p-6 border-2 border-amber-200">
        <h4 className="text-lg font-bold text-gray-900 mb-4">How Referrals Work</h4>
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
              1
            </div>
            <div>
              <div className="font-semibold text-gray-900">Share Your Code</div>
              <div className="text-sm text-gray-600">
                Share your referral code or link with friends
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
              2
            </div>
            <div>
              <div className="font-semibold text-gray-900">Friends Sign Up</div>
              <div className="text-sm text-gray-600">
                They register using your referral code
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 w-6 h-6 bg-amber-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
              3
            </div>
            <div>
              <div className="font-semibold text-gray-900">They Purchase</div>
              <div className="text-sm text-gray-600">
                When 3 friends make purchases, you get 1 free question set!
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Referral List */}
      {referrals.length > 0 && (
        <div className="bg-white rounded-xl p-6 border-2 border-blue-100 shadow-sm">
          <h4 className="text-lg font-bold text-gray-900 mb-4">Your Referrals</h4>
          <div className="space-y-2">
            {referrals.map((ref) => (
              <div
                key={ref.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-2 h-2 rounded-full ${
                      ref.has_purchased ? 'bg-green-500' : 'bg-gray-400'
                    }`}
                  />
                  <div>
                    <div className="font-medium text-gray-900">
                      {ref.user_profiles?.full_name || 'User'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(ref.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div>
                  {ref.has_purchased ? (
                    <span className="px-3 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-full">
                      Purchased
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-gray-200 text-gray-600 text-xs font-semibold rounded-full">
                      Signed Up
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
