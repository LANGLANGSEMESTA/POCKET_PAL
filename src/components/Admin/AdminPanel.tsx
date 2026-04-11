import { useEffect, useState } from 'react';
import { MockExamManager } from './MockExamManager';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { motion } from 'framer-motion';
import { Shield, Package, BarChart3, Users, Activity, TrendingUp, FileBarChart, CreditCard, BookOpen, Database, Settings, Wallet, Upload, UserPlus, Trophy } from 'lucide-react';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { UserManagement } from './UserManagement';
import { SessionMonitoring } from './SessionMonitoring';
import AdvancedAnalytics from './AdvancedAnalytics';
import AdvancedReporting from './AdvancedReporting';
import { ManualPaymentVerification } from './ManualPaymentVerification';
import GlossaryManager from './GlossaryManager';
import QuestionBankManager from './QuestionBankManager';
import HighVolumeQuestionBank from './HighVolumeQuestionBank';
import SiteSettingsManager from './SiteSettingsManager';
import SubscriptionPackageManager from './SubscriptionPackageManager';
import UserSubscriptionManager from './UserSubscriptionManager';
import { UserActivation } from './UserActivation';

type AdminView = 'dashboard' | 'users' | 'sessions' | 'advanced-analytics' | 'reports' | 'payments' | 'glossary' | 'question-bank' | 'high-volume-bank' | 'site-settings' | 'packages' | 'subscriptions' | 'activate' | 'mock-exam';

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

    const { data } = await supabase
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

  const tabs = [
    { id: 'dashboard', label: 'Analytics', icon: BarChart3 },
    { id: 'advanced-analytics', label: 'Advanced Analytics', icon: TrendingUp },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'sessions', label: 'Sessions', icon: Activity },
    { id: 'reports', label: 'Reports', icon: FileBarChart },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'question-bank', label: 'Question Bank', icon: Database },
    { id: 'high-volume-bank', label: 'Bulk Upload', icon: Upload },
    { id: 'glossary', label: 'Glossary', icon: BookOpen },
    { id: 'site-settings', label: 'Site Settings', icon: Settings },
    { id: 'packages', label: 'Packages', icon: Package },
    { id: 'subscriptions', label: 'Subscriptions', icon: Wallet },
    { id: 'activate', label: 'Activate User', icon: UserPlus },
    { id: 'mock-exam', label: 'Live Mock Exam', icon: Trophy },
  ];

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
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <motion.button
                key={tab.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setActiveView(tab.id as AdminView)}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all whitespace-nowrap ${
                  activeView === tab.id
                    ? 'bg-white text-[#1a365d] shadow-xl'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </motion.button>
            );
          })}
        </div>

        {activeView === 'dashboard' && <AnalyticsDashboard />}
        {activeView === 'advanced-analytics' && <AdvancedAnalytics />}
        {activeView === 'users' && <UserManagement />}
        {activeView === 'sessions' && <SessionMonitoring />}
        {activeView === 'reports' && <AdvancedReporting />}
        {activeView === 'payments' && <ManualPaymentVerification />}
        {activeView === 'glossary' && <GlossaryManager />}
        {activeView === 'question-bank' && <QuestionBankManager />}
        {activeView === 'high-volume-bank' && <HighVolumeQuestionBank />}
        {activeView === 'site-settings' && <SiteSettingsManager />}
        {activeView === 'packages' && <SubscriptionPackageManager />}
        {activeView === 'subscriptions' && <UserSubscriptionManager />}
        {activeView === 'activate' && <UserActivation />}
        {activeView === 'mock-exam' && <MockExamManager />}
      </div>
    </div>
  );
}

export default AdminPanel;
