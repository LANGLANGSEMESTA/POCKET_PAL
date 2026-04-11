// v3
import { useState, useEffect } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages, Check, MessageCircle, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { MockExamSection } from '../MockExam/MockExamSection';
import { supabase } from '../../lib/supabase';
import { formatPrice as formatCurrencyPrice, getCurrencyFlag, type Currency } from '../../lib/currency';

interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;
}

const C9_UNIVERSITIES = [
  { name: 'Tsinghua University', nameZh: 'æ¸…åŽå¤§å­¦', rank: 1, logo: 'ðŸ›ï¸' },
  { name: 'Peking University', nameZh: 'åŒ—äº¬å¤§å­¦', rank: 2, logo: 'ðŸ›ï¸' },
  { name: 'Fudan University', nameZh: 'å¤æ—¦å¤§å­¦', rank: 3, logo: 'ðŸ›ï¸' },
  { name: 'Shanghai Jiao Tong University', nameZh: 'ä¸Šæµ·äº¤é€šå¤§å­¦', rank: 4, logo: 'ðŸ›ï¸' },
  { name: 'Zhejiang University', nameZh: 'æµ™æ±Ÿå¤§å­¦', rank: 5, logo: 'ðŸ›ï¸' },
  { name: 'Nanjing University', nameZh: 'å—äº¬å¤§å­¦', rank: 6, logo: 'ðŸ›ï¸' },
  { name: 'University of Science and Technology of China', nameZh: 'ä¸­å›½ç§‘å­¦æŠ€æœ¯å¤§å­¦', rank: 7, logo: 'ðŸ›ï¸' },
  { name: 'Harbin Institute of Technology', nameZh: 'å“ˆå°”æ»¨å·¥ä¸šå¤§å­¦', rank: 8, logo: 'ðŸ›ï¸' },
  { name: "Xi'an Jiaotong University", nameZh: 'è¥¿å®‰äº¤é€šå¤§å­¦', rank: 9, logo: 'ðŸ›ï¸' },
];

const TOP_C211 = [
  { name: 'Beihang University', nameZh: 'åŒ—äº¬èˆªç©ºèˆªå¤©å¤§å­¦', rank: 10, logo: 'âœˆï¸' },
  { name: 'Beijing Normal University', nameZh: 'åŒ—äº¬å¸ˆèŒƒå¤§å­¦', rank: 11, logo: 'ðŸ“š' },
  { name: 'Renmin University of China', nameZh: 'ä¸­å›½äººæ°‘å¤§å­¦', rank: 12, logo: 'ðŸ›ï¸' },
  { name: 'Nankai University', nameZh: 'å—å¼€å¤§å­¦', rank: 13, logo: 'ðŸ›ï¸' },
  { name: 'Tianjin University', nameZh: 'å¤©æ´¥å¤§å­¦', rank: 14, logo: 'ðŸ›ï¸' },
  { name: 'Wuhan University', nameZh: 'æ­¦æ±‰å¤§å­¦', rank: 15, logo: 'ðŸ›ï¸' },
];

const FEATURES = [
  { icon: Target, title: 'Precision Practice', titleZh: 'ç²¾å‡†ç»ƒä¹ ', description: 'CSCA-aligned questions designed to match real exam patterns and difficulty', descriptionZh: 'ä¸ŽCSCAè€ƒè¯•æ¨¡å¼å’Œéš¾åº¦å®Œå…¨ä¸€è‡´çš„é¢˜ç›®' },
  { icon: Zap, title: 'Instant Feedback', titleZh: 'å³æ—¶åé¦ˆ', description: 'Get detailed explanations for every question in both Chinese and English', descriptionZh: 'æ¯é“é¢˜éƒ½æœ‰è¯¦ç»†çš„ä¸­è‹±æ–‡è§£é‡Š' },
  { icon: TrendingUp, title: 'Track Progress', titleZh: 'è¿›åº¦è¿½è¸ª', description: 'Visual analytics showing your improvement over time across all topics', descriptionZh: 'å¯è§†åŒ–åˆ†æžæ˜¾ç¤ºä½ åœ¨æ‰€æœ‰ä¸»é¢˜ä¸Šçš„è¿›æ­¥' },
  { icon: Trophy, title: 'Gamified Learning', titleZh: 'æ¸¸æˆåŒ–å­¦ä¹ ', description: 'Earn XP, badges, and maintain streaks to stay motivated and engaged', descriptionZh: 'èµšå–ç»éªŒå€¼ã€å¾½ç« ï¼Œä¿æŒå­¦ä¹ è¿žèƒœä»¥ä¿æŒåŠ¨åŠ›' },
];

const STATS = [
  { value: '1000+', label: 'Practice Questions', labelZh: 'ç»ƒä¹ é¢˜ç›®' },
  { value: '24/7', label: 'Access Anywhere', labelZh: 'éšæ—¶è®¿é—®' },
  { value: '15', label: 'Top Universities', labelZh: 'é¡¶å°–å¤§å­¦' },
];

const SAMPLE_QUESTIONS = {
  mathematics: {
    chinese: 'è‹¥ f(x) = 2xÂ³ - 3xÂ² + 1ï¼Œæ±‚ f\'(x) = 0 çš„ x å€¼ã€‚',
    pinyin: 'RuÃ² f(x) = 2xÂ³ - 3xÂ² + 1, qiÃº f\'(x) = 0 de x zhÃ­.',
    english: 'If f(x) = 2xÂ³ - 3xÂ² + 1, find the values of x where f\'(x) = 0.',
    options: [
      { key: 'A', chinese: 'x = 0 åªæœ‰', pinyin: 'x = 0 zhÇyÇ’u', english: 'x = 0 only' },
      { key: 'B', chinese: 'x = 1 åªæœ‰', pinyin: 'x = 1 zhÇyÇ’u', english: 'x = 1 only' },
      { key: 'C', chinese: 'x = 0 æˆ– x = 1', pinyin: 'x = 0 huÃ² x = 1', english: 'x = 0 or x = 1' },
      { key: 'D', chinese: 'æ— å®žæ•°è§£', pinyin: 'wÃº shÃ­shÃ¹ jiÄ›', english: 'No real solutions' },
    ],
    correctAnswer: 'C',
    explanation: {
      chinese: 'f\'(x) = 6xÂ² - 6x = 6x(x-1) = 0ã€‚å› æ­¤ x = 0 æˆ– x = 1ï¼Œè¿™ä¸¤ä¸ªéƒ½æ˜¯å‡½æ•°çš„æžå€¼ç‚¹ã€‚',
      pinyin: 'f\'(x) = 6xÂ² - 6x = 6x(x-1) = 0. yÄ«ncÇ x = 0 huÃ² x = 1.',
      english: 'f\'(x) = 6xÂ² - 6x = 6x(x-1) = 0. Therefore x = 0 or x = 1. Both are critical points.'
    },
    category: 'Mathematics', categoryZh: 'æ•°å­¦'
  },
  chemistry: {
    chinese: 'ååº” Nâ‚‚(g) + 3Hâ‚‚(g) â‡Œ 2NHâ‚ƒ(g)ï¼ŒÎ”H = -92 kJ/molã€‚ä¸‹åˆ—å“ªä¸ªæ¡ä»¶ä½¿å¹³è¡¡å‘å³ç§»åŠ¨ï¼Ÿ',
    pinyin: 'fÇŽnyÃ¬ng Nâ‚‚(g) + 3Hâ‚‚(g) â‡Œ 2NHâ‚ƒ(g), Î”H = -92 kJ/mol. nÇŽge tiÃ¡ojiÃ n shÇ pÃ­nghÃ©ng xiÃ ng yÃ²u yÃ­dÃ²ng?',
    english: 'For Nâ‚‚(g) + 3Hâ‚‚(g) â‡Œ 2NHâ‚ƒ(g), Î”H = -92 kJ/mol. Which condition shifts equilibrium to the RIGHT?',
    options: [
      { key: 'A', chinese: 'å‡é«˜æ¸©åº¦', pinyin: 'shÄ“nggÄo wÄ“ndÃ¹', english: 'Increase temperature' },
      { key: 'B', chinese: 'å¢žå¤§åŽ‹å¼º', pinyin: 'zÄ“ngdÃ  yÄqiÃ¡ng', english: 'Increase pressure' },
      { key: 'C', chinese: 'åŠ å…¥å‚¬åŒ–å‰‚', pinyin: 'jiÄrÃ¹ cuÄ«huÃ jÃ¬', english: 'Add a catalyst' },
      { key: 'D', chinese: 'å‡å°‘ Nâ‚‚', pinyin: 'jiÇŽnshÇŽo Nâ‚‚', english: 'Remove Nâ‚‚' },
    ],
    correctAnswer: 'B',
    explanation: {
      chinese: 'å·¦è¾¹æœ‰4molæ°”ä½“ï¼Œå³è¾¹æœ‰2molã€‚å¢žå¤§åŽ‹å¼ºä½¿å¹³è¡¡å‘æ°”ä½“molæ•°å°‘çš„æ–¹å‘ç§»åŠ¨â†’å‘å³ç§»åŠ¨ã€‚',
      pinyin: 'zuÇ’biÄn yÇ’u 4mol qÃ¬tÇ, yÃ²ubiÄn yÇ’u 2mol. zÄ“ngdÃ  yÄqiÃ¡ng shÇ pÃ­nghÃ©ng xiÃ ng yÃ²u yÃ­dÃ²ng.',
      english: 'Left side has 4 mol gas, right has 2 mol. Increasing pressure shifts equilibrium toward fewer moles â†’ shifts RIGHT.'
    },
    category: 'Chemistry', categoryZh: 'åŒ–å­¦'
  },
  physics: {
    chinese: 'è´¨é‡ä¸º 2 kg çš„ç‰©ä½“åœ¨åŠå¾„ 0.5 m çš„åœ†å½¢è½¨é“ä¸Šä»¥ 4 m/s çš„é€Ÿåº¦è¿åŠ¨ï¼Œå‘å¿ƒåŠ›ä¸ºå¤šå°‘ï¼Ÿ',
    pinyin: 'zhÃ¬liÃ ng wÃ©i 2 kg de wÃ¹tÇ zÃ i bÃ njÃ¬ng 0.5 m de yuÃ¡nxÃ­ng guÇdÃ o shÃ ng yÇ 4 m/s de sÃ¹dÃ¹ yÃ¹ndÃ²ng, xiÃ ngxÄ«nlÃ¬ wÃ©i duÅshÇŽo?',
    english: 'A 2 kg object moves in a circle of radius 0.5 m at 4 m/s. What is the centripetal force?',
    options: [
      { key: 'A', chinese: '16 N', pinyin: '16 N', english: '16 N' },
      { key: 'B', chinese: '32 N', pinyin: '32 N', english: '32 N' },
      { key: 'C', chinese: '64 N', pinyin: '64 N', english: '64 N' },
      { key: 'D', chinese: '128 N', pinyin: '128 N', english: '128 N' },
    ],
    correctAnswer: 'C',
    explanation: {
      chinese: 'F = mvÂ²/r = 2 Ã— (4)Â² / 0.5 = 2 Ã— 16 / 0.5 = 64 N',
      pinyin: 'F = mvÂ²/r = 2 Ã— (4)Â² / 0.5 = 64 N',
      english: 'F = mvÂ²/r = 2 Ã— (4)Â² / 0.5 = 2 Ã— 16 / 0.5 = 64 N'
    },
    category: 'Physics', categoryZh: 'ç‰©ç†'
  }
};

const FAQS = [
  { question: 'What is CSCA?', questionZh: 'ä»€ä¹ˆæ˜¯CSCAï¼Ÿ', answer: 'CSCA (China Scholastic Competency Assessment) is a standardized test required for international students applying to Chinese universities. It tests proficiency in Mathematics, Physics, and Chemistry.', answerZh: 'CSCAï¼ˆä¸­å›½å­¦ä¸šèƒ½åŠ›è¯„ä¼°ï¼‰æ˜¯å›½é™…å­¦ç”Ÿç”³è¯·ä¸­å›½å¤§å­¦æ‰€éœ€çš„æ ‡å‡†åŒ–è€ƒè¯•ã€‚å®ƒæµ‹è¯•æ•°å­¦ã€ç‰©ç†å’ŒåŒ–å­¦æ–¹é¢çš„èƒ½åŠ›ã€‚' },
  { question: 'How many free questions do I get?', questionZh: 'æˆ‘èƒ½èŽ·å¾—å¤šå°‘å…è´¹é¢˜ç›®ï¼Ÿ', answer: 'After registration, you receive 10 free practice questions (lifetime). No credit card required.', answerZh: 'æ³¨å†ŒåŽï¼Œæ‚¨å°†èŽ·å¾—10é“å…è´¹ç»ƒä¹ é¢˜ï¼ˆç»ˆèº«æœ‰æ•ˆï¼‰ã€‚æ— éœ€ä¿¡ç”¨å¡ã€‚' },
  { question: 'What makes CSCA Gateway different?', questionZh: 'CSCA Gatewayæœ‰ä»€ä¹ˆä¸åŒï¼Ÿ', answer: 'We offer trilingual support (Chinese, Pinyin, English), real exam-pattern questions with anti-repeat system, and flexible CN/EN/COMBO packages.', answerZh: 'æˆ‘ä»¬æä¾›ä¸‰è¯­æ”¯æŒï¼ˆä¸­æ–‡ã€æ‹¼éŸ³ã€è‹±æ–‡ï¼‰ã€çœŸå®žè€ƒè¯•æ¨¡å¼é¢˜ç›®å’Œçµæ´»çš„CN/EN/COMBOå¥—é¤ã€‚' },
  { question: 'Can I practice in English only?', questionZh: 'æˆ‘å¯ä»¥åªç”¨è‹±è¯­ç»ƒä¹ å—ï¼Ÿ', answer: 'Yes! Our English package shows questions in English only. The Mandarin package shows all 3 languages simultaneously. COMBO gives you both.', answerZh: 'å¯ä»¥ï¼è‹±æ–‡å¥—é¤ä»…æ˜¾ç¤ºè‹±æ–‡é¢˜ç›®ã€‚æ™®é€šè¯å¥—é¤åŒæ—¶æ˜¾ç¤º3ç§è¯­è¨€ã€‚COMBOå¥—é¤ä¸¤è€…éƒ½æœ‰ã€‚' },
  { question: 'How do I activate my subscription?', questionZh: 'å¦‚ä½•æ¿€æ´»è®¢é˜…ï¼Ÿ', answer: 'After successful payment, your subscription is activated automatically. No need to contact admin. If your access is not activated within 5 minutes, contact us via WhatsApp (+62 811 8555 415) or Telegram (@cscagateway).', answerZh: 'ä»˜æ¬¾æˆåŠŸåŽï¼Œæ‚¨çš„è®¢é˜…å°†è‡ªåŠ¨æ¿€æ´»ã€‚æ— éœ€è”ç³»ç®¡ç†å‘˜ã€‚å¦‚æžœ5åˆ†é’Ÿå†…æœªæ¿€æ´»ï¼Œè¯·é€šè¿‡WhatsAppï¼ˆ+62 811 8555 415ï¼‰æˆ–Telegramï¼ˆ@cscagatewayï¼‰è”ç³»æˆ‘ä»¬ã€‚' },
  { question: 'What payment methods are accepted?', questionZh: 'æŽ¥å—å“ªäº›ä»˜æ¬¾æ–¹å¼ï¼Ÿ', answer: 'We accept GoPay, Virtual Account (BCA, Mandiri, BNI, and more), Credit/Debit Card (Visa, Mastercard), ShopeePay, and QRIS. All payments are processed securely through a verified payment gateway.', answerZh: 'æˆ‘ä»¬æŽ¥å—GoPayã€è™šæ‹Ÿè´¦æˆ·ï¼ˆBCAã€Mandiriã€BNIç­‰ï¼‰ã€ä¿¡ç”¨å¡/å€Ÿè®°å¡ï¼ˆVisaã€Mastercardï¼‰ã€ShopeePayå’ŒQRISã€‚æ‰€æœ‰ä»˜æ¬¾å‡é€šè¿‡ç»è¿‡éªŒè¯çš„æ”¯ä»˜ç½‘å…³å®‰å…¨å¤„ç†ã€‚' },
  { question: 'Will I get the same questions again?', questionZh: 'æˆ‘ä¼šé‡å¤çœ‹åˆ°ç›¸åŒçš„é¢˜ç›®å—ï¼Ÿ', answer: 'No. Our system tracks every question you have seen and ensures fresh questions every session.', answerZh: 'ä¸ä¼šã€‚æˆ‘ä»¬çš„ç³»ç»Ÿä¼šè¿½è¸ªæ‚¨å·²åšè¿‡çš„æ¯é“é¢˜ï¼Œç¡®ä¿æ¯æ¬¡è€ƒè¯•éƒ½æœ‰æ–°é¢˜ç›®ã€‚' },
  { question: 'Does the Lifetime package ever expire?', questionZh: 'ç»ˆèº«å¥—é¤ä¼šè¿‡æœŸå—ï¼Ÿ', answer: 'No. Lifetime means unlimited sessions with no expiry date, as long as the platform exists.', answerZh: 'ä¸ä¼šã€‚ç»ˆèº«å¥—é¤æ„å‘³ç€æ— é™æ¬¡è€ƒè¯•ï¼Œåªè¦å¹³å°å­˜åœ¨å°±æ°¸ä¸è¿‡æœŸã€‚' },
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

export default function LandingPage({ onNavigate }: LandingPageProps) {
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
    if (languageMode === 'CN') return language === 'en' ? 'Trilingual (ZH + Pinyin + EN)' : 'ä¸‰è¯­é¢˜ç›®ï¼ˆä¸­æ–‡+æ‹¼éŸ³+è‹±æ–‡ï¼‰';
    if (languageMode === 'EN') return 'English Only';
    if (languageMode === 'COMBO') return language === 'en' ? 'Save 5% + Access CN & EN' : 'èŠ‚çœ5% + è®¿é—®ä¸­è‹±æ–‡';
    return '';
  };

  const handleBuyNow = (pkg: SubscriptionPackage) => {
    const packageName = pkg.name;
    const priceStr = formatPrice(pkg, currency);
    const msg = `Hi! I want to buy the ${packageName} package (${getTierBadge(pkg.language_mode)}) for ${priceStr}. Please activate my account.`;
    window.open(`https://wa.me/62811395415?text=${encodeURIComponent(msg)}`, '_blank');
  };

  return (
    <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, #FFF8E7 0%, #F5E6CA 100%)' }}>

      {/* Language Switcher */}
      <div className="fixed top-4 right-4 z-50">
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-full shadow-lg border-2 border-[#D4AF37] px-3 py-2">
          <Languages className="w-4 h-4 text-[#C62828]" />
          <button onClick={() => setLanguage('en')} className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${language === 'en' ? 'bg-[#C62828] text-white' : 'text-[#8D6E63] hover:bg-gray-100'}`}>ENGLISH</button>
          <button onClick={() => setLanguage('zh')} className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${language === 'zh' ? 'bg-[#C62828] text-white' : 'text-[#8D6E63] hover:bg-gray-100'}`}>ä¸­æ–‡</button>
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
                <span className="text-sm font-medium text-[#C62828]">{language === 'en' ? "Your Path to China's Top Universities" : 'é€šå¾€ä¸­å›½é¡¶å°–å¤§å­¦ä¹‹è·¯'}</span>
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 rounded-full shadow-lg">
                <Star className="w-4 h-4 text-yellow-300" />
                <span className="text-sm font-semibold text-white">{language === 'en' ? 'Updated for 2026 CSCA Curriculum' : '2026å¹´CSCAè¯¾ç¨‹æœ€æ–°ç‰ˆ'}</span>
              </div>
            </div>
            <div className="space-y-4 mt-4">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight drop-shadow-lg">
                {language === 'en' ? 'Master the' : 'å¤‡æˆ˜CSCAï¼Œ'}
                <span className="block bg-gradient-to-r from-[#FFF8E7] via-[#D4AF37] to-[#FFE4B5] bg-clip-text text-transparent">{language === 'en' ? 'CSCA Exam' : 'ç›´é€šåæ ¡'}</span>
              </h1>
              <p className="text-xl sm:text-2xl text-white max-w-3xl mx-auto leading-relaxed font-semibold drop-shadow-md">{language === 'en' ? 'Smart practice system to help you enter top Chinese universities' : 'ä¸“ä¸šå¤‡è€ƒç³»ç»Ÿï¼ŒåŠ©ä½ å†²åˆºæ¸…åŽã€åŒ—å¤§ç­‰é¡¶å°–åæ ¡'}</p>
            </div>
            <p className="text-lg text-white max-w-2xl mx-auto leading-relaxed drop-shadow-md mt-6">{language === 'en' ? "Join thousands of students preparing for China's most prestigious universities." : 'å·²æœ‰æ•°åƒåå›½é™…å­¦ç”Ÿé€šè¿‡CSCA GatewayæˆåŠŸå¤‡è€ƒã€‚çœŸé¢˜æ¨¡æ‹ŸÂ·å³æ—¶åé¦ˆÂ·ä¸‰è¯­è§£æžï¼Œè®©ä½ çš„å¤‡è€ƒä¹‹è·¯æ›´é«˜æ•ˆã€‚'}</p>
            <div className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full shadow-lg">
              <Star className="w-5 h-5" />
              <span className="font-bold text-lg">{language === 'en' ? 'Get 10 Free Questions After Registration' : 'æ³¨å†Œå³é€10é¢˜ï¼Œå…è´¹ä½“éªŒçœŸé¢˜ç»ƒä¹ '}</span>
              <Star className="w-5 h-5" />
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
              <button onClick={() => onNavigate?.('register')} className="group px-8 py-4 bg-[#C62828] text-white rounded-xl font-semibold shadow-lg hover:scale-105 hover:bg-[#A61F1F] transition-all duration-200 flex items-center gap-2">
                {language === 'en' ? 'Start Free Practice' : 'å¼€å§‹å…è´¹ç»ƒä¹ '}<ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-semibold shadow-md hover:scale-105 transition-all duration-200 border-2 border-[#D4AF37]">
                {language === 'en' ? 'Sign In' : 'ç™»å½•'}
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
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Target Your Dream University' : 'çž„å‡†ä½ çš„æ¢¦æƒ³å¤§å­¦'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? "Prepare for China's Top 15 Universities" : 'å‡†å¤‡è¿›å…¥ä¸­å›½æŽ’åå‰15çš„é¡¶å°–å¤§å­¦'}</p>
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
                {language === 'en' ? 'Show All Top 15 Universities' : 'æ˜¾ç¤ºæ‰€æœ‰å‰15åå¤§å­¦'}<ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Features */}
      <div className="py-20 bg-gradient-to-br from-[#F5E6CA] to-[#FFF8E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Everything You Need to Succeed' : 'æˆåŠŸæ‰€éœ€çš„ä¸€åˆ‡'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Scientific learning methods, efficient preparation tools' : 'ç§‘å­¦çš„å­¦ä¹ æ–¹æ³•ï¼Œé«˜æ•ˆçš„å¤‡è€ƒå·¥å…·'}</p>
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
            <h2 className="text-4xl font-bold text-[#C62828] mb-4">{language === 'en' ? 'Try a Sample Question' : 'å°è¯•æ ·é¢˜'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Experience our trilingual learning approach' : 'ä½“éªŒæˆ‘ä»¬çš„ä¸‰è¯­å­¦ä¹ æ–¹æ³•'}</p>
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
                <div className="text-xs font-semibold text-[#C62828] mb-2">ä¸­æ–‡ (Chinese)</div>
                <div className="text-lg font-medium text-gray-900">{SAMPLE_QUESTIONS[selectedSampleSubject].chinese}</div>
              </div>
              <div className="p-4 bg-white rounded-xl">
                <div className="text-xs font-semibold text-[#D4AF37] mb-2">æ‹¼éŸ³ (Pinyin)</div>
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
                  <div className="text-3xl mb-3">ðŸ”’</div>
                  <p className="text-gray-900 font-bold text-lg mb-2">{language === 'en' ? 'Register to see the answer' : 'æ³¨å†ŒæŸ¥çœ‹ç­”æ¡ˆ'}</p>
                  <button onClick={() => onNavigate?.('register')} className="mt-3 px-8 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-colors shadow-lg">
                    {language === 'en' ? 'Get 10 Free Questions â†’' : 'èŽ·å¾—10é“å…è´¹é¢˜ç›® â†’'}
                  </button>
                </div>
              </div>
              <div className="blur-md select-none space-y-3">
                <div className="font-bold text-green-700">{language === 'en' ? 'Correct Answer' : 'æ­£ç¡®ç­”æ¡ˆ'}: {SAMPLE_QUESTIONS[selectedSampleSubject].correctAnswer}</div>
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
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Make Learning Addictive' : 'è®©å­¦ä¹ å……æ»¡ä¹è¶£'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Fun and motivating learning experience' : 'è®©å­¦ä¹ å˜å¾—æœ‰è¶£ä¸”å……æ»¡åŠ¨åŠ›'}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Flame, title: 'Streaks', titleZh: 'è¿žèƒœ', desc: 'Build daily study habits and never break the chain', descZh: 'å…»æˆæ¯æ—¥å­¦ä¹ ä¹ æƒ¯ï¼Œä¿æŒè¿žèƒœä¸é—´æ–­' },
              { icon: Sparkles, title: 'XP Points', titleZh: 'ç»éªŒå€¼', desc: 'Level up as you master more questions and topics', descZh: 'æŽŒæ¡æ›´å¤šé¢˜ç›®å’Œä¸»é¢˜ï¼Œæå‡ç­‰çº§' },
              { icon: Award, title: 'Badges', titleZh: 'å¾½ç« ', desc: 'Unlock achievements and show off your progress', descZh: 'è§£é”æˆå°±ï¼Œå±•ç¤ºä½ çš„è¿›æ­¥' },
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

      {/* Testimonials */}

      {/* Live Mock Exam */}
      <MockExamSection
        onNavigateRegister={() => onNavigate?.('register')}
        compact={false}
      />

      <div className="py-20 bg-gradient-to-br from-[#F5E6CA] to-[#FFF8E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Success Stories from Around the World' : 'æ¥è‡ªä¸–ç•Œå„åœ°çš„æˆåŠŸæ•…äº‹'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Real students, real results, real universities' : 'çœŸå®žå­¦ç”Ÿï¼ŒçœŸå®žæˆç»©ï¼ŒçœŸå®žå¤§å­¦'}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
            {[
              { name: 'Rizky Aditya Putra', country: 'Indonesia', flag: 'ðŸ‡®ðŸ‡©', score: 91, subject: 'Mathematics', subjectZh: 'æ•°å­¦', quote: 'Questions are very similar to real CSCA exam. Accepted at Fudan University for Chemical Engineering!', quoteZh: 'é¢˜ç›®ä¸ŽçœŸå®žCSCAè€ƒè¯•éžå¸¸ç›¸ä¼¼ã€‚è¢«å¤æ—¦å¤§å­¦åŒ–å­¦å·¥ç¨‹ä¸“ä¸šå½•å–ï¼' },
              { name: 'Keisha Ramadhani', country: 'Indonesia', flag: 'ðŸ‡®ðŸ‡©', score: 87, subject: 'Chemistry', subjectZh: 'åŒ–å­¦', quote: 'Best platform for CSCA preparation! Bilingual explanations really helped me understand the questions.', quoteZh: 'CSCAå¤‡è€ƒçš„æœ€ä½³å¹³å°ï¼åŒè¯­è§£é‡ŠçœŸçš„å¸®åŠ©æˆ‘ç†è§£é¢˜ç›®ã€‚' },
              { name: 'Nathan Wijaya', country: 'Indonesia', flag: 'ðŸ‡®ðŸ‡©', score: 85, subject: 'Physics', subjectZh: 'ç‰©ç†', quote: 'Thanks to CSCA Gateway I got into Tsinghua University. 3 weeks of practice, amazing results!', quoteZh: 'å¤šäºäº†CSCA Gatewayï¼Œæˆ‘è¿›å…¥äº†æ¸…åŽå¤§å­¦ã€‚ä¸‰å‘¨çš„ç»ƒä¹ ï¼Œæˆç»©æƒŠäººï¼' },
              { name: 'Nguyen Van An', country: 'Vietnam', flag: 'ðŸ‡»ðŸ‡³', score: 89, subject: 'Mathematics', subjectZh: 'æ•°å­¦', quote: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!', quoteZh: 'CSCA Gatewayå¸®åŠ©æˆ‘åœ¨åŒæ‰¹æ¬¡ä¸­å–å¾—å‰5%çš„æˆç»©ã€‚' },
              { name: 'Muhammad Bilal', country: 'Pakistan', flag: 'ðŸ‡µðŸ‡°', score: 83, subject: 'Physics', subjectZh: 'ç‰©ç†', quote: 'Best platform for CSCA prep. Practiced 3 weeks and passed on first attempt at Peking University.', quoteZh: 'CSCAå¤‡è€ƒçš„æœ€ä½³å¹³å°ã€‚ç»ƒä¹ ä¸‰å‘¨ï¼Œç¬¬ä¸€æ¬¡å°è¯•å°±é€šè¿‡äº†åŒ—äº¬å¤§å­¦çš„è€ƒè¯•ã€‚' },
              { name: 'Somchai Wipawan', country: 'Thailand', flag: 'ðŸ‡¹ðŸ‡­', score: 86, subject: 'Chemistry', subjectZh: 'åŒ–å­¦', quote: 'The topic distribution matches exactly what came out in the real CSCA exam. Highly recommend!', quoteZh: 'ä¸»é¢˜åˆ†å¸ƒä¸ŽçœŸå®žCSCAè€ƒè¯•å®Œå…¨åŒ¹é…ã€‚å¼ºçƒˆæŽ¨èï¼' },
              { name: 'Chukwuemeka Obi', country: 'Nigeria', flag: 'ðŸ‡³ðŸ‡¬', score: 78, subject: 'Physics', subjectZh: 'ç‰©ç†', quote: 'Affordable and effective. Much better than expensive tutoring centers. Got into BUCT!', quoteZh: 'ä»·æ ¼å®žæƒ ä¸”æœ‰æ•ˆã€‚æ¯”æ˜‚è´µçš„è¾…å¯¼ä¸­å¿ƒå¥½å¾—å¤šã€‚è¢«åŒ—äº¬åŒ–å·¥å¤§å­¦å½•å–äº†ï¼' },
            ].map((t, index) => (
              <div key={index} className="bg-white rounded-2xl p-6 border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] hover:shadow-xl transition-all duration-300 flex flex-col">
                <div className="flex flex-col items-center mb-4">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${t.name}`} alt={t.name} className="w-20 h-20 rounded-full mb-3 border-4 border-[#D4AF37]/30" />
                  <h3 className="font-bold text-[#212121] text-center">{t.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-[#8D6E63] mt-1"><span>{t.flag}</span><span>{t.country}</span></div>
                </div>
                <div className="flex justify-center gap-1 mb-3">{[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]" />)}</div>
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">{language === 'en' ? 'Score' : 'åˆ†æ•°'}: {t.score}/100</span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">{language === 'en' ? t.subject : t.subjectZh}</span>
                </div>
                <p className="text-[#8D6E63] italic text-sm leading-relaxed text-center flex-grow">"{language === 'en' ? t.quote : t.quoteZh}"</p>
              </div>
            ))}
          </div>
          <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-2xl border-2 border-[#D4AF37]/30 max-w-4xl mx-auto">
            <p className="text-lg font-medium text-[#8D6E63]">ðŸŒ {language === 'en' ? 'Trusted by students from 10+ countries including Indonesia, Vietnam, Pakistan, Thailand, Nigeria and more.' : 'å—åˆ°æ¥è‡ªå°åº¦å°¼è¥¿äºšã€è¶Šå—ã€å·´åŸºæ–¯å¦ã€æ³°å›½ã€å°¼æ—¥åˆ©äºšç­‰10å¤šä¸ªå›½å®¶å­¦ç”Ÿçš„ä¿¡èµ–ã€‚'}</p>
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Choose Your Learning Path' : 'é€‰æ‹©ä½ çš„å­¦ä¹ è·¯å¾„'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Flexible packages designed for your success' : 'ä¸ºä½ çš„æˆåŠŸé‡èº«å®šåˆ¶çš„çµæ´»å¥—é¤'}</p>
          </div>

          {/* Step Indicator */}
          <div className="flex items-center justify-center gap-2 mb-10">
            {[1, 2, 3].map(step => (
              <div key={step} className="flex items-center gap-2">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${pricingStep >= step ? 'bg-[#C62828] text-white' : 'bg-gray-200 text-gray-500'}`}>{step}</div>
                {step < 3 && <div className={`w-14 h-1 ${pricingStep > step ? 'bg-[#C62828]' : 'bg-gray-200'}`} />}
              </div>
            ))}
          </div>
          <div className="flex justify-center gap-6 mb-10 text-sm text-gray-500">
            <span className={pricingStep === 1 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '1. Language' : '1. è¯­è¨€'}</span>
            <span className={pricingStep === 2 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '2. Subject' : '2. ç§‘ç›®'}</span>
            <span className={pricingStep === 3 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '3. Package' : '3. å¥—é¤'}</span>
          </div>

          {/* Step 1: Choose Language */}
          {pricingStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              {[
                { mode: 'CN' as const, label: 'Mandarin', labelZh: 'æ™®é€šè¯', desc: 'Trilingual: ä¸­æ–‡ + Pinyin + EN', icon: 'ðŸ‡¨ðŸ‡³' },
                { mode: 'EN' as const, label: 'English', labelZh: 'è‹±æ–‡', desc: 'English questions only', icon: 'ðŸŒ' },
                { mode: 'COMBO' as const, label: 'COMBO', labelZh: 'ç»„åˆ', desc: 'Both CN + EN Â· Save 5%', icon: 'â­' },
              ].map(opt => (
                <button key={opt.mode}
                  onClick={() => { setPricingTab(opt.mode); setPricingStep(2); }}
                  className="p-8 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-xl transition-all text-center group">
                  <div className="text-5xl mb-4">{opt.icon}</div>
                  <div className="font-bold text-xl text-[#212121] mb-2">{language === 'en' ? opt.label : opt.labelZh}</div>
                  <div className="text-sm text-[#8D6E63]">{opt.desc}</div>
                </button>
              ))}
            </div>
          )}

          {/* Step 2: Choose Subject */}
          {pricingStep === 2 && (
            <div>
              <div className="flex justify-center mb-6">
                <button onClick={() => setPricingStep(1)} className="text-[#C62828] flex items-center gap-1 hover:underline">
                â† {language === 'en' ? 'Back to Language' : 'è¿”å›žé€‰æ‹©è¯­è¨€'}
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
                {[
                  { key: 'Mathematics', label: 'Mathematics', labelZh: 'æ•°å­¦', icon: 'ðŸ“' },
                  { key: 'Chemistry', label: 'Chemistry', labelZh: 'åŒ–å­¦', icon: 'âš—ï¸' },
                  { key: 'Physics', label: 'Physics', labelZh: 'ç‰©ç†', icon: 'âš¡' },
                  { key: 'All', label: 'All Subjects', labelZh: 'å…¨ç§‘ç›®', icon: 'ðŸ“š' },
                ].map(sub => (
                  <button key={sub.key}
                    onClick={() => { setSelectedSubject(sub.key); setPricingStep(3); }}
                    className="p-6 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-lg transition-all text-center">
                    <div className="text-4xl mb-3">{sub.icon}</div>
                    <div className="font-bold text-[#212121]">{language === 'en' ? sub.label : sub.labelZh}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Show Packages */}
          {pricingStep === 3 && (
            <div>
              <div className="flex justify-center mb-6">
                <button onClick={() => setPricingStep(2)} className="text-[#C62828] flex items-center gap-1 hover:underline">
                  â† {language === 'en' ? 'Back to Subject' : 'è¿”å›žé€‰æ‹©ç§‘ç›®'}
                </button>
              </div>
              <div className="flex gap-2 justify-center mb-4">
                <span className="px-3 py-1 bg-[#C62828]/10 text-[#C62828] rounded-full text-sm font-semibold">
                  {pricingTab === 'CN' ? 'ðŸ‡¨ðŸ‡³ Mandarin' : 'ðŸŒ English'}
                </span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                  {selectedSubject === 'Combo' ? 'ðŸ“š Combo Subject' : 'ðŸ“– Single Subject'}
                </span>
              </div>
              {/* Currency Toggle */}
              <div className="flex items-center justify-center gap-2 mb-8 text-sm">
                <span className="text-gray-600">ðŸ’° {language === 'en' ? 'Prices in:' : 'ä»·æ ¼ï¼š'}</span>
                <div className="inline-flex bg-white rounded-full border-2 border-gray-300 p-0.5">
                  <button onClick={() => setCurrency('IDR')} className={`px-4 py-1.5 rounded-full font-semibold transition-all ${currency === 'IDR' ? 'bg-[#C62828] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                    IDR {getCurrencyFlag('IDR')}
                  </button>
                  <button onClick={() => setCurrency('USD')} className={`px-4 py-1.5 rounded-full font-semibold transition-all ${currency === 'USD' ? 'bg-[#C62828] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                    USD {getCurrencyFlag('USD')}
                  </button>
                </div>
              </div>
              {/* Pricing Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {filteredPackages.map((pkg) => (
                  <div key={pkg.id} className={`relative p-6 bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 ${pkg.tier === 'serius' ? 'border-4 border-[#D4AF37] transform scale-105' : pkg.tier === 'lifetime' ? 'border-2 border-[#C62828]' : 'border-2 border-gray-200'}`}>
                    {pkg.tier === 'serius' && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                        <div className="px-4 py-1 bg-[#D4AF37] text-white rounded-full text-sm font-bold shadow-lg">{language === 'en' ? 'Most Popular' : 'æœ€å—æ¬¢è¿Ž'}</div>
                      </div>
                    )}
                    {pkg.tier === 'lifetime' && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                        <div className="px-4 py-1 bg-[#C62828] text-white rounded-full text-sm font-bold shadow-lg">{language === 'en' ? 'Best Value' : 'æœ€è¶…å€¼'}</div>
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
                        <span className="text-sm">{pkg.sessions_per_subject >= 9999 ? (language === 'en' ? 'Unlimited sessions' : 'æ— é™æ¬¡è€ƒè¯•') : `${pkg.sessions_per_subject} ${language === 'en' ? 'sessions/subject' : 'æ¬¡/ç§‘ç›®'}`}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[#8D6E63]">
                        <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                        <span className="text-sm">{pkg.duration_days ? `${pkg.duration_days} ${language === 'en' ? 'days access' : 'å¤©è®¿é—®'}` : (language === 'en' ? 'Lifetime access' : 'ç»ˆèº«è®¿é—®')}</span>
                      </div>
                    </div>
                    <button onClick={() => handleBuyNow(pkg)}
                      className={`w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${pkg.tier === 'serius' ? 'bg-[#D4AF37] text-white hover:bg-[#B8941F] shadow-lg' : pkg.tier === 'lifetime' ? 'bg-[#C62828] text-white hover:bg-[#A61F1F] shadow-lg' : 'bg-[#8D6E63] text-white hover:bg-[#6D4E43]'}`}>
                      <MessageCircle className="w-5 h-5" />
                      <span>{language === 'en' ? 'Buy Now' : 'ç«‹å³è´­ä¹°'}</span>
                    </button>
                  </div>
                ))}
              </div>
              {filteredPackages.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <p>{language === 'en' ? 'No packages available' : 'æš‚æ— å¯ç”¨å¥—é¤'}</p>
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
            <h2 className="text-4xl font-bold text-[#C62828] mb-4">{language === 'en' ? 'Frequently Asked Questions' : 'å¸¸è§é—®é¢˜'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Everything you need to know about CSCA Gateway' : 'å…³äºŽCSCA Gatewayæ‚¨éœ€è¦äº†è§£çš„ä¸€åˆ‡'}</p>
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
          <h2 className="text-4xl font-bold text-white mb-4">{language === 'en' ? 'Join Our Growing Community' : 'åŠ å…¥æˆ‘ä»¬ä¸æ–­å£®å¤§çš„ç¤¾åŒº'}</h2>
          <p className="text-xl text-[#F5E6CA] mb-8 max-w-2xl mx-auto">{language === 'en' ? "Thousands of students are already preparing for their dream universities. Start your journey today." : 'æ•°åƒåå­¦ç”Ÿå·²ç»åœ¨ä¸ºä»–ä»¬çš„æ¢¦æƒ³å¤§å­¦åšå‡†å¤‡ã€‚ä»Šå¤©å¼€å§‹ä½ çš„æ—…ç¨‹ã€‚'}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-semibold shadow-lg hover:scale-105 transition-all duration-200">{language === 'en' ? 'Get Started Free' : 'å…è´¹å¼€å§‹'}</button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-[#8D6E63] text-white rounded-xl font-semibold border-2 border-[#D4AF37] hover:bg-[#6D4E43] transition-all duration-200">{language === 'en' ? 'Already have an account?' : 'å·²æœ‰è´¦æˆ·ï¼Ÿ'}</button>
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
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Privacy Policy' : 'éšç§æ”¿ç­–'}</a>
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Terms of Service' : 'æœåŠ¡æ¡æ¬¾'}</a>
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Contact Us' : 'è”ç³»æˆ‘ä»¬'}</a>
            </div>
            <div className="text-gray-500 text-sm">Â© 2026 CSCA Gateway. {language === 'en' ? 'All rights reserved.' : 'ç‰ˆæƒæ‰€æœ‰ã€‚'}</div>
            <div className="flex items-center gap-3 text-gray-400 text-sm">
              <span>WhatsApp: +62 811 8555 415</span>
              <span>â€¢</span>
              <span>Telegram: @cscagateway</span>
            </div>æŽŒæ¡
          </div>
        </div>
      </div>

    </div>

  );
}


