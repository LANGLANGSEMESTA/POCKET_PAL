import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import { Shield, Package, FileText, BarChart3, Users, Activity, TrendingUp, Award, Megaphone, FileBarChart, CreditCard, Ticket, BookOpen, Database, Settings, Wallet, UserCog, Upload, UserPlus } from 'lucide-react';
import QuestionEditor from './QuestionEditor';
import SetManager from './SetManager';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { UserManagement } from './UserManagement';
import { SessionMonitoring } from './SessionMonitoring';
import AdvancedAnalytics from './AdvancedAnalytics';
import BadgeManager from './BadgeManager';
import AnnouncementManager from './AnnouncementManager';
import AdvancedReporting from './AdvancedReporting';
import ActivityLogs from './ActivityLogs';
import { ManualPaymentVerification } from './ManualPaymentVerification';
import { CouponManager } from './CouponManager';
import GlossaryManager from './GlossaryManager';
import QuestionBankManager from './QuestionBankManager';
import HighVolumeQuestionBank from './HighVolumeQuestionBank';
import SiteSettingsManager from './SiteSettingsManager';
import SubscriptionPackageManager from './SubscriptionPackageManager';
import UserSubscriptionManager from './UserSubscriptionManager';
import { AvatarModeration } from './AvatarModeration';
import { UserActivation } from './UserActivation';

type AdminView = 'dashboard' | 'sets' | 'questions' | 'users' | 'sessions' | 'advanced-analytics' | 'badges' | 'announcements' | 'reports' | 'activity-logs' | 'payments' | 'coupons' | 'glossary' | 'question-bank' | 'high-volume-bank' | 'site-settings' | 'packages' | 'subscriptions' | 'avatar-moderation' | 'activate';

export function AdminPanel({ onBack }: { onBack: () => void }) {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<AdminView>('dashboard');

  useEffect(() => {
    checkAdminStatus();
  }, [user]);

  const checkAdminStatus = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    setIsAdmin(!!data);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a365d] via-[#2d4a7c] to-[#1a365d] flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1a365d] via-[#2d4a7c] to-[#1a365d] flex items-center justify-center">
        <div className="bg-white rounded-lg p-8 max-w-md text-center">
          <Shield className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-6">You do not have admin privileges.</p>
          <button
            onClick={onBack}
            className="bg-[#1a365d] text-white px-6 py-2 rounded-lg hover:bg-[#2d4a7c] transition-colors"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#1a365d] via-[#2d4a7c] to-[#1a365d] p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 text-[#d4af37]" />
            <h1 className="text-3xl font-bold text-white">Admin Panel</h1>
          </div>
          <button
            onClick={onBack}
            className="bg-white/10 text-white px-4 py-2 rounded-lg hover:bg-white/20 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>

        <div className="flex gap-3 mb-6 overflow-x-auto pb-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('dashboard')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'dashboard'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <BarChart3 className="w-5 h-5" />
            Analytics
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('advanced-analytics')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'advanced-analytics'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            Advanced Analytics
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('sets')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'sets'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Package className="w-5 h-5" />
            Question Sets
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('questions')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'questions'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <FileText className="w-5 h-5" />
            Questions
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('badges')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'badges'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Award className="w-5 h-5" />
            Badges
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('announcements')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'announcements'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Megaphone className="w-5 h-5" />
            Announcements
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('users')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'users'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Users className="w-5 h-5" />
            Users
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('avatar-moderation')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'avatar-moderation'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <UserCog className="w-5 h-5" />
            Avatar Moderation
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('sessions')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'sessions'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Activity className="w-5 h-5" />
            Sessions
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('activity-logs')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'activity-logs'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Activity className="w-5 h-5" />
            Activity Logs
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('reports')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'reports'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <FileBarChart className="w-5 h-5" />
            Reports
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('payments')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'payments'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <CreditCard className="w-5 h-5" />
            Payments
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('coupons')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'coupons'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Ticket className="w-5 h-5" />
            Coupons
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('glossary')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'glossary'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            Glossary
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('question-bank')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'question-bank'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Database className="w-5 h-5" />
            Question Bank
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('high-volume-bank')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'high-volume-bank'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Upload className="w-5 h-5" />
            Bulk Upload
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('site-settings')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'site-settings'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Settings className="w-5 h-5" />
            Site Settings
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('packages')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'packages'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Package className="w-5 h-5" />
            Packages
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('subscriptions')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'subscriptions'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Wallet className="w-5 h-5" />
            Subscriptions
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setActiveView('activate')}
            className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
              activeView === 'activate'
                ? 'bg-white text-[#1a365d] shadow-xl'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <UserPlus className="w-5 h-5" />
            Activate User
          </motion.button>
        </div>

        {activeView === 'dashboard' && <AnalyticsDashboard />}
        {activeView === 'advanced-analytics' && <AdvancedAnalytics />}
        {activeView === 'sets' && <SetManager />}
        {activeView === 'questions' && <QuestionEditor />}
        {activeView === 'badges' && <BadgeManager />}
        {activeView === 'announcements' && <AnnouncementManager />}
        {activeView === 'users' && <UserManagement />}
        {activeView === 'glossary' && <GlossaryManager />}
        {activeView === 'question-bank' && <QuestionBankManager />}
        {activeView === 'high-volume-bank' && <HighVolumeQuestionBank />}
        {activeView === 'sessions' && <SessionMonitoring />}
        {activeView === 'activity-logs' && <ActivityLogs />}
        {activeView === 'payments' && <ManualPaymentVerification />}
        {activeView === 'coupons' && <CouponManager />}
        {activeView === 'reports' && <AdvancedReporting />}
        {activeView === 'site-settings' && <SiteSettingsManager />}
        {activeView === 'packages' && <SubscriptionPackageManager />}
        {activeView === 'subscriptions' && <UserSubscriptionManager />}
        {activeView === 'avatar-moderation' && <AvatarModeration />}
        {activeView === 'activate' && <UserActivation />}
      </div>
    </div>
  );
}

export default AdminPanel;
