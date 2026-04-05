import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LandingPage from './components/Landing/LandingPage';
import { Login } from './components/Auth/Login';
import { MultiStepRegister } from './components/Auth/MultiStepRegister';
import { ForgotPassword } from './components/Auth/ForgotPassword';
import { ResetPassword } from './components/Auth/ResetPassword';
import { Dashboard } from './components/Dashboard/Dashboard';
import { Exam } from './components/Exam/Exam';
import { Results } from './components/Results/Results';
import { AdminPanel } from './components/Admin/AdminPanel';
import PrivacyPolicy from './components/Legal/PrivacyPolicy';
import TermsOfService from './components/Legal/TermsOfService';
import RefundPolicy from './components/Legal/RefundPolicy';
import ContactUs from './components/Contact/ContactUs';
import Footer from './components/Footer/Footer';
import GlossaryBrowser from './components/Glossary/GlossaryBrowser';
import { ReferralDashboard } from './components/Referral/ReferralDashboard';
import LanguageSettings from './components/Settings/LanguageSettings';
import { FreePracticeMode } from './components/FreeTrial/FreePracticeMode';
import { FloatingContact } from './components/Contact/FloatingContact';

type AppView = 'landing' | 'login' | 'register' | 'forgot-password' | 'reset-password' | 'dashboard' | 'exam' | 'results' | 'admin' | 'privacy' | 'terms' | 'refund' | 'contact' | 'glossary' | 'languages' | 'referrals' | 'free-practice';

function AppContent() {
  const { user, loading } = useAuth();
  const [view, setView] = useState<AppView>('landing');
  const [currentSetId, setCurrentSetId] = useState<string>('');
  const [currentSetNumber, setCurrentSetNumber] = useState<number>(0);
  const [currentSessionId, setCurrentSessionId] = useState<string>('');

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-600 to-cyan-600 flex items-center justify-center">
        <div className="text-white text-2xl font-semibold">Loading CSCA Platform...</div>
      </div>
    );
  }

  // Public pages accessible without login
  if (view === 'privacy') {
    return (
      <>
        <PrivacyPolicy />
        <Footer onNavigate={setView} />
      </>
    );
  }

  if (view === 'terms') {
    return (
      <>
        <TermsOfService />
        <Footer onNavigate={setView} />
      </>
    );
  }

  if (view === 'refund') {
    return (
      <>
        <RefundPolicy />
        <Footer onNavigate={setView} />
      </>
    );
  }

  if (view === 'contact') {
    return (
      <>
        <ContactUs />
        <Footer onNavigate={setView} />
      </>
    );
  }

  if (!user && view === 'landing') {
    return (
      <>
        <LandingPage onNavigate={(newView) => setView(newView)} />
        <Footer onNavigate={setView} />
      </>
    );
  }

  if (!user && view === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center p-4">
        <Login
          onToggleMode={() => setView('register')}
          onForgotPassword={() => setView('forgot-password')}
        />
      </div>
    );
  }

  if (!user && view === 'register') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 to-blue-900 flex items-center justify-center p-4">
        <MultiStepRegister onToggleMode={() => setView('login')} />
      </div>
    );
  }

  if (view === 'forgot-password') {
    return <ForgotPassword onBack={() => setView('login')} />;
  }

  if (view === 'reset-password') {
    return <ResetPassword onSuccess={() => setView('login')} />;
  }

  if (!user) {
    setView('landing');
    return null;
  }

  if (view === 'exam') {
    return (
      <Exam
        setId={currentSetId}
        setNumber={currentSetNumber}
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

  if (view === 'glossary') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <button
            onClick={() => setView('dashboard')}
            className="mb-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            ← Back to Dashboard
          </button>
          <GlossaryBrowser />
        </div>
        <Footer onNavigate={setView} />
      </div>
    );
  }

  if (view === 'referrals') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <button
            onClick={() => setView('dashboard')}
            className="mb-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            ← Back to Dashboard
          </button>
          <ReferralDashboard />
        </div>
        <Footer onNavigate={setView} />
      </div>
    );
  }

  if (view === 'languages') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <button
            onClick={() => setView('dashboard')}
            className="mb-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            ← Back to Dashboard
          </button>
          <LanguageSettings />
        </div>
        <Footer onNavigate={setView} />
      </div>
    );
  }

  if (view === 'free-practice') {
    return <FreePracticeMode />;
  }

  return (
    <>
      <Dashboard
        onStartExam={(setId, setNumber) => {
          setCurrentSetId(setId);
          setCurrentSetNumber(setNumber);
          setView('exam');
        }}
        onViewResults={() => setView('results')}
        onAdminPanel={() => setView('admin')}
        onNavigateGlossary={() => setView('glossary')}
        onNavigateLanguages={() => setView('languages')}
        onNavigateReferrals={() => setView('referrals')}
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
