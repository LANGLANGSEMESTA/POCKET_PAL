// v3
import { useState, useEffect } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages, Check, MessageCircle, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { formatPrice as formatCurrencyPrice, getCurrencyFlag, type Currency } from '../../lib/currency';
import { MockExamSection } from '../MockExam/MockExamSection';

interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;
  onNavigateHsk?: () => void;
}

const C9_UNIVERSITIES = [
  { name: 'Tsinghua University', nameZh: '清华大学', rank: 1, logo: '🏛️' },
  { name: 'Peking University', nameZh: '北京大学', rank: 2, logo: '🏛️' },
  { name: 'Fudan University', nameZh: '复旦大学', rank: 3, logo: '🏛️' },
  { name: 'Shanghai Jiao Tong University', nameZh: '上海交通大学', rank: 4, logo: '🏛️' },
  { name: 'Zhejiang University', nameZh: '浙江大学', rank: 5, logo: '🏛️' },
  { name: 'Nanjing University', nameZh: '南京大学', rank: 6, logo: '🏛️' },
  { name: 'University of Science and Technology of China', nameZh: '中国科学技术大学', rank: 7, logo: '🏛️' },
  { name: 'Harbin Institute of Technology', nameZh: '哈尔滨工业大学', rank: 8, logo: '🏛️' },
  { name: "Xi'an Jiaotong University", nameZh: '西安交通大学', rank: 9, logo: '🏛️' },
];

const TOP_C211 = [
  { name: 'Beihang University', nameZh: '北京航空航天大学', rank: 10, logo: '✈️' },
  { name: 'Beijing Normal University', nameZh: '北京师范大学', rank: 11, logo: '📚' },
  { name: 'Renmin University of China', nameZh: '中国人民大学', rank: 12, logo: '🏛️' },
  { name: 'Nankai University', nameZh: '南开大学', rank: 13, logo: '🏛️' },
  { name: 'Tianjin University', nameZh: '天津大学', rank: 14, logo: '🏛️' },
  { name: 'Wuhan University', nameZh: '武汉大学', rank: 15, logo: '🏛️' },
];

const FEATURES = [
  { icon: Target, title: 'Precision Practice', titleZh: '精准练习', description: 'CSCA-aligned questions designed to match real exam patterns and difficulty', descriptionZh: '与CSCA考试模式和难度完全一致的题目' },
  { icon: Zap, title: 'Instant Feedback', titleZh: '即时反馈', description: 'Get detailed explanations for every question in both Chinese and English', descriptionZh: '每道题都有详细的中英文解释' },
  { icon: TrendingUp, title: 'Track Progress', titleZh: '进度追踪', description: 'Visual analytics showing your improvement over time across all topics', descriptionZh: '可视化分析显示你在所有主题上的进步' },
  { icon: Trophy, title: 'Gamified Learning', titleZh: '游戏化学习', description: 'Earn XP, badges, and maintain streaks to stay motivated and engaged', descriptionZh: '赚取经验值、徽章，保持学习连胜以保持动力' },
];

const STATS = [
  { value: '1000+', label: 'Practice Questions', labelZh: '练习题目' },
  { value: '24/7', label: 'Access Anywhere', labelZh: '随时访问' },
  { value: '15', label: 'Top Universities', labelZh: '顶尖大学' },
];

const SAMPLE_QUESTIONS = {
  mathematics: {
    chinese: '若 f(x) = 2x³ - 3x² + 1，求 f\'(x) = 0 的 x 值。',
    pinyin: 'Ruò f(x) = 2x³ - 3x² + 1, qiú f\'(x) = 0 de x zhí.',
    english: 'If f(x) = 2x³ - 3x² + 1, find the values of x where f\'(x) = 0.',
    options: [
      { key: 'A', chinese: 'x = 0 只有', pinyin: 'x = 0 zhǐyǒu', english: 'x = 0 only' },
      { key: 'B', chinese: 'x = 1 只有', pinyin: 'x = 1 zhǐyǒu', english: 'x = 1 only' },
      { key: 'C', chinese: 'x = 0 或 x = 1', pinyin: 'x = 0 huò x = 1', english: 'x = 0 or x = 1' },
      { key: 'D', chinese: '无实数解', pinyin: 'wú shíshù jiě', english: 'No real solutions' },
    ],
    correctAnswer: 'C',
    explanation: {
      chinese: 'f\'(x) = 6x² - 6x = 6x(x-1) = 0。因此 x = 0 或 x = 1，这两个都是函数的极值点。',
      pinyin: 'f\'(x) = 6x² - 6x = 6x(x-1) = 0. yīncǐ x = 0 huò x = 1.',
      english: 'f\'(x) = 6x² - 6x = 6x(x-1) = 0. Therefore x = 0 or x = 1. Both are critical points.'
    },
    category: 'Mathematics', categoryZh: '数学'
  },
  chemistry: {
    chinese: '反应 N₂(g) + 3H₂(g) ⇌ 2NH₃(g)，ΔH = -92 kJ/mol。下列哪个条件使平衡向右移动？',
    pinyin: 'fǎnyìng N₂(g) + 3H₂(g) ⇌ 2NH₃(g), ΔH = -92 kJ/mol. nǎge tiáojiàn shǐ pínghéng xiàng yòu yídòng?',
    english: 'For N₂(g) + 3H₂(g) ⇌ 2NH₃(g), ΔH = -92 kJ/mol. Which condition shifts equilibrium to the RIGHT?',
    options: [
      { key: 'A', chinese: '升高温度', pinyin: 'shēnggāo wēndù', english: 'Increase temperature' },
      { key: 'B', chinese: '增大压强', pinyin: 'zēngdà yāqiáng', english: 'Increase pressure' },
      { key: 'C', chinese: '加入催化剂', pinyin: 'jiārù cuīhuàjì', english: 'Add a catalyst' },
      { key: 'D', chinese: '减少 N₂', pinyin: 'jiǎnshǎo N₂', english: 'Remove N₂' },
    ],
    correctAnswer: 'B',
    explanation: {
      chinese: '左边有4mol气体，右边有2mol。增大压强使平衡向气体mol数少的方向移动→向右移动。',
      pinyin: 'zuǒbiān yǒu 4mol qìtǐ, yòubiān yǒu 2mol. zēngdà yāqiáng shǐ pínghéng xiàng yòu yídòng.',
      english: 'Left side has 4 mol gas, right has 2 mol. Increasing pressure shifts equilibrium toward fewer moles → shifts RIGHT.'
    },
    category: 'Chemistry', categoryZh: '化学'
  },
  physics: {
    chinese: '质量为 2 kg 的物体在半径 0.5 m 的圆形轨道上以 4 m/s 的速度运动，向心力为多少？',
    pinyin: 'zhìliàng wéi 2 kg de wùtǐ zài bànjìng 0.5 m de yuánxíng guǐdào shàng yǐ 4 m/s de sùdù yùndòng, xiàngxīnlì wéi duōshǎo?',
    english: 'A 2 kg object moves in a circle of radius 0.5 m at 4 m/s. What is the centripetal force?',
    options: [
      { key: 'A', chinese: '16 N', pinyin: '16 N', english: '16 N' },
      { key: 'B', chinese: '32 N', pinyin: '32 N', english: '32 N' },
      { key: 'C', chinese: '64 N', pinyin: '64 N', english: '64 N' },
      { key: 'D', chinese: '128 N', pinyin: '128 N', english: '128 N' },
    ],
    correctAnswer: 'C',
    explanation: {
      chinese: 'F = mv²/r = 2 × (4)² / 0.5 = 2 × 16 / 0.5 = 64 N',
      pinyin: 'F = mv²/r = 2 × (4)² / 0.5 = 64 N',
      english: 'F = mv²/r = 2 × (4)² / 0.5 = 2 × 16 / 0.5 = 64 N'
    },
    category: 'Physics', categoryZh: '物理'
  }
};

const FAQS = [
  { question: 'What is CSCA?', questionZh: '什么是CSCA？', answer: 'CSCA (China Scholastic Competency Assessment) is a standardized test required for international students applying to Chinese universities. It tests proficiency in Mathematics, Physics, and Chemistry.', answerZh: 'CSCA（中国学业能力评估）是国际学生申请中国大学所需的标准化考试。它测试数学、物理和化学方面的能力。' },
  { question: 'How many free questions do I get?', questionZh: '我能获得多少免费题目？', answer: 'After registration, you receive 10 free practice questions (lifetime). No credit card required.', answerZh: '注册后，您将获得10道免费练习题（终身有效）。无需信用卡。' },
  { question: 'What makes CSCA Gateway different?', questionZh: 'CSCA Gateway有什么不同？', answer: 'We offer trilingual support (Chinese, Pinyin, English), real exam-pattern questions with anti-repeat system, and flexible CN/EN/COMBO packages.', answerZh: '我们提供三语支持（中文、拼音、英文）、真实考试模式题目和灵活的CN/EN/COMBO套餐。' },
  { question: 'Can I practice in English only?', questionZh: '我可以只用英语练习吗？', answer: 'Yes! Our English package shows questions in English only. The Mandarin package shows all 3 languages simultaneously. COMBO gives you both.', answerZh: '可以！英文套餐仅显示英文题目。普通话套餐同时显示3种语言。COMBO套餐两者都有。' },
  { question: 'How do I activate my subscription?', questionZh: '如何激活订阅？', answer: 'After successful payment, your subscription is activated automatically. No need to contact admin. If your access is not activated within 5 minutes, contact us via WhatsApp (+62 811 8555 415) or Telegram (@cscagateway).', answerZh: '付款成功后，您的订阅将自动激活。无需联系管理员。如果5分钟内未激活，请通过WhatsApp（+62 811 8555 415）或Telegram（@cscagateway）联系我们。' },
  { question: 'What payment methods are accepted?', questionZh: '接受哪些付款方式？', answer: 'We accept GoPay, Virtual Account (BCA, Mandiri, BNI, and more), Credit/Debit Card (Visa, Mastercard), ShopeePay, and QRIS. All payments are processed securely through a verified payment gateway.', answerZh: '我们接受GoPay、虚拟账户（BCA、Mandiri、BNI等）、信用卡/借记卡（Visa、Mastercard）、ShopeePay和QRIS。所有付款均通过经过验证的支付网关安全处理。' },
  { question: 'Will I get the same questions again?', questionZh: '我会重复看到相同的题目吗？', answer: 'No. Our system tracks every question you have seen and ensures fresh questions every session.', answerZh: '不会。我们的系统会追踪您已做过的每道题，确保每次考试都有新题目。' },
  { question: 'Does the Lifetime package ever expire?', questionZh: '终身套餐会过期吗？', answer: 'No. Lifetime means unlimited sessions with no expiry date, as long as the platform exists.', answerZh: '不会。终身套餐意味着无限次考试，只要平台存在就永不过期。' },
];

interface SubscriptionPackage {
  id: string;
  name: string;
  name_id: string;
  description: string | null;
  price_idr: number;
  price_usd: number;
  language_mode: 'CN' | 'EN' | 'COMBO' | 'CN_COMBO' | 'EN_COMBO';
  tier: 'starter' | 'serius' | 'fullprep' | 'lifetime';
  sessions_per_subject: number;
  duration_days: number | null;
  is_active: boolean;
  display_order: number;
}

export default function LandingPage({ onNavigate, onNavigateHsk }: LandingPageProps) {
  const [showAllUniversities, setShowAllUniversities] = useState(false);
  const [pricingTab, setPricingTab] = useState<'CN' | 'EN'>('CN');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [pricingStep, setPricingStep] = useState<1 | 2 | 3>(1);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [currency, setCurrency] = useState<Currency>('USD');
  const [selectedSampleSubject, setSelectedSampleSubject] = useState<'mathematics' | 'chemistry' | 'physics'>('mathematics');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const { language, setLanguage } = useLanguage();

  const displayedUniversities = showAllUniversities ? [...C9_UNIVERSITIES, ...TOP_C211] : C9_UNIVERSITIES.slice(0, 6);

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
    } catch {
      setCurrency('USD');
    }
  };

  const fetchPackages = async () => {
    const { data, error } = await supabase
      .from('subscription_packages')
      .select('id, name, name_id, description, price_idr, price_usd, language_mode, tier, sessions_per_subject, duration_days, is_active, display_order')
      .eq('is_active', true)
      .order('display_order');
    if (data && !error) setPackages(data as SubscriptionPackage[]);
  };

  const getLanguageMode = () => {
    if (pricingTab === 'CN' && selectedSubject === 'Combo') return 'CN_COMBO';
    if (pricingTab === 'EN' && selectedSubject === 'Combo') return 'EN_COMBO';
    if (pricingTab === 'CN') return 'CN';
    if (pricingTab === 'EN') return 'EN';
    return 'CN';
  };
  const filteredPackages = packages.filter(pkg => pkg.language_mode === getLanguageMode());

  const formatPrice = (pkg: SubscriptionPackage, curr: Currency) => {
    if (curr === 'IDR') return `Rp ${Number(pkg.price_idr).toLocaleString('id-ID')}`;
    return `$${Number(pkg.price_usd).toFixed(2)}`;
  };

  const getTierBadge = (languageMode: string) => {
    if (languageMode === 'CN') return language === 'en' ? 'Trilingual (ZH + Pinyin + EN)' : '三语题目（中文+拼音+英文）';
    if (languageMode === 'EN') return 'English Only';
    if (languageMode === 'COMBO') return language === 'en' ? 'Save 5% + Access CN & EN' : '节省5% + 访问中英文';
    return '';
  };

  const handleBuyNow = (pkg: SubscriptionPackage) => {
    const packageName = pkg.name;
    const priceStr = formatPrice(pkg, currency);
    const msg = `Hi! I want to buy the ${packageName} package (${getTierBadge(pkg.language_mode)}) for ${priceStr}. Please activate my account.`;
    window.open(`https://wa.me/62811395415?text=${encodeURIComponent(msg)}`, '_blank');
  };


  // Announcement bar component
  const AnnouncementBar = () => (
    <div
      onClick={onNavigateHsk}
      className="w-full bg-gradient-to-r from-[#C62828] via-[#B71C1C] to-[#7B1FA2] text-white py-2.5 px-4 text-center cursor-pointer hover:opacity-90 transition-opacity relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMjAiIGN5PSIyMCIgcj0iMSIgZmlsbD0id2hpdGUiIG9wYWNpdHk9IjAuMSIvPjwvc3ZnPg==')] opacity-30" />
      <div className="relative flex items-center justify-center gap-2 text-sm font-bold flex-wrap">
        <span className="animate-pulse">🔥</span>
        <span className="uppercase tracking-wider">NEW: HSK 3.0 & TOCFL 2026</span>
        <span className="hidden sm:inline text-yellow-300">—</span>
        <span className="hidden sm:inline text-yellow-200 font-normal">Simulator Pertama di Indonesia. Daftar Early Access →</span>
        <span className="sm:hidden text-yellow-200 text-xs">Daftar Sekarang →</span>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #FFF8E7 0%, #F5E6CA 100%)' }}>
      <AnnouncementBar />

      {/* Language Switcher */}
      <div className="fixed top-4 right-4 z-50">
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-full shadow-lg border-2 border-[#D4AF37] px-3 py-2">
          <Languages className="w-4 h-4 text-[#C62828]" />
          <button onClick={() => setLanguage('en')} className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${language === 'en' ? 'bg-[#C62828] text-white' : 'text-[#8D6E63] hover:bg-gray-100'}`}>ENGLISH</button>
          <button onClick={() => setLanguage('zh')} className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${language === 'zh' ? 'bg-[#C62828] text-white' : 'text-[#8D6E63] hover:bg-gray-100'}`}>中文</button>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative overflow-visible">
        <div className="absolute inset-0">
          <img src="/Gemini_Generated_Image_7gpx867gpx867gpx_(1).png" alt="University campus" className="w-full h-full object-cover object-[center_65%]" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-br from-[#C62828]/40 to-[#D4AF37]/20" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 lg:pt-20 pb-24">
          <div className="flex flex-col items-center text-center">
            <img src="/LOGO_CSCA-F.png" alt="CSCA Gateway Logo" className="w-56 h-56 object-contain drop-shadow-2xl mx-auto mb-6" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/90 backdrop-blur-sm rounded-full border-2 border-[#D4AF37] shadow-lg">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                <span className="text-sm font-medium text-[#C62828]">{language === 'en' ? "Your Path to China's Top Universities" : '通往中国顶尖大学之路'}</span>
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 rounded-full shadow-lg">
                <Star className="w-4 h-4 text-yellow-300" />
                <span className="text-sm font-semibold text-white">{language === 'en' ? 'Updated for 2026 CSCA Curriculum' : '2026年CSCA课程最新版'}</span>
              </div>
            </div>
            <div className="space-y-4 mt-4">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight drop-shadow-lg">
                {language === 'en' ? 'Master the' : '备战CSCA，'}
                <span className="block bg-gradient-to-r from-[#FFF8E7] via-[#D4AF37] to-[#FFE4B5] bg-clip-text text-transparent">{language === 'en' ? 'CSCA Exam' : '直通名校'}</span>
              </h1>
              <p className="text-xl sm:text-2xl text-white max-w-3xl mx-auto leading-relaxed font-semibold drop-shadow-md">{language === 'en' ? 'Smart practice system to help you enter top Chinese universities' : '专业备考系统，助你冲刺清华、北大等顶尖名校'}</p>
            </div>
            <p className="text-lg text-white max-w-2xl mx-auto leading-relaxed drop-shadow-md mt-6">{language === 'en' ? "Join thousands of students preparing for China's most prestigious universities." : '已有数千名国际学生通过CSCA Gateway成功备考。真题模拟·即时反馈·三语解析，让你的备考之路更高效。'}</p>
            <div className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full shadow-lg">
              <Star className="w-5 h-5" />
              <span className="font-bold text-lg">{language === 'en' ? 'Get 10 Free Questions After Registration' : '注册即送10题，免费体验真题练习'}</span>
              <Star className="w-5 h-5" />
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
              <button onClick={() => onNavigate?.('register')} className="group px-8 py-4 bg-[#C62828] text-white rounded-xl font-semibold shadow-lg hover:scale-105 hover:bg-[#A61F1F] transition-all duration-200 flex items-center gap-2">
                {language === 'en' ? 'Start Free Practice' : '开始免费练习'}<ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-semibold shadow-md hover:scale-105 transition-all duration-200 border-2 border-[#D4AF37]">
                {language === 'en' ? 'Sign In' : '登录'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {STATS.map((stat, index) => (
              <div key={index} className="text-center p-6 bg-gradient-to-br from-[#FFF8E7] to-[#F5E6CA] rounded-xl border-2 border-[#D4AF37]/30 shadow-md">
                <div className="text-4xl font-bold bg-gradient-to-r from-[#C62828] to-[#D4AF37] bg-clip-text text-transparent">{stat.value}</div>
                <div className="text-sm text-[#212121] mt-2 font-semibold">{language === 'en' ? stat.label : stat.labelZh}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Universities */}
      <div className="py-20" style={{ backgroundColor: '#FFF8E7' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Target Your Dream University' : '瞄准你的梦想大学'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? "Prepare for China's Top 15 Universities" : '准备进入中国排名前15的顶尖大学'}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedUniversities.map((uni, index) => (
              <div key={index} className="group p-6 bg-white rounded-2xl border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] hover:shadow-xl transition-all duration-300">
                <div className="flex items-start gap-4">
                  <div className="text-4xl">{uni.logo}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-1 bg-[#C62828]/10 text-[#C62828] rounded-lg text-xs font-bold">#{uni.rank}</span>
                      {uni.rank <= 9 && <span className="px-2 py-1 bg-[#D4AF37]/20 text-[#8D6E63] rounded-lg text-xs font-bold">C9</span>}
                    </div>
                    <h3 className="font-semibold text-[#212121] group-hover:text-[#C62828] transition-colors">{language === 'en' ? uni.name : uni.nameZh}</h3>
                    {language === 'en' && <p className="text-sm text-[#8D6E63] mt-1">{uni.nameZh}</p>}
                  </div>
                  <Star className="w-5 h-5 text-[#D4AF37] fill-[#D4AF37]" />
                </div>
              </div>
            ))}
          </div>
          {!showAllUniversities && (
            <div className="text-center mt-8">
              <button onClick={() => setShowAllUniversities(true)} className="px-6 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-colors inline-flex items-center gap-2 shadow-lg">
                {language === 'en' ? 'Show All Top 15 Universities' : '显示所有前15名大学'}<ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Features */}
      <div className="py-20 bg-gradient-to-br from-[#F5E6CA] to-[#FFF8E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Everything You Need to Succeed' : '成功所需的一切'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Scientific learning methods, efficient preparation tools' : '科学的学习方法，高效的备考工具'}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div key={index} className="group p-8 bg-white rounded-2xl border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] hover:shadow-2xl transition-all duration-300">
                  <div className="flex items-start gap-6">
                    <div className="p-4 bg-gradient-to-br from-[#C62828]/10 to-[#D4AF37]/20 rounded-xl group-hover:scale-110 transition-transform">
                      <Icon className="w-8 h-8 text-[#C62828]" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-[#212121] mb-2">{language === 'en' ? feature.title : feature.titleZh}</h3>
                      <p className="text-[#8D6E63] leading-relaxed">{language === 'en' ? feature.description : feature.descriptionZh}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sample Question */}
      <div className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-[#C62828] mb-4">{language === 'en' ? 'Try a Sample Question' : '尝试样题'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Experience our trilingual learning approach' : '体验我们的三语学习方法'}</p>
          </div>
          <div className="flex justify-center gap-3 mb-8">
            {(['mathematics', 'chemistry', 'physics'] as const).map((subject) => (
              <button key={subject} onClick={() => setSelectedSampleSubject(subject)}
                className={`px-6 py-3 rounded-xl font-semibold transition-all ${selectedSampleSubject === subject ? 'bg-[#C62828] text-white shadow-lg' : 'bg-gray-100 text-[#8D6E63] hover:bg-gray-200'}`}>
                {language === 'en' ? SAMPLE_QUESTIONS[subject].category : SAMPLE_QUESTIONS[subject].categoryZh}
              </button>
            ))}
          </div>
          <div className="bg-gradient-to-br from-[#FFF8E7] to-[#F5E6CA] rounded-2xl p-8 shadow-xl border-2 border-[#D4AF37]/30">
            <div className="mb-8 space-y-4">
              <div className="p-4 bg-white rounded-xl">
                <div className="text-xs font-semibold text-[#C62828] mb-2">中文 (Chinese)</div>
                <div className="text-lg font-medium text-gray-900">{SAMPLE_QUESTIONS[selectedSampleSubject].chinese}</div>
              </div>
              <div className="p-4 bg-white rounded-xl">
                <div className="text-xs font-semibold text-[#D4AF37] mb-2">拼音 (Pinyin)</div>
                <div className="text-lg italic text-gray-700">{SAMPLE_QUESTIONS[selectedSampleSubject].pinyin}</div>
              </div>
              <div className="p-4 bg-white rounded-xl">
                <div className="text-xs font-semibold text-blue-600 mb-2">English</div>
                <div className="text-lg text-gray-900">{SAMPLE_QUESTIONS[selectedSampleSubject].english}</div>
              </div>
            </div>
            <div className="space-y-3 mb-6">
              {SAMPLE_QUESTIONS[selectedSampleSubject].options.map((option) => (
                <div key={option.key} className="p-4 bg-white rounded-xl border-2 border-gray-200 opacity-75">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="w-8 h-8 rounded-full bg-gray-300 text-gray-700 flex items-center justify-center font-bold flex-shrink-0">{option.key}</div>
                    <div className="text-sm font-medium text-gray-900">{option.chinese}</div>
                  </div>
                  <div className="ml-11 text-sm italic text-gray-500">{option.pinyin}</div>
                  <div className="ml-11 text-sm text-gray-600">{option.english}</div>
                </div>
              ))}
            </div>
            <div className="relative bg-white rounded-xl p-6 border-2 border-[#D4AF37]">
              <div className="absolute inset-0 bg-white/90 backdrop-blur-md flex items-center justify-center rounded-xl z-10">
                <div className="text-center px-6">
                  <div className="text-3xl mb-3">🔒</div>
                  <p className="text-gray-900 font-bold text-lg mb-2">{language === 'en' ? 'Register to see the answer' : '注册查看答案'}</p>
                  <button onClick={() => onNavigate?.('register')} className="mt-3 px-8 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-colors shadow-lg">
                    {language === 'en' ? 'Get 10 Free Questions →' : '获得10道免费题目 →'}
                  </button>
                </div>
              </div>
              <div className="blur-md select-none space-y-3">
                <div className="font-bold text-green-700">{language === 'en' ? 'Correct Answer' : '正确答案'}: {SAMPLE_QUESTIONS[selectedSampleSubject].correctAnswer}</div>
                <p className="text-gray-700">{SAMPLE_QUESTIONS[selectedSampleSubject].explanation.english}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gamification */}
      <div className="py-20" style={{ backgroundColor: '#FFF8E7' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Make Learning Addictive' : '让学习充满乐趣'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Fun and motivating learning experience' : '让学习变得有趣且充满动力'}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Flame, title: 'Streaks', titleZh: '连胜', desc: 'Build daily study habits and never break the chain', descZh: '养成每日学习习惯，保持连胜不间断' },
              { icon: Sparkles, title: 'XP Points', titleZh: '经验值', desc: 'Level up as you master more questions and topics', descZh: '掌握更多题目和主题，提升等级' },
              { icon: Award, title: 'Badges', titleZh: '徽章', desc: 'Unlock achievements and show off your progress', descZh: '解锁成就，展示你的进步' },
            ].map((item, i) => {
              const Icon = item.icon;
              return (
                <div key={i} className="text-center p-8 bg-white rounded-2xl border-2 border-[#D4AF37]">
                  <div className="inline-flex p-4 bg-gradient-to-br from-[#C62828] to-[#D4AF37] rounded-2xl mb-4"><Icon className="w-12 h-12 text-white" /></div>
                  <h3 className="text-2xl font-bold text-[#212121] mb-2">{language === 'en' ? item.title : item.titleZh}</h3>
                  <p className="text-[#8D6E63]">{language === 'en' ? item.desc : item.descZh}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Live Mock Exam */}
      <MockExamSection
        onNavigateRegister={() => onNavigate?.('register')}
        compact={false}
      />

      {/* Testimonials */}
      <div className="py-20 bg-gradient-to-br from-[#F5E6CA] to-[#FFF8E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Success Stories from Around the World' : '来自世界各地的成功故事'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Real students, real results, real universities' : '真实学生，真实成绩，真实大学'}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
            {[
              { name: 'Rizky Aditya Putra', country: 'Indonesia', flag: '🇮🇩', score: 91, subject: 'Mathematics', subjectZh: '数学', quote: 'Questions are very similar to real CSCA exam. Accepted at Fudan University for Chemical Engineering!', quoteZh: '题目与真实CSCA考试非常相似。被复旦大学化学工程专业录取！' },
              { name: 'Keisha Ramadhani', country: 'Indonesia', flag: '🇮🇩', score: 87, subject: 'Chemistry', subjectZh: '化学', quote: 'Best platform for CSCA preparation! Bilingual explanations really helped me understand the questions.', quoteZh: 'CSCA备考的最佳平台！双语解释真的帮助我理解题目。' },
              { name: 'Nathan Wijaya', country: 'Indonesia', flag: '🇮🇩', score: 85, subject: 'Physics', subjectZh: '物理', quote: 'Thanks to CSCA Gateway I got into Tsinghua University. 3 weeks of practice, amazing results!', quoteZh: '多亏了CSCA Gateway，我进入了清华大学。三周的练习，成绩惊人！' },
              { name: 'Nguyen Van An', country: 'Vietnam', flag: '🇻🇳', score: 89, subject: 'Mathematics', subjectZh: '数学', quote: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!', quoteZh: 'CSCA Gateway帮助我在同批次中取得前5%的成绩。' },
              { name: 'Muhammad Bilal', country: 'Pakistan', flag: '🇵🇰', score: 83, subject: 'Physics', subjectZh: '物理', quote: 'Best platform for CSCA prep. Practiced 3 weeks and passed on first attempt at Peking University.', quoteZh: 'CSCA备考的最佳平台。练习三周，第一次尝试就通过了北京大学的考试。' },
              { name: 'Somchai Wipawan', country: 'Thailand', flag: '🇹🇭', score: 86, subject: 'Chemistry', subjectZh: '化学', quote: 'The topic distribution matches exactly what came out in the real CSCA exam. Highly recommend!', quoteZh: '主题分布与真实CSCA考试完全匹配。强烈推荐！' },
              { name: 'Chukwuemeka Obi', country: 'Nigeria', flag: '🇳🇬', score: 78, subject: 'Physics', subjectZh: '物理', quote: 'Affordable and effective. Much better than expensive tutoring centers. Got into BUCT!', quoteZh: '价格实惠且有效。比昂贵的辅导中心好得多。被北京化工大学录取了！' },
            ].map((t, index) => (
              <div key={index} className="bg-white rounded-2xl p-6 border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] hover:shadow-xl transition-all duration-300 flex flex-col">
                <div className="flex flex-col items-center mb-4">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${t.name}`} alt={t.name} className="w-20 h-20 rounded-full mb-3 border-4 border-[#D4AF37]/30" />
                  <h3 className="font-bold text-[#212121] text-center">{t.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-[#8D6E63] mt-1"><span>{t.flag}</span><span>{t.country}</span></div>
                </div>
                <div className="flex justify-center gap-1 mb-3">{[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]" />)}</div>
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">{language === 'en' ? 'Score' : '分数'}: {t.score}/100</span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">{language === 'en' ? t.subject : t.subjectZh}</span>
                </div>
                <p className="text-[#8D6E63] italic text-sm leading-relaxed text-center flex-grow">"{language === 'en' ? t.quote : t.quoteZh}"</p>
              </div>
            ))}
          </div>
          <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-2xl border-2 border-[#D4AF37]/30 max-w-4xl mx-auto">
            <p className="text-lg font-medium text-[#8D6E63]">🌍 {language === 'en' ? 'Trusted by students from 10+ countries including Indonesia, Vietnam, Pakistan, Thailand, Nigeria and more.' : '受到来自印度尼西亚、越南、巴基斯坦、泰国、尼日利亚等10多个国家学生的信赖。'}</p>
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div id="pricing" className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Choose Your Learning Path' : '选择你的学习路径'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Flexible packages designed for your success' : '为你的成功量身定制的灵活套餐'}</p>
          </div>
          <div className="flex items-center justify-center gap-2 mb-10">
            {[1, 2, 3].map(step => (
              <div key={step} className="flex items-center gap-2">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${pricingStep >= step ? 'bg-[#C62828] text-white' : 'bg-gray-200 text-gray-500'}`}>{step}</div>
                {step < 3 && <div className={`w-14 h-1 ${pricingStep > step ? 'bg-[#C62828]' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-6 mb-10 text-sm text-gray-500">
            <span className={pricingStep === 1 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '1. Language' : '1. 语言'}</span>
            <span className={pricingStep === 2 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '2. Subject' : '2. 科目'}</span>
            <span className={pricingStep === 3 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '3. Package' : '3. 套餐'}</span>
          </div>
          {pricingStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              {[
                { mode: 'CN' as const, label: 'Mandarin', labelZh: '普通话', desc: 'Trilingual: 中文 + Pinyin + EN', icon: '🇨🇳' },
                { mode: 'EN' as const, label: 'English', labelZh: '英文', desc: 'English questions only', icon: '🌍' },
                { mode: 'COMBO' as const, label: 'COMBO', labelZh: '组合', desc: 'Both CN + EN · Save 5%', icon: '⭐' },
              ].map(opt => (
                <button key={opt.mode} onClick={() => { setPricingTab(opt.mode); setPricingStep(2); }}
                  className="p-8 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-xl transition-all text-center group">
                  <div className="text-5xl mb-4">{opt.icon}</div>
                  <div className="font-bold text-xl text-[#212121] mb-2">{language === 'en' ? opt.label : opt.labelZh}</div>
                  <div className="text-sm text-[#8D6E63]">{opt.desc}</div>
                </button>
              ))}
            </div>
          )}
          {pricingStep === 2 && (
            <div>
              <div className="flex justify-center mb-6">
                <button onClick={() => setPricingStep(1)} className="text-[#C62828] flex items-center gap-1 hover:underline">
                  ← {language === 'en' ? 'Back to Language' : '返回选择语言'}
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
                {[
                  { key: 'Mathematics', label: 'Mathematics', labelZh: '数学', icon: '📐' },
                  { key: 'Chemistry', label: 'Chemistry', labelZh: '化学', icon: '⚗️' },
                  { key: 'Physics', label: 'Physics', labelZh: '物理', icon: '⚡' },
                  { key: 'All', label: 'All Subjects', labelZh: '全科目', icon: '📚' },
                ].map(sub => (
                  <button key={sub.key} onClick={() => { setSelectedSubject(sub.key); setPricingStep(3); }}
                    className="p-6 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-lg transition-all text-center">
                    <div className="text-4xl mb-3">{sub.icon}</div>
                    <div className="font-bold text-[#212121]">{language === 'en' ? sub.label : sub.labelZh}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
          {pricingStep === 3 && (
            <div>
              <div className="flex justify-center mb-6">
                <button onClick={() => setPricingStep(2)} className="text-[#C62828] flex items-center gap-1 hover:underline">
                  ← {language === 'en' ? 'Back to Subject' : '返回选择科目'}
                </button>
              </div>
              <div className="flex gap-2 justify-center mb-4">
                <span className="px-3 py-1 bg-[#C62828]/10 text-[#C62828] rounded-full text-sm font-semibold">
                  {pricingTab === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}
                </span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                  {selectedSubject === 'Combo' ? '📚 Combo Subject' : '📖 Single Subject'}
                </span>
              </div>
              <div className="flex items-center justify-center gap-2 mb-8 text-sm">
                <span className="text-gray-600">💰 {language === 'en' ? 'Prices in:' : '价格：'}</span>
                <div className="inline-flex bg-white rounded-full border-2 border-gray-300 p-0.5">
                  <button onClick={() => setCurrency('IDR')} className={`px-4 py-1.5 rounded-full font-semibold transition-all ${currency === 'IDR' ? 'bg-[#C62828] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                    IDR {getCurrencyFlag('IDR')}
                  </button>
                  <button onClick={() => setCurrency('USD')} className={`px-4 py-1.5 rounded-full font-semibold transition-all ${currency === 'USD' ? 'bg-[#C62828] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                    USD {getCurrencyFlag('USD')}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredPackages.map((pkg) => (
                  <div key={pkg.id} className={`relative p-6 bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 ${pkg.tier === 'serius' ? 'border-4 border-[#D4AF37] transform scale-105' : pkg.tier === 'lifetime' ? 'border-2 border-[#C62828]' : 'border-2 border-gray-200'}`}>
                    {pkg.tier === 'serius' && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                        <div className="px-4 py-1 bg-[#D4AF37] text-white rounded-full text-sm font-bold shadow-lg">{language === 'en' ? 'Most Popular' : '最受欢迎'}</div>
                      </div>
                    )}
                    {pkg.tier === 'lifetime' && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                        <div className="px-4 py-1 bg-[#C62828] text-white rounded-full text-sm font-bold shadow-lg">{language === 'en' ? 'Best Value' : '最超值'}</div>
                      </div>
                    )}
                    <div className="mb-4">
                      <div className="inline-block px-3 py-1 bg-gradient-to-r from-[#C62828]/10 to-[#D4AF37]/10 text-[#C62828] rounded-lg text-xs font-semibold">{getTierBadge(pkg.language_mode)}</div>
                    </div>
                    <h3 className="text-xl font-bold text-[#212121] mb-2">{pkg.name}</h3>
                    <div className="mb-4">
                      <div className="text-3xl font-bold text-[#C62828]">{formatPrice(pkg, currency)}</div>
                    </div>
                    <div className="space-y-3 mb-6">
                      <div className="flex items-center gap-2 text-[#8D6E63]">
                        <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                        <span className="text-sm">{pkg.sessions_per_subject >= 9999 ? (language === 'en' ? 'Unlimited sessions' : '无限次考试') : `${pkg.sessions_per_subject} ${language === 'en' ? 'sessions/subject' : '次/科目'}`}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[#8D6E63]">
                        <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                        <span className="text-sm">{pkg.duration_days ? `${pkg.duration_days} ${language === 'en' ? 'days access' : '天访问'}` : (language === 'en' ? 'Lifetime access' : '终身访问')}</span>
                      </div>
                    </div>
                    <button onClick={() => handleBuyNow(pkg)}
                      className={`w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${pkg.tier === 'serius' ? 'bg-[#D4AF37] text-white hover:bg-[#B8941F] shadow-lg' : pkg.tier === 'lifetime' ? 'bg-[#C62828] text-white hover:bg-[#A61F1F] shadow-lg' : 'bg-[#8D6E63] text-white hover:bg-[#6D4E43]'}`}>
                      <MessageCircle className="w-5 h-5" />
                      <span>{language === 'en' ? 'Buy Now' : '立即购买'}</span>
                    </button>
                  </div>
                ))}
              </div>
              {filteredPackages.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <p>{language === 'en' ? 'No packages available' : '暂无可用套餐'}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* FAQ */}
      <div className="py-20" style={{ backgroundColor: '#FFF8E7' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-[#C62828] mb-4">{language === 'en' ? 'Frequently Asked Questions' : '常见问题'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Everything you need to know about CSCA Gateway' : '关于CSCA Gateway您需要了解的一切'}</p>
          </div>
          <div className="space-y-4">
            {FAQS.map((faq, index) => (
              <div key={index} className="bg-white rounded-xl border-2 border-[#D4AF37]/30 overflow-hidden hover:border-[#D4AF37] transition-all">
                <button onClick={() => setOpenFaqIndex(openFaqIndex === index ? null : index)} className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-gray-50 transition-colors">
                  <span className="font-semibold text-[#212121] text-lg pr-4">{language === 'en' ? faq.question : faq.questionZh}</span>
                  <ChevronDown className={`w-6 h-6 text-[#C62828] flex-shrink-0 transition-transform ${openFaqIndex === index ? 'rotate-180' : ''}`} />
                </button>
                {openFaqIndex === index && (
                  <div className="px-6 pb-5 pt-2">
                    <p className="text-[#8D6E63] leading-relaxed">{language === 'en' ? faq.answer : faq.answerZh}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Social Proof */}
      <div className="py-20 bg-gradient-to-br from-[#C62828] to-[#8D6E63]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Users className="w-16 h-16 text-[#D4AF37] mx-auto mb-6" />
          <h2 className="text-4xl font-bold text-white mb-4">{language === 'en' ? 'Join Our Growing Community' : '加入我们不断壮大的社区'}</h2>
          <p className="text-xl text-[#F5E6CA] mb-8 max-w-2xl mx-auto">{language === 'en' ? "Thousands of students are already preparing for their dream universities. Start your journey today." : '数千名学生已经在为他们的梦想大学做准备。今天开始你的旅程。'}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-semibold shadow-lg hover:scale-105 transition-all duration-200">{language === 'en' ? 'Get Started Free' : '免费开始'}</button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-[#8D6E63] text-white rounded-xl font-semibold border-2 border-[#D4AF37] hover:bg-[#6D4E43] transition-all duration-200">{language === 'en' ? 'Already have an account?' : '已有账户？'}</button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="py-12 bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-6 text-center">
            <div className="flex items-center gap-3">
              <BookOpen className="w-8 h-8 text-[#D4AF37]" />
              <span className="text-white font-bold text-2xl">CSCA Gateway</span>
            </div>
            <div className="flex flex-wrap justify-center gap-6 text-gray-400 text-sm">
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Privacy Policy' : '隐私政策'}</a>
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Terms of Service' : '服务条款'}</a>
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Contact Us' : '联系我们'}</a>
            </div>
            <div className="text-gray-500 text-sm">© 2026 CSCA Gateway. {language === 'en' ? 'All rights reserved.' : '版权所有。'}</div>
            <div className="flex items-center gap-3 text-gray-400 text-sm">
              <span>WhatsApp: +62 811 8555 415</span>
              <span>•</span>
              <span>Telegram: @cscagateway</span>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}
