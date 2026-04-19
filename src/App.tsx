import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { supabase } from './lib/supabase';
import LandingPage from './components/Landing/LandingPage';
import { Login } from './components/Auth/Login';
import { MultiStepRegister } from './components/Auth/MultiStepRegister';
import { ForgotPassword } from './components/Auth/ForgotPassword';
import { ResetPassword } from './components/Auth/ResetPassword';
import { Dashboard } from './components/Dashboard/Dashboard';
import { SubjectExam } from './components/Exam/SubjectExam';
import { HskSimulator } from './components/Exam/HskSimulator';
import { Results } from './components/Results/Results';
import { AdminPanel } from './components/Admin/AdminPanel';
import PrivacyPolicy from './components/Legal/PrivacyPolicy';
import TermsOfService from './components/Legal/TermsOfService';
import RefundPolicy from './components/Legal/RefundPolicy';
import ContactUs from './components/Contact/ContactUs';
import Footer from './components/Footer/Footer';
import GlossaryBrowser from './components/Glossary/GlossaryBrowser';
import { FloatingContact } from './components/Contact/FloatingContact';
import { ArrowLeft } from 'lucide-react';
import AffiliateDashboard, { AffiliateGuide } from './components/Affiliate/AffiliateDashboard';
import PaymentSuccess from './components/Payment/PaymentSuccess';
import { HskTocflPage } from './components/Landing/HskTocflPage';
import { TranslationService } from './components/Translation/TranslationService';

type AppView =
  | 'landing' | 'login' | 'register' | 'forgot-password' | 'reset-password'
  | 'dashboard' | 'exam' | 'results' | 'admin' | 'affiliate' | 'affiliate-guide'
  | 'privacy' | 'terms' | 'refund' | 'contact' | 'glossary' | 'payment-success'
  | 'hsk-tocfl' | 'hsk-simulator-l1' | 'hsk-simulator-l2' | 'translation';

function AppContent() {
  const { user, loading } = useAuth();
  const [view, setView] = useState<AppView>('landing');
  const [currentSubject, setCurrentSubject] = useState<'Mathematics' | 'Chemistry' | 'Physics'>('Mathematics');
  const [currentSessionId, setCurrentSessionId] = useState<string>('');

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setView('reset-password');
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setView('landing');
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [view]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#C62828] to-[#D4AF37] flex items-center justify-center">
        <div className="text-white text-2xl font-semibold">Loading CSCA Gateway...</div>
      </div>
    );
  }

  // ── Public pages (no login required) ──
  if (view === 'payment-success') return <PaymentSuccess onBack={() => setView('dashboard')} />;
  if (view === 'hsk-tocfl') return <HskTocflPage onBack={() => setView('landing')} />;
  if (view === 'privacy') return (<><PrivacyPolicy /><Footer onNavigate={setView} /></>);
  if (view === 'terms') return (<><TermsOfService /><Footer onNavigate={setView} /></>);
  if (view === 'refund') return (<><RefundPolicy /><Footer onNavigate={setView} /></>);
  if (view === 'contact') return (<><ContactUs /><Footer onNavigate={setView} /></>);
  if (view === 'affiliate-guide') {
    return (
      <>
        <div className="min-h-screen bg-gray-50">
          <div className="bg-white border-b border-gray-200 shadow-sm">
            <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
              <button onClick={() => setView('landing')} className="flex items-center gap-2 text-gray-600 hover:text-[#C62828]">
                <ArrowLeft className="w-5 h-5" /><span>Kembali</span>
              </button>
              <h1 className="text-xl font-bold text-[#212121]">CSCA Gateway Affiliate</h1>
              <button
                onClick={() => setView(user ? 'affiliate' : 'register')}
                className="px-4 py-2 bg-[#C62828] text-white rounded-xl text-sm font-semibold hover:bg-[#A61F1F]">
                {user ? 'Dashboard Afiliasi' : 'Daftar Sekarang'}
              </button>
            </div>
          </div>
          <div className="max-w-5xl mx-auto px-4 py-8">
            <AffiliateGuide />
          </div>
        </div>
        <Footer onNavigate={setView} />
      </>
    );
  }

  // ── Auth pages ──
  if (!user) {
    if (view === 'login') {
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center p-4">
          <Login
            onToggleMode={() => setView('register')}
            onForgotPassword={() => setView('forgot-password')}
          />
        </div>
      );
    }
    if (view === 'register') {
      return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center p-4">
          <MultiStepRegister onToggleMode={() => setView('login')} />
        </div>
      );
    }
    if (view === 'forgot-password') return <ForgotPassword onBack={() => setView('login')} />;
    if (view === 'reset-password') return <ResetPassword onSuccess={() => setView('login')} />;
    return (
      <>
        <LandingPage onNavigate={(newView) => setView(newView as AppView)} onNavigateHsk={() => setView('hsk-tocfl')} onNavigateTranslation={() => setView('register')} />
        <Footer onNavigate={setView} />
      </>
    );
  }

  // ── Authenticated pages ──
  if (view === 'forgot-password') return <ForgotPassword onBack={() => setView('login')} />;
  if (view === 'reset-password') return <ResetPassword onSuccess={() => setView('login')} />;

  // HSK Simulator — L1 & L2 (free tier, login required)
  if (view === 'hsk-simulator-l1') {
    return <HskSimulator level="HSK1" onBack={() => setView('dashboard')} />;
  }
  if (view === 'hsk-simulator-l2') {
    return <HskSimulator level="HSK2" onBack={() => setView('dashboard')} />;
  }

  if (view === 'translation') {
    return <TranslationService onBack={() => setView('dashboard')} />;
  }

  if (view === 'exam') {
    return (
      <SubjectExam
        subject={currentSubject}
        onComplete={(sessionId) => {
          setCurrentSessionId(sessionId);
          setView('results');
        }}
        onExit={() => setView('dashboard')}
      />
    );
  }

  if (view === 'results') {
    return (
      <>
        <Results
          sessionId={currentSessionId}
          onBack={() => {
            setView('dashboard');
            setCurrentSessionId('');
          }}
        />
        <Footer onNavigate={setView} />
      </>
    );
  }

  if (view === 'admin') {
    return (
      <>
        <AdminPanel onBack={() => setView('dashboard')} />
        <Footer onNavigate={setView} />
      </>
    );
  }

  if (view === 'affiliate') {
    return (
      <>
        <AffiliateDashboard onBack={() => setView('dashboard')} />
        <Footer onNavigate={setView} />
      </>
    );
  }

  if (view === 'glossary') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <button
            onClick={() => setView('dashboard')}
            className="mb-6 px-4 py-2 bg-[#C62828] text-white rounded-lg hover:bg-[#A61F1F] transition-colors flex items-center gap-2"
          >
            ← Back to Dashboard
          </button>
          <GlossaryBrowser />
        </div>
        <Footer onNavigate={setView} />
      </div>
    );
  }

  return (
    <>
      <Dashboard
        onStartExam={(subject) => {
          setCurrentSubject(subject);
          setView('exam');
        }}
        onLogout={handleLogout}
        onAdminPanel={() => setView('admin')}
        onGlossary={() => setView('glossary')}
        onAffiliate={() => setView('affiliate')}
        onUpgrade={() => setView('payment-success')}
        onHskSimulator={(level) => setView(level === 'HSK1' ? 'hsk-simulator-l1' : 'hsk-simulator-l2')}
        onTranslation={() => setView('translation')}
      />
      <Footer onNavigate={setView} />
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
      <FloatingContact />
    </AuthProvider>
  );
}

export default App;
