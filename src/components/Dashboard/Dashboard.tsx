import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import Leaderboard from '../Leaderboard/Leaderboard';
import { XPBar } from '../Gamification/XPBar';
import { StreakDisplay } from '../Gamification/StreakDisplay';
import { BadgeShowcase } from '../Gamification/BadgeShowcase';
import { PaymentModal } from '../Payment/PaymentModal';
import UserProfile from '../Profile/UserProfile';
import { useGamification } from '../../hooks/useGamification';
import { updateStreak } from '../../lib/gamification';
import { getFreeQuestionsStatus } from '../../lib/freeTrialAccess';
import { BookOpen, Clock, Lock, Trophy, LogOut, BarChart3, Calculator, Atom, FlaskConical, Shield, Gift, Languages, Library, CircleUser as UserCircle } from 'lucide-react';

interface QuestionSet {
  id: string;
  set_number: number;
  title: string;
  description: string;
  category: string;
  subject: string;
  is_free: boolean;
  is_coming_soon: boolean;
  price_usd: number;
  price_idr: number;
  question_count: number;
  time_limit_minutes: number;
  difficulty_level: string;
  composition_algebra_pct?: number;
  composition_geometry_pct?: number;
  composition_arithmetic_pct?: number;
  composition_statistics_pct?: number;
}

interface UserAccess {
  set_id: string;
  has_access: boolean;
}

interface DashboardProps {
  onStartExam: (setId: string, setNumber: number) => void;
  onViewResults: () => void;
  onAdminPanel: () => void;
  onNavigateGlossary?: () => void;
  onNavigateLanguages?: () => void;
  onNavigateReferrals?: () => void;
}

export function Dashboard({ onStartExam, onViewResults, onAdminPanel, onNavigateGlossary, onNavigateLanguages, onNavigateReferrals }: DashboardProps) {
  const { user, signOut } = useAuth();
  const { stats, loading: gamificationLoading } = useGamification();
  const [questionSets, setQuestionSets] = useState<QuestionSet[]>([]);
  const [userAccess, setUserAccess] = useState<UserAccess[]>([]);
  const [latestSessionId, setLatestSessionId] = useState<string | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<string>('Mathematics');
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showPayment, setShowPayment] = useState(false);
  const [selectedSet, setSelectedSet] = useState<QuestionSet | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [freeQuestionsRemaining, setFreeQuestionsRemaining] = useState(0);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);

  useEffect(() => {
    if (user) {
      loadData();
      checkAdminStatus();
      updateStreak(user.id);
      loadFreeQuestionsStatus();
      checkSubscriptionStatus();
    }
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    const { data: sets } = await supabase
      .from('question_sets')
      .select('*')
      .eq('is_active', true)
      .order('set_number');

    const { data: access } = await supabase
      .from('user_set_access')
      .select('set_id, has_access')
      .eq('user_id', user.id);

    const { data: latestSession } = await supabase
      .from('exam_sessions')
      .select('id')
      .eq('user_id', user.id)
      .eq('completed', true)
      .order('submitted_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    setQuestionSets(sets || []);
    setUserAccess(access || []);
    setLatestSessionId(latestSession?.id || null);
    setLoading(false);
  };

  const checkAdminStatus = async () => {
    if (!user) {
      console.log('No user, skipping admin check');
      return;
    }

    console.log('=== ADMIN CHECK START ===');
    console.log('User ID:', user.id);
    console.log('User email:', user.email);

    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', user.id)
        .maybeSingle();

      console.log('Query result:', { data, error });
      console.log('Is admin:', !!data);
      console.log('=== ADMIN CHECK END ===');

      if (error) {
        console.error('Admin check error:', error);
      }

      setIsAdmin(!!data);
    } catch (err) {
      console.error('Exception during admin check:', err);
      setIsAdmin(false);
    }
  };

  const loadFreeQuestionsStatus = async () => {
    if (!user) return;

    const status = await getFreeQuestionsStatus(user.id);
    setFreeQuestionsRemaining(status.remaining);
  };

  const checkSubscriptionStatus = async () => {
    if (!user) return;

    const { data } = await supabase
      .from('user_subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle();

    if (data) {
      const isNotExpired =
        data.expires_at === null ||
        new Date(data.expires_at) > new Date();
      setHasActiveSubscription(isNotExpired);
    }
  };

  const hasAccess = (setId: string, isFree: boolean) => {
    if (isFree) return true;
    return userAccess.some((a) => a.set_id === setId && a.has_access);
  };

  const handleSetClick = (set: QuestionSet) => {
    if (set.is_coming_soon) {
      alert('Subject ini akan segera tersedia. Stay tuned!');
      return;
    }
    if (hasAccess(set.id, set.is_free)) {
      onStartExam(set.id, set.set_number);
    } else {
      setSelectedSet(set);
      setShowPayment(true);
    }
  };

  const getSubjectIcon = (subject: string) => {
    switch (subject) {
      case 'Mathematics':
        return <Calculator className="w-6 h-6" />;
      case 'Physics':
        return <Atom className="w-6 h-6" />;
      case 'Chemistry':
        return <FlaskConical className="w-6 h-6" />;
      default:
        return <BookOpen className="w-6 h-6" />;
    }
  };

  const subjects = [
    { name: 'Mathematics', icon: Calculator, available: true },
    { name: 'Physics', icon: Atom, available: false },
    { name: 'Chemistry', icon: FlaskConical, available: false },
  ];

  const filteredSets = questionSets.filter(set => set.subject === selectedSubject);

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty.toLowerCase()) {
      case 'easy':
        return 'text-green-600 bg-green-50';
      case 'medium':
        return 'text-yellow-600 bg-yellow-50';
      case 'hard':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-gray-600 bg-gray-50';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-gray-900 text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative" style={{ backgroundColor: '#FFF8E7' }}>
      <div className="fixed inset-0 opacity-20 pointer-events-none">
        <img
          src="https://images.pexels.com/photos/1454360/pexels-photo-1454360.jpeg"
          alt="University background"
          className="w-full h-full object-cover"
        />
      </div>
      <div className="relative z-10">
      <nav className="bg-[#C62828] shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <Trophy className="w-8 h-8 text-[#D4AF37]" />
                <h1 className="ml-3 text-xl font-bold text-white">CSCA Prep Platform</h1>
              </div>
              {!hasActiveSubscription && freeQuestionsRemaining > 0 && (
                <div className="hidden sm:flex items-center px-3 py-1 bg-green-500 text-white rounded-full text-sm font-bold">
                  Free: {freeQuestionsRemaining}/10
                </div>
              )}
              {hasActiveSubscription && (
                <div className="hidden sm:flex items-center px-3 py-1 bg-yellow-500 text-white rounded-full text-sm font-bold">
                  PRO
                </div>
              )}
            </div>
            <div className="flex items-center space-x-4">
              {isAdmin && (
                <button
                  onClick={onAdminPanel}
                  className="flex items-center space-x-2 text-white hover:text-[#D4AF37] transition-colors"
                >
                  <Shield className="w-5 h-5" />
                  <span>Admin Panel</span>
                </button>
              )}
              <button
                onClick={onNavigateGlossary}
                className="flex items-center space-x-2 text-white hover:text-[#D4AF37] transition-colors"
              >
                <Library className="w-5 h-5" />
                <span>Glossary</span>
              </button>
              <button
                onClick={onNavigateLanguages}
                className="flex items-center space-x-2 text-white hover:text-[#D4AF37] transition-colors"
              >
                <Languages className="w-5 h-5" />
                <span>Languages</span>
              </button>
              <button
                onClick={onNavigateReferrals}
                className="flex items-center space-x-2 text-white hover:text-[#D4AF37] transition-colors"
              >
                <Gift className="w-5 h-5" />
                <span>Referrals</span>
              </button>
              <button
                onClick={onViewResults}
                className="flex items-center space-x-2 text-white hover:text-[#D4AF37] transition-colors"
              >
                <BarChart3 className="w-5 h-5" />
                <span>My Progress</span>
              </button>
              <button
                onClick={() => {
                  console.log('Profile button clicked');
                  setShowProfile(true);
                }}
                className="flex items-center space-x-2 text-white hover:text-[#D4AF37] transition-colors"
              >
                <UserCircle className="w-5 h-5" />
                <span>Profile</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h2 className="text-4xl font-bold text-black mb-4">
            Welcome to Elite CSCA Preparation
          </h2>
          <p className="text-xl text-gray-700">
            Master your exam with world-class question sets
          </p>
        </motion.div>

        {!hasActiveSubscription && freeQuestionsRemaining > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl p-4 shadow-lg"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Gift className="w-6 h-6" />
                <div>
                  <p className="font-bold">You have {freeQuestionsRemaining} free questions remaining</p>
                  <p className="text-sm opacity-90">Practice now or upgrade for unlimited access</p>
                </div>
              </div>
              <div className="text-2xl font-bold">
                {freeQuestionsRemaining}/10
              </div>
            </div>
          </motion.div>
        )}

        <div className="mb-8 flex justify-center gap-4">
          {subjects.map((subject) => (
            <motion.button
              key={subject.name}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedSubject(subject.name)}
              className={`flex items-center gap-3 px-6 py-4 rounded-xl font-semibold transition-all ${
                selectedSubject === subject.name
                  ? 'bg-[#C8102E] text-white shadow-xl'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              } ${!subject.available ? 'opacity-60' : ''}`}
            >
              <subject.icon className="w-6 h-6" />
              <div className="text-left">
                <div>{subject.name}</div>
                {!subject.available && (
                  <div className="text-xs text-gray-500">Coming Soon</div>
                )}
              </div>
            </motion.button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {filteredSets.map((set, index) => {
            const accessible = hasAccess(set.id, set.is_free);

            return (
              <motion.div
                key={set.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`bg-white border border-[#E0E0E0] rounded-lg shadow-md overflow-hidden ${
                  set.is_coming_soon ? 'opacity-60' : accessible ? 'cursor-pointer hover:shadow-xl' : 'opacity-75'
                } transition-all duration-300`}
                onClick={() => handleSetClick(set)}
              >
                <div className={`h-2 ${set.is_coming_soon ? 'bg-gray-300' : accessible ? 'bg-[#d4af37]' : 'bg-gray-400'}`} />

                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center">
                      <div
                        className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          set.is_coming_soon ? 'bg-gray-300' : accessible ? 'bg-[#C8102E]' : 'bg-gray-400'
                        }`}
                      >
                        {set.is_coming_soon ? (
                          <Clock className="w-6 h-6 text-white" />
                        ) : accessible ? (
                          <BookOpen className="w-6 h-6 text-white" />
                        ) : (
                          <Lock className="w-6 h-6 text-white" />
                        )}
                      </div>
                      <div className="ml-3">
                        <h3 className="text-lg font-bold text-black">
                          {set.is_coming_soon ? 'Coming Soon' : `Set ${set.set_number}`}
                        </h3>
                        {!set.is_coming_soon && (
                          <span
                            className={`text-xs px-2 py-1 rounded-full ${getDifficultyColor(
                              set.difficulty_level
                            )}`}
                          >
                            {set.difficulty_level}
                          </span>
                        )}
                      </div>
                    </div>
                    {set.is_free && !set.is_coming_soon && (
                      <span className="bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded">
                        FREE
                      </span>
                    )}
                  </div>

                  <h4 className="text-xl font-semibold text-gray-900 mb-2">{set.title}</h4>
                  <p className="text-gray-600 text-sm mb-4">{set.description}</p>

                  {!set.is_coming_soon && set.subject === 'Mathematics' && (
                    <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                      <div className="text-xs font-semibold text-blue-900 mb-2">Komposisi Soal:</div>
                      <div className="space-y-1 text-xs text-blue-800">
                        <div className="flex justify-between">
                          <span>🔢 Algebra</span>
                          <span className="font-semibold">{set.composition_algebra_pct || 35}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>📐 Geometry</span>
                          <span className="font-semibold">{set.composition_geometry_pct || 30}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>➗ Number & Arithmetic</span>
                          <span className="font-semibold">{set.composition_arithmetic_pct || 20}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>📊 Statistics & Probability</span>
                          <span className="font-semibold">{set.composition_statistics_pct || 15}%</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {!set.is_coming_soon && (
                    <div className="flex items-center justify-between text-sm text-gray-500 mb-4">
                      <div className="flex items-center">
                        <BookOpen className="w-4 h-4 mr-1" />
                        <span>{set.question_count} Questions</span>
                      </div>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-1" />
                        <span>{set.time_limit_minutes} mins</span>
                      </div>
                    </div>
                  )}

                  {set.is_coming_soon ? (
                    <button className="w-full bg-gray-300 text-gray-600 py-3 rounded-lg font-semibold cursor-not-allowed">
                      Coming Soon
                    </button>
                  ) : accessible ? (
                    <button className="w-full bg-[#C8102E] text-white py-3 rounded-lg font-semibold hover:bg-[#E63946] transition-colors">
                      Start Practice
                    </button>
                  ) : (
                    <div className="text-center">
                      <p className="text-gray-700 font-semibold mb-2">
                        ${set.price_usd} USD / Rp {set.price_idr.toLocaleString()}
                      </p>
                      <button className="w-full bg-[#d4af37] text-white py-3 rounded-lg font-semibold hover:bg-[#c19b2f] transition-colors">
                        Unlock Set
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {!gamificationLoading && stats && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-12"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              <XPBar totalXP={stats.totalXP} level={stats.level} />
              <StreakDisplay
                currentStreak={stats.currentStreak}
                longestStreak={stats.longestStreak}
              />
              <div className="bg-white rounded-xl p-6 border-2 border-blue-100 shadow-sm">
                <div className="text-center">
                  <div className="text-3xl font-bold text-gray-900 mb-2">
                    {stats.accuracyRate.toFixed(1)}%
                  </div>
                  <div className="text-sm text-gray-600">Overall Accuracy</div>
                  <div className="mt-4 text-xs text-gray-500">
                    {stats.totalCorrectAnswers} / {stats.totalQuestionsAnswered} correct
                  </div>
                </div>
              </div>
            </div>
            <BadgeShowcase />
          </motion.div>
        )}

        <div className="mt-12">
          <Leaderboard currentUserId={user?.id} currentUserSessionId={latestSessionId || undefined} />
        </div>
      </div>

      {showPayment && selectedSet && (
        <PaymentModal
          set={selectedSet}
          onClose={() => {
            setShowPayment(false);
            setSelectedSet(null);
          }}
          onSuccess={() => {
            loadData();
          }}
        />
      )}

      {showProfile && (
        <UserProfile
          onClose={() => {
            console.log('Closing profile');
            setShowProfile(false);
          }}
          onAdminPanel={isAdmin ? onAdminPanel : undefined}
        />
      )}
      </div>
    </div>
  );
}
