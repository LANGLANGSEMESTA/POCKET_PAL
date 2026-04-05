import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import { Search, UserCheck, CheckCircle, AlertCircle, Star, Calendar, Users, Gift } from 'lucide-react';

interface SubscriptionPackage {
  id: string;
  name: string;
  name_id: string;
  price: number;
  language_mode: 'CN' | 'EN' | 'COMBO';
  tier: 'starter' | 'serius' | 'full_prep' | 'lifetime';
  sessions_per_subject: number;
  duration_days: number | null;
  is_popular: boolean;
  display_order: number;
}

export function UserActivation() {
  const { user } = useAuth();
  const [searchEmail, setSearchEmail] = useState('');
  const [searchedUser, setSearchedUser] = useState<any>(null);
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [freeQuestionsUsed, setFreeQuestionsUsed] = useState(0);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [selectedTab, setSelectedTab] = useState<'CN' | 'EN' | 'COMBO'>('CN');
  const [paymentRef, setPaymentRef] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [activatedPackage, setActivatedPackage] = useState<SubscriptionPackage | null>(null);

  useEffect(() => {
    loadPackages();
  }, []);

  const loadPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_packages')
        .select('*')
        .eq('is_active', true)
        .order('display_order');

      if (error) throw error;

      setPackages(data || []);

      const firstPackage = data?.find(p => p.language_mode === 'CN');
      if (firstPackage) {
        setSelectedPackageId(firstPackage.id);
      }
    } catch (error) {
      console.error('Error loading packages:', error);
    }
  };

  const handleSearch = async () => {
    if (!searchEmail.trim()) {
      setMessage({ type: 'error', text: 'Please enter an email address' });
      return;
    }

    setSearching(true);
    setMessage(null);
    setSearchedUser(null);
    setCurrentSubscription(null);
    setFreeQuestionsUsed(0);

    try {
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('id, email, full_name, free_questions_used')
        .eq('email', searchEmail.trim())
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        setMessage({ type: 'error', text: 'User not found' });
        setSearching(false);
        return;
      }

      setSearchedUser(profile);
      setFreeQuestionsUsed(profile.free_questions_used || 0);

      const { data: subscription, error: subError } = await supabase
        .from('user_subscriptions')
        .select('*, subscription_packages(*)')
        .eq('user_id', profile.id)
        .eq('status', 'active')
        .maybeSingle();

      if (subError && subError.code !== 'PGRST116') {
        throw subError;
      }

      setCurrentSubscription(subscription);
    } catch (error: any) {
      console.error('Search error:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to search user' });
    } finally {
      setSearching(false);
    }
  };

  const handleActivate = async () => {
    if (!searchedUser) {
      setMessage({ type: 'error', text: 'No user selected' });
      return;
    }

    if (!selectedPackageId) {
      setMessage({ type: 'error', text: 'Please select a package' });
      return;
    }

    const pkg = packages.find(p => p.id === selectedPackageId);
    if (!pkg) {
      setMessage({ type: 'error', text: 'Invalid package selected' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const expiresAt = pkg.duration_days
        ? new Date(Date.now() + pkg.duration_days * 24 * 60 * 60 * 1000).toISOString()
        : null;

      const totalSessions = pkg.sessions_per_subject * 3;

      if (currentSubscription) {
        await supabase
          .from('user_subscriptions')
          .update({ status: 'expired' })
          .eq('user_id', searchedUser.id)
          .eq('status', 'active');
      }

      const { data: newSub, error } = await supabase
        .from('user_subscriptions')
        .insert({
          user_id: searchedUser.id,
          package_id: pkg.id,
          status: 'active',
          language_mode: pkg.language_mode,
          sessions_remaining: totalSessions,
          expires_at: expiresAt,
          activated_at: new Date().toISOString(),
          activated_by: user?.id,
          payment_ref: paymentRef.trim() || null,
          notes: notes.trim() || null,
        })
        .select()
        .single();

      if (error) throw error;

      await supabase
        .from('user_profiles')
        .update({ free_questions_used: 0 })
        .eq('id', searchedUser.id);

      setActivatedPackage(pkg);
      setShowSuccessModal(true);
      setPaymentRef('');
      setNotes('');
      setCurrentSubscription(newSub);
      setFreeQuestionsUsed(0);

      setMessage({
        type: 'success',
        text: `Successfully activated ${pkg.name} for ${searchedUser.full_name || searchedUser.email}`,
      });
    } catch (error: any) {
      console.error('Activation error:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to activate subscription' });
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(price);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const filteredPackages = packages.filter(p => p.language_mode === selectedTab);

  const getLanguageModeLabel = (mode: string) => {
    switch (mode) {
      case 'CN': return 'Trilingual (ZH + Pinyin + EN)';
      case 'EN': return 'English Only';
      case 'COMBO': return 'Hemat 5% + Akses CN & EN';
      default: return mode;
    }
  };

  const getTierBadge = (tier: string) => {
    switch (tier) {
      case 'starter': return '🌱 Starter';
      case 'serius': return '⭐ Serius CSCA';
      case 'full_prep': return '🚀 Full Prep Mode';
      case 'lifetime': return '♾️ Lifetime';
      default: return tier;
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-xl p-6">
      <div className="flex items-center gap-3 mb-6">
        <UserCheck className="w-8 h-8 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">User Activation Panel</h2>
      </div>

      {message && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${
            message.type === 'success'
              ? 'bg-green-50 text-green-800 border border-green-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5" />
          ) : (
            <AlertCircle className="w-5 h-5" />
          )}
          <p>{message.text}</p>
        </motion.div>
      )}

      <div className="mb-6">
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          Search User by Email
        </label>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="email"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="user@example.com"
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={searching}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold transition-colors"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {searchedUser && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg p-4 border-2 border-blue-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Users className="w-5 h-5" />
              User Information
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <p className="text-gray-700">
                <span className="font-semibold">Name:</span>{' '}
                {searchedUser.full_name || 'Not provided'}
              </p>
              <p className="text-gray-700">
                <span className="font-semibold">Email:</span> {searchedUser.email}
              </p>
              <p className="text-gray-700">
                <span className="font-semibold">Free Questions Used:</span>{' '}
                <span className={`font-bold ${freeQuestionsUsed >= 10 ? 'text-red-600' : 'text-green-600'}`}>
                  {freeQuestionsUsed}/10
                </span>
              </p>
              <p className="text-gray-700">
                <span className="font-semibold">Current Status:</span>{' '}
                {currentSubscription ? (
                  <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-sm font-medium">
                    Subscribed
                  </span>
                ) : (
                  <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-sm font-medium">
                    Free User
                  </span>
                )}
              </p>
            </div>
          </div>

          {currentSubscription && (
            <div className="bg-yellow-50 rounded-lg p-4 border-2 border-yellow-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Active Subscription</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                <p className="text-gray-700">
                  <span className="font-semibold">Package:</span>{' '}
                  {currentSubscription.subscription_packages?.name || 'Unknown'}
                </p>
                <p className="text-gray-700">
                  <span className="font-semibold">Language Mode:</span>{' '}
                  <span className="font-medium">{getLanguageModeLabel(currentSubscription.language_mode)}</span>
                </p>
                <p className="text-gray-700">
                  <span className="font-semibold">Sessions Remaining:</span>{' '}
                  <span className="font-bold text-blue-600">{currentSubscription.sessions_remaining}</span>
                </p>
                <p className="text-gray-700">
                  <span className="font-semibold">Expires:</span> {formatDate(currentSubscription.expires_at)}
                </p>
              </div>
            </div>
          )}

          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">Select Package</h3>

            <div className="flex border-b border-gray-200 mb-4">
              {['CN', 'EN', 'COMBO'].map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setSelectedTab(mode as 'CN' | 'EN' | 'COMBO');
                    const firstPackage = packages.find(p => p.language_mode === mode);
                    if (firstPackage) setSelectedPackageId(firstPackage.id);
                  }}
                  className={`px-6 py-3 font-semibold transition-all ${
                    selectedTab === mode
                      ? 'border-b-2 border-blue-600 text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  {mode === 'CN' ? 'MANDARIN' : mode === 'EN' ? 'ENGLISH' : 'COMBO'}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredPackages.map((pkg) => (
                <motion.div
                  key={pkg.id}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all ${
                    selectedPackageId === pkg.id
                      ? 'border-blue-500 bg-blue-50 shadow-lg'
                      : 'border-gray-200 hover:border-blue-300 bg-white'
                  }`}
                >
                  {pkg.is_popular && (
                    <div className="absolute -top-2 -right-2 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                      <Star className="w-3 h-3" fill="currentColor" />
                      Terpopuler
                    </div>
                  )}

                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="radio"
                        checked={selectedPackageId === pkg.id}
                        onChange={() => setSelectedPackageId(pkg.id)}
                        className="w-4 h-4 text-blue-600"
                      />
                      <h4 className="font-bold text-gray-900">{getTierBadge(pkg.tier)}</h4>
                    </div>
                  </div>

                  <div className="ml-6 space-y-2">
                    <p className="text-2xl font-bold text-blue-600">{formatPrice(pkg.price)}</p>
                    <p className="text-sm text-gray-600">
                      {pkg.sessions_per_subject} sesi/subject - {pkg.duration_days ? `${pkg.duration_days} hari` : 'Selamanya'}
                    </p>
                    <p className="text-xs text-gray-500">
                      Total: {pkg.sessions_per_subject * 3} sesi (3 subjects)
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Payment Reference (Optional)
            </label>
            <input
              type="text"
              value={paymentRef}
              onChange={(e) => setPaymentRef(e.target.value)}
              placeholder="e.g., Transfer BCA 1234567890"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Admin Notes (Optional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any notes about this activation..."
              rows={3}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>

          <button
            onClick={handleActivate}
            disabled={loading || !selectedPackageId}
            className="w-full px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-bold text-lg transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              'Activating...'
            ) : (
              <>
                <UserCheck className="w-6 h-6" />
                Activate Package
              </>
            )}
          </button>
        </motion.div>
      )}

      {showSuccessModal && activatedPackage && searchedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl p-8 max-w-lg w-full mx-4 shadow-2xl"
          >
            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-10 h-10 text-green-600" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">
                Package Activated Successfully!
              </h3>
            </div>

            <div className="bg-gray-50 rounded-lg p-6 space-y-3 mb-6">
              <div className="flex justify-between">
                <span className="text-gray-600">User:</span>
                <span className="font-semibold">{searchedUser.full_name || searchedUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Email:</span>
                <span className="font-semibold">{searchedUser.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Package:</span>
                <span className="font-semibold">{activatedPackage.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Language Mode:</span>
                <span className="font-semibold">{getLanguageModeLabel(activatedPackage.language_mode)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Sessions:</span>
                <span className="font-semibold">{activatedPackage.sessions_per_subject * 3} total ({activatedPackage.sessions_per_subject} per subject)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Expires:</span>
                <span className="font-semibold">
                  {activatedPackage.duration_days
                    ? formatDate(new Date(Date.now() + activatedPackage.duration_days * 24 * 60 * 60 * 1000).toISOString())
                    : 'Lifetime'
                  }
                </span>
              </div>
              {paymentRef && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Payment Ref:</span>
                  <span className="font-semibold">{paymentRef}</span>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setShowSuccessModal(false);
                setSearchedUser(null);
                setSearchEmail('');
              }}
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold transition-colors"
            >
              Activate Another User
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
