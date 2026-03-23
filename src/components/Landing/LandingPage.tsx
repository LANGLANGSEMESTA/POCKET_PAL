import { useState } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages } from 'lucide-react';
import { PromoDisplay } from '../Promo/PromoDisplay';
import { useLanguage } from '../../contexts/LanguageContext';

interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register') => void;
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
  { value: '95%', label: 'Student Success Rate', labelZh: '学生成功率' },
  { value: '24/7', label: 'Access Anywhere', labelZh: '随时访问' },
  { value: '15', label: 'Top Universities', labelZh: '顶尖大学' },
];

export default function LandingPage({ onNavigate }: LandingPageProps) {
  const [showAllUniversities, setShowAllUniversities] = useState(false);
  const { language, setLanguage } = useLanguage();

  const displayedUniversities = showAllUniversities
    ? [...C9_UNIVERSITIES, ...TOP_C211]
    : C9_UNIVERSITIES.slice(0, 6);

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #FFF8E7 0%, #F5E6CA 100%)' }}>
      {/* Language Switcher - Fixed Top Right */}
      <div className="fixed top-4 right-4 z-[60]">
        <div className="flex items-center gap-1 bg-white/95 backdrop-blur-sm rounded-full shadow-lg border-2 border-[#D4AF37] p-1">
          <button
            onClick={() => setLanguage('en')}
            className={`px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold transition-all ${
              language === 'en'
                ? 'bg-[#C62828] text-white'
                : 'text-[#8D6E63] hover:bg-gray-100'
            }`}
          >
            EN
          </button>
          <button
            onClick={() => setLanguage('zh')}
            className={`px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold transition-all ${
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
      <div className="relative overflow-hidden min-h-[600px] flex items-center">
        {/* Background Image */}
        <div className="absolute inset-0 opacity-30">
          <img
            src="/image.png"
            alt="University campus"
            className="w-full h-full object-cover"
          />
        </div>
        {/* Red to Gold Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#C62828]/40 via-[#D4AF37]/30 to-[#F5E6CA]/50" />
        
        {/* Floating Brand Logo - Perbaikan Posisi */}
        <div className="absolute z-50 top-4 left-1/2 -translate-x-1/2 lg:left-[5%] lg:translate-x-0">
          <img
            src="/LOGO_CSCA-F.png"
            alt="CSCA Gateway Logo"
            className="w-[110px] lg:w-[170px] object-contain drop-shadow-2xl overflow-visible"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        </div>

        {/* Hero Content Container - Perbaikan Padding Atas */}
        <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-40 pb-24 lg:pt-32">
          <div className="text-center space-y-8">
            {/* Badges */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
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
            <div className="space-y-4">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-[#212121] tracking-tight">
                {language === 'en' ? 'Master the' : '掌握'}
                <span className="block bg-gradient-to-r from-[#C62828] via-[#D4AF37] to-[#8D6E63] bg-clip-text text-transparent">
                  {language === 'en' ? 'CSCA Exam' : 'CSCA考试'}
                </span>
              </h1>
              <p className="text-xl sm:text-2xl text-[#8D6E63] max-w-3xl mx-auto leading-relaxed font-semibold">
                {language === 'en'
                  ? 'Smart practice system to help you enter top Chinese universities'
                  : '智能练习系统，助你轻松进入中国顶尖大学'}
              </p>
            </div>

            {/* Description */}
            <p className="text-lg text-[#212121] max-w-2xl mx-auto leading-relaxed">
              {language === 'en'
                ? "Join thousands of students preparing for China's most prestigious universities. Practice with real exam patterns, track your progress, and achieve your dream score."
                : '加入数千名学生，为中国最负盛名的大学做准备。使用真实考试模式练习，跟踪你的进度，实现你的梦想分数。'}
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-12 max-w-4xl mx-auto">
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
            <h2 className