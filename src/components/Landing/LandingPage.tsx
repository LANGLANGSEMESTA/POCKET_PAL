// v4 — Restructured, EN/ZH toggle only
import { useState, useEffect } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages, Check, MessageCircle, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { getCurrencyFlag, type Currency } from '../../lib/currency';
import { MockExamSection } from '../MockExam/MockExamSection';

interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;
  onNavigateHsk?: () => void;
  onNavigateTranslation?: () => void;
}

const STATS = [
  { value: '1,005', label: 'Practice Questions', labelZh: '练习题目' },
  { value: '24/7', label: 'Access Anywhere', labelZh: '随时访问' },
  { value: '15', label: 'Target Universities', labelZh: '目标大学' },
];

const TESTIMONIALS = [
  { name: 'Rizky Aditya Putra', country: 'Indonesia', flag: '🇮🇩', score: 91, subject: 'Mathematics', subjectZh: '数学', quote: 'Questions are very similar to the real CSCA exam. Got into Fudan University for Chemical Engineering!', quoteZh: '题目与真实CSCA考试非常相似。被复旦大学化学工程专业录取！' },
  { name: 'Keisha Ramadhani', country: 'Indonesia', flag: '🇮🇩', score: 87, subject: 'Chemistry', subjectZh: '化学', quote: 'Best platform for CSCA preparation! Bilingual explanations really helped me understand the questions.', quoteZh: 'CSCA备考的最佳平台！双语解释真的帮助我理解题目。' },
  { name: 'Nathan Wijaya', country: 'Indonesia', flag: '🇮🇩', score: 85, subject: 'Physics', subjectZh: '物理', quote: 'Thanks to CSCA Gateway I got into Tsinghua University. 3 weeks of practice, amazing results!', quoteZh: '多亏了CSCA Gateway，我进入了清华大学。三周的练习，成绩惊人！' },
  { name: 'Nguyen Van An', country: 'Vietnam', flag: '🇻🇳', score: 89, subject: 'Mathematics', subjectZh: '数学', quote: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!', quoteZh: 'CSCA Gateway帮助我在同批次中取得前5%的成绩。' },
];

const FEATURES = [
  { icon: Target, title: 'Precision Practice', titleZh: '精准练习', desc: 'CSCA-aligned questions designed to match real exam patterns and difficulty', descZh: '与CSCA考试模式和难度完全一致的题目' },
  { icon: Zap, title: 'Instant Feedback', titleZh: '即时反馈', desc: 'Get detailed explanations for every question in both Chinese and English', descZh: '每道题都有详细的中英文解释' },
  { icon: TrendingUp, title: 'Track Progress', titleZh: '进度追踪', desc: 'Visual analytics showing your improvement over time across all topics', descZh: '可视化分析显示你在所有主题上的进步' },
  { icon: Trophy, title: 'Gamified Learning', titleZh: '游戏化学习', desc: 'Earn XP, badges, and maintain streaks to stay motivated and engaged', descZh: '赚取经验值、徽章，保持学习连胜以保持动力' },
];

const FAQS = [
  { q: 'What is CSCA?', qZh: '什么是CSCA？', a: 'CSCA (China Scholastic Competency Assessment) is a standardized test required for international students applying to Chinese universities. It tests Mathematics, Physics, and Chemistry.', aZh: 'CSCA（中国学业能力评估）是国际学生申请中国大学所需的标准化考试。它测试数学、物理和化学方面的能力。' },
  { q: 'How many free questions do I get?', qZh: '我能获得多少免费题目？', a: 'After registration, you receive 10 free practice questions (lifetime). No credit card required.', aZh: '注册后，您将获得10道免费练习题（终身有效）。无需信用卡。' },
  { q: 'What makes CSCA Gateway different?', qZh: 'CSCA Gateway有什么不同？', a: 'We offer trilingual support (Chinese, Pinyin, English), real exam-pattern questions with anti-repeat system, and flexible CN/EN/COMBO packages. Only platform covering HSK 3.0 + TOCFL.', aZh: '我们提供三语支持（中文、拼音、英文）、真实考试模式题目和灵活的CN/EN/COMBO套餐。唯一覆盖HSK 3.0 + TOCFL的平台。' },
  { q: 'What payment methods are accepted?', qZh: '接受哪些付款方式？', a: 'GoPay, Virtual Account (BCA, Mandiri, BNI), Credit/Debit Card (Visa, Mastercard), ShopeePay, and QRIS. All processed securely.', aZh: '我们接受GoPay、虚拟账户（BCA、Mandiri、BNI）、信用卡/借记卡、ShopeePay和QRIS。' },
  { q: 'Does the Lifetime package expire?', qZh: '终身套餐会过期吗？', a: 'No. Lifetime means unlimited sessions with no expiry date, as long as the platform exists.', aZh: '不会。终身套餐意味着无限次考试，只要平台存在就永不过期。' },
];

interface SubscriptionPackage {
  id: string;
  name: string;
  price_idr: number;
  price_usd: number;
  language_mode: 'CN' | 'EN' | 'COMBO' | 'CN_COMBO' | 'EN_COMBO';
  tier: 'starter' | 'serius' | 'fullprep' | 'lifetime';
  sessions_per_subject: number;
  duration_days: number | null;
  is_active: boolean;
  display_order: number;
}

export default function LandingPage({ onNavigate, onNavigateHsk, onNavigateTranslation }: LandingPageProps) {
  const [pricingTab, setPricingTab] = useState<'CN' | 'EN'>('CN');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [pricingStep, setPricingStep] = useState<1 | 2 | 3>(1);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [currency, setCurrency] = useState<Currency>('IDR');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const { language, setLanguage } = useLanguage();

  useEffect(() => {
    fetchPackages();
    detectCurrency();
  }, []);

  const detectCurrency = async () => {
    try {
      const res = await fetch('https://www.cloudflare.com/cdn-cgi/trace');
      const text = await res.text();
      const country = text.match(/loc=([A-Z]+)/)?.[1];
      setCurrency(country === 'ID' ? 'IDR' : 'USD');
    } catch { setCurrency('IDR'); }
  };

  const fetchPackages = async () => {
    const { data, error } = await supabase
      .from('subscription_packages')
      .select('id, name, price_idr, price_usd, language_mode, tier, sessions_per_subject, duration_days, is_active, display_order')
      .eq('is_active', true)
      .order('display_order');
    if (data && !error) setPackages(data as SubscriptionPackage[]);
  };

  const getLanguageMode = () => {
    if (pricingTab === 'CN' && selectedSubject === 'Combo') return 'CN_COMBO';
    if (pricingTab === 'EN' && selectedSubject === 'Combo') return 'EN_COMBO';
    return pricingTab;
  };
  const filteredPackages = packages.filter(pkg => pkg.language_mode === getLanguageMode());

  const formatPrice = (pkg: SubscriptionPackage) => {
    if (currency === 'IDR') return `Rp ${Number(pkg.price_idr).toLocaleString('id-ID')}`;
    return `$${Number(pkg.price_usd).toFixed(2)}`;
  };

  const getTierBadge = (mode: string) => {
    if (mode === 'CN') return language === 'en' ? 'Trilingual (ZH + Pinyin + EN)' : '三语题目（中文+拼音+英文）';
    if (mode === 'EN') return 'English Only';
    if (mode === 'COMBO') return language === 'en' ? 'Save 5% · CN + EN' : '节省5% · 中英文';
    return '';
  };

  const handleBuyNow = (pkg: SubscriptionPackage) => {
    const msg = `Hi! I want to buy the ${pkg.name} package (${getTierBadge(pkg.language_mode)}) for ${formatPrice(pkg)}. Please activate my account.`;
    window.open(`https://wa.me/62811395415?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const TICKER = [
    "🔥 NEW: HSK 3.0 & TOCFL 2026 — Indonesia's First Dual Market Simulator. Register Early Access →",
    "🔥 BARU: HSK 3.0 & TOCFL 2026 — Simulator Pertama di Indonesia. Daftar Early Access →",
    "⚡ July 2026: HSK 3.0 goes live globally. Be the first prepared →",
    "🎓 One platform — China (HSK 3.0) & Taiwan (TOCFL). Free early access →",
  ];

  return (
    <div className="min-h-screen bg-[#FFF8E7]">

      {/* 1. ANNOUNCEMENT BAR */}
      <div onClick={onNavigateHsk} className="w-full bg-gradient-to-r from-[#C62828] via-[#B71C1C] to-[#7B1FA2] text-white py-2.5 cursor-pointer hover:opacity-90 transition-opacity relative overflow-hidden">
        <div className="relative flex overflow-hidden">
          <div className="flex whitespace-nowrap text-sm font-semibold" style={{ animation: 'ticker 35s linear infinite' }}>
            {[...TICKER,...TICKER].map((msg,i) => (
              <span key={i} className="mx-10 flex-shrink-0">{msg}<span className="mx-6 text-yellow-300">•</span></span>
            ))}
          </div>
        </div>
        <style>{`@keyframes ticker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}`}</style>
      </div>

      {/* Language Switcher */}
      <div className="fixed top-4 right-4 z-50">
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-full shadow-lg border-2 border-[#D4AF37] px-3 py-2">
          <Languages className="w-4 h-4 text-[#C62828]" />
          <button onClick={() => setLanguage('en')} className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${language==='en'?'bg-[#C62828] text-white':'text-[#8D6E63] hover:bg-gray-100'}`}>ENGLISH</button>
          <button onClick={() => setLanguage('zh')} className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${language==='zh'?'bg-[#C62828] text-white':'text-[#8D6E63] hover:bg-gray-100'}`}>中文</button>
        </div>
      </div>

      {/* 2. HERO */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0">
          <img src="/Gemini_Generated_Image_7gpx867gpx867gpx_(1).png" alt="Campus" className="w-full h-full object-cover object-[center_65%]" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-[#C62828]/50 to-[#212121]/40" />
        <div className="relative max-w-5xl mx-auto px-4 pt-16 pb-20 text-center">
          <img src="/LOGO_CSCA-F.png" alt="CSCA Gateway" className="w-40 h-40 object-contain mx-auto mb-6 drop-shadow-2xl" onError={e=>{e.currentTarget.style.display='none'}} />
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/90 rounded-full border-2 border-[#D4AF37] shadow-lg mb-6">
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
            <span className="text-sm font-semibold text-[#C62828]">
              {language === 'en' ? "Your Path to China's Top Universities" : '通往中国顶尖大学之路'}
            </span>
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white drop-shadow-lg mb-4">
            {language === 'en' ? 'Master the' : '备战CSCA，'}
            <span className="block bg-gradient-to-r from-[#D4AF37] to-[#FFE4B5] bg-clip-text text-transparent">
              {language === 'en' ? 'CSCA Exam' : '直通名校'}
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-white/90 max-w-2xl mx-auto mb-3 font-medium drop-shadow">
            {language === 'en'
              ? 'Smart practice system to help you enter top Chinese universities. Target Tsinghua, Peking, C9 Universities.'
              : '专业备考系统，助你冲刺清华、北大等顶尖名校。真题模拟·即时反馈·三语解析。'}
          </p>
          <p className="text-sm text-yellow-300 font-semibold mb-8">
            {language === 'en' ? '🎁 Register now and get 10 free questions!' : '🎁 注册即送10题，免费体验！'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="group px-8 py-4 bg-[#C62828] text-white rounded-xl font-bold text-lg shadow-xl hover:scale-105 hover:bg-[#A61F1F] transition-all flex items-center justify-center gap-2">
              {language === 'en' ? 'Start Free Practice' : '开始免费练习'}
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-white/20 backdrop-blur text-white rounded-xl font-semibold border-2 border-white/40 hover:bg-white/30 transition-all">
              {language === 'en' ? 'Sign In' : '登录'}
            </button>
          </div>
        </div>
      </div>

      {/* 3. STATS */}
      <div className="py-10 bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4">
          <div className="grid grid-cols-3 gap-4">
            {STATS.map((s,i) => (
              <div key={i} className="text-center">
                <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-[#C62828] to-[#D4AF37] bg-clip-text text-transparent">{s.value}</div>
                <div className="text-xs sm:text-sm text-gray-500 mt-1 font-medium">{language === 'en' ? s.label : s.labelZh}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. TESTIMONIALS — 4 cards, Indonesia priority */}
      <div className="py-16 bg-[#FFF8E7]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">
              {language === 'en' ? 'Real Students, Real Results' : '真实学生，真实成绩'}
            </h2>
            <p className="text-[#8D6E63]">{language === 'en' ? 'Indonesian students who got into their dream universities' : '成功进入梦想大学的学生'}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {TESTIMONIALS.map((t,i) => (
              <div key={i} className="bg-white rounded-2xl p-5 border-2 border-[#D4AF37]/20 hover:border-[#D4AF37] hover:shadow-lg transition-all flex flex-col">
                <div className="flex items-center gap-3 mb-3">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${t.name}`} alt={t.name} className="w-12 h-12 rounded-full border-2 border-[#D4AF37]/30" />
                  <div>
                    <div className="font-bold text-sm text-[#212121]">{t.name}</div>
                    <div className="text-xs text-[#8D6E63]">{t.flag} {t.country}</div>
                  </div>
                </div>
                <div className="flex gap-1 mb-2">{[...Array(5)].map((_,j)=><Star key={j} className="w-3 h-3 text-[#D4AF37] fill-[#D4AF37]"/>)}</div>
                <div className="flex gap-2 mb-3">
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-bold">{t.score}/100</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs">{language === 'en' ? t.subject : t.subjectZh}</span>
                </div>
                <p className="text-[#8D6E63] text-xs italic flex-grow">"{language === 'en' ? t.quote : t.quoteZh}"</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-6">
            <p className="text-sm text-gray-400">🌍 {language === 'en' ? 'Trusted by students from Indonesia, Vietnam, Pakistan, Thailand, Nigeria and 10+ countries' : '受到来自印度尼西亚、越南、巴基斯坦等10多个国家学生的信赖'}</p>
          </div>
        </div>
      </div>

      {/* 5. FEATURES */}
      <div className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">{language === 'en' ? 'Everything You Need to Succeed' : '成功所需的一切'}</h2>
            <p className="text-[#8D6E63]">{language === 'en' ? 'Scientific learning methods, efficient preparation tools' : '科学的学习方法，高效的备考工具'}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {FEATURES.map((f,i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="group p-6 bg-[#FFF8E7] rounded-2xl border-2 border-[#D4AF37]/20 hover:border-[#D4AF37] hover:shadow-lg transition-all">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-[#C62828]/10 rounded-xl group-hover:scale-110 transition-transform flex-shrink-0">
                      <Icon className="w-6 h-6 text-[#C62828]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[#212121] mb-1">{language === 'en' ? f.title : f.titleZh}</h3>
                      <p className="text-sm text-[#8D6E63]">{language === 'en' ? f.desc : f.descZh}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 6. TRANSLATION SERVICE BANNER */}
      <div className="py-12 bg-white border-t border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-bold mb-3">
                📄 {language === 'en' ? 'NEW SERVICE' : '新服务'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
                {language === 'en' ? 'Certified Document Translation' : '认证文件翻译服务'}
              </h2>
              <p className="text-gray-500 text-sm max-w-lg">
                {language === 'en'
                  ? 'Translate your academic documents (diploma, transcript, birth certificate, etc.) to Mandarin or English. Certified sworn translators. Required for Chinese & Taiwanese university applications.'
                  : '将您的学术文件（毕业证、成绩单、出生证明等）翻译成中文或英文。由认证宣誓翻译员完成。'}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">→ 🇨🇳 Mandarin</span>
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">→ 🌍 English</span>
                <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">Rp 150.000/halaman</span>
                <span className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-semibold">✓ {language === 'en' ? 'Sworn Translator' : '宣誓翻译'}</span>
                <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-semibold">⏱ 3-5 {language === 'en' ? 'working days' : '个工作日'}</span>
              </div>
            </div>
            <div className="flex-shrink-0">
              <button
                onClick={onNavigateTranslation}
                className="px-8 py-4 bg-[#1565C0] text-white rounded-xl font-bold hover:bg-[#1251A3] transition-all shadow-lg flex items-center gap-2"
              >
                📋 {language === 'en' ? 'Order Translation →' : '立即订购翻译 →'}
              </button>
              <p className="text-xs text-gray-400 mt-2 text-center">{language === 'en' ? 'PDF result · Secure payment' : 'PDF结果 · 安全支付'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 7. HSK 3.0 BANNER */}
      <div className="py-12 bg-gradient-to-r from-[#0A0E1A] to-[#1a1f35] cursor-pointer" onClick={onNavigateHsk}>
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-500/20 border border-yellow-500/40 rounded-full text-yellow-400 text-xs font-bold mb-3">
                ⚡ {language === 'en' ? 'NEW — Launching July 2026' : '新功能 — 2026年7月上线'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white mb-2">HSK 3.0 + TOCFL Simulator</h2>
              <p className="text-gray-300 text-sm max-w-lg">
                {language === 'en'
                  ? 'One platform for two markets — China 🇨🇳 (HSK 3.0) and Taiwan 🇹🇼 (TOCFL). First simulator in Indonesia with latest official CTI format.'
                  : '一个平台，两大市场 — 中国🇨🇳（HSK 3.0）和台湾🇹🇼（TOCFL）。印尼首家使用最新CTI官方格式的模拟器。'}
              </p>
            </div>
            <div className="flex-shrink-0">
              <div className="flex gap-3 mb-3">
                <div className="text-center p-4 bg-red-600/20 border border-red-500/30 rounded-2xl">
                  <div className="text-2xl mb-1">🇨🇳</div>
                  <div className="text-white font-bold text-sm">HSK L1-9</div>
                  <div className="text-red-300 text-xs">Free L1-L2</div>
                </div>
                <div className="text-center p-4 bg-blue-600/20 border border-blue-500/30 rounded-2xl">
                  <div className="text-2xl mb-1">🇹🇼</div>
                  <div className="text-white font-bold text-sm">TOCFL</div>
                  <div className="text-blue-300 text-xs">A1-C2</div>
                </div>
              </div>
              <button className="w-full py-2 bg-yellow-500 text-black rounded-xl font-bold text-sm hover:bg-yellow-400 transition-all">
                {language === 'en' ? 'Register Early Access →' : '注册早期访问 →'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 8. MOCK EXAM */}
      <MockExamSection onNavigateRegister={() => onNavigate?.('register')} compact={false} />

      {/* 9. PRICING */}
      <div id="pricing" className="py-16 bg-[#FFF8E7]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">{language === 'en' ? 'Choose Your Learning Path' : '选择你的学习路径'}</h2>
            <p className="text-[#8D6E63]">{language === 'en' ? 'Flexible packages designed for your success' : '为你的成功量身定制的灵活套餐'}</p>
          </div>

          {pricingStep === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-2xl mx-auto">
              {[
                {mode:'CN' as const, label:'🇨🇳 Mandarin', desc:'ZH + Pinyin + EN'},
                {mode:'EN' as const, label:'🌍 English', desc:'English only'},
                {mode:'COMBO' as const, label:'⭐ COMBO', desc:language === 'en' ? 'CN + EN · Save 5%' : 'CN + EN · 省5%'},
              ].map(opt => (
                <button key={opt.mode} onClick={() => {setPricingTab(opt.mode);setPricingStep(2);}}
                  className="p-6 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-lg transition-all text-center">
                  <div className="font-bold text-lg text-[#212121] mb-1">{opt.label}</div>
                  <div className="text-xs text-[#8D6E63]">{opt.desc}</div>
                </button>
              ))}
            </div>
          )}

          {pricingStep === 2 && (
            <div>
              <button onClick={() => setPricingStep(1)} className="text-[#C62828] text-sm mb-4 flex items-center gap-1 mx-auto">
                ← {language === 'en' ? 'Back to Language' : '返回选择语言'}
              </button>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto">
                {[
                  {key:'Mathematics',label:'📐 Mathematics',labelZh:'📐 数学'},
                  {key:'Chemistry',label:'⚗️ Chemistry',labelZh:'⚗️ 化学'},
                  {key:'Physics',label:'⚡ Physics',labelZh:'⚡ 物理'},
                  {key:'All',label:'📚 All Subjects',labelZh:'📚 全科目'},
                ].map(s => (
                  <button key={s.key} onClick={() => {setSelectedSubject(s.key);setPricingStep(3);}}
                    className="p-5 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-lg transition-all text-center font-semibold text-sm text-[#212121]">
                    {language === 'en' ? s.label : s.labelZh}
                  </button>
                ))}
              </div>
            </div>
          )}

          {pricingStep === 3 && (
            <div>
              <div className="flex items-center justify-between mb-6 max-w-md mx-auto">
                <button onClick={() => setPricingStep(2)} className="text-[#C62828] text-sm flex items-center gap-1">
                  ← {language === 'en' ? 'Back to Subject' : '返回选择科目'}
                </button>
                <div className="inline-flex bg-white rounded-full border-2 border-gray-200 p-0.5">
                  <button onClick={() => setCurrency('IDR')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${currency==='IDR'?'bg-[#C62828] text-white':'text-gray-500'}`}>IDR 🇮🇩</button>
                  <button onClick={() => setCurrency('USD')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${currency==='USD'?'bg-[#C62828] text-white':'text-gray-500'}`}>USD 🌍</button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {filteredPackages.map(pkg => (
                  <div key={pkg.id} className={`relative p-5 bg-white rounded-2xl shadow-md hover:shadow-xl transition-all ${pkg.tier==='serius'?'border-4 border-[#D4AF37] scale-105':pkg.tier==='lifetime'?'border-2 border-[#C62828]':'border-2 border-gray-200'}`}>
                    {pkg.tier==='serius' && <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#D4AF37] text-white rounded-full text-xs font-bold">{language === 'en' ? '⭐ Most Popular' : '⭐ 最受欢迎'}</div>}
                    {pkg.tier==='lifetime' && <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#C62828] text-white rounded-full text-xs font-bold">{language === 'en' ? '🏆 Best Value' : '🏆 最超值'}</div>}
                    <div className="text-xs text-[#C62828] font-semibold mb-2">{getTierBadge(pkg.language_mode)}</div>
                    <h3 className="font-bold text-[#212121] mb-2">{pkg.name}</h3>
                    <div className="text-2xl font-black text-[#C62828] mb-3">{formatPrice(pkg)}</div>
                    <div className="space-y-2 mb-4 text-xs text-[#8D6E63]">
                      <div className="flex items-center gap-1"><Check className="w-4 h-4 text-green-600 flex-shrink-0"/>{pkg.sessions_per_subject>=9999?(language==='en'?'Unlimited sessions':'无限次考试'):`${pkg.sessions_per_subject} ${language==='en'?'sessions/subject':'次/科目'}`}</div>
                      <div className="flex items-center gap-1"><Check className="w-4 h-4 text-green-600 flex-shrink-0"/>{pkg.duration_days?`${pkg.duration_days} ${language==='en'?'days access':'天访问'}`:(language==='en'?'Lifetime access':'终身访问')}</div>
                    </div>
                    <button onClick={() => handleBuyNow(pkg)} className={`w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 ${pkg.tier==='serius'?'bg-[#D4AF37] text-white':pkg.tier==='lifetime'?'bg-[#C62828] text-white':'bg-[#8D6E63] text-white'}`}>
                      <MessageCircle className="w-4 h-4"/>{language === 'en' ? 'Buy Now' : '立即购买'}
                    </button>
                  </div>
                ))}
                {filteredPackages.length===0 && <div className="col-span-4 text-center py-8 text-gray-400">{language === 'en' ? 'No packages available' : '暂无可用套餐'}</div>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 10. FAQ */}
      <div className="py-14 bg-white">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-[#C62828] text-center mb-8">{language === 'en' ? 'Frequently Asked Questions' : '常见问题'}</h2>
          <div className="space-y-3">
            {FAQS.map((faq,i) => (
              <div key={i} className="bg-[#FFF8E7] rounded-xl border-2 border-[#D4AF37]/20 overflow-hidden hover:border-[#D4AF37] transition-all">
                <button onClick={() => setOpenFaqIndex(openFaqIndex===i?null:i)} className="w-full px-5 py-4 flex items-center justify-between text-left">
                  <span className="font-semibold text-[#212121] pr-4">{language === 'en' ? faq.q : faq.qZh}</span>
                  <ChevronDown className={`w-5 h-5 text-[#C62828] flex-shrink-0 transition-transform ${openFaqIndex===i?'rotate-180':''}`} />
                </button>
                {openFaqIndex===i && (
                  <div className="px-5 pb-4 pt-1">
                    <p className="text-sm text-[#8D6E63] leading-relaxed">{language === 'en' ? faq.a : faq.aZh}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 11. FINAL CTA */}
      <div className="py-16 bg-gradient-to-br from-[#C62828] to-[#8D6E63] text-center">
        <div className="max-w-2xl mx-auto px-4">
          <Users className="w-12 h-12 text-[#D4AF37] mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-white mb-3">
            {language === 'en' ? 'Join Our Growing Community' : '加入我们不断壮大的社区'}
          </h2>
          <p className="text-white/80 mb-8">
            {language === 'en' ? '10 free questions after registration. No credit card required.' : '注册即送10题，无需信用卡。'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-bold shadow-lg hover:scale-105 transition-all">
              {language === 'en' ? 'Get Started Free' : '免费开始'}
            </button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-[#8D6E63] text-white rounded-xl font-semibold border-2 border-[#D4AF37] hover:bg-[#6D4E43] transition-all">
              {language === 'en' ? 'Already have an account?' : '已有账户？'}
            </button>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <div className="py-10 bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <BookOpen className="w-7 h-7 text-[#D4AF37]" />
            <span className="text-white font-bold text-xl">CSCA Gateway</span>
          </div>
          <div className="flex flex-wrap justify-center gap-5 text-gray-400 text-sm mb-4">
            <a href="#" className="hover:text-white">{language === 'en' ? 'Privacy Policy' : '隐私政策'}</a>
            <a href="#" className="hover:text-white">{language === 'en' ? 'Terms of Service' : '服务条款'}</a>
            <a href="#" className="hover:text-white">{language === 'en' ? 'Contact Us' : '联系我们'}</a>
            <a href="#" className="hover:text-white" onClick={e=>{e.preventDefault();onNavigateHsk?.()}}>HSK 3.0 + TOCFL</a>
          </div>
          <p className="text-gray-500 text-xs mb-2">© 2026 CSCA Gateway. {language === 'en' ? 'All rights reserved.' : '版权所有。'}</p>
          <p className="text-gray-500 text-xs">📱 WhatsApp: +62 811 8555 415 · Telegram: @cscagateway</p>
        </div>
      </div>

    </div>
  );
}
