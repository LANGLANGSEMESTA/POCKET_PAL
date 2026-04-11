// v3
import { useState, useEffect } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages, Check, MessageCircle, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { formatPrice as formatCurrencyPrice, getCurrencyFlag, type Currency } from '../../lib/currency';

interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;
}

const C9_UNIVERSITIES = [
  { name: 'Tsinghua University', nameZh: 'µ╕àσìÄσñºσ¡ª', rank: 1, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Peking University', nameZh: 'σîùΣ║¼σñºσ¡ª', rank: 2, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Fudan University', nameZh: 'σñìµùªσñºσ¡ª', rank: 3, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Shanghai Jiao Tong University', nameZh: 'Σ╕èµ╡╖Σ║ñΘÇÜσñºσ¡ª', rank: 4, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Zhejiang University', nameZh: 'µ╡Öµ▒ƒσñºσ¡ª', rank: 5, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Nanjing University', nameZh: 'σìùΣ║¼σñºσ¡ª', rank: 6, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'University of Science and Technology of China', nameZh: 'Σ╕¡σ¢╜τºæσ¡ªµèÇµ£»σñºσ¡ª', rank: 7, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Harbin Institute of Technology', nameZh: 'σôêσ░öµ╗¿σ╖ÑΣ╕Üσñºσ¡ª', rank: 8, logo: '≡ƒÅ¢∩╕Å' },
  { name: "Xi'an Jiaotong University", nameZh: 'ΦÑ┐σ«ëΣ║ñΘÇÜσñºσ¡ª', rank: 9, logo: '≡ƒÅ¢∩╕Å' },
];

const TOP_C211 = [
  { name: 'Beihang University', nameZh: 'σîùΣ║¼Φê¬τ⌐║Φê¬σñ⌐σñºσ¡ª', rank: 10, logo: 'Γ£ê∩╕Å' },
  { name: 'Beijing Normal University', nameZh: 'σîùΣ║¼σ╕êΦîâσñºσ¡ª', rank: 11, logo: '≡ƒôÜ' },
  { name: 'Renmin University of China', nameZh: 'Σ╕¡σ¢╜Σ║║µ░æσñºσ¡ª', rank: 12, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Nankai University', nameZh: 'σìùσ╝Çσñºσ¡ª', rank: 13, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Tianjin University', nameZh: 'σñ⌐µ┤Ñσñºσ¡ª', rank: 14, logo: '≡ƒÅ¢∩╕Å' },
  { name: 'Wuhan University', nameZh: 'µ¡ªµ▒ëσñºσ¡ª', rank: 15, logo: '≡ƒÅ¢∩╕Å' },
];

const FEATURES = [
  { icon: Target, title: 'Precision Practice', titleZh: 'τ▓╛σçåτ╗âΣ╣á', description: 'CSCA-aligned questions designed to match real exam patterns and difficulty', descriptionZh: 'Σ╕ÄCSCAΦÇâΦ»òµ¿íσ╝ÅσÆîΘÜ╛σ║ªσ«îσà¿Σ╕ÇΦç┤τÜäΘóÿτ¢«' },
  { icon: Zap, title: 'Instant Feedback', titleZh: 'σì│µù╢σÅìΘªê', description: 'Get detailed explanations for every question in both Chinese and English', descriptionZh: 'µ»ÅΘüôΘóÿΘâ╜µ£ëΦ»ªτ╗åτÜäΣ╕¡Φï▒µûçΦºúΘçè' },
  { icon: TrendingUp, title: 'Track Progress', titleZh: 'Φ┐¢σ║ªΦ┐╜Φ╕¬', description: 'Visual analytics showing your improvement over time across all topics', descriptionZh: 'σÅ»Φºåσîûσêåµ₧Éµÿ╛τñ║Σ╜áσ£¿µëÇµ£ëΣ╕╗ΘóÿΣ╕èτÜäΦ┐¢µ¡Ñ' },
  { icon: Trophy, title: 'Gamified Learning', titleZh: 'µ╕╕µêÅσîûσ¡ªΣ╣á', description: 'Earn XP, badges, and maintain streaks to stay motivated and engaged', descriptionZh: 'Φ╡ÜσÅûτ╗ÅΘ¬îσÇ╝πÇüσ╛╜τ½á∩╝îΣ┐¥µîüσ¡ªΣ╣áΦ┐₧Φâ£Σ╗ÑΣ┐¥µîüσè¿σè¢' },
];

const STATS = [
  { value: '1000+', label: 'Practice Questions', labelZh: 'τ╗âΣ╣áΘóÿτ¢«' },
  { value: '24/7', label: 'Access Anywhere', labelZh: 'ΘÜÅµù╢Φ«┐Θù«' },
  { value: '15', label: 'Top Universities', labelZh: 'Θí╢σ░ûσñºσ¡ª' },
];

const SAMPLE_QUESTIONS = {
  mathematics: {
    chinese: 'ΦïÑ f(x) = 2x┬│ - 3x┬▓ + 1∩╝îµ▒é f\'(x) = 0 τÜä x σÇ╝πÇé',
    pinyin: 'Ru├▓ f(x) = 2x┬│ - 3x┬▓ + 1, qi├║ f\'(x) = 0 de x zh├¡.',
    english: 'If f(x) = 2x┬│ - 3x┬▓ + 1, find the values of x where f\'(x) = 0.',
    options: [
      { key: 'A', chinese: 'x = 0 σÅ¬µ£ë', pinyin: 'x = 0 zh╟Éy╟Æu', english: 'x = 0 only' },
      { key: 'B', chinese: 'x = 1 σÅ¬µ£ë', pinyin: 'x = 1 zh╟Éy╟Æu', english: 'x = 1 only' },
      { key: 'C', chinese: 'x = 0 µêû x = 1', pinyin: 'x = 0 hu├▓ x = 1', english: 'x = 0 or x = 1' },
      { key: 'D', chinese: 'µùáσ«₧µò░Φºú', pinyin: 'w├║ sh├¡sh├╣ ji─¢', english: 'No real solutions' },
    ],
    correctAnswer: 'C',
    explanation: {
      chinese: 'f\'(x) = 6x┬▓ - 6x = 6x(x-1) = 0πÇéσ¢áµ¡ñ x = 0 µêû x = 1∩╝îΦ┐ÖΣ╕ñΣ╕¬Θâ╜µÿ»σç╜µò░τÜäµ₧üσÇ╝τé╣πÇé',
      pinyin: 'f\'(x) = 6x┬▓ - 6x = 6x(x-1) = 0. y─½nc╟É x = 0 hu├▓ x = 1.',
      english: 'f\'(x) = 6x┬▓ - 6x = 6x(x-1) = 0. Therefore x = 0 or x = 1. Both are critical points.'
    },
    category: 'Mathematics', categoryZh: 'µò░σ¡ª'
  },
  chemistry: {
    chinese: 'σÅìσ║ö NΓéé(g) + 3HΓéé(g) Γçî 2NHΓéâ(g)∩╝î╬öH = -92 kJ/molπÇéΣ╕ïσêùσô¬Σ╕¬µ¥íΣ╗╢Σ╜┐σ╣│ΦííσÉæσÅ│τº╗σè¿∩╝ƒ',
    pinyin: 'f╟Äny├¼ng NΓéé(g) + 3HΓéé(g) Γçî 2NHΓéâ(g), ╬öH = -92 kJ/mol. n╟Äge ti├íoji├án sh╟É p├¡ngh├⌐ng xi├áng y├▓u y├¡d├▓ng?',
    english: 'For NΓéé(g) + 3HΓéé(g) Γçî 2NHΓéâ(g), ╬öH = -92 kJ/mol. Which condition shifts equilibrium to the RIGHT?',
    options: [
      { key: 'A', chinese: 'σìçΘ½ÿµ╕⌐σ║ª', pinyin: 'sh─ôngg─üo w─ônd├╣', english: 'Increase temperature' },
      { key: 'B', chinese: 'σó₧σñºσÄïσ╝║', pinyin: 'z─ôngd├á y─üqi├íng', english: 'Increase pressure' },
      { key: 'C', chinese: 'σèáσàÑσé¼σîûσëé', pinyin: 'ji─ür├╣ cu─½hu├áj├¼', english: 'Add a catalyst' },
      { key: 'D', chinese: 'σçÅσ░æ NΓéé', pinyin: 'ji╟Änsh╟Äo NΓéé', english: 'Remove NΓéé' },
    ],
    correctAnswer: 'B',
    explanation: {
      chinese: 'σ╖ªΦ╛╣µ£ë4molµ░öΣ╜ô∩╝îσÅ│Φ╛╣µ£ë2molπÇéσó₧σñºσÄïσ╝║Σ╜┐σ╣│ΦííσÉæµ░öΣ╜ômolµò░σ░æτÜäµû╣σÉæτº╗σè¿ΓåÆσÉæσÅ│τº╗σè¿πÇé',
      pinyin: 'zu╟Æbi─ün y╟Æu 4mol q├¼t╟É, y├▓ubi─ün y╟Æu 2mol. z─ôngd├á y─üqi├íng sh╟É p├¡ngh├⌐ng xi├áng y├▓u y├¡d├▓ng.',
      english: 'Left side has 4 mol gas, right has 2 mol. Increasing pressure shifts equilibrium toward fewer moles ΓåÆ shifts RIGHT.'
    },
    category: 'Chemistry', categoryZh: 'σîûσ¡ª'
  },
  physics: {
    chinese: 'Φ┤¿ΘçÅΣ╕║ 2 kg τÜäτë⌐Σ╜ôσ£¿σìèσ╛ä 0.5 m τÜäσ£åσ╜óΦ╜¿ΘüôΣ╕èΣ╗Ñ 4 m/s τÜäΘÇƒσ║ªΦ┐Éσè¿∩╝îσÉæσ┐âσè¢Σ╕║σñÜσ░æ∩╝ƒ',
    pinyin: 'zh├¼li├áng w├⌐i 2 kg de w├╣t╟É z├ái b├ánj├¼ng 0.5 m de yu├ínx├¡ng gu╟Éd├áo sh├áng y╟É 4 m/s de s├╣d├╣ y├╣nd├▓ng, xi├ángx─½nl├¼ w├⌐i du┼ìsh╟Äo?',
    english: 'A 2 kg object moves in a circle of radius 0.5 m at 4 m/s. What is the centripetal force?',
    options: [
      { key: 'A', chinese: '16 N', pinyin: '16 N', english: '16 N' },
      { key: 'B', chinese: '32 N', pinyin: '32 N', english: '32 N' },
      { key: 'C', chinese: '64 N', pinyin: '64 N', english: '64 N' },
      { key: 'D', chinese: '128 N', pinyin: '128 N', english: '128 N' },
    ],
    correctAnswer: 'C',
    explanation: {
      chinese: 'F = mv┬▓/r = 2 ├ù (4)┬▓ / 0.5 = 2 ├ù 16 / 0.5 = 64 N',
      pinyin: 'F = mv┬▓/r = 2 ├ù (4)┬▓ / 0.5 = 64 N',
      english: 'F = mv┬▓/r = 2 ├ù (4)┬▓ / 0.5 = 2 ├ù 16 / 0.5 = 64 N'
    },
    category: 'Physics', categoryZh: 'τë⌐τÉå'
  }
};

const FAQS = [
  { question: 'What is CSCA?', questionZh: 'Σ╗ÇΣ╣êµÿ»CSCA∩╝ƒ', answer: 'CSCA (China Scholastic Competency Assessment) is a standardized test required for international students applying to Chinese universities. It tests proficiency in Mathematics, Physics, and Chemistry.', answerZh: 'CSCA∩╝êΣ╕¡σ¢╜σ¡ªΣ╕ÜΦâ╜σè¢Φ»äΣ╝░∩╝ëµÿ»σ¢╜ΘÖàσ¡ªτöƒτö│Φ»╖Σ╕¡σ¢╜σñºσ¡ªµëÇΘ£ÇτÜäµáçσçåσîûΦÇâΦ»òπÇéσ«âµ╡ïΦ»òµò░σ¡ªπÇüτë⌐τÉåσÆîσîûσ¡ªµû╣Θ¥óτÜäΦâ╜σè¢πÇé' },
  { question: 'How many free questions do I get?', questionZh: 'µêæΦâ╜ΦÄ╖σ╛ùσñÜσ░æσàìΦ┤╣Θóÿτ¢«∩╝ƒ', answer: 'After registration, you receive 10 free practice questions (lifetime). No credit card required.', answerZh: 'µ│¿σåîσÉÄ∩╝îµé¿σ░åΦÄ╖σ╛ù10ΘüôσàìΦ┤╣τ╗âΣ╣áΘóÿ∩╝êτ╗êΦ║½µ£ëµòê∩╝ëπÇéµùáΘ£ÇΣ┐íτö¿σìíπÇé' },
  { question: 'What makes CSCA Gateway different?', questionZh: 'CSCA Gatewayµ£ëΣ╗ÇΣ╣êΣ╕ìσÉî∩╝ƒ', answer: 'We offer trilingual support (Chinese, Pinyin, English), real exam-pattern questions with anti-repeat system, and flexible CN/EN/COMBO packages.', answerZh: 'µêæΣ╗¼µÅÉΣ╛¢Σ╕ëΦ»¡µö»µîü∩╝êΣ╕¡µûçπÇüµï╝Θƒ│πÇüΦï▒µûç∩╝ëπÇüτ£ƒσ«₧ΦÇâΦ»òµ¿íσ╝ÅΘóÿτ¢«σÆîτü╡µ┤╗τÜäCN/EN/COMBOσÑùΘñÉπÇé' },
  { question: 'Can I practice in English only?', questionZh: 'µêæσÅ»Σ╗ÑσÅ¬τö¿Φï▒Φ»¡τ╗âΣ╣áσÉù∩╝ƒ', answer: 'Yes! Our English package shows questions in English only. The Mandarin package shows all 3 languages simultaneously. COMBO gives you both.', answerZh: 'σÅ»Σ╗Ñ∩╝üΦï▒µûçσÑùΘñÉΣ╗àµÿ╛τñ║Φï▒µûçΘóÿτ¢«πÇéµÖ«ΘÇÜΦ»¥σÑùΘñÉσÉîµù╢µÿ╛τñ║3τºìΦ»¡Φ¿ÇπÇéCOMBOσÑùΘñÉΣ╕ñΦÇàΘâ╜µ£ëπÇé' },
  { question: 'How do I activate my subscription?', questionZh: 'σªéΣ╜òµ┐Çµ┤╗Φ«óΘÿà∩╝ƒ', answer: 'After successful payment, your subscription is activated automatically. No need to contact admin. If your access is not activated within 5 minutes, contact us via WhatsApp (+62 811 8555 415) or Telegram (@cscagateway).', answerZh: 'Σ╗ÿµ¼╛µêÉσèƒσÉÄ∩╝îµé¿τÜäΦ«óΘÿàσ░åΦç¬σè¿µ┐Çµ┤╗πÇéµùáΘ£ÇΦüöτ│╗τ«íτÉåσæÿπÇéσªéµ₧£5σêåΘÆƒσåàµ£¬µ┐Çµ┤╗∩╝îΦ»╖ΘÇÜΦ┐çWhatsApp∩╝ê+62 811 8555 415∩╝ëµêûTelegram∩╝ê@cscagateway∩╝ëΦüöτ│╗µêæΣ╗¼πÇé' },
  { question: 'What payment methods are accepted?', questionZh: 'µÄÑσÅùσô¬Σ║¢Σ╗ÿµ¼╛µû╣σ╝Å∩╝ƒ', answer: 'We accept GoPay, Virtual Account (BCA, Mandiri, BNI, and more), Credit/Debit Card (Visa, Mastercard), ShopeePay, and QRIS. All payments are processed securely through a verified payment gateway.', answerZh: 'µêæΣ╗¼µÄÑσÅùGoPayπÇüΦÖÜµïƒΦ┤ªµê╖∩╝êBCAπÇüMandiriπÇüBNIτ¡ë∩╝ëπÇüΣ┐íτö¿σìí/σÇƒΦ«░σìí∩╝êVisaπÇüMastercard∩╝ëπÇüShopeePayσÆîQRISπÇéµëÇµ£ëΣ╗ÿµ¼╛σ¥çΘÇÜΦ┐çτ╗ÅΦ┐çΘ¬îΦ»üτÜäµö»Σ╗ÿτ╜æσà│σ«ëσà¿σñäτÉåπÇé' },
  { question: 'Will I get the same questions again?', questionZh: 'µêæΣ╝ÜΘçìσñìτ£ïσê░τ¢╕σÉîτÜäΘóÿτ¢«σÉù∩╝ƒ', answer: 'No. Our system tracks every question you have seen and ensures fresh questions every session.', answerZh: 'Σ╕ìΣ╝ÜπÇéµêæΣ╗¼τÜäτ│╗τ╗ƒΣ╝ÜΦ┐╜Φ╕¬µé¿σ╖▓σüÜΦ┐çτÜäµ»ÅΘüôΘóÿ∩╝îτí«Σ┐¥µ»Åµ¼íΦÇâΦ»òΘâ╜µ£ëµû░Θóÿτ¢«πÇé' },
  { question: 'Does the Lifetime package ever expire?', questionZh: 'τ╗êΦ║½σÑùΘñÉΣ╝ÜΦ┐çµ£ƒσÉù∩╝ƒ', answer: 'No. Lifetime means unlimited sessions with no expiry date, as long as the platform exists.', answerZh: 'Σ╕ìΣ╝ÜπÇéτ╗êΦ║½σÑùΘñÉµäÅσæ│τ¥ÇµùáΘÖÉµ¼íΦÇâΦ»ò∩╝îσÅ¬Φªüσ╣│σÅ░σ¡ÿσ£¿σ░▒µ░╕Σ╕ìΦ┐çµ£ƒπÇé' },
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
    if (languageMode === 'CN') return language === 'en' ? 'Trilingual (ZH + Pinyin + EN)' : 'Σ╕ëΦ»¡Θóÿτ¢«∩╝êΣ╕¡µûç+µï╝Θƒ│+Φï▒µûç∩╝ë';
    if (languageMode === 'EN') return 'English Only';
    if (languageMode === 'COMBO') return language === 'en' ? 'Save 5% + Access CN & EN' : 'Φèéτ£ü5% + Φ«┐Θù«Σ╕¡Φï▒µûç';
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
          <button onClick={() => setLanguage('zh')} className={`px-3 py-1 rounded-full text-sm font-semibold transition-all ${language === 'zh' ? 'bg-[#C62828] text-white' : 'text-[#8D6E63] hover:bg-gray-100'}`}>Σ╕¡µûç</button>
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
                <span className="text-sm font-medium text-[#C62828]">{language === 'en' ? "Your Path to China's Top Universities" : 'ΘÇÜσ╛ÇΣ╕¡σ¢╜Θí╢σ░ûσñºσ¡ªΣ╣ïΦ╖»'}</span>
                <Sparkles className="w-4 h-4 text-[#D4AF37]" />
              </div>
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 rounded-full shadow-lg">
                <Star className="w-4 h-4 text-yellow-300" />
                <span className="text-sm font-semibold text-white">{language === 'en' ? 'Updated for 2026 CSCA Curriculum' : '2026σ╣┤CSCAΦ»╛τ¿ïµ£Çµû░τëê'}</span>
              </div>
            </div>
            <div className="space-y-4 mt-4">
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white tracking-tight drop-shadow-lg">
                {language === 'en' ? 'Master the' : 'σñçµêÿCSCA∩╝î'}
                <span className="block bg-gradient-to-r from-[#FFF8E7] via-[#D4AF37] to-[#FFE4B5] bg-clip-text text-transparent">{language === 'en' ? 'CSCA Exam' : 'τ¢┤ΘÇÜσÉìµáí'}</span>
              </h1>
              <p className="text-xl sm:text-2xl text-white max-w-3xl mx-auto leading-relaxed font-semibold drop-shadow-md">{language === 'en' ? 'Smart practice system to help you enter top Chinese universities' : 'Σ╕ôΣ╕ÜσñçΦÇâτ│╗τ╗ƒ∩╝îσè⌐Σ╜áσå▓σê║µ╕àσìÄπÇüσîùσñºτ¡ëΘí╢σ░ûσÉìµáí'}</p>
            </div>
            <p className="text-lg text-white max-w-2xl mx-auto leading-relaxed drop-shadow-md mt-6">{language === 'en' ? "Join thousands of students preparing for China's most prestigious universities." : 'σ╖▓µ£ëµò░σìâσÉìσ¢╜ΘÖàσ¡ªτöƒΘÇÜΦ┐çCSCA GatewayµêÉσèƒσñçΦÇâπÇéτ£ƒΘóÿµ¿íµïƒ┬╖σì│µù╢σÅìΘªê┬╖Σ╕ëΦ»¡Φºúµ₧É∩╝îΦ«⌐Σ╜áτÜäσñçΦÇâΣ╣ïΦ╖»µ¢┤Θ½ÿµòêπÇé'}</p>
            <div className="mt-6 inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-full shadow-lg">
              <Star className="w-5 h-5" />
              <span className="font-bold text-lg">{language === 'en' ? 'Get 10 Free Questions After Registration' : 'µ│¿σåîσì│ΘÇü10Θóÿ∩╝îσàìΦ┤╣Σ╜ôΘ¬îτ£ƒΘóÿτ╗âΣ╣á'}</span>
              <Star className="w-5 h-5" />
            </div>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-6">
              <button onClick={() => onNavigate?.('register')} className="group px-8 py-4 bg-[#C62828] text-white rounded-xl font-semibold shadow-lg hover:scale-105 hover:bg-[#A61F1F] transition-all duration-200 flex items-center gap-2">
                {language === 'en' ? 'Start Free Practice' : 'σ╝ÇσºïσàìΦ┤╣τ╗âΣ╣á'}<ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-semibold shadow-md hover:scale-105 transition-all duration-200 border-2 border-[#D4AF37]">
                {language === 'en' ? 'Sign In' : 'τÖ╗σ╜ò'}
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
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Target Your Dream University' : 'τ₧äσçåΣ╜áτÜäµóªµâ│σñºσ¡ª'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? "Prepare for China's Top 15 Universities" : 'σçåσñçΦ┐¢σàÑΣ╕¡σ¢╜µÄÆσÉìσëì15τÜäΘí╢σ░ûσñºσ¡ª'}</p>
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
                {language === 'en' ? 'Show All Top 15 Universities' : 'µÿ╛τñ║µëÇµ£ëσëì15σÉìσñºσ¡ª'}<ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Features */}
      <div className="py-20 bg-gradient-to-br from-[#F5E6CA] to-[#FFF8E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Everything You Need to Succeed' : 'µêÉσèƒµëÇΘ£ÇτÜäΣ╕Çσêç'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Scientific learning methods, efficient preparation tools' : 'τºæσ¡ªτÜäσ¡ªΣ╣áµû╣µ│ò∩╝îΘ½ÿµòêτÜäσñçΦÇâσ╖Ñσà╖'}</p>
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
            <h2 className="text-4xl font-bold text-[#C62828] mb-4">{language === 'en' ? 'Try a Sample Question' : 'σ░¥Φ»òµá╖Θóÿ'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Experience our trilingual learning approach' : 'Σ╜ôΘ¬îµêæΣ╗¼τÜäΣ╕ëΦ»¡σ¡ªΣ╣áµû╣µ│ò'}</p>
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
                <div className="text-xs font-semibold text-[#C62828] mb-2">Σ╕¡µûç (Chinese)</div>
                <div className="text-lg font-medium text-gray-900">{SAMPLE_QUESTIONS[selectedSampleSubject].chinese}</div>
              </div>
              <div className="p-4 bg-white rounded-xl">
                <div className="text-xs font-semibold text-[#D4AF37] mb-2">µï╝Θƒ│ (Pinyin)</div>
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
                  <div className="text-3xl mb-3">≡ƒöÆ</div>
                  <p className="text-gray-900 font-bold text-lg mb-2">{language === 'en' ? 'Register to see the answer' : 'µ│¿σåîµƒÑτ£ïτ¡öµíê'}</p>
                  <button onClick={() => onNavigate?.('register')} className="mt-3 px-8 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-colors shadow-lg">
                    {language === 'en' ? 'Get 10 Free Questions ΓåÆ' : 'ΦÄ╖σ╛ù10ΘüôσàìΦ┤╣Θóÿτ¢« ΓåÆ'}
                  </button>
                </div>
              </div>
              <div className="blur-md select-none space-y-3">
                <div className="font-bold text-green-700">{language === 'en' ? 'Correct Answer' : 'µ¡úτí«τ¡öµíê'}: {SAMPLE_QUESTIONS[selectedSampleSubject].correctAnswer}</div>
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
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Make Learning Addictive' : 'Φ«⌐σ¡ªΣ╣áσààµ╗íΣ╣ÉΦ╢ú'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Fun and motivating learning experience' : 'Φ«⌐σ¡ªΣ╣áσÅÿσ╛ùµ£ëΦ╢úΣ╕öσààµ╗íσè¿σè¢'}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { icon: Flame, title: 'Streaks', titleZh: 'Φ┐₧Φâ£', desc: 'Build daily study habits and never break the chain', descZh: 'σà╗µêÉµ»ÅµùÑσ¡ªΣ╣áΣ╣áµâ»∩╝îΣ┐¥µîüΦ┐₧Φâ£Σ╕ìΘù┤µû¡' },
              { icon: Sparkles, title: 'XP Points', titleZh: 'τ╗ÅΘ¬îσÇ╝', desc: 'Level up as you master more questions and topics', descZh: 'µÄîµÅíµ¢┤σñÜΘóÿτ¢«σÆîΣ╕╗Θóÿ∩╝îµÅÉσìçτ¡ëτ║º' },
              { icon: Award, title: 'Badges', titleZh: 'σ╛╜τ½á', desc: 'Unlock achievements and show off your progress', descZh: 'ΦºúΘöüµêÉσ░▒∩╝îσ▒òτñ║Σ╜áτÜäΦ┐¢µ¡Ñ' },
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
      <div className="py-20 bg-gradient-to-br from-[#F5E6CA] to-[#FFF8E7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Success Stories from Around the World' : 'µ¥ÑΦç¬Σ╕ûτòîσÉäσ£░τÜäµêÉσèƒµòàΣ║ï'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Real students, real results, real universities' : 'τ£ƒσ«₧σ¡ªτöƒ∩╝îτ£ƒσ«₧µêÉτ╗⌐∩╝îτ£ƒσ«₧σñºσ¡ª'}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-12">
            {[
              { name: 'Rizky Aditya Putra', country: 'Indonesia', flag: '≡ƒç«≡ƒç⌐', score: 91, subject: 'Mathematics', subjectZh: 'µò░σ¡ª', quote: 'Questions are very similar to real CSCA exam. Accepted at Fudan University for Chemical Engineering!', quoteZh: 'Θóÿτ¢«Σ╕Äτ£ƒσ«₧CSCAΦÇâΦ»òΘ¥₧σ╕╕τ¢╕Σ╝╝πÇéΦó½σñìµùªσñºσ¡ªσîûσ¡ªσ╖Ñτ¿ïΣ╕ôΣ╕Üσ╜òσÅû∩╝ü' },
              { name: 'Keisha Ramadhani', country: 'Indonesia', flag: '≡ƒç«≡ƒç⌐', score: 87, subject: 'Chemistry', subjectZh: 'σîûσ¡ª', quote: 'Best platform for CSCA preparation! Bilingual explanations really helped me understand the questions.', quoteZh: 'CSCAσñçΦÇâτÜäµ£ÇΣ╜│σ╣│σÅ░∩╝üσÅîΦ»¡ΦºúΘçèτ£ƒτÜäσ╕«σè⌐µêæτÉåΦºúΘóÿτ¢«πÇé' },
              { name: 'Nathan Wijaya', country: 'Indonesia', flag: '≡ƒç«≡ƒç⌐', score: 85, subject: 'Physics', subjectZh: 'τë⌐τÉå', quote: 'Thanks to CSCA Gateway I got into Tsinghua University. 3 weeks of practice, amazing results!', quoteZh: 'σñÜΣ║ÅΣ║åCSCA Gateway∩╝îµêæΦ┐¢σàÑΣ║åµ╕àσìÄσñºσ¡ªπÇéΣ╕ëσæ¿τÜäτ╗âΣ╣á∩╝îµêÉτ╗⌐µâèΣ║║∩╝ü' },
              { name: 'Nguyen Van An', country: 'Vietnam', flag: '≡ƒç╗≡ƒç│', score: 89, subject: 'Mathematics', subjectZh: 'µò░σ¡ª', quote: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!', quoteZh: 'CSCA Gatewayσ╕«σè⌐µêæσ£¿σÉîµë╣µ¼íΣ╕¡σÅûσ╛ùσëì5%τÜäµêÉτ╗⌐πÇé' },
              { name: 'Muhammad Bilal', country: 'Pakistan', flag: '≡ƒç╡≡ƒç░', score: 83, subject: 'Physics', subjectZh: 'τë⌐τÉå', quote: 'Best platform for CSCA prep. Practiced 3 weeks and passed on first attempt at Peking University.', quoteZh: 'CSCAσñçΦÇâτÜäµ£ÇΣ╜│σ╣│σÅ░πÇéτ╗âΣ╣áΣ╕ëσæ¿∩╝îτ¼¼Σ╕Çµ¼íσ░¥Φ»òσ░▒ΘÇÜΦ┐çΣ║åσîùΣ║¼σñºσ¡ªτÜäΦÇâΦ»òπÇé' },
              { name: 'Somchai Wipawan', country: 'Thailand', flag: '≡ƒç╣≡ƒç¡', score: 86, subject: 'Chemistry', subjectZh: 'σîûσ¡ª', quote: 'The topic distribution matches exactly what came out in the real CSCA exam. Highly recommend!', quoteZh: 'Σ╕╗Θóÿσêåσ╕âΣ╕Äτ£ƒσ«₧CSCAΦÇâΦ»òσ«îσà¿σî╣ΘàìπÇéσ╝║τâêµÄ¿ΦìÉ∩╝ü' },
              { name: 'Chukwuemeka Obi', country: 'Nigeria', flag: '≡ƒç│≡ƒç¼', score: 78, subject: 'Physics', subjectZh: 'τë⌐τÉå', quote: 'Affordable and effective. Much better than expensive tutoring centers. Got into BUCT!', quoteZh: 'Σ╗╖µá╝σ«₧µâáΣ╕öµ£ëµòêπÇéµ»öµÿéΦ┤╡τÜäΦ╛àσ»╝Σ╕¡σ┐âσÑ╜σ╛ùσñÜπÇéΦó½σîùΣ║¼σîûσ╖Ñσñºσ¡ªσ╜òσÅûΣ║å∩╝ü' },
            ].map((t, index) => (
              <div key={index} className="bg-white rounded-2xl p-6 border-2 border-[#D4AF37]/30 hover:border-[#D4AF37] hover:shadow-xl transition-all duration-300 flex flex-col">
                <div className="flex flex-col items-center mb-4">
                  <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${t.name}`} alt={t.name} className="w-20 h-20 rounded-full mb-3 border-4 border-[#D4AF37]/30" />
                  <h3 className="font-bold text-[#212121] text-center">{t.name}</h3>
                  <div className="flex items-center gap-1 text-sm text-[#8D6E63] mt-1"><span>{t.flag}</span><span>{t.country}</span></div>
                </div>
                <div className="flex justify-center gap-1 mb-3">{[...Array(5)].map((_, i) => <Star key={i} className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37]" />)}</div>
                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-semibold">{language === 'en' ? 'Score' : 'σêåµò░'}: {t.score}/100</span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-semibold">{language === 'en' ? t.subject : t.subjectZh}</span>
                </div>
                <p className="text-[#8D6E63] italic text-sm leading-relaxed text-center flex-grow">"{language === 'en' ? t.quote : t.quoteZh}"</p>
              </div>
            ))}
          </div>
          <div className="text-center p-6 bg-white/80 backdrop-blur-sm rounded-2xl border-2 border-[#D4AF37]/30 max-w-4xl mx-auto">
            <p className="text-lg font-medium text-[#8D6E63]">≡ƒîì {language === 'en' ? 'Trusted by students from 10+ countries including Indonesia, Vietnam, Pakistan, Thailand, Nigeria and more.' : 'σÅùσê░µ¥ÑΦç¬σì░σ║ªσ░╝ΦÑ┐Σ║ÜπÇüΦ╢èσìùπÇüσ╖┤σƒ║µû»σ¥ªπÇüµ│░σ¢╜πÇüσ░╝µùÑσê⌐Σ║Üτ¡ë10σñÜΣ╕¬σ¢╜σ«╢σ¡ªτöƒτÜäΣ┐íΦ╡ûπÇé'}</p>
          </div>
        </div>
      </div>

      {/* Pricing Section */}
      <div className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 mb-12">
            <h2 className="text-4xl font-bold text-[#C62828]">{language === 'en' ? 'Choose Your Learning Path' : 'ΘÇëµï⌐Σ╜áτÜäσ¡ªΣ╣áΦ╖»σ╛ä'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Flexible packages designed for your success' : 'Σ╕║Σ╜áτÜäµêÉσèƒΘçÅΦ║½σ«Üσê╢τÜäτü╡µ┤╗σÑùΘñÉ'}</p>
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
            <span className={pricingStep === 1 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '1. Language' : '1. Φ»¡Φ¿Ç'}</span>
            <span className={pricingStep === 2 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '2. Subject' : '2. τºæτ¢«'}</span>
            <span className={pricingStep === 3 ? 'text-[#C62828] font-semibold' : ''}>{language === 'en' ? '3. Package' : '3. σÑùΘñÉ'}</span>
          </div>

          {/* Step 1: Choose Language */}
          {pricingStep === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              {[
                { mode: 'CN' as const, label: 'Mandarin', labelZh: 'µÖ«ΘÇÜΦ»¥', desc: 'Trilingual: Σ╕¡µûç + Pinyin + EN', icon: '≡ƒç¿≡ƒç│' },
                { mode: 'EN' as const, label: 'English', labelZh: 'Φï▒µûç', desc: 'English questions only', icon: '≡ƒîì' },
                { mode: 'COMBO' as const, label: 'COMBO', labelZh: 'τ╗äσÉê', desc: 'Both CN + EN ┬╖ Save 5%', icon: 'Γ¡É' },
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
                ΓåÉ {language === 'en' ? 'Back to Language' : 'Φ┐öσ¢₧ΘÇëµï⌐Φ»¡Φ¿Ç'}
                </button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
                {[
                  { key: 'Mathematics', label: 'Mathematics', labelZh: 'µò░σ¡ª', icon: '≡ƒôÉ' },
                  { key: 'Chemistry', label: 'Chemistry', labelZh: 'σîûσ¡ª', icon: 'ΓÜù∩╕Å' },
                  { key: 'Physics', label: 'Physics', labelZh: 'τë⌐τÉå', icon: 'ΓÜí' },
                  { key: 'All', label: 'All Subjects', labelZh: 'σà¿τºæτ¢«', icon: '≡ƒôÜ' },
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
                  ΓåÉ {language === 'en' ? 'Back to Subject' : 'Φ┐öσ¢₧ΘÇëµï⌐τºæτ¢«'}
                </button>
              </div>
              <div className="flex gap-2 justify-center mb-4">
                <span className="px-3 py-1 bg-[#C62828]/10 text-[#C62828] rounded-full text-sm font-semibold">
                  {pricingTab === 'CN' ? '≡ƒç¿≡ƒç│ Mandarin' : '≡ƒîì English'}
                </span>
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-semibold">
                  {selectedSubject === 'Combo' ? '≡ƒôÜ Combo Subject' : '≡ƒôû Single Subject'}
                </span>
              </div>
              {/* Currency Toggle */}
              <div className="flex items-center justify-center gap-2 mb-8 text-sm">
                <span className="text-gray-600">≡ƒÆ░ {language === 'en' ? 'Prices in:' : 'Σ╗╖µá╝∩╝Ü'}</span>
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
                        <div className="px-4 py-1 bg-[#D4AF37] text-white rounded-full text-sm font-bold shadow-lg">{language === 'en' ? 'Most Popular' : 'µ£ÇσÅùµ¼óΦ┐Ä'}</div>
                      </div>
                    )}
                    {pkg.tier === 'lifetime' && (
                      <div className="absolute -top-4 left-1/2 transform -translate-x-1/2">
                        <div className="px-4 py-1 bg-[#C62828] text-white rounded-full text-sm font-bold shadow-lg">{language === 'en' ? 'Best Value' : 'µ£ÇΦ╢àσÇ╝'}</div>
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
                        <span className="text-sm">{pkg.sessions_per_subject >= 9999 ? (language === 'en' ? 'Unlimited sessions' : 'µùáΘÖÉµ¼íΦÇâΦ»ò') : `${pkg.sessions_per_subject} ${language === 'en' ? 'sessions/subject' : 'µ¼í/τºæτ¢«'}`}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[#8D6E63]">
                        <Check className="w-5 h-5 text-green-600 flex-shrink-0" />
                        <span className="text-sm">{pkg.duration_days ? `${pkg.duration_days} ${language === 'en' ? 'days access' : 'σñ⌐Φ«┐Θù«'}` : (language === 'en' ? 'Lifetime access' : 'τ╗êΦ║½Φ«┐Θù«')}</span>
                      </div>
                    </div>
                    <button onClick={() => handleBuyNow(pkg)}
                      className={`w-full py-3 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${pkg.tier === 'serius' ? 'bg-[#D4AF37] text-white hover:bg-[#B8941F] shadow-lg' : pkg.tier === 'lifetime' ? 'bg-[#C62828] text-white hover:bg-[#A61F1F] shadow-lg' : 'bg-[#8D6E63] text-white hover:bg-[#6D4E43]'}`}>
                      <MessageCircle className="w-5 h-5" />
                      <span>{language === 'en' ? 'Buy Now' : 'τ½ïσì│Φ┤¡Σ╣░'}</span>
                    </button>
                  </div>
                ))}
              </div>
              {filteredPackages.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <p>{language === 'en' ? 'No packages available' : 'µÜéµùáσÅ»τö¿σÑùΘñÉ'}</p>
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
            <h2 className="text-4xl font-bold text-[#C62828] mb-4">{language === 'en' ? 'Frequently Asked Questions' : 'σ╕╕ΦºüΘù«Θóÿ'}</h2>
            <p className="text-xl text-[#8D6E63]">{language === 'en' ? 'Everything you need to know about CSCA Gateway' : 'σà│Σ║ÄCSCA Gatewayµé¿Θ£ÇΦªüΣ║åΦºúτÜäΣ╕Çσêç'}</p>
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
          <h2 className="text-4xl font-bold text-white mb-4">{language === 'en' ? 'Join Our Growing Community' : 'σèáσàÑµêæΣ╗¼Σ╕ìµû¡σú«σñºτÜäτñ╛σî║'}</h2>
          <p className="text-xl text-[#F5E6CA] mb-8 max-w-2xl mx-auto">{language === 'en' ? "Thousands of students are already preparing for their dream universities. Start your journey today." : 'µò░σìâσÉìσ¡ªτöƒσ╖▓τ╗Åσ£¿Σ╕║Σ╗ûΣ╗¼τÜäµóªµâ│σñºσ¡ªσüÜσçåσñçπÇéΣ╗èσñ⌐σ╝ÇσºïΣ╜áτÜäµùàτ¿ïπÇé'}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-semibold shadow-lg hover:scale-105 transition-all duration-200">{language === 'en' ? 'Get Started Free' : 'σàìΦ┤╣σ╝Çσºï'}</button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-[#8D6E63] text-white rounded-xl font-semibold border-2 border-[#D4AF37] hover:bg-[#6D4E43] transition-all duration-200">{language === 'en' ? 'Already have an account?' : 'σ╖▓µ£ëΦ┤ªµê╖∩╝ƒ'}</button>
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
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Privacy Policy' : 'ΘÜÉτºüµö┐τ¡û'}</a>
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Terms of Service' : 'µ£ìσèíµ¥íµ¼╛'}</a>
              <a href="#" className="hover:text-white transition-colors">{language === 'en' ? 'Contact Us' : 'Φüöτ│╗µêæΣ╗¼'}</a>
            </div>
            <div className="text-gray-500 text-sm">┬⌐ 2026 CSCA Gateway. {language === 'en' ? 'All rights reserved.' : 'τëêµ¥âµëÇµ£ëπÇé'}</div>
            <div className="flex items-center gap-3 text-gray-400 text-sm">
              <span>WhatsApp: +62 811 8555 415</span>
              <span>ΓÇó</span>
              <span>Telegram: @cscagateway</span>
            </div>µÄîµÅí
          </div>
        </div>
      </div>

    </div>

  );
}
