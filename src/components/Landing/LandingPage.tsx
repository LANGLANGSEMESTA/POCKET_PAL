// v2
import { useState, useEffect } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages, Check, MessageCircle, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { formatPrice as formatCurrencyPrice, getCurrencyFlag, type Currency } from '../../lib/currency';

interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;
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
  { name: 'Xi\'an Jiaotong University', nameZh: '西安交通大学', rank: 9, logo: '🏛️' },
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
  {
    icon: Target,
    title: 'Precision Practice',
    titleZh: '精准练习',
    description: 'CSCA-aligned questions designed to match real exam patterns and difficulty',
    descriptionZh: '与CSCA考试模式和难度完全一致的题目',
  },
  {
    icon: Zap,
    title: 'Instant Feedback',
    titleZh: '即时反馈',
    description: 'Get detailed explanations for every question in both Chinese and English',
    descriptionZh: '每道题都有详细的中英文解释',
  },
  {
    icon: TrendingUp,
    title: 'Track Progress',
    titleZh: '进度追踪',
    description: 'Visual analytics showing your improvement over time across all topics',
    descriptionZh: '可视化分析显示你在所有主题上的进步',
  },
  {
    icon: Trophy,
    title: 'Gamified Learning',
    titleZh: '游戏化学习',
    description: 'Earn XP, badges, and maintain streaks to stay motivated and engaged',
    descriptionZh: '赚取经验值、徽章，保持学习连胜以保持动力',
  },
];

const STATS = [
  { value: '1000+', label: 'Practice Questions', labelZh: '练习题目' },
  { value: '24/7', label: 'Access Anywhere', labelZh: '随时访问' },
  { value: '15', label: 'Top Universities', labelZh: '顶尖大学' },
];

const SAMPLE_QUESTIONS = {
  mathematics: {
    chinese: '若 $2x + 5 = 13$，求 $x$ 的值。',
    pinyin: 'Ruò $2x + 5 = 13$, qiú $x$ de zhí.',
    english: 'If $2x + 5 = 13$, find the value of $x$.',
    options: [
      { key: 'A', chinese: '$x = 3$', pinyin: '$x = 3$', english: '$x = 3$' },
      { key: 'B', chinese: '$x = 4$', pinyin: '$x = 4$', english: '$x = 4$' },
      { key: 'C', chinese: '$x = 5$', pinyin: '$x = 5$', english: '$x = 5$' },
      { key: 'D', chinese: '$x = 6$', pinyin: '$x = 6$', english: '$x = 6$' }
    ],
    correctAnswer: 'B',
    explanation: {
      chinese: '从两边减去5：$2x = 8$，然后除以2：$x = 4$',
      pinyin: 'Cóng liǎng biān jiǎn qù 5: $2x = 8$, ránhòu chú yǐ 2: $x = 4$',
      english: 'Subtract 5 from both sides: $2x = 8$, then divide by 2: $x = 4$'
    },
    category: 'Mathematics',
    categoryZh: '数学'
  },
  chemistry: {
    chinese: '水的化学式是什么？',
    pinyin: 'Shuǐ de huàxué shì shì shénme?',
    english: 'What is the chemical formula for water?',
    options: [
      { key: 'A', chinese: '$H_2O$', pinyin: '$H_2O$', english: '$H_2O$' },
      { key: 'B', chinese: '$CO_2$', pinyin: '$CO_2$', english: '$CO_2$' },
      { key: 'C', chinese: '$O_2$', pinyin: '$O_2$', english: '$O_2$' },
      { key: 'D', chinese: '$H_2SO_4$', pinyin: '$H_2SO_4$', english: '$H_2SO_4$' }
    ],
    correctAnswer: 'A',
    explanation: {
      chinese: '水分子由两个氢原子和一个氧原子组成，因此化学式为 $H_2O$。',
      pinyin: 'Shuǐ fènzǐ yóu liǎng gè qīng yuánzǐ hé yī gè yǎng yuánzǐ zǔchéng, yīncǐ huàxué shì wéi $H_2O$.',
      english: 'A water molecule consists of two hydrogen atoms and one oxygen atom, hence the formula $H_2O$.'
    },
    category: 'Chemistry',
    categoryZh: '化学'
  },
  physics: {
    chinese: '光速在真空中约为多少？',
    pinyin: 'Guāngsù zài zhēnkōng zhōng yuē wéi duōshǎo?',
    english: 'What is the approximate speed of light in a vacuum?',
    options: [
      { key: 'A', chinese: '$3 \\times 10^8$ m/s', pinyin: '$3 \\times 10^8$ m/s', english: '$3 \\times 10^8$ m/s' },
      { key: 'B', chinese: '$3 \\times 10^6$ m/s', pinyin: '$3 \\times 10^6$ m/s', english: '$3 \\times 10^6$ m/s' },
      { key: 'C', chinese: '$3 \\times 10^{10}$ m/s', pinyin: '$3 \\times 10^{10}$ m/s', english: '$3 \\times 10^{10}$ m/s' },
      { key: 'D', chinese: '$3 \\times 10^5$ m/s', pinyin: '$3 \\times 10^5$ m/s', english: '$3 \\times 10^5$ m/s' }
    ],
    correctAnswer: 'A',
    explanation: {
      chinese: '光在真空中的速度约为 $3 \\times 10^8$ 米每秒，这是物理学中的一个基本常数。',
      pinyin: 'Guāng zài zhēnkōng zhōng de sùdù yuē wéi $3 \\times 10^8$ mǐ měi miǎo, zhè shì wùlǐxué zhōng de yī gè jīběn chángshù.',
      english: 'The speed of light in a vacuum is approximately $3 \\times 10^8$ meters per second, a fundamental constant in physics.'
    },
    category: 'Physics',
    categoryZh: '物理'
  }
};

const FAQS = [
  {
    question: 'What is CSCA?',
    questionZh: '什么是CSCA？',
    answer: 'CSCA (China Scholarship Council Admission Test) is a standardized test required for international students applying to Chinese universities. It tests proficiency in Mathematics, Physics, and Chemistry.',
    answerZh: 'CSCA（中国留学基金委入学考试）是国际学生申请中国大学所需的标准化考试。它测试数学、物理和化学方面的能力。'
  },
  {
    question: 'How many free questions do I get?',
    questionZh: '我能获得多少免费题目？',
    answer: 'After registration, you receive 10 free practice questions to try our platform. These are carefully selected Easy-level questions to help you get started.',
    answerZh: '注册后，您将获得10个免费练习题来试用我们的平台。这些是精心挑选的简单级别题目，帮助您入门。'
  },
  {
    question: 'What makes CSCA Gateway different from other platforms?',
    questionZh: 'CSCA Gateway与其他平台有什么不同？',
    answer: 'We offer trilingual support (Chinese, Pinyin, English), real exam-pattern questions, gamified learning with XP and badges, detailed explanations, and flexible subscription packages.',
    answerZh: '我们提供三语支持（中文、拼音、英文）、真实考试模式题目、带经验值和徽章的游戏化学习、详细解释和灵活的订阅套餐。'
  },
  {
    question: 'Can I practice in English only or Chinese only?',
    questionZh: '我可以只用英语或只用中文练习吗？',
    answer: 'Yes! We offer separate packages for English-only (EN), Chinese with Pinyin (CN), or COMBO packages that give you access to both language modes.',
    answerZh: '可以！我们提供英文版（EN）、中文拼音版（CN）或组合套餐，让您可以访问两种语言模式。'
  },
  {
    question: 'How do I activate my subscription after payment?',
    questionZh: '付款后如何激活我的订阅？',
    answer: 'After making payment, contact our admin team via WhatsApp (+62 811 395 415) or Telegram (@cscagateway) with your payment proof. We will activate your account within 24 hours.',
    answerZh: '付款后，请通过WhatsApp（+62 811 395 415）或Telegram（@cscagateway）联系我们的管理团队并提供付款证明。我们将在24小时内激活您的账户。'
  },
  {
    question: 'What universities can I target with CSCA?',
    questionZh: '通过CSCA我可以申请哪些大学？',
    answer: 'Our platform helps you prepare for top Chinese universities including the C9 League (Tsinghua, Peking, Fudan, etc.) and prestigious C211 universities.',
    answerZh: '我们的平台帮助您准备进入中国顶尖大学，包括C9联盟（清华、北大、复旦等）和著名的211工程大学。'
  },
  {
    question: 'Are the questions updated for the latest curriculum?',
    questionZh: '题目是否根据最新课程更新？',
    answer: 'Yes! All questions are updated for the 2026 CSCA curriculum and match the latest exam patterns and difficulty levels.',
    answerZh: '是的！所有题目都根据2026年CSCA课程更新，符合最新的考试模式和难度级别。'
  },
  {
    question: 'Can I track my progress and performance?',
    questionZh: '我可以追踪我的进度和表现吗？',
    answer: 'Absolutely! Our platform provides detailed analytics, progress tracking, subject-wise performance breakdown, and gamification features like XP, streaks, and badges to keep you motivated.',
    answerZh: '当然可以！我们的平台提供详细的分析、进度追踪、按科目划分的成绩明细，以及经验值、连胜和徽章等游戏化功能来保持您的学习动力。'
  }
];

interface SubscriptionPackage {
  id: string;
  name: string;
  name_id: string;
  description: string | null;
  description_id: string | null;
  price_idr: number;
  price_usd: number;
  language_mode: 'CN' | 'EN' | 'COMBO';
  tier: 'starter' | 'serius' | 'fullprep' | 'lifetime';
  sessions_per_subject: number;
  duration_days: number | null;
  is_active: boolean;
  display_order: number;
}

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const [showAllUniversities, setShowAllUniversities] = useState(false);
  const [pricingTab, setPricingTab] = useState<'CN' | 'EN' | 'COMBO'>('CN');
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [currency, setCurrency] = useState<Currency>('USD');
  const [selectedSampleSubject, setSelectedSampleSubject] = useState<'mathematics' | 'chemistry' | 'physics'>('mathematics');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const { language, setLanguage } = useLanguage();

  const displayedUniversities = showAllUniversities
    ? [...C9_UNIVERSITIES, ...TOP_C211]
    : C9_UNIVERSITIES.slice(0, 6);

  useEffect(() => {
    fetchPackages();
    detectCurrency();
  }, []);

  useEffect(() => {
    console.log('Packages state updated:', packages);
  }, [packages]);

  useEffect(() => {
    console.log('Pricing tab changed to:', pricingTab);
  }, [pricingTab]);

  const detectCurrency = async () => {
    console.log('detectCurrency called');
    try {
      const res = await fetch('https://www.cloudflare.com/cdn-cgi/trace');
      const text = await res.text();
      const country = text.match(/loc=([A-Z]+)/)?.[1];
      console.log('Country detected:', country);
      setCurrency(country === 'ID' ? 'IDR' : 'USD');
    } catch (err) {
      console.log('Detection error:', err);
      setCurrency('USD');
    }
  };

  const fetchPackages = async () => {
    const { data, error } = await supabase
      .from('subscription_packages')
      .select('id, name, name_id, description, description_id, price_idr, price_usd, language_mode, tier, sessions_per_subject, duration_days, is_active, display_order')
      .eq('is_active', true)
      .order('display_order');

    console.log('Packages fetched:', data, 'Error:', error);

    if (data && !error) {
      setPackages(data as SubscriptionPackage[]);
      console.log('Language modes available:', data.map(p => p.language_mode));
    }
  };

  const filteredPackages = packages.filter(pkg => pkg.language_mode === pricingTab);
  console.log('Pricing tab:', pricingTab, 'Filtered packages:', filteredPackages.length, 'Total packages:', packages.length);

 const formatPrice = (pkg, currency) => {
  if (currency === 'IDR') {
    return `Rp ${Number(pkg.price_idr).toLocaleString('id-ID')}`
  }
  return `$${pkg.price_usd}`
};

  const getTierBadge = (tier: string, languageMode: string) => {
    if (languageMode === 'CN') {
      return language === 'en' ? 'Trilingual (ZH + Pinyin + EN)' : '三语题目（中文+拼音+英文）';
    } else if (languageMode === 'EN') {
      return 'English Only';
    } else if (languageMode === 'COMBO') {
      return language === 'en' ? 'Save 5% + Access CN & EN' : '节省5% + 访问中英文';
    }
    return '';
  };

  const handleBuyNow = (pkg: SubscriptionPackage) => {
    const packageName = language === 'en' ? pkg.name : pkg.name_id;
    const priceStr = formatPrice(pkg, currency);
    const whatsappMessage = language === 'en'
      ? `Hi! I'm interested in the ${packageName} package (${getTierBadge(pkg.tier, pkg.language_mode)}) for ${priceStr}`
      : `您好！我对${packageName}套餐（${getTierBadge(pkg.tier, pkg.language_mode)}）感兴趣，价格为${priceStr}`;
    const whatsappUrl = `https://wa.me/62811395415?text=${encodeURIComponent(whatsappMessage)}`;
    window.open(whatsappUrl, '_blank');
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #FFF8E7 0%, #F5E6CA 100%)' }}>
      {/* Language Switcher - Fixed Top Right */}
      <div className="fixed top-4 right-4 z-50">
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-full shadow-lg border-2 border-[#D4AF37] px-3 py-2">
          <Languages className="w-4 h-4 text-[#C62828]" />
          <button
            onClick={() => setLanguage('en')}
            className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${
              language === 'en'
                ? 'bg-[#C62828] text-white'
                : 'text-[#8D6E63] hover:bg-gray-100'
            }`}
          >
            ENGLISH
          </button>
          <button
            onClick={() => setLanguage('zh')}
            className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${
              language === 'zh'
                ? 'bg-[#C62828] text-white'
                : 'text-[#8D6E63] hover:bg-gray-100'
            }`}
          >
            中文
          </button>
        </div>
      </div>

      {/* Hero Section */}
      <div className="relative overflow-visible">
        {/* Background Image with cinematic gradient - focus on building structure */}
        <div className="absolute inset-0">
          <img
            src="/Gemini_Generated_Image_7gpx867gpx867gpx_(1).png"
            alt="University campus"
            className="w-full h-full object-cover object-[center_65%]"
          />
        </div>
        {/* Cinematic Red to Gold Gradient Overlay for text contrast */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#C62828]/40 to-[#D4AF37]/20" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 lg:pt-20 pb-24">
          <div className="flex flex-col items-center text-center">
            {/* Logo */}
            <img
              src="/LOGO_CSCA-F.png"
              alt="CSCA Gateway Logo"
className="w-80 h-80 object-contain drop-shadow-2xl mx-auto mb-6"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />

            {/* Badges */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center mb-4">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/90 backdrop-blur-sm rounded-full border-2 border-[#D4AF37] shadow-lg">
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                <span className="text-sm font-medium text-[#C62828]">
                  {language === 'en' ? "Your Path to China's Top Universities" : '通往中国顶尖大学之路'}
                </span>
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 backdrop-blur-sm rounded-full shadow-lg">
                <Star className="w-4 h-4 text-yellow-300" />
                <span className="text-sm font-semibold text-white">
                  {language === 'en' ? 'Updated for 2026 CSCA Curriculum' : '2026年CSCA课程最新版'}
                </span>
              </div>
            </div>

            {/* Main Heading */}
            <div className="space-y-4 mt-4">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight drop-shadow-lg">
                {language === 'en' ? 'Master the' : '掌握'}
                <span className="block bg-gradient-to-r from-[#FFF8E7] via-[#D4AF37] to-[#FFE4B5] bg-clip-text text-transparent">
                  {language === 'en' ? 'CSCA Exam' : 'CSCA考试'}
                </span>
              </h1>
              <p className="text-xl sm:text-2xl text-white max-w-3xl mx-auto leading-relaxed font-semibold drop-shadow-md">
                {language === 'en'
                  ? 'Smart practice system to help you enter top Chinese universities'
                  : '智能练习系统，助你轻松进入中国顶尖大学'}
              </p>
            </div>

            {/* Description */}
            <p className="text-lg text-white max-w-2xl mx-auto leading-relaxed drop-shadow-md mt-6">
              {language === 'en'
                ? "Join thousands of students preparing for China's most prestigious universities. Practice with real exam patterns, track your progress, and achieve your dream score."
                : '加入数千名学生，为中国最负盛名的大学做准备。使用真实考试模式练习，跟踪你的进度，实现你的梦想分数。'}
            </p>

            {/* Free Trial Badge */}
            <div className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full shadow-lg">
              <Star className="w-5 h-5" />
              <span className="font-bold text-lg">
                {language === 'en' ? 'Get 10 Free Questions After Registration' : '注册后获得10个免费问题'}
              </span>
              <Star className="w-5 h-5" />
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
              <button
                onClick={() => onNavigate?.('register')}
                className="group px-8 py-4 bg-[#C62828] text-white rounded-xl font-semibold shadow-lg shadow-[#C62828]/30 hover:shadow-xl hover:shadow-[#C62828]/50 hover:scale-105 hover:bg-[#A61F1F] transition-all duration-200 flex items-center gap-2"
              >
                {language === 'en' ? 'Start Free Practice' : '开始免费练习'}
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                onClick={() => onNavigate?.('login')}
                className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-semibold shadow-md hover:shadow-lg hover:scale-105 transition-all duration-200 border-2 border-[#D4AF37]"
              >
                {language === 'en' ? 'Sign In' : '登录'}
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {STATS.map((stat, index) => (
              <div key={index} className="text-center p-6 bg-gradient-to-br from-[#FFF8E7] to-[#F5E6CA] rounded-xl border-2 border-[#D4AF37]/30 shadow-md">
                <div className="text-4xl font-bold bg-gradient-to-r from-[#C62828] to-[#D4AF37] bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-sm text-[#212121] mt-2 font-semibold">
                  {language === 'en' ? stat.label : stat.labelZh}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Universities List Section */}
      <div className="py-20" style={{ backgroundColor: '#FFF8E7' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold text-[#C62828]">
              {language === 'en' ? 'Target Your Dream University' : '瞄准你的梦想大学'}
            </h2>
            <p className="text-xl text-[#8D6E63]">
              {language === 'en'
                ? "Prepare for China's Top 15 Universities"
                : '准备进入中国排名前15的顶尖大学'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedUniversities.map((uni, index) => (
              <div
                key={index}
                className="group p-6 bg-white rounded-2xl border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] hover:shadow-xl hover:shadow-[#D4AF37]/20 transition-all duration-300 cursor-pointer"
              >
                <div className="flex items-start gap-4">
                  <div className="text-4xl">{uni.logo}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-1 bg-[#C62828]/10 text-[#C62828] rounded-lg text-xs font-bold">
                        #{uni.rank}
                      </span>
                      {uni.rank <= 9 && (
                        <span className="px-2 py-1 bg-[#D4AF37]/20 text-[#8D6E63] rounded-lg text-xs font-bold">
                          C9
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-[#212121] group-hover:text-[#C62828] transition-colors">
                      {language === 'en' ? uni.name : uni.nameZh}
                    </h3>
                    {language === 'en' && (
                      <p className="text-sm text-[#8D6E63] mt-1">{uni.nameZh}</p>
                    )}
                  </div>
                  <Star className="w-5 h-5 text-[#D4AF37] fill-[#D4AF37]" />
                </div>
              </div>
            ))}
          </div>

          {!showAllUniversities && (
            <div className="text-center mt-8">
              <button
                onClick={() => setShowAllUniversities(true)}
                className="px-6 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-colors inline-flex items-center gap-2 shadow-lg shadow-[#C62828]/30"
              >
                {language === 'en' ? 'Show All Top 15 Universities' : '显示所有前15名大学'}
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Features Section */}
      <div className="py-20 bg-gradient-to-br from-[#F5E6CA] to-[#FFF8E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold text-[#C62828]">
              {language === 'en' ? 'Everything You Need to Succeed' : '成功所需的一切'}
            </h2>
            <p className="text-xl text-[#8D6E63]">
              {language === 'en'
                ? 'Scientific learning methods, efficient preparation tools'
                : '科学的学习方法，高效的备考工具'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={index}
                  className="group p-8 bg-white rounded-2xl border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] hover:shadow-2xl hover:shadow-[#D4AF37]/20 transition-all duration-300"
                >
                  <div className="flex items-start gap-6">
                    <div className="p-4 bg-gradient-to-br from-[#C62828]/10 to-[#D4AF37]/20 rounded-xl group-hover:scale-110 transition-transform">
                      <Icon className="w-8 h-8 text-[#C62828]" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-xl font-bold text-[#212121] mb-2">
                        {language === 'en' ? feature.title : feature.titleZh}
                      </h3>
                      <p className="text-[#8D6E63] leading-relaxed">
                        {language === 'en' ? feature.description : feature.descriptionZh}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sample Question Section */}
      <div className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-[#C62828] mb-4">
              {language === 'en' ? 'Try a Sample Question' : '尝试样题'}
            </h2>
            <p className="text-xl text-[#8D6E63]">
              {language === 'en'
                ? 'Experience our trilingual learning approach'
                : '体验我们的三语学习方法'}
            </p>
          </div>

          {/* Subject Tabs */}
          <div className="flex justify-center gap-3 mb-8">
            {['mathematics', 'chemistry', 'physics'].map((subject) => (
              <button
                key={subject}
                onClick={() => setSelectedSampleSubject(subject as typeof selectedSampleSubject)}
                className={`px-6 py-3 rounded-xl font-semibold transition-all ${
                  selectedSampleSubject === subject
                    ? 'bg-[#C62828] text-white shadow-lg'
                    : 'bg-gray-100 text-[#8D6E63] hover:bg-gray-200'
                }`}
              >
                {language === 'en'
                  ? SAMPLE_QUESTIONS[subject as keyof typeof SAMPLE_QUESTIONS].category
                  : SAMPLE_QUESTIONS[subject as keyof typeof SAMPLE_QUESTIONS].categoryZh}
              </button>
            ))}
          </div>

          <div className="bg-gradient-to-br from-[#FFF8E7] to-[#F5E6CA] rounded-2xl p-8 shadow-xl border-2 border-[#D4AF37]/30">
            {/* Question Text - Trilingual */}
            <div className="mb-8 space-y-4">
              <div className="p-4 bg-white rounded-xl">
                <div className="text-xs font-semibold text-[#C62828] mb-2">中文 (Chinese)</div>
                <div className="text-lg font-medium text-gray-900">
                  {SAMPLE_QUESTIONS[selectedSampleSubject].chinese}
                </div>
              </div>
              <div className="p-4 bg-white rounded-xl">
                <div className="text-xs font-semibold text-[#D4AF37] mb-2">拼音 (Pinyin)</div>
                <div className="text-lg italic text-gray-700">
                  {SAMPLE_QUESTIONS[selectedSampleSubject].pinyin}
                </div>
              </div>
              <div className="p-4 bg-white rounded-xl">
                <div className="text-xs font-semibold text-blue-600 mb-2">English</div>
                <div className="text-lg text-gray-900">
                  {SAMPLE_QUESTIONS[selectedSampleSubject].english}
                </div>
              </div>
            </div>

            {/* Options */}
            <div className="space-y-3 mb-6">
              {SAMPLE_QUESTIONS[selectedSampleSubject].options.map((option) => (
                <div
                  key={option.key}
                  className="p-4 bg-white rounded-xl border-2 border-gray-200 cursor-not-allowed opacity-75"
                >
                  <div className="grid grid-cols-1 gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-300 text-gray-700 flex items-center justify-center font-bold flex-shrink-0">
                        {option.key}
                      </div>
                      <div className="text-sm text-gray-900">{option.chinese}</div>
                    </div>
                    <div className="ml-11 text-sm italic text-gray-600">{option.pinyin}</div>
                    <div className="ml-11 text-sm text-gray-700">{option.english}</div>
                  </div>
                </div>
              ))}
            </div>

            {/* Blurred Explanation */}
            <div className="relative bg-white rounded-xl p-6 border-2 border-[#D4AF37]">
              <div className="absolute inset-0 bg-white/90 backdrop-blur-md flex items-center justify-center rounded-xl z-10">
                <div className="text-center px-6">
                  <div className="text-3xl mb-3">🔒</div>
                  <p className="text-gray-900 font-bold text-lg mb-2">
                    {language === 'en' ? 'Register to see the answer' : '注册查看答案'}
                  </p>
                  <button
                    onClick={() => onNavigate?.('register')}
                    className="mt-3 px-8 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-colors shadow-lg"
                  >
                    {language === 'en' ? 'Get 10 Free Questions →' : '获得10个免费问题 →'}
                  </button>
                </div>
              </div>
              <div className="blur-md select-none space-y-3">
                <div className="font-bold text-green-700">
                  {language === 'en' ? 'Correct Answer' : '正确答案'}: {SAMPLE_QUESTIONS[selectedSampleSubject].correctAnswer}
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#C62828] mb-1">中文解释:</div>
                  <p className="text-gray-700">{SAMPLE_QUESTIONS[selectedSampleSubject].explanation.chinese}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-[#D4AF37] mb-1">拼音解释:</div>
                  <p className="text-gray-700 italic">{SAMPLE_QUESTIONS[selectedSampleSubject].explanation.pinyin}</p>
                </div>
                <div>
                  <div className="text-xs font-semibold text-blue-600 mb-1">English Explanation:</div>
                  <p className="text-gray-700">{SAMPLE_QUESTIONS[selectedSampleSubject].explanation.english}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Gamification Preview */}
      <div className="py-20" style={{ backgroundColor: '#FFF8E7' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold text-[#C62828]">
              {language === 'en' ? 'Make Learning Addictive' : '让学习充满乐趣'}
            </h2>
            <p className="text-xl text-[#8D6E63]">
              {language === 'en'
                ? 'Fun and motivating learning experience'
                : '让学习变得有趣且充满动力'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-8 bg-white rounded-2xl border-2 border-[#D4AF37]">
              <div className="inline-flex p-4 bg-gradient-to-br from-[#C62828] to-[#D4AF37] rounded-2xl mb-4">
                <Flame className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-[#212121] mb-2">
                {language === 'en' ? 'Streaks' : '连胜'}
              </h3>
              <p className="text-[#8D6E63]">
                {language === 'en'
                  ? 'Build daily study habits and never break the chain'
                  : '养成每日学习习惯，保持连胜不间断'}
              </p>
            </div>

            <div className="text-center p-8 bg-white rounded-2xl border-2 border-[#D4AF37]">
              <div className="inline-flex p-4 bg-gradient-to-br from-[#C62828] to-[#D4AF37] rounded-2xl mb-4">
                <Sparkles className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-[#212121] mb-2">
                {language === 'en' ? 'XP Points' : '经验值'}
              </h3>
              <p className="text-[#8D6E63]">
                {language === 'en'
                  ? 'Level up as you master more questions and topics'
                  : '掌握更多题目和主题，提升等级'}
              </p>
            </div>

            <div className="text-center p-8 bg-white rounded-2xl border-2 border-[#D4AF37]">
              <div className="inline-flex p-4 bg-gradient-to-br from-[#C62828] to-[#D4AF37] rounded-2xl mb-4">
                <Award className="w-12 h-12 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-[#212121] mb-2">
                {language === 'en' ? 'Badges' : '徽章'}
              </h3>
              <p className="text-[#8D6E63]">
                {language === 'en'
                  ? 'Unlock achievements and show off your progress'
                  : '解锁成就，展示你的进步'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="py-20 bg-gradient-to-br from-[#F5E6CA] to-[#FFF8E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold text-[#C62828]">
              {language === 'en' ? 'Success Stories from Around the World' : '来自世界各地的成功故事'}
            </h2>
            <p className="text-xl text-[#8D6E63]">
              {language === 'en'
                ? 'Real students, real results, real universities'
                : '真实学生，真实成绩，真实大学'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
            {[
              {
                name: 'Rizky Aditya Putra',
                country: 'Indonesia',
                flag: '🇮🇩',
                score: 91,
                subject: 'Mathematics',
                subjectZh: '数学',
                quote: 'Questions are very similar to real CSCA exam. Accepted at Fudan University for Chemical Engineering!',
                quoteZh: '题目与真实CSCA考试非常相似。被复旦大学化学工程专业录取！'
              },
              {
                name: 'Keisha Ramadhani',
                country: 'Indonesia',
                flag: '🇮🇩',
                score: 87,
                subject: 'Chemistry',
                subjectZh: '化学',
                quote: 'Best platform for CSCA preparation! Bilingual explanations really helped me understand the questions.',
                quoteZh: 'CSCA备考的最佳平台！双语解释真的帮助我理解题目。'
              },
              {
                name: 'Nathan Wijaya',
                country: 'Indonesia',
                flag: '🇮🇩',
                score: 85,
                subject: 'Physics',
                subjectZh: '物理',
                quote: 'Thanks to CSCA Gateway I got into Tsinghua University. 3 weeks of practice, amazing results!',
                quoteZh: '多亏了CSCA Gateway，我进入了清华大学。三周的练习，成绩惊人！'
              },
              {
                name: 'Nguyen Van An',
                country: 'Vietnam',
                flag: '🇻🇳',
                score: 89,
                subject: 'Mathematics',
                subjectZh: '数学',
                quote: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!',
                quoteZh: 'CSCA Gateway帮助我在同批次中取得前5%的成绩。双语解释非常完美！'
              },
              {
                name: 'Muhammad Bilal',
                country: 'Pakistan',
                flag: '🇵🇰',
                score: 83,
                subject: 'Physics',
                subjectZh: '物理',
                quote: 'Best platform for CSCA prep. Practiced 3 weeks and passed on first attempt at Peking University.',
                quoteZh: 'CSCA备考的最佳平台。练习三周，第一次尝试就通过了北京大学的考试。'
              },
              {
                name: 'Somchai Wipawan',
                country: 'Thailand',
                flag: '🇹🇭',
                score: 86,
                subject: 'Chemistry',
                subjectZh: '化学',
                quote: 'The topic distribution matches exactly what came out in the real CSCA exam. Highly recommend!',
                quoteZh: '主题分布与真实CSCA考试完全匹配。强烈推荐！'
              },
              {
                name: 'Chukwuemeka Obi',
                country: 'Nigeria',
                flag: '🇳🇬',
                score: 78,
                subject: 'Physics',
                subjectZh: '物理',
                quote: 'Affordable and effective. Much better than expensive tutoring centers. Got into BUCT!',
                quoteZh: '价格实惠且有效。比昂贵的辅导中心好得多。被北京化工大学录取了！'
              }
            ].map((testimonial, index) => (
              <div
                key={index}
                className="bg-white rounded-2xl p-6 border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] hover:shadow-xl hover:shadow-[#D4AF37]/20 transition-all duration-300 flex flex-col"
              >
                <div className="flex flex-col items-center mb-4">
                  <img
                    src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${testimonial.name}`}
                    alt={testimonial.name}
                    className="w-20 h-20 rounded-full mb-3 border-4 border-[#D4AF37]/30"
                  />
                  <h3 className="font-bold text-[#212121] text-center">{testimonial.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-[#8D6E63] mt-1">
                    <span>{testimonial.flag}</span>
                    <span>{testimonial.country}</span>
                  </div>
                </div>

                <div className="flex justify-center gap-1 mb-3">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]" />
                  ))}
                </div>

                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
                    {language === 'en' ? 'Score' : '分数'}: {testimonial.score}/100
                  </span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">
                    {language === 'en' ? testimonial.subject : testimonial.subjectZh}
                  </span>
                </div>

                <p className="text-[#8D6E63] italic text-sm leading-relaxed text-center flex-grow">
                  "{language === 'en' ? testimonial.quote : testimonial.quoteZh}"
                </p>
              </div>
            ))}
          </div>

          <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-2xl border-2 border-[#D4AF37]/30 max-w-4xl mx-auto">
            <div className="flex items-center justify-center gap-3 text-[#8D6E63]">
              <span className="text-2xl">🌍</span>
              <p className="text-lg font-medium">
                {language === 'en'
                  ? 'Trusted by students from 10+ countries including Indonesia, Vietnam, Pakistan, Thailand, Nigeria and more.'
                  : '受到来自印度尼西亚、越南、巴基斯坦、泰国、尼日利亚等10多个国家学生的信赖。'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="py-20" style={{ backgroundColor: '#FFFFFF' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold text-[#C62828]">
              {language === 'en' ? 'Choose Your Learning Path' : '选择你的学习路径'}
            </h2>
            <p className="text-xl text-[#8D6E63]">
              {language === 'en'
                ? 'Flexible packages designed for your success'
                : '为你的成功量身定制的灵活套餐'}
            </p>
          </div>

          {/* Pricing Tabs */}
          <div className="flex flex-col items-center gap-4 mb-12">
            <div className="inline-flex bg-gray-100 rounded-full p-1 gap-1">
              <button
                onClick={() => setPricingTab('CN')}
                className={`px-6 py-3 rounded-full font-semibold transition-all ${
                  pricingTab === 'CN'
                    ? 'bg-[#C62828] text-white shadow-lg'
                    : 'text-[#8D6E63] hover:bg-gray-200'
                }`}
              >
                Mandarin
              </button>
              <button
                onClick={() => setPricingTab('EN')}
                className={`px-6 py-3 rounded-full font-semibold transition-all ${
                  pricingTab === 'EN'
                    ? 'bg-[#C62828] text-white shadow-lg'
                    : 'text-[#8D6E63] hover:bg-gray-200'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setPricingTab('COMBO')}
                className={`px-6 py-3 rounded-full font-semibold transition-all ${
                  pricingTab === 'COMBO'
                    ? 'bg-[#C62828] text-white shadow-lg'
                    : 'text-[#8D6E63] hover:bg-gray-200'
                }`}
              >
                COMBO
              </button>
            </div>

            {/* Currency Toggle */}
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-600">💰 Showing prices in:</span>
              <div className="inline-flex bg-white rounded-full border-2 border-gray-300 p-0.5">
                <button
                  onClick={() => setCurrency('IDR')}
                  className={`px-4 py-1.5 rounded-full font-semibold transition-all ${
                    currency === 'IDR'
                      ? 'bg-[#C62828] text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  IDR {getCurrencyFlag('IDR')}
                </button>
                <button
                  onClick={() => setCurrency('USD')}
                  className={`px-4 py-1.5 rounded-full font-semibold transition-all ${
                    currency === 'USD'
                      ? 'bg-[#C62828] text-white'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  USD {getCurrencyFlag('USD')}
                </button>
              </div>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredPackages.map((pkg) => (
              <div
                key={pkg.id}
                className={`relative p-6 bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 ${
                  pkg.tier === 'serius'
                    ? 'border-4 border-[#D4AF37] transform scale-105'
                    : pkg.tier === 'lifetime'
                    ? 'border-2 border-[#C62828]'
                    : 'border-2 border-gray-200'
                }`}
              >
                {/* Highlight Badge */}
                {pkg.tier === 'serius' && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className="px-4 py-1 bg-[#D4AF37] text-white rounded-full text-sm font-bold shadow-lg">
                      {language === 'en' ? 'Most Popular' : '最受欢迎'}
                    </div>
                  </div>
                )}
                {pkg.tier === 'lifetime' && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className="px-4 py-1 bg-[#C62828] text-white rounded-full text-sm font-bold shadow-lg">
                      {language === 'en' ? 'Best Value' : '最超值'}
                    </div>
                  </div>
                )}

                {/* Language Badge */}
                <div className="mb-4">
                  <div className="inline-block px-3 py-1 bg-gradient-to-r from-[#C62828]/10 to-[#D4AF37]/10 text-[#C62828] rounded-lg text-xs font-semibold">
                    {getTierBadge(pkg.tier, pkg.language_mode)}
                  </div>
                </div>

                {/* Package Name */}
                <h3 className="text-2xl font-bold text-[#212121] mb-2">
                  {language === 'en' ? pkg.name : pkg.name_id}
                </h3>

                {/* Price */}
                <div className="mb-4">
                  <div className="text-3xl font-bold text-[#C62828]">
                    {formatPrice(pkg, currency)}
                  </div>
                  {pkg.original_price && (
                    <div className="text-sm text-gray-500 line-through">
                      {formatCurrencyPrice(pkg.original_price, pkg.original_price / 15700, currency)}
                    </div>
                  )}
                </div>

                {/* Features */}
                <div className="space-y-3 mb-6">
                  <div className="flex items-center gap-2 text-[#8D6E63]">
                    <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <span className="text-sm">
                      {pkg.sessions_per_subject === 999
                        ? 'Unlimited sessions'
                        : `${pkg.sessions_per_subject} sessions per subject`}
                    </span>
                  </div>
                  {pkg.duration_days && (
                    <div className="flex items-center gap-2 text-[#8D6E63]">
                      <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-sm">{pkg.duration_days} days access</span>
                    </div>
                  )}
                  {!pkg.duration_days && (
                    <div className="flex items-center gap-2 text-[#8D6E63]">
                      <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                      <span className="text-sm">Lifetime access</span>
                    </div>
                  )}
                </div>

                {/* CTA Button */}
                <button
                  onClick={() => handleBuyNow(pkg)}
                  className={`w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${
                    pkg.tier === 'serius'
                      ? 'bg-[#D4AF37] text-white hover:bg-[#B8941F] shadow-lg'
                      : pkg.tier === 'lifetime'
                      ? 'bg-[#C62828] text-white hover:bg-[#A61F1F] shadow-lg'
                      : 'bg-[#8D6E63] text-white hover:bg-[#6D4E43]'
                  }`}
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>{language === 'en' ? 'Buy Now' : '立即购买'}</span>
                </button>
              </div>
            ))}
          </div>

          {filteredPackages.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <p>{language === 'en' ? 'No packages available for this language mode' : '此语言模式暂无可用套餐'}</p>
            </div>
          )}
        </div>
      </div>

      {/* FAQ Section */}
      <div className="py-20" style={{ backgroundColor: '#FFF8E7' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-[#C62828] mb-4">
              {language === 'en' ? 'Frequently Asked Questions' : '常见问题'}
            </h2>
            <p className="text-xl text-[#8D6E63]">
              {language === 'en'
                ? 'Everything you need to know about CSCA Gateway'
                : '关于CSCA Gateway您需要了解的一切'}
            </p>
          </div>

          <div className="space-y-4">
            {FAQS.map((faq, index) => (
              <div
                key={index}
                className="bg-white rounded-xl border-2 border-[#D4AF37]/30 overflow-hidden hover:border-[#D4AF37] transition-all"
              >
                <button
                  onClick={() => setOpenFaqIndex(openFaqIndex === index ? null : index)}
                  className="w-full px-6 py-5 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
                >
                  <span className="font-semibold text-[#212121] text-lg pr-4">
                    {language === 'en' ? faq.question : faq.questionZh}
                  </span>
                  <ChevronDown
                    className={`w-6 h-6 text-[#C62828] flex-shrink-0 transition-transform ${
                      openFaqIndex === index ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openFaqIndex === index && (
                  <div className="px-6 pb-5 pt-2">
                    <p className="text-[#8D6E63] leading-relaxed">
                      {language === 'en' ? faq.answer : faq.answerZh}
                    </p>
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
          <h2 className="text-4xl font-bold text-white mb-4">
            {language === 'en' ? 'Join Our Growing Community' : '加入我们不断壮大的社区'}
          </h2>
          <p className="text-xl text-[#F5E6CA] mb-8 max-w-2xl mx-auto">
            {language === 'en'
              ? 'Thousands of students are already preparing for their dream universities. Start your journey today and see the difference.'
              : '数千名学生已经在为他们的梦想大学做准备。今天开始你的旅程，看看不同之处。'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => onNavigate?.('register')}
              className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-semibold shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-200"
            >
              {language === 'en' ? 'Get Started Free' : '免费开始'}
            </button>
            <button
              onClick={() => onNavigate?.('login')}
              className="px-8 py-4 bg-[#8D6E63] text-white rounded-xl font-semibold border-2 border-[#D4AF37] hover:bg-[#6D4E43] transition-all duration-200"
            >
              {language === 'en' ? 'Already have an account?' : '已有账户？'}
            </button>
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
              <a href="#" className="hover:text-white transition-colors">
                {language === 'en' ? 'Privacy Policy' : '隐私政策'}
              </a>
              <a href="#" className="hover:text-white transition-colors">
                {language === 'en' ? 'Terms of Service' : '服务条款'}
              </a>
              <a href="#" className="hover:text-white transition-colors">
                {language === 'en' ? 'Refund Policy' : '退款政策'}
              </a>
              <a href="#" className="hover:text-white transition-colors">
                {language === 'en' ? 'Contact Us' : '联系我们'}
              </a>
            </div>

            <div className="text-gray-500 text-sm">
              © 2026 CSCA Gateway. {language === 'en' ? 'All rights reserved.' : '版权所有。'}
            </div>

            <div className="flex items-center gap-3 text-gray-400 text-sm">
              <span>WhatsApp: +62 811 395 415</span>
              <span>•</span>
              <span>Telegram: @cscagateway</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
