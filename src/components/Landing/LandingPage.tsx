// v4 â€” Restructured, EN/ZH toggle only
import { useState, useEffect } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages, Check, MessageCircle, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { getCurrencyFlag, type Currency } from '../../lib/currency';
import { MockExamSection } from '../MockExam/MockExamSection';
import { ExamSchedule } from '../ExamSchedule';

interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;
  onNavigateHsk?: () => void;
  onNavigateTranslation?: () => void;
}

const STATS = [
  { value: '1,005', label: 'Practice Questions', labelZh: 'ç»ƒä¹ é¢˜ç›®' },
  { value: '24/7', label: 'Access Anywhere', labelZh: 'éšæ—¶è®¿é—®' },
  { value: '15', label: 'Target Universities', labelZh: 'ç›®æ ‡å¤§å­¦' },
];

const TESTIMONIALS = [
  { name: 'Rizky Aditya Putra', country: 'Indonesia', flag: 'ðŸ‡®ðŸ‡©', score: 91, subject: 'Mathematics', subjectZh: 'æ•°å­¦', quote: 'Questions are very similar to the real CSCA exam. Got into Fudan University for Chemical Engineering!', quoteZh: 'é¢˜ç›®ä¸ŽçœŸå®žCSCAè€ƒè¯•éžå¸¸ç›¸ä¼¼ã€‚è¢«å¤æ—¦å¤§å­¦åŒ–å­¦å·¥ç¨‹ä¸“ä¸šå½•å–ï¼' },
  { name: 'Keisha Ramadhani', country: 'Indonesia', flag: 'ðŸ‡®ðŸ‡©', score: 87, subject: 'Chemistry', subjectZh: 'åŒ–å­¦', quote: 'Best platform for CSCA preparation! Bilingual explanations really helped me understand the questions.', quoteZh: 'CSCAå¤‡è€ƒçš„æœ€ä½³å¹³å°ï¼åŒè¯­è§£é‡ŠçœŸçš„å¸®åŠ©æˆ‘ç†è§£é¢˜ç›®ã€‚' },
  { name: 'Nathan Wijaya', country: 'Indonesia', flag: 'ðŸ‡®ðŸ‡©', score: 85, subject: 'Physics', subjectZh: 'ç‰©ç†', quote: 'Thanks to CSCA Gateway I got into Tsinghua University. 3 weeks of practice, amazing results!', quoteZh: 'å¤šäºäº†CSCA Gatewayï¼Œæˆ‘è¿›å…¥äº†æ¸…åŽå¤§å­¦ã€‚ä¸‰å‘¨çš„ç»ƒä¹ ï¼Œæˆç»©æƒŠäººï¼' },
  { name: 'Nguyen Van An', country: 'Vietnam', flag: 'ðŸ‡»ðŸ‡³', score: 89, subject: 'Mathematics', subjectZh: 'æ•°å­¦', quote: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!', quoteZh: 'CSCA Gatewayå¸®åŠ©æˆ‘åœ¨åŒæ‰¹æ¬¡ä¸­å–å¾—å‰5%çš„æˆç»©ã€‚' },
];

const FEATURES = [
  { icon: Target, title: 'Precision Practice', titleZh: 'ç²¾å‡†ç»ƒä¹ ', desc: 'CSCA-aligned questions designed to match real exam patterns and difficulty', descZh: 'ä¸ŽCSCAè€ƒè¯•æ¨¡å¼å’Œéš¾åº¦å®Œå…¨ä¸€è‡´çš„é¢˜ç›®' },
  { icon: Zap, title: 'Instant Feedback', titleZh: 'å³æ—¶åé¦ˆ', desc: 'Get detailed explanations for every question in both Chinese and English', descZh: 'æ¯é“é¢˜éƒ½æœ‰è¯¦ç»†çš„ä¸­è‹±æ–‡è§£é‡Š' },
  { icon: TrendingUp, title: 'Track Progress', titleZh: 'è¿›åº¦è¿½è¸ª', desc: 'Visual analytics showing your improvement over time across all topics', descZh: 'å¯è§†åŒ–åˆ†æžæ˜¾ç¤ºä½ åœ¨æ‰€æœ‰ä¸»é¢˜ä¸Šçš„è¿›æ­¥' },
  { icon: Trophy, title: 'Gamified Learning', titleZh: 'æ¸¸æˆåŒ–å­¦ä¹ ', desc: 'Earn XP, badges, and maintain streaks to stay motivated and engaged', descZh: 'èµšå–ç»éªŒå€¼ã€å¾½ç« ï¼Œä¿æŒå­¦ä¹ è¿žèƒœä»¥ä¿æŒåŠ¨åŠ›' },
];

const FAQS = [
  { q: 'What is CSCA?', qZh: 'ä»€ä¹ˆæ˜¯CSCAï¼Ÿ', a: 'CSCA (China Scholastic Competency Assessment) is a standardized test required for international students applying to Chinese universities. It tests Mathematics, Physics, and Chemistry.', aZh: 'CSCAï¼ˆä¸­å›½å­¦ä¸šèƒ½åŠ›è¯„ä¼°ï¼‰æ˜¯å›½é™…å­¦ç”Ÿç”³è¯·ä¸­å›½å¤§å­¦æ‰€éœ€çš„æ ‡å‡†åŒ–è€ƒè¯•ã€‚å®ƒæµ‹è¯•æ•°å­¦ã€ç‰©ç†å’ŒåŒ–å­¦æ–¹é¢çš„èƒ½åŠ›ã€‚' },
  { q: 'How many free questions do I get?', qZh: 'æˆ‘èƒ½èŽ·å¾—å¤šå°‘å…è´¹é¢˜ç›®ï¼Ÿ', a: 'After registration, you receive 10 free practice questions (lifetime). No credit card required.', aZh: 'æ³¨å†ŒåŽï¼Œæ‚¨å°†èŽ·å¾—10é“å…è´¹ç»ƒä¹ é¢˜ï¼ˆç»ˆèº«æœ‰æ•ˆï¼‰ã€‚æ— éœ€ä¿¡ç”¨å¡ã€‚' },
  { q: 'What makes CSCA Gateway different?', qZh: 'CSCA Gatewayæœ‰ä»€ä¹ˆä¸åŒï¼Ÿ', a: 'We offer trilingual support (Chinese, Pinyin, English), real exam-pattern questions with anti-repeat system, and flexible CN/EN/COMBO packages. Only platform covering HSK 3.0 + TOCFL.', aZh: 'æˆ‘ä»¬æä¾›ä¸‰è¯­æ”¯æŒï¼ˆä¸­æ–‡ã€æ‹¼éŸ³ã€è‹±æ–‡ï¼‰ã€çœŸå®žè€ƒè¯•æ¨¡å¼é¢˜ç›®å’Œçµæ´»çš„CN/EN/COMBOå¥—é¤ã€‚å”¯ä¸€è¦†ç›–HSK 3.0 + TOCFLçš„å¹³å°ã€‚' },
  { q: 'What payment methods are accepted?', qZh: 'æŽ¥å—å“ªäº›ä»˜æ¬¾æ–¹å¼ï¼Ÿ', a: 'GoPay, Virtual Account (BCA, Mandiri, BNI), Credit/Debit Card (Visa, Mastercard), ShopeePay, and QRIS. All processed securely.', aZh: 'æˆ‘ä»¬æŽ¥å—GoPayã€è™šæ‹Ÿè´¦æˆ·ï¼ˆBCAã€Mandiriã€BNIï¼‰ã€ä¿¡ç”¨å¡/å€Ÿè®°å¡ã€ShopeePayå’ŒQRISã€‚' },
  { q: 'Does the Lifetime package expire?', qZh: 'ç»ˆèº«å¥—é¤ä¼šè¿‡æœŸå—ï¼Ÿ', a: 'No. Lifetime means unlimited sessions with no expiry date, as long as the platform exists.', aZh: 'ä¸ä¼šã€‚ç»ˆèº«å¥—é¤æ„å‘³ç€æ— é™æ¬¡è€ƒè¯•ï¼Œåªè¦å¹³å°å­˜åœ¨å°±æ°¸ä¸è¿‡æœŸã€‚' },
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
    if (mode === 'CN') return language === 'en' ? 'Trilingual (ZH + Pinyin + EN)' : 'ä¸‰è¯­é¢˜ç›®ï¼ˆä¸­æ–‡+æ‹¼éŸ³+è‹±æ–‡ï¼‰';
    if (mode === 'EN') return 'English Only';
    if (mode === 'COMBO') return language === 'en' ? 'Save 5% Â· CN + EN' : 'èŠ‚çœ5% Â· ä¸­è‹±æ–‡';
    return '';
  };

  const handleBuyNow = (pkg: SubscriptionPackage) => {
    const msg = `Hi! I want to buy the ${pkg.name} package (${getTierBadge(pkg.language_mode)}) for ${formatPrice(pkg)}. Please activate my account.`;
    window.open(`https://wa.me/62811395415?text=${encodeURIComponent(msg)}`, '_blank');
  };

  const TICKER = [
    "ðŸ”¥ NEW: HSK 3.0 & TOCFL 2026 â€” Indonesia's First Dual Market Simulator. Register Early Access â†’",
    "ðŸ”¥ BARU: HSK 3.0 & TOCFL 2026 â€” Simulator Pertama di Indonesia. Daftar Early Access â†’",
    "âš¡ July 2026: HSK 3.0 goes live globally. Be the first prepared â†’",
    "ðŸŽ“ One platform â€” China (HSK 3.0) & Taiwan (TOCFL). Free early access â†’",
  ];

  return (
    <div className="min-h-screen bg-[#FFF8E7]">

      {/* 1. ANNOUNCEMENT BAR */}
      <div onClick={onNavigateHsk} className="w-full bg-gradient-to-r from-[#C62828] via-[#B71C1C] to-[#7B1FA2] text-white py-2.5 cursor-pointer hover:opacity-90 transition-opacity relative overflow-hidden">
        <div className="relative flex overflow-hidden">
          <div className="flex whitespace-nowrap text-sm font-semibold" style={{ animation: 'ticker 35s linear infinite' }}>
            {[...TICKER,...TICKER].map((msg,i) => (
              <span key={i} className="mx-10 flex-shrink-0">{msg}<span className="mx-6 text-yellow-300">â€¢</span></span>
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
          <button onClick={() => setLanguage('zh')} className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${language==='zh'?'bg-[#C62828] text-white':'text-[#8D6E63] hover:bg-gray-100'}`}>ä¸­æ–‡</button>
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
              {language === 'en' ? "Your Path to China's Top Universities" : 'é€šå¾€ä¸­å›½é¡¶å°–å¤§å­¦ä¹‹è·¯'}
            </span>
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white drop-shadow-lg mb-4">
            {language === 'en' ? 'Master the' : 'å¤‡æˆ˜CSCAï¼Œ'}
            <span className="block bg-gradient-to-r from-[#D4AF37] to-[#FFE4B5] bg-clip-text text-transparent">
              {language === 'en' ? 'CSCA Exam' : 'ç›´é€šåæ ¡'}
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-white/90 max-w-2xl mx-auto mb-3 font-medium drop-shadow">
            {language === 'en'
              ? 'Smart practice system to help you enter top Chinese universities. Target Tsinghua, Peking, C9 Universities.'
              : 'ä¸“ä¸šå¤‡è€ƒç³»ç»Ÿï¼ŒåŠ©ä½ å†²åˆºæ¸…åŽã€åŒ—å¤§ç­‰é¡¶å°–åæ ¡ã€‚çœŸé¢˜æ¨¡æ‹ŸÂ·å³æ—¶åé¦ˆÂ·ä¸‰è¯­è§£æžã€‚'}
          </p>
          <p className="text-sm text-yellow-300 font-semibold mb-8">
            {language === 'en' ? 'ðŸŽ Register now and get 10 free questions!' : 'ðŸŽ æ³¨å†Œå³é€10é¢˜ï¼Œå…è´¹ä½“éªŒï¼'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="group px-8 py-4 bg-[#C62828] text-white rounded-xl font-bold text-lg shadow-xl hover:scale-105 hover:bg-[#A61F1F] transition-all flex items-center justify-center gap-2">
              {language === 'en' ? 'Start Free Practice' : 'å¼€å§‹å…è´¹ç»ƒä¹ '}
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-white/20 backdrop-blur text-white rounded-xl font-semibold border-2 border-white/40 hover:bg-white/30 transition-all">
              {language === 'en' ? 'Sign In' : 'ç™»å½•'}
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

      {/* EXAM SCHEDULE */}
      <ExamSchedule />

      {/* EXAM SCHEDULE */}
      <ExamSchedule />

      {/* 4. TESTIMONIALS â€” 4 cards, Indonesia priority */}
      <div className="py-16 bg-[#FFF8E7]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">
              {language === 'en' ? 'Real Students, Real Results' : 'çœŸå®žå­¦ç”Ÿï¼ŒçœŸå®žæˆç»©'}
            </h2>
            <p className="text-[#8D6E63]">{language === 'en' ? 'Indonesian students who got into their dream universities' : 'æˆåŠŸè¿›å…¥æ¢¦æƒ³å¤§å­¦çš„å­¦ç”Ÿ'}</p>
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
            <p className="text-sm text-gray-400">ðŸŒ {language === 'en' ? 'Trusted by students from Indonesia, Vietnam, Pakistan, Thailand, Nigeria and 10+ countries' : 'å—åˆ°æ¥è‡ªå°åº¦å°¼è¥¿äºšã€è¶Šå—ã€å·´åŸºæ–¯å¦ç­‰10å¤šä¸ªå›½å®¶å­¦ç”Ÿçš„ä¿¡èµ–'}</p>
          </div>
        </div>
      </div>

      {/* 5. FEATURES */}
      <div className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">{language === 'en' ? 'Everything You Need to Succeed' : 'æˆåŠŸæ‰€éœ€çš„ä¸€åˆ‡'}</h2>
            <p className="text-[#8D6E63]">{language === 'en' ? 'Scientific learning methods, efficient preparation tools' : 'ç§‘å­¦çš„å­¦ä¹ æ–¹æ³•ï¼Œé«˜æ•ˆçš„å¤‡è€ƒå·¥å…·'}</p>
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
                ðŸ“„ {language === 'en' ? 'NEW SERVICE' : 'æ–°æœåŠ¡'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-gray-900 mb-2">
                {language === 'en' ? 'Certified Document Translation' : 'è®¤è¯æ–‡ä»¶ç¿»è¯‘æœåŠ¡'}
              </h2>
              <p className="text-gray-500 text-sm max-w-lg">
                {language === 'en'
                  ? 'Translate your academic documents (diploma, transcript, birth certificate, etc.) to Mandarin or English. Certified sworn translators. Required for Chinese & Taiwanese university applications.'
                  : 'å°†æ‚¨çš„å­¦æœ¯æ–‡ä»¶ï¼ˆæ¯•ä¸šè¯ã€æˆç»©å•ã€å‡ºç”Ÿè¯æ˜Žç­‰ï¼‰ç¿»è¯‘æˆä¸­æ–‡æˆ–è‹±æ–‡ã€‚ç”±è®¤è¯å®£èª“ç¿»è¯‘å‘˜å®Œæˆã€‚'}
              </p>
              <div className="flex flex-wrap gap-2 mt-3">
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">â†’ ðŸ‡¨ðŸ‡³ Mandarin</span>
                <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">â†’ ðŸŒ English</span>
                <span className="px-3 py-1 bg-gray-100 text-gray-600 rounded-full text-xs">Rp 150.000/halaman</span>
                <span className="px-3 py-1 bg-green-50 text-green-700 rounded-full text-xs font-semibold">âœ“ {language === 'en' ? 'Sworn Translator' : 'å®£èª“ç¿»è¯‘'}</span>
                <span className="px-3 py-1 bg-amber-50 text-amber-700 rounded-full text-xs font-semibold">â± 3-5 {language === 'en' ? 'working days' : 'ä¸ªå·¥ä½œæ—¥'}</span>
              </div>
            </div>
            <div className="flex-shrink-0">
              <button
                onClick={onNavigateTranslation}
                className="px-8 py-4 bg-[#1565C0] text-white rounded-xl font-bold hover:bg-[#1251A3] transition-all shadow-lg flex items-center gap-2"
              >
                ðŸ“‹ {language === 'en' ? 'Order Translation â†’' : 'ç«‹å³è®¢è´­ç¿»è¯‘ â†’'}
              </button>
              <p className="text-xs text-gray-400 mt-2 text-center">{language === 'en' ? 'PDF result Â· Secure payment' : 'PDFç»“æžœ Â· å®‰å…¨æ”¯ä»˜'}</p>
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
                âš¡ {language === 'en' ? 'NEW â€” Launching July 2026' : 'æ–°åŠŸèƒ½ â€” 2026å¹´7æœˆä¸Šçº¿'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white mb-2">HSK 3.0 + TOCFL Simulator</h2>
              <p className="text-gray-300 text-sm max-w-lg">
                {language === 'en'
                  ? 'One platform for two markets â€” China ðŸ‡¨ðŸ‡³ (HSK 3.0) and Taiwan ðŸ‡¹ðŸ‡¼ (TOCFL). First simulator in Indonesia with latest official CTI format.'
                  : 'ä¸€ä¸ªå¹³å°ï¼Œä¸¤å¤§å¸‚åœº â€” ä¸­å›½ðŸ‡¨ðŸ‡³ï¼ˆHSK 3.0ï¼‰å’Œå°æ¹¾ðŸ‡¹ðŸ‡¼ï¼ˆTOCFLï¼‰ã€‚å°å°¼é¦–å®¶ä½¿ç”¨æœ€æ–°CTIå®˜æ–¹æ ¼å¼çš„æ¨¡æ‹Ÿå™¨ã€‚'}
              </p>
            </div>
            <div className="flex-shrink-0">
              <div className="flex gap-3 mb-3">
                <div className="text-center p-4 bg-red-600/20 border border-red-500/30 rounded-2xl">
                  <div className="text-2xl mb-1">ðŸ‡¨ðŸ‡³</div>
                  <div className="text-white font-bold text-sm">HSK L1-9</div>
                  <div className="text-red-300 text-xs">Free L1-L2</div>
                </div>
                <div className="text-center p-4 bg-blue-600/20 border border-blue-500/30 rounded-2xl">
                  <div className="text-2xl mb-1">ðŸ‡¹ðŸ‡¼</div>
                  <div className="text-white font-bold text-sm">TOCFL</div>
                  <div className="text-blue-300 text-xs">A1-C2</div>
                </div>
              </div>
              <button className="w-full py-2 bg-yellow-500 text-black rounded-xl font-bold text-sm hover:bg-yellow-400 transition-all">
                {language === 'en' ? 'Register Early Access â†’' : 'æ³¨å†Œæ—©æœŸè®¿é—® â†’'}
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
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">{language === 'en' ? 'Choose Your Learning Path' : 'é€‰æ‹©ä½ çš„å­¦ä¹ è·¯å¾„'}</h2>
            <p className="text-[#8D6E63]">{language === 'en' ? 'Flexible packages designed for your success' : 'ä¸ºä½ çš„æˆåŠŸé‡èº«å®šåˆ¶çš„çµæ´»å¥—é¤'}</p>
          </div>

          {pricingStep === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-2xl mx-auto">
              {[
                {mode:'CN' as const, label:'ðŸ‡¨ðŸ‡³ Mandarin', desc:'ZH + Pinyin + EN'},
                {mode:'EN' as const, label:'ðŸŒ English', desc:'English only'},
                {mode:'COMBO' as const, label:'â­ COMBO', desc:language === 'en' ? 'CN + EN Â· Save 5%' : 'CN + EN Â· çœ5%'},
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
                â† {language === 'en' ? 'Back to Language' : 'è¿”å›žé€‰æ‹©è¯­è¨€'}
              </button>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto">
                {[
                  {key:'Mathematics',label:'ðŸ“ Mathematics',labelZh:'ðŸ“ æ•°å­¦'},
                  {key:'Chemistry',label:'âš—ï¸ Chemistry',labelZh:'âš—ï¸ åŒ–å­¦'},
                  {key:'Physics',label:'âš¡ Physics',labelZh:'âš¡ ç‰©ç†'},
                  {key:'All',label:'ðŸ“š All Subjects',labelZh:'ðŸ“š å…¨ç§‘ç›®'},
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
                  â† {language === 'en' ? 'Back to Subject' : 'è¿”å›žé€‰æ‹©ç§‘ç›®'}
                </button>
                <div className="inline-flex bg-white rounded-full border-2 border-gray-200 p-0.5">
                  <button onClick={() => setCurrency('IDR')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${currency==='IDR'?'bg-[#C62828] text-white':'text-gray-500'}`}>IDR ðŸ‡®ðŸ‡©</button>
                  <button onClick={() => setCurrency('USD')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${currency==='USD'?'bg-[#C62828] text-white':'text-gray-500'}`}>USD ðŸŒ</button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {filteredPackages.map(pkg => (
                  <div key={pkg.id} className={`relative p-5 bg-white rounded-2xl shadow-md hover:shadow-xl transition-all ${pkg.tier==='serius'?'border-4 border-[#D4AF37] scale-105':pkg.tier==='lifetime'?'border-2 border-[#C62828]':'border-2 border-gray-200'}`}>
                    {pkg.tier==='serius' && <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#D4AF37] text-white rounded-full text-xs font-bold">{language === 'en' ? 'â­ Most Popular' : 'â­ æœ€å—æ¬¢è¿Ž'}</div>}
                    {pkg.tier==='lifetime' && <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#C62828] text-white rounded-full text-xs font-bold">{language === 'en' ? 'ðŸ† Best Value' : 'ðŸ† æœ€è¶…å€¼'}</div>}
                    <div className="text-xs text-[#C62828] font-semibold mb-2">{getTierBadge(pkg.language_mode)}</div>
                    <h3 className="font-bold text-[#212121] mb-2">{pkg.name}</h3>
                    <div className="text-2xl font-black text-[#C62828] mb-3">{formatPrice(pkg)}</div>
                    <div className="space-y-2 mb-4 text-xs text-[#8D6E63]">
                      <div className="flex items-center gap-1"><Check className="w-4 h-4 text-green-600 flex-shrink-0"/>{pkg.sessions_per_subject>=9999?(language==='en'?'Unlimited sessions':'æ— é™æ¬¡è€ƒè¯•'):`${pkg.sessions_per_subject} ${language==='en'?'sessions/subject':'æ¬¡/ç§‘ç›®'}`}</div>
                      <div className="flex items-center gap-1"><Check className="w-4 h-4 text-green-600 flex-shrink-0"/>{pkg.duration_days?`${pkg.duration_days} ${language==='en'?'days access':'å¤©è®¿é—®'}`:(language==='en'?'Lifetime access':'ç»ˆèº«è®¿é—®')}</div>
                    </div>
                    <button onClick={() => handleBuyNow(pkg)} className={`w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 ${pkg.tier==='serius'?'bg-[#D4AF37] text-white':pkg.tier==='lifetime'?'bg-[#C62828] text-white':'bg-[#8D6E63] text-white'}`}>
                      <MessageCircle className="w-4 h-4"/>{language === 'en' ? 'Buy Now' : 'ç«‹å³è´­ä¹°'}
                    </button>
                  </div>
                ))}
                {filteredPackages.length===0 && <div className="col-span-4 text-center py-8 text-gray-400">{language === 'en' ? 'No packages available' : 'æš‚æ— å¯ç”¨å¥—é¤'}</div>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 10. FAQ */}
      <div className="py-14 bg-white">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-[#C62828] text-center mb-8">{language === 'en' ? 'Frequently Asked Questions' : 'å¸¸è§é—®é¢˜'}</h2>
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
            {language === 'en' ? 'Join Our Growing Community' : 'åŠ å…¥æˆ‘ä»¬ä¸æ–­å£®å¤§çš„ç¤¾åŒº'}
          </h2>
          <p className="text-white/80 mb-8">
            {language === 'en' ? '10 free questions after registration. No credit card required.' : 'æ³¨å†Œå³é€10é¢˜ï¼Œæ— éœ€ä¿¡ç”¨å¡ã€‚'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-bold shadow-lg hover:scale-105 transition-all">
              {language === 'en' ? 'Get Started Free' : 'å…è´¹å¼€å§‹'}
            </button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-[#8D6E63] text-white rounded-xl font-semibold border-2 border-[#D4AF37] hover:bg-[#6D4E43] transition-all">
              {language === 'en' ? 'Already have an account?' : 'å·²æœ‰è´¦æˆ·ï¼Ÿ'}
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
            <a href="#" className="hover:text-white">{language === 'en' ? 'Privacy Policy' : 'éšç§æ”¿ç­–'}</a>
            <a href="#" className="hover:text-white">{language === 'en' ? 'Terms of Service' : 'æœåŠ¡æ¡æ¬¾'}</a>
            <a href="#" className="hover:text-white">{language === 'en' ? 'Contact Us' : 'è”ç³»æˆ‘ä»¬'}</a>
            <a href="#" className="hover:text-white" onClick={e=>{e.preventDefault();onNavigateHsk?.()}}>HSK 3.0 + TOCFL</a>
          </div>
          <p className="text-gray-500 text-xs mb-2">Â© 2026 CSCA Gateway. {language === 'en' ? 'All rights reserved.' : 'ç‰ˆæƒæ‰€æœ‰ã€‚'}</p>
          <p className="text-gray-500 text-xs">ðŸ“± WhatsApp: +62 811 8555 415 Â· Telegram: @cscagateway</p>
        </div>
      </div>

    </div>
  );
}



