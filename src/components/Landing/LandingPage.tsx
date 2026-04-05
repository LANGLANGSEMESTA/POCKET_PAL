import { useState, useEffect } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages, Check, MessageCircle } from 'lucide-react';
import { PromoDisplay } from '../Promo/PromoDisplay';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { getUserCurrency, formatPrice as formatCurrencyPrice, getCurrencyFlag, type Currency } from '../../lib/currency';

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

interface SubscriptionPackage {
  id: string;
  name: string;
  name_id: string;
  description: string | null;
  description_id: string | null;
  price: number;
  price_usd: number;
  original_price: number | null;
  language_mode: 'CN' | 'EN' | 'COMBO';
  tier: 'starter' | 'serius' | 'full_prep' | 'lifetime';
  sessions_per_subject: number;
  duration_days: number | null;
  is_active: boolean;
  display_order: number;
  is_popular: boolean;
}

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const [showAllUniversities, setShowAllUniversities] = useState(false);
  const [pricingTab, setPricingTab] = useState<'CN' | 'EN' | 'COMBO'>('CN');
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [currency, setCurrency] = useState<Currency>('USD');
  const { language, setLanguage } = useLanguage();

  const displayedUniversities = showAllUniversities
    ? [...C9_UNIVERSITIES, ...TOP_C211]
    : C9_UNIVERSITIES.slice(0, 6);

  useEffect(() => {
    fetchPackages();
    detectCurrency();
  }, []);

  const detectCurrency = async () => {
    const detectedCurrency = await getUserCurrency();
    setCurrency(detectedCurrency);
  };

  const fetchPackages = async () => {
    const { data, error } = await supabase
      .from('subscription_packages')
      .select('*')
      .eq('is_active', true)
      .order('display_order');

    if (data && !error) {
      setPackages(data as SubscriptionPackage[]);
    }
  };

  const filteredPackages = packages.filter(pkg => pkg.language_mode === pricingTab);

  const formatPrice = (pkg: SubscriptionPackage) => {
    return formatCurrencyPrice(pkg.price, pkg.price_usd, currency);
  };

  const getTierBadge = (tier: string, languageMode: string) => {
    if (languageMode === 'CN') {
      return 'Soal Trilingual (ZH + Pinyin + EN)';
    } else if (languageMode === 'EN') {
      return 'English Only';
    } else if (languageMode === 'COMBO') {
      return 'Hemat 5% + Akses CN & EN';
    }
    return '';
  };

  const handleBuyNow = (pkg: SubscriptionPackage) => {
    const packageName = language === 'en' ? pkg.name : pkg.name_id;
    const priceStr = formatPrice(pkg);
    const whatsappMessage = `Hi! Saya tertarik dengan paket ${packageName} (${getTierBadge(pkg.tier, pkg.language_mode)}) seharga ${priceStr}`;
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

            {/* Trust Indicators */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-12 max-w-4xl mx-auto">
              {STATS.map((stat, index) => (
                <div key={index} className="text-center p-4 bg-white/80 backdrop-blur-sm rounded-xl border-2 border-[#D4AF37]/30 shadow-md">
                  <div className="text-3xl font-bold bg-gradient-to-r from-[#C62828] to-[#D4AF37] bg-clip-text text-transparent">
                    {stat.value}
                  </div>
                  <div className="text-sm text-[#212121] mt-1 font-semibold">
                    {language === 'en' ? stat.label : stat.labelZh}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Sample Question Preview */}
      <div className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {language === 'en' ? 'Try a Sample Question' : '尝试样题'}
            </h2>
            <p className="text-gray-600">
              {language === 'en'
                ? 'See the type of questions you\'ll practice with'
                : '查看您将练习的题目类型'}
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-8 shadow-lg border-2 border-blue-200">
            <div className="mb-6">
              <div className="text-sm text-blue-600 font-medium mb-2">Sample Question - Algebra</div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">
                If 2x + 5 = 13, what is the value of x?
              </h3>
            </div>

            <div className="space-y-3 mb-6">
              {[
                { key: 'A', text: 'x = 3' },
                { key: 'B', text: 'x = 4' },
                { key: 'C', text: 'x = 5' },
                { key: 'D', text: 'x = 6' }
              ].map((option) => (
                <div
                  key={option.key}
                  className="p-4 bg-white rounded-lg border-2 border-gray-200 cursor-not-allowed opacity-75"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center font-bold">
                      {option.key}
                    </div>
                    <span className="text-gray-900">{option.text}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative bg-white rounded-lg p-6 border-2 border-blue-300">
              <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex items-center justify-center rounded-lg z-10">
                <div className="text-center px-6">
                  <div className="text-2xl mb-2">🔒</div>
                  <p className="text-gray-900 font-bold mb-1">
                    {language === 'en' ? 'Login to check your answer' : '登录查看答案'}
                  </p>
                  <button
                    onClick={() => onNavigate?.('register')}
                    className="mt-3 px-6 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                  >
                    {language === 'en' ? 'Get 10 Free Questions →' : '获得10个免费问题 →'}
                  </button>
                </div>
              </div>
              <div className="blur-sm select-none">
                <p className="text-gray-700">
                  <strong>Answer: B (x = 4)</strong><br/>
                  Explanation: Subtract 5 from both sides: 2x = 8, then divide by 2: x = 4
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Promo Section */}
      <PromoDisplay />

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
                      Terpopuler
                    </div>
                  </div>
                )}
                {pkg.tier === 'lifetime' && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                    <div className="px-4 py-1 bg-[#C62828] text-white rounded-full text-sm font-bold shadow-lg">
                      Best Value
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
                    {formatPrice(pkg)}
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
                  <span>Beli Sekarang</span>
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
                quote: 'Soalnya sangat mirip ujian CSCA asli. Diterima di Fudan University jurusan Chemical Engineering!',
                quoteEn: 'Questions are very similar to real CSCA exam. Accepted at Fudan University for Chemical Engineering!'
              },
              {
                name: 'Keisha Ramadhani',
                country: 'Indonesia',
                flag: '🇮🇩',
                score: 87,
                subject: 'Chemistry',
                subjectZh: '化学',
                quote: 'Platform terbaik untuk persiapan CSCA! Penjelasan bilingual sangat membantu saya memahami soal.',
                quoteEn: 'Best platform for CSCA preparation! Bilingual explanations really helped me understand the questions.'
              },
              {
                name: 'Nathan Wijaya',
                country: 'Indonesia',
                flag: '🇮🇩',
                score: 85,
                subject: 'Physics',
                subjectZh: '物理',
                quote: 'Berkat CSCA Gateway saya lolos ke Tsinghua University. Latihan 3 minggu, hasilnya luar biasa!',
                quoteEn: 'Thanks to CSCA Gateway I got into Tsinghua University. 3 weeks of practice, amazing results!'
              },
              {
                name: 'Nguyen Van An',
                country: 'Vietnam',
                flag: '🇻🇳',
                score: 89,
                subject: 'Mathematics',
                subjectZh: '数学',
                quote: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!',
                quoteEn: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!'
              },
              {
                name: 'Muhammad Bilal',
                country: 'Pakistan',
                flag: '🇵🇰',
                score: 83,
                subject: 'Physics',
                subjectZh: '物理',
                quote: 'Best platform for CSCA prep. Practiced 3 weeks and passed on first attempt at Peking University.',
                quoteEn: 'Best platform for CSCA prep. Practiced 3 weeks and passed on first attempt at Peking University.'
              },
              {
                name: 'Somchai Wipawan',
                country: 'Thailand',
                flag: '🇹🇭',
                score: 86,
                subject: 'Chemistry',
                subjectZh: '化学',
                quote: 'The topic distribution matches exactly what came out in the real CSCA exam. Highly recommend!',
                quoteEn: 'The topic distribution matches exactly what came out in the real CSCA exam. Highly recommend!'
              },
              {
                name: 'Chukwuemeka Obi',
                country: 'Nigeria',
                flag: '🇳🇬',
                score: 78,
                subject: 'Physics',
                subjectZh: '物理',
                quote: 'Affordable and effective. Much better than expensive tutoring centers. Got into BUCT!',
                quoteEn: 'Affordable and effective. Much better than expensive tutoring centers. Got into BUCT!'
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
                  "{language === 'en' ? testimonial.quoteEn : testimonial.quote}"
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
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <BookOpen className="w-6 h-6 text-blue-400" />
              <span className="text-white font-semibold text-lg">CSCA Prep Platform</span>
            </div>
            <div className="text-gray-400 text-sm">
              © 2024 CSCA Prep. Helping students reach their potential.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
