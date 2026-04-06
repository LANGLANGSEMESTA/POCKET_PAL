import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { BookOpen, Calculator, Atom, FlaskConical, LogOut, Trophy, Flame, Star, Clock, CheckCircle, Lock, ChevronRight, User, Shield } from 'lucide-react';

interface Subscription {
  id: string;
  package_id: string;
  status: string;
  starts_at: string;
  expires_at: string | null;
  sessions_remaining: number;
  language_mode: string;
  activated_at: string | null;
}

interface Profile {
  full_name: string;
  email: string;
  free_questions_used: number;
  role: string;
}

interface ExamSession {
  id: string;
  subject: string;
  score: number;
  completed_at: string;
  total_questions: number;
  correct_answers: number;
}

interface DashboardProps {
  onStartExam: (subject: 'Mathematics' | 'Chemistry' | 'Physics') => void;
  onLogout: () => void;
  onAdminPanel?: () => void;
  onGlossary?: () => void;
}

const SUBJECTS = [
  { key: 'Mathematics', label: 'Mathematics', labelZh: '数学', icon: Calculator, color: 'from-blue-500 to-blue-600', border: 'border-blue-200' },
  { key: 'Chemistry', label: 'Chemistry', labelZh: '化学', icon: FlaskConical, color: 'from-green-500 to-green-600', border: 'border-green-200' },
  { key: 'Physics', label: 'Physics', labelZh: '物理', icon: Atom, color: 'from-purple-500 to-purple-600', border: 'border-purple-200' },
];

export function Dashboard({ onStartExam, onLogout, onAdminPanel, onGlossary }: DashboardProps) {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [recentSessions, setRecentSessions] = useState<ExamSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('full_name, email, free_questions_used, role')
        .eq('id', user!.id)
        .maybeSingle();
      if (profileData) setProfile(profileData);

      // Load active subscription - use maybeSingle to avoid error when no subscription
      const { data: subData } = await supabase
        .from('user_subscriptions')
        .select('*')
        .eq('user_id', user!.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (subData) setSubscription(subData);

      // Load recent exam sessions
      const { data: sessionsData } = await supabase
        .from('exam_sessions')
        .select('id, subject, score, completed_at, total_questions, correct_answers')
        .eq('user_id', user!.id)
        .order('completed_at', { ascending: false })
        .limit(5);
      if (sessionsData) setRecentSessions(sessionsData);

    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  };

  const getFreeQuestionsRemaining = () => {
    if (!profile) return 10; // default 10 if profile not loaded yet
    return Math.max(0, 10 - (profile.free_questions_used || 0));
  };

  const getDaysRemaining = () => {
    if (!subscription?.expires_at) return null;
    const diff = new Date(subscription.expires_at).getTime() - new Date().getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const getLanguageBadge = () => {
    if (!subscription) return null;
    const mode = subscription.language_mode;
    if (mode === 'CN') return { label: '🇨🇳 Mandarin (CN)', color: 'bg-red-100 text-red-700' };
    if (mode === 'EN') return { label: '🌍 English (EN)', color: 'bg-blue-100 text-blue-700' };
    if (mode === 'COMBO') return { label: '⭐ COMBO (CN + EN)', color: 'bg-yellow-100 text-yellow-700' };
    return null;
  };

  const canStartExam = () => {
    if (subscription?.status === 'active') {
      if (!subscription.expires_at) return true;
      return new Date(subscription.expires_at) > new Date();
    }
    return getFreeQuestionsRemaining() > 0;
  };

  const getSubjectSessionCount = (subject: string) => recentSessions.filter(s => s.subject === subject).length;

  const getSubjectAvgScore = (subject: string) => {
    const sessions = recentSessions.filter(s => s.subject === subject);
    if (sessions.length === 0) return null;
    return Math.round(sessions.reduce((acc, s) => acc + s.score, 0) / sessions.length);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#C62828] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  const langBadge = getLanguageBadge();
  const daysRemaining = getDaysRemaining();
  const freeRemaining = getFreeQuestionsRemaining();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-[#C62828] to-[#D4AF37] rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-[#212121] text-lg">CSCA Gateway</h1>
              <p className="text-xs text-gray-500">Exam Practice Platform</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <User className="w-4 h-4" />
              <span>{profile?.full_name || user?.email}</span>
            </div>
            {onGlossary && (
              <button onClick={onGlossary} className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-[#C62828] hover:bg-red-50 rounded-lg transition-all">
                <BookOpen className="w-4 h-4" />
                <span>Glossary</span>
              </button>
            )}
            {profile?.role === 'admin' && onAdminPanel && (
              <button onClick={onAdminPanel} className="flex items-center gap-1 px-3 py-2 text-sm text-white bg-[#C62828] rounded-lg hover:bg-[#A61F1F] transition-all">
                <Shield className="w-4 h-4" />
                <span>Admin Panel</span>
              </button>
            )}
            <button
              onClick={onLogout}
              className="flex items-center gap-1 px-3 py-2 text-sm text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">

        {/* Subscription Status */}
        {subscription ? (
          <div className="bg-white rounded-2xl border-2 border-[#D4AF37]/30 p-6 mb-6 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <span className="font-bold text-green-700">Active Subscription</span>
                  {langBadge && (
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${langBadge.color}`}>
                      {langBadge.label}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  {subscription.sessions_remaining !== null && (
                    <span className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-[#D4AF37]" />
                      {subscription.sessions_remaining >= 9999 ? 'Unlimited sessions' : `${subscription.sessions_remaining} sessions remaining`}
                    </span>
                  )}
                  {daysRemaining !== null && (
                    <span className="flex items-center gap-1">
                      <Clock className="w-4 h-4 text-blue-500" />
                      {daysRemaining} days remaining
                    </span>
                  )}
                  {!subscription.expires_at && (
                    <span className="flex items-center gap-1">
                      <Trophy className="w-4 h-4 text-[#D4AF37]" />
                      Lifetime Access
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-200 p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Star className="w-5 h-5 text-amber-500" />
                  <span className="font-bold text-amber-800">Free Trial</span>
                </div>
                <p className="text-sm text-amber-700">
                  {freeRemaining > 0
                    ? `${freeRemaining} free questions remaining`
                    : 'Free questions used up — upgrade to continue'}
                </p>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold text-amber-600">{freeRemaining}/10</div>
                <p className="text-xs text-amber-600">questions left</p>
              </div>
            </div>
            {freeRemaining === 0 && (
              <div className="mt-4 p-3 bg-white rounded-xl border border-amber-200">
                <p className="text-sm text-gray-700 font-medium">Contact admin to upgrade:</p>
                <p className="text-sm text-gray-600">📱 WhatsApp: +62 811 395 415 | Telegram: @cscagateway</p>
              </div>
            )}
          </div>
        )}

        {/* Subject Cards */}
        <h2 className="text-2xl font-bold text-[#212121] mb-4">Choose Subject</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {SUBJECTS.map((subject) => {
            const Icon = subject.icon;
            const avgScore = getSubjectAvgScore(subject.key);
            const sessionCount = getSubjectSessionCount(subject.key);
            const locked = !canStartExam();

            return (
              <div
                key={subject.key}
                className={`bg-white rounded-2xl border-2 ${subject.border} shadow-sm overflow-hidden transition-all duration-300 ${locked ? 'opacity-60' : 'hover:shadow-xl hover:scale-[1.02]'}`}
              >
                <div className={`bg-gradient-to-r ${subject.color} p-6`}>
                  <div className="flex items-center justify-between">
                    <Icon className="w-10 h-10 text-white" />
                    {locked && <Lock className="w-5 h-5 text-white/70" />}
                  </div>
                  <h3 className="text-xl font-bold text-white mt-3">{subject.label}</h3>
                  <p className="text-white/80 text-sm">{subject.labelZh}</p>
                </div>
                <div className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-[#212121]">{sessionCount}</div>
                      <div className="text-xs text-gray-500">Sessions</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-[#212121]">
                        {avgScore !== null ? `${avgScore}%` : '-'}
                      </div>
                      <div className="text-xs text-gray-500">Avg Score</div>
                    </div>
                    {subscription && (
                      <div className="text-center">
                        <div className="text-2xl font-bold text-[#C62828]">
                          {subscription.sessions_remaining >= 9999 ? '∞' : subscription.sessions_remaining}
                        </div>
                        <div className="text-xs text-gray-500">Left</div>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => !locked && onStartExam(subject.key as 'Mathematics' | 'Chemistry' | 'Physics')}
                    disabled={locked}
                    className={`w-full py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all ${
                      locked
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        : `bg-gradient-to-r ${subject.color} text-white hover:opacity-90 shadow-md`
                    }`}
                  >
                    {locked ? (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Upgrade to Access</span>
                      </>
                    ) : (
                      <>
                        <span>Start Exam</span>
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recent Sessions */}
        {recentSessions.length > 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-[#212121] mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#C62828]" />
              Recent Sessions
            </h2>
            <div className="space-y-3">
              {recentSessions.map((session) => (
                <div key={session.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      session.subject === 'Mathematics' ? 'bg-blue-100' :
                      session.subject === 'Chemistry' ? 'bg-green-100' : 'bg-purple-100'
                    }`}>
                      {session.subject === 'Mathematics' && <Calculator className="w-4 h-4 text-blue-600" />}
                      {session.subject === 'Chemistry' && <FlaskConical className="w-4 h-4 text-green-600" />}
                      {session.subject === 'Physics' && <Atom className="w-4 h-4 text-purple-600" />}
                    </div>
                    <div>
                      <p className="font-semibold text-[#212121] text-sm">{session.subject}</p>
                      <p className="text-xs text-gray-500">
                        {new Date(session.completed_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`text-lg font-bold ${
                      session.score >= 80 ? 'text-green-600' :
                      session.score >= 60 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {Math.round(session.score)}%
                    </div>
                    <p className="text-xs text-gray-500">{session.correct_answers}/{session.total_questions} correct</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {recentSessions.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
            <Flame className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-gray-600 mb-1">No sessions yet</h3>
            <p className="text-gray-500 text-sm">Start your first exam to track progress!</p>
          </div>
        )}

      </div>
    </div>
  );
}
