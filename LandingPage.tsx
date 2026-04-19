// v4 — Restructured for conversion
import { useState, useEffect } from 'react';
import { Sparkles, Target, Trophy, Zap, BookOpen, TrendingUp, Users, Award, ChevronRight, Star, Flame, Languages, Check, MessageCircle, ChevronDown } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';
import { supabase } from '../../lib/supabase';
import { getCurrencyFlag, type Currency } from '../../lib/currency';
import { MockExamSection } from '../MockExam/MockExamSection';

interface LandingPageProps {
  onNavigate?: (view: 'login' | 'register' | 'free-practice') => void;
  onNavigateHsk?: () => void;
}

const STATS = [
  { value: '1,005', label: 'Practice Questions', labelId: 'Soal Latihan' },
  { value: '24/7', label: 'Access Anywhere', labelId: 'Akses Kapan Saja' },
  { value: '15', label: 'Target Universities', labelId: 'Target Universitas' },
];

// 4 testimoni — prioritas Indonesia
const TESTIMONIALS = [
  { name: 'Rizky Aditya Putra', country: 'Indonesia', flag: '🇮🇩', score: 91, subject: 'Mathematics', quote: 'Soalnya mirip banget sama ujian CSCA asli. Akhirnya keterima di Fudan University jurusan Teknik Kimia!', quoteEn: 'Questions are very similar to the real CSCA exam. Got into Fudan University for Chemical Engineering!' },
  { name: 'Keisha Ramadhani', country: 'Indonesia', flag: '🇮🇩', score: 87, subject: 'Chemistry', quote: 'Platform terbaik buat persiapan CSCA! Penjelasan bilingual sangat membantu saya memahami soal.', quoteEn: 'Best platform for CSCA prep! Bilingual explanations really helped me understand the questions.' },
  { name: 'Nathan Wijaya', country: 'Indonesia', flag: '🇮🇩', score: 85, subject: 'Physics', quote: 'Berkat CSCA Gateway saya masuk Tsinghua University. 3 minggu latihan, hasilnya luar biasa!', quoteEn: 'Thanks to CSCA Gateway I got into Tsinghua University. 3 weeks of practice, amazing results!' },
  { name: 'Nguyen Van An', country: 'Vietnam', flag: '🇻🇳', score: 89, subject: 'Mathematics', quote: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!', quoteEn: 'CSCA Gateway helped me score top 5% in my batch. The bilingual explanations are perfect!' },
];

const FEATURES = [
  { icon: Target, title: 'Soal Sesuai CSCA', titleEn: 'CSCA-Aligned Questions', desc: 'Soal dirancang sesuai pola dan tingkat kesulitan ujian CSCA resmi', descEn: 'Questions designed to match real CSCA exam patterns and difficulty' },
  { icon: Zap, title: 'Feedback Instan', titleEn: 'Instant Feedback', desc: 'Penjelasan lengkap setiap soal dalam bahasa Mandarin dan Inggris', descEn: 'Detailed explanations for every question in Chinese and English' },
  { icon: TrendingUp, title: 'Pantau Progress', titleEn: 'Track Progress', desc: 'Analitik visual yang menunjukkan perkembangan belajar kamu', descEn: 'Visual analytics showing your improvement over time' },
  { icon: Trophy, title: 'Belajar Sambil Main', titleEn: 'Gamified Learning', desc: 'Kumpulkan XP, badge, dan streak untuk tetap semangat belajar', descEn: 'Earn XP, badges, and streaks to stay motivated' },
];

const FAQS = [
  { q: 'Apa itu CSCA?', qEn: 'What is CSCA?', a: 'CSCA (China Scholastic Competency Assessment) adalah tes standar yang dibutuhkan siswa internasional untuk masuk universitas China. Menguji kemampuan Matematika, Fisika, dan Kimia dalam Bahasa Mandarin.', aEn: 'CSCA is a standardized test required for international students applying to Chinese universities. It tests Mathematics, Physics, and Chemistry.' },
  { q: 'Berapa soal gratis yang saya dapat?', qEn: 'How many free questions do I get?', a: 'Setelah daftar, kamu dapat 10 soal latihan gratis (seumur hidup). Tidak perlu kartu kredit.', aEn: 'After registration, you get 10 free practice questions (lifetime). No credit card required.' },
  { q: 'Apa yang membuat CSCA Gateway berbeda?', qEn: 'What makes CSCA Gateway different?', a: 'Dukungan tiga bahasa (Mandarin, Pinyin, Inggris), soal anti-repeat, dan paket fleksibel CN/EN/COMBO. Satu-satunya platform yang juga cover HSK 3.0 + TOCFL untuk Taiwan.', aEn: 'Trilingual support (Chinese, Pinyin, English), anti-repeat questions, and flexible CN/EN/COMBO packages. Only platform covering HSK 3.0 + TOCFL.' },
  { q: 'Metode pembayaran apa yang diterima?', qEn: 'What payment methods are accepted?', a: 'GoPay, Virtual Account (BCA, Mandiri, BNI), Kartu Kredit/Debit (Visa, Mastercard), ShopeePay, dan QRIS. Semua diproses aman melalui payment gateway terverifikasi.', aEn: 'GoPay, Virtual Account (BCA, Mandiri, BNI), Credit/Debit Card, ShopeePay, and QRIS. All processed securely.' },
  { q: 'Apakah paket Lifetime punya masa kadaluarsa?', qEn: 'Does the Lifetime package expire?', a: 'Tidak. Lifetime berarti akses unlimited tanpa batas waktu selama platform masih ada.', aEn: 'No. Lifetime means unlimited sessions with no expiry as long as the platform exists.' },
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

export default function LandingPage({ onNavigate, onNavigateHsk }: LandingPageProps) {
  const [pricingTab, setPricingTab] = useState<'CN' | 'EN'>('CN');
  const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
  const [pricingStep, setPricingStep] = useState<1 | 2 | 3>(1);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [currency, setCurrency] = useState<Currency>('IDR');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const { language, setLanguage } = useLanguage();
  const isId = language !== 'en';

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
    if (mode === 'CN') return 'Trilingual (ZH + Pinyin + EN)';
    if (mode === 'EN') return 'English Only';
    if (mode === 'COMBO') return 'Save 5% · CN + EN';
    return '';
  };

  const handleBuyNow = (pkg: SubscriptionPackage) => {
    const msg = `Hi! I want to buy the ${pkg.name} package (${getTierBadge(pkg.language_mode)}) for ${formatPrice(pkg)}. Please activate my account.`;
    window.open(`https://wa.me/62811395415?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // ── Announcement Bar ──────────────────────────────────────
  const TICKER = [
    "🔥 NEW: HSK 3.0 & TOCFL 2026 — Simulator Pertama di Indonesia. Daftar Early Access →",
    "🔥 NEW: HSK 3.0 & TOCFL 2026 — Indonesia's First Dual Market Simulator. Register →",
    "⚡ Juli 2026: HSK 3.0 resmi berlaku. Jadilah yang pertama siap →",
    "🎓 Satu platform untuk China (HSK) & Taiwan (TOCFL). Early access gratis →",
  ];

  return (
    <div className="min-h-screen bg-[#FFF8E7]">

      {/* ── 1. ANNOUNCEMENT BAR ── */}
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

      {/* ── Language Switcher ── */}
      <div className="fixed top-4 right-4 z-50">
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-sm rounded-full shadow-lg border-2 border-[#D4AF37] px-3 py-2">
          <Languages className="w-4 h-4 text-[#C62828]" />
          <button onClick={() => setLanguage('id')} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${language==='id'?'bg-[#C62828] text-white':'text-[#8D6E63] hover:bg-gray-100'}`}>ID</button>
          <button onClick={() => setLanguage('en')} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${language==='en'?'bg-[#C62828] text-white':'text-[#8D6E63] hover:bg-gray-100'}`}>EN</button>
          <button onClick={() => setLanguage('zh')} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${language==='zh'?'bg-[#C62828] text-white':'text-[#8D6E63] hover:bg-gray-100'}`}>中文</button>
        </div>
      </div>

      {/* ── 2. HERO ── */}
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
              {isId ? 'Platform #1 Persiapan Kuliah China & Taiwan' : "Indonesia's #1 China & Taiwan University Prep"}
            </span>
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black text-white drop-shadow-lg mb-4">
            {isId ? 'Tembus Universitas' : 'Ace the'}
            <span className="block bg-gradient-to-r from-[#D4AF37] to-[#FFE4B5] bg-clip-text text-transparent">
              {isId ? 'Top China 🇨🇳' : 'CSCA Exam 🇨🇳'}
            </span>
          </h1>
          <p className="text-lg sm:text-xl text-white/90 max-w-2xl mx-auto mb-3 font-medium drop-shadow">
            {isId
              ? 'Latihan soal CSCA resmi — Matematika, Fisika, Kimia dalam Bahasa Mandarin. Target Tsinghua, Peking, C9 Universities.'
              : 'Practice CSCA exam questions — Math, Physics, Chemistry in Mandarin. Target Tsinghua, Peking, C9 Universities.'}
          </p>
          <p className="text-sm text-yellow-300 font-semibold mb-8">
            {isId ? '🎁 Daftar sekarang dan dapatkan 10 soal gratis!' : '🎁 Register now and get 10 free questions!'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="group px-8 py-4 bg-[#C62828] text-white rounded-xl font-bold text-lg shadow-xl hover:scale-105 hover:bg-[#A61F1F] transition-all flex items-center justify-center gap-2">
              {isId ? 'Mulai Gratis Sekarang' : 'Start Free Now'}
              <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-white/20 backdrop-blur text-white rounded-xl font-semibold border-2 border-white/40 hover:bg-white/30 transition-all">
              {isId ? 'Sudah punya akun? Masuk' : 'Already have account? Sign In'}
            </button>
          </div>
        </div>
      </div>

      {/* ── 3. STATS ── */}
      <div className="py-10 bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4">
          <div className="grid grid-cols-3 gap-4">
            {STATS.map((s,i) => (
              <div key={i} className="text-center">
                <div className="text-3xl sm:text-4xl font-black bg-gradient-to-r from-[#C62828] to-[#D4AF37] bg-clip-text text-transparent">{s.value}</div>
                <div className="text-xs sm:text-sm text-gray-500 mt-1 font-medium">{isId ? s.labelId : s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 4. SOCIAL PROOF — Testimoni (4 kartu, prioritas Indonesia) ── */}
      <div className="py-16 bg-[#FFF8E7]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">
              {isId ? 'Sudah Terbukti — Siswa Indonesia Berhasil' : 'Proven Results from Indonesian Students'}
            </h2>
            <p className="text-[#8D6E63]">{isId ? 'Ribuan siswa sudah berhasil masuk universitas impian mereka' : 'Thousands of students got into their dream universities'}</p>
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
                <div className="flex gap-1 mb-2">{[...Array(5)].map((_,i)=><Star key={i} className="w-3 h-3 text-[#D4AF37] fill-[#D4AF37]"/>)}</div>
                <div className="flex gap-2 mb-3">
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-bold">{t.score}/100</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs">{t.subject}</span>
                </div>
                <p className="text-[#8D6E63] text-xs italic flex-grow">"{isId ? t.quote : t.quoteEn}"</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-6">
            <p className="text-sm text-gray-400">🌍 {isId ? 'Dipercaya siswa dari Indonesia, Vietnam, Pakistan, Thailand, Nigeria dan 10+ negara lainnya' : 'Trusted by students from Indonesia, Vietnam, Pakistan, Thailand, Nigeria and 10+ countries'}</p>
          </div>
        </div>
      </div>

      {/* ── 5. FEATURES ── */}
      <div className="py-16 bg-white">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">{isId ? 'Semua yang Kamu Butuhkan' : 'Everything You Need to Succeed'}</h2>
            <p className="text-[#8D6E63]">{isId ? 'Metode belajar ilmiah, tools persiapan yang efisien' : 'Scientific learning methods, efficient preparation tools'}</p>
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
                      <h3 className="font-bold text-[#212121] mb-1">{isId ? f.title : f.titleEn}</h3>
                      <p className="text-sm text-[#8D6E63]">{isId ? f.desc : f.descEn}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── 6. HSK 3.0 BANNER (slot untuk fitur baru termasuk Penerjemah) ── */}
      <div className="py-12 bg-gradient-to-r from-[#0A0E1A] to-[#1a1f35] cursor-pointer" onClick={onNavigateHsk}>
        <div className="max-w-5xl mx-auto px-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-yellow-500/20 border border-yellow-500/40 rounded-full text-yellow-400 text-xs font-bold mb-3">
                ⚡ {isId ? 'BARU — Implementasi Juli 2026' : 'NEW — Launching July 2026'}
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white mb-2">
                HSK 3.0 + TOCFL Simulator
              </h2>
              <p className="text-gray-300 text-sm max-w-lg">
                {isId
                  ? 'Satu platform untuk dua pasar — China 🇨🇳 (HSK 3.0) dan Taiwan 🇹🇼 (TOCFL). Simulator pertama di Indonesia dengan format resmi CTI terbaru.'
                  : 'One platform for two markets — China 🇨🇳 (HSK 3.0) and Taiwan 🇹🇼 (TOCFL). First simulator in Indonesia with latest official CTI format.'}
              </p>
            </div>
            <div className="flex-shrink-0">
              <div className="flex gap-3">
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
              <button className="mt-3 w-full py-2 bg-yellow-500 text-black rounded-xl font-bold text-sm hover:bg-yellow-400 transition-all">
                {isId ? 'Daftar Early Access →' : 'Register Early Access →'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ── 7. MOCK EXAM ── */}
      <MockExamSection onNavigateRegister={() => onNavigate?.('register')} compact={false} />

      {/* ── 8. PRICING ── */}
      <div id="pricing" className="py-16 bg-[#FFF8E7]">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-[#C62828] mb-2">{isId ? 'Pilih Paket Belajarmu' : 'Choose Your Learning Path'}</h2>
            <p className="text-[#8D6E63]">{isId ? 'Harga terjangkau, hasil nyata' : 'Affordable pricing, real results'}</p>
          </div>

          {/* Step 1: Language */}
          {pricingStep === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 max-w-2xl mx-auto mb-6">
              {[
                {mode:'CN' as const, label:'🇨🇳 Mandarin', desc:'ZH + Pinyin + EN'},
                {mode:'EN' as const, label:'🌍 English', desc:'English only'},
                {mode:'COMBO' as const, label:'⭐ COMBO', desc:'CN + EN · Hemat 5%'},
              ].map(opt => (
                <button key={opt.mode} onClick={() => {setPricingTab(opt.mode);setPricingStep(2);}}
                  className="p-6 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-lg transition-all text-center">
                  <div className="font-bold text-lg text-[#212121] mb-1">{opt.label}</div>
                  <div className="text-xs text-[#8D6E63]">{opt.desc}</div>
                </button>
              ))}
            </div>
          )}

          {/* Step 2: Subject */}
          {pricingStep === 2 && (
            <div>
              <button onClick={() => setPricingStep(1)} className="text-[#C62828] text-sm mb-4 flex items-center gap-1 mx-auto">← {isId ? 'Ganti bahasa' : 'Back'}</button>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto">
                {[
                  {key:'Mathematics',label:'📐 Matematika',labelEn:'📐 Mathematics'},
                  {key:'Chemistry',label:'⚗️ Kimia',labelEn:'⚗️ Chemistry'},
                  {key:'Physics',label:'⚡ Fisika',labelEn:'⚡ Physics'},
                  {key:'All',label:'📚 Semua',labelEn:'📚 All Subjects'},
                ].map(s => (
                  <button key={s.key} onClick={() => {setSelectedSubject(s.key);setPricingStep(3);}}
                    className="p-5 bg-white rounded-2xl border-2 border-gray-200 hover:border-[#C62828] hover:shadow-lg transition-all text-center font-semibold text-sm text-[#212121]">
                    {isId ? s.label : s.labelEn}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Packages */}
          {pricingStep === 3 && (
            <div>
              <div className="flex items-center justify-between mb-6 max-w-md mx-auto">
                <button onClick={() => setPricingStep(2)} className="text-[#C62828] text-sm flex items-center gap-1">← {isId ? 'Ganti subjek' : 'Back'}</button>
                <div className="inline-flex bg-white rounded-full border-2 border-gray-200 p-0.5">
                  <button onClick={() => setCurrency('IDR')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${currency==='IDR'?'bg-[#C62828] text-white':'text-gray-500'}`}>IDR 🇮🇩</button>
                  <button onClick={() => setCurrency('USD')} className={`px-4 py-1.5 rounded-full text-sm font-bold transition-all ${currency==='USD'?'bg-[#C62828] text-white':'text-gray-500'}`}>USD 🌍</button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {filteredPackages.map(pkg => (
                  <div key={pkg.id} className={`relative p-5 bg-white rounded-2xl shadow-md hover:shadow-xl transition-all ${pkg.tier==='serius'?'border-4 border-[#D4AF37] scale-105':pkg.tier==='lifetime'?'border-2 border-[#C62828]':'border-2 border-gray-200'}`}>
                    {pkg.tier==='serius' && <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#D4AF37] text-white rounded-full text-xs font-bold">⭐ Terpopuler</div>}
                    {pkg.tier==='lifetime' && <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#C62828] text-white rounded-full text-xs font-bold">🏆 Best Value</div>}
                    <div className="text-xs text-[#C62828] font-semibold mb-2">{getTierBadge(pkg.language_mode)}</div>
                    <h3 className="font-bold text-[#212121] mb-2">{pkg.name}</h3>
                    <div className="text-2xl font-black text-[#C62828] mb-3">{formatPrice(pkg)}</div>
                    <div className="space-y-2 mb-4 text-xs text-[#8D6E63]">
                      <div className="flex items-center gap-1"><Check className="w-4 h-4 text-green-600"/>{pkg.sessions_per_subject>=9999?'Unlimited sesi':`${pkg.sessions_per_subject} sesi/mapel`}</div>
                      <div className="flex items-center gap-1"><Check className="w-4 h-4 text-green-600"/>{pkg.duration_days?`${pkg.duration_days} hari akses`:'Lifetime akses'}</div>
                    </div>
                    <button onClick={() => handleBuyNow(pkg)} className={`w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 ${pkg.tier==='serius'?'bg-[#D4AF37] text-white':pkg.tier==='lifetime'?'bg-[#C62828] text-white':'bg-[#8D6E63] text-white'}`}>
                      <MessageCircle className="w-4 h-4"/>Beli via WhatsApp
                    </button>
                  </div>
                ))}
                {filteredPackages.length===0 && <div className="col-span-4 text-center py-8 text-gray-400">Tidak ada paket tersedia</div>}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── 9. FAQ ── */}
      <div className="py-14 bg-white">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-[#C62828] text-center mb-8">{isId ? 'Pertanyaan Umum' : 'Frequently Asked Questions'}</h2>
          <div className="space-y-3">
            {FAQS.map((faq,i) => (
              <div key={i} className="bg-[#FFF8E7] rounded-xl border-2 border-[#D4AF37]/20 overflow-hidden hover:border-[#D4AF37] transition-all">
                <button onClick={() => setOpenFaqIndex(openFaqIndex===i?null:i)} className="w-full px-5 py-4 flex items-center justify-between text-left">
                  <span className="font-semibold text-[#212121] pr-4">{isId ? faq.q : faq.qEn}</span>
                  <ChevronDown className={`w-5 h-5 text-[#C62828] flex-shrink-0 transition-transform ${openFaqIndex===i?'rotate-180':''}`} />
                </button>
                {openFaqIndex===i && (
                  <div className="px-5 pb-4 pt-1">
                    <p className="text-sm text-[#8D6E63] leading-relaxed">{isId ? faq.a : faq.aEn}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── 10. FINAL CTA ── */}
      <div className="py-16 bg-gradient-to-br from-[#C62828] to-[#8D6E63] text-center">
        <div className="max-w-2xl mx-auto px-4">
          <Users className="w-12 h-12 text-[#D4AF37] mx-auto mb-4" />
          <h2 className="text-3xl font-bold text-white mb-3">
            {isId ? 'Bergabung Sekarang — Gratis!' : 'Join Now — It\'s Free!'}
          </h2>
          <p className="text-white/80 mb-8">
            {isId ? '10 soal gratis setelah daftar. Tidak perlu kartu kredit.' : '10 free questions after registration. No credit card required.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => onNavigate?.('register')} className="px-8 py-4 bg-white text-[#C62828] rounded-xl font-bold shadow-lg hover:scale-105 transition-all">
              {isId ? '🎁 Daftar Gratis Sekarang' : '🎁 Register Free Now'}
            </button>
            <button onClick={() => onNavigate?.('login')} className="px-8 py-4 bg-white/20 text-white rounded-xl font-semibold border-2 border-white/40 hover:bg-white/30 transition-all">
              {isId ? 'Sudah punya akun? Masuk' : 'Already have account? Sign In'}
            </button>
          </div>
        </div>
      </div>

      {/* ── FOOTER ── */}
      <div className="py-10 bg-gray-900">
        <div className="max-w-5xl mx-auto px-4 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <BookOpen className="w-7 h-7 text-[#D4AF37]" />
            <span className="text-white font-bold text-xl">CSCA Gateway</span>
          </div>
          <div className="flex flex-wrap justify-center gap-5 text-gray-400 text-sm mb-4">
            <a href="#" className="hover:text-white">Privacy Policy</a>
            <a href="#" className="hover:text-white">Terms of Service</a>
            <a href="#" className="hover:text-white">Contact Us</a>
            <a href="#" className="hover:text-white" onClick={e=>{e.preventDefault();onNavigateHsk?.()}}>HSK 3.0 + TOCFL</a>
          </div>
          <p className="text-gray-500 text-xs mb-2">© 2026 CSCA Gateway. All rights reserved.</p>
          <p className="text-gray-500 text-xs">📱 WhatsApp: +62 811 8555 415 · Telegram: @cscagateway</p>
        </div>
      </div>

    </div>
  );
}
