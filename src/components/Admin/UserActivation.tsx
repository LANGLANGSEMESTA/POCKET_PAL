import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import { Search, UserCheck, Package, Calendar, Clock, CheckCircle, AlertCircle } from 'lucide-react';

interface PackageOption {
  name: string;
  sessions: number;
  duration_hours: number | null;
}

const PACKAGES: PackageOption[] = [
  { name: 'Starter', sessions: 3, duration_hours: 30 },
  { name: 'Serius CSCA', sessions: 15, duration_hours: 60 },
  { name: 'Full Prep Mode', sessions: 30, duration_hours: 90 },
  { name: 'Lifetime', sessions: 9999, duration_hours: null },
];

export function UserActivation() {
  const { user } = useAuth();
  const [searchEmail, setSearchEmail] = useState('');
  const [searchedUser, setSearchedUser] = useState<any>(null);
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [selectedPackage, setSelectedPackage] = useState<string>('Starter');
  const [selectedLanguageMode, setSelectedLanguageMode] = useState<'CN' | 'EN' | 'COMBO'>('CN');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSearch = async () => {
    if (!searchEmail.trim()) {
      setMessage({ type: 'error', text: 'Please enter an email address' });
      return;
    }

    setSearching(true);
    setMessage(null);
    setSearchedUser(null);
    setCurrentSubscription(null);

    try {
      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .select('id, email, full_name')
        .eq('email', searchEmail.trim())
        .maybeSingle();

      if (profileError) throw profileError;

      if (!profile) {
        setMessage({ type: 'error', text: 'User not found' });
        setSearching(false);
        return;
      }

      setSearchedUser(profile);

      const { data: subscription, error: subError } = await supabase
        .from('user_subscriptions')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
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

    const pkg = PACKAGES.find(p => p.name === selectedPackage);
    if (!pkg) {
      setMessage({ type: 'error', text: 'Invalid package selected' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const expiresAt = pkg.duration_hours
        ? new Date(Date.now() + pkg.duration_hours * 60 * 60 * 1000).toISOString()
        : null;

      if (currentSubscription) {
        const { error } = await supabase
          .from('user_subscriptions')
          .update({
            status: 'active',
            sessions_remaining: pkg.sessions,
            language_mode: selectedLanguageMode,
            expires_at: expiresAt,
            activated_at: new Date().toISOString(),
            activated_by: user?.id,
            admin_notes: notes.trim() || null,
            updated_at: new Date().toISOString(),
          })
          .eq('id', currentSubscription.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_subscriptions')
          .insert({
            user_id: searchedUser.id,
            status: 'active',
            sessions_remaining: pkg.sessions,
            language_mode: selectedLanguageMode,
            expires_at: expiresAt,
            activated_at: new Date().toISOString(),
            activated_by: user?.id,
            admin_notes: notes.trim() || null,
          });

        if (error) throw error;
      }

      setMessage({
        type: 'success',
        text: `Successfully activated ${pkg.name} package for ${searchedUser.full_name || searchedUser.email}`,
      });

      setNotes('');

      const { data: updatedSub } = await supabase
        .from('user_subscriptions')
        .select('*')
        .eq('user_id', searchedUser.id)
        .order('created_at', { ascending: false })
        .maybeSingle();

      setCurrentSubscription(updatedSub);
    } catch (error: any) {
      console.error('Activation error:', error);
      setMessage({ type: 'error', text: error.message || 'Failed to activate subscription' });
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="bg-white rounded-lg shadow-xl p-6">
      <div className="flex items-center gap-3 mb-6">
        <UserCheck className="w-8 h-8 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">User Activation</h2>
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
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">User Information</h3>
            <div className="space-y-2">
              <p className="text-gray-700">
                <span className="font-semibold">Name:</span>{' '}
                {searchedUser.full_name || 'Not provided'}
              </p>
              <p className="text-gray-700">
                <span className="font-semibold">Email:</span> {searchedUser.email}
              </p>
            </div>
          </div>

          {currentSubscription && (
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-3">Current Subscription</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <p className="text-gray-700">
                  <span className="font-semibold">Status:</span>{' '}
                  <span
                    className={`px-2 py-1 rounded text-sm font-medium ${
                      currentSubscription.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : currentSubscription.status === 'expired'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {currentSubscription.status}
                  </span>
                </p>
                <p className="text-gray-700">
                  <span className="font-semibold">Sessions Remaining:</span>{' '}
                  {currentSubscription.sessions_remaining || 0}
                </p>
                <p className="text-gray-700">
                  <span className="font-semibold">Expires At:</span>{' '}
                  {formatDate(currentSubscription.expires_at)}
                </p>
                <p className="text-gray-700">
                  <span className="font-semibold">Activated At:</span>{' '}
                  {formatDate(currentSubscription.activated_at)}
                </p>
                <p className="text-gray-700">
                  <span className="font-semibold">Language Mode:</span>{' '}
                  <span className={`px-2 py-1 rounded text-sm font-medium ${
                    currentSubscription.language_mode === 'CN'
                      ? 'bg-red-100 text-red-800'
                      : currentSubscription.language_mode === 'EN'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {currentSubscription.language_mode === 'CN' && 'Mandarin (Trilingual)'}
                    {currentSubscription.language_mode === 'EN' && 'English Only'}
                    {currentSubscription.language_mode === 'COMBO' && 'COMBO (CN + EN)'}
                  </span>
                </p>
                {currentSubscription.admin_notes && (
                  <p className="text-gray-700 col-span-2">
                    <span className="font-semibold">Previous Notes:</span>{' '}
                    {currentSubscription.admin_notes}
                  </p>
                )}
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Select Package
            </label>
            <select
              value={selectedPackage}
              onChange={(e) => setSelectedPackage(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {PACKAGES.map((pkg) => (
                <option key={pkg.name} value={pkg.name}>
                  {pkg.name} - {pkg.sessions} sessions
                  {pkg.duration_hours ? ` (${pkg.duration_hours}hrs)` : ' (Lifetime)'}
                </option>
              ))}
            </select>
            <div className="mt-2 p-3 bg-gray-50 rounded border border-gray-200">
              {(() => {
                const pkg = PACKAGES.find(p => p.name === selectedPackage);
                if (!pkg) return null;
                return (
                  <div className="flex items-center gap-6 text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4" />
                      <span>{pkg.sessions} sessions</span>
                    </div>
                    {pkg.duration_hours ? (
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>{pkg.duration_hours} hours validity</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4" />
                        <span>Never expires</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Language Mode
            </label>
            <select
              value={selectedLanguageMode}
              onChange={(e) => setSelectedLanguageMode(e.target.value as 'CN' | 'EN' | 'COMBO')}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="CN">Mandarin (CN) - Trilingual: Chinese + Pinyin + English</option>
              <option value="EN">English (EN) - English Only</option>
              <option value="COMBO">COMBO (CN + EN) - User can toggle between both modes</option>
            </select>
            <div className="mt-2 p-3 bg-gray-50 rounded border border-gray-200 text-sm text-gray-600">
              {selectedLanguageMode === 'CN' && (
                <p>
                  <strong>Trilingual Mode:</strong> Questions will show Chinese characters, Pinyin romanization, and English translations together.
                </p>
              )}
              {selectedLanguageMode === 'EN' && (
                <p>
                  <strong>English Only:</strong> Questions will show only in English, suitable for students who don't read Chinese.
                </p>
              )}
              {selectedLanguageMode === 'COMBO' && (
                <p>
                  <strong>COMBO Mode:</strong> User can switch between Trilingual (CN) and English (EN) modes before starting each exam. Includes 5% discount benefit.
                </p>
              )}
            </div>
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
            disabled={loading}
            className="w-full px-6 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-bold text-lg transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              'Activating...'
            ) : (
              <>
                <UserCheck className="w-6 h-6" />
                Activate Subscription
              </>
            )}
          </button>
        </motion.div>
      )}
    </div>
  );
}
