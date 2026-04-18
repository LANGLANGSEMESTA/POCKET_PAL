import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, Zap, Globe, Bell, CheckCircle, ChevronRight } from 'lucide-react';

interface HskTocflPageProps {
  onBack: () => void;
}

const T = {
  id: {
    back: 'Kembali', badge: 'EKSKLUSIF — Pertama di Indonesia', title1: 'Platform', title2: 'Pertama di Indonesia',
    sub1: 'Satu platform untuk dua pasar besar —', sub2: 'HSK 3.0 resmi implementasi', sub3: 'Juli 2026', sub4: '. Kompetitor belum siap. Kamu bisa jadi yang pertama.',
    hskDesc: 'Simulator resmi Level 1-9 sesuai standar CTI terbaru. Listening, Reading, Writing, Speaking.',
    tocflDesc: 'Simulator TOCFL A1-C2 dalam Traditional Chinese. Satu-satunya di Indonesia. MOE Taiwan Scholarship.',
    stat1: 'HSK 3.0 Live', stat2: 'Kompetitor TOCFL', stat3: '1 Platform',
    formTitle: 'Daftar Early Access', formSub: 'Gratis. Dapat notifikasi pertama + early bird price.',
    namePh: 'Nama kamu', emailPh: 'Email aktif kamu', targetLabel: 'Tujuan kuliah kamu:',
    china: 'China', taiwan: 'Taiwan', both: 'Keduanya',
    submit: 'Daftar Early Access Gratis', loading: 'Mendaftarkan...',
    noSpam: 'Tidak ada spam. Hanya notifikasi saat platform live.',
    errRequired: 'Nama dan email wajib diisi.', errEmail: 'Email tidak valid.',
    successTitle: 'Kamu Terdaftar! 🎉', successSub: 'Kami akan kirim notifikasi ke', successSub2: 'Kamu juga akan dapat', successSub3: 'early bird price', successSub4: 'eksklusif saat platform live.',
    b1: 'Notifikasi pertama saat HSK 3.0 + TOCFL simulator live',
    b2: 'Early bird price eksklusif — lebih hemat dari harga normal',
    b3: 'Akses beta testing sebelum publik',
  },
  en: {
    back: 'Back', badge: 'EXCLUSIVE — First in Indonesia', title1: 'Platform', title2: 'First in Indonesia',
    sub1: 'One platform for two major markets —', sub2: 'HSK 3.0 officially launches', sub3: 'July 2026', sub4: '. Competitors are not ready. You can be first.',
    hskDesc: 'Official simulator Level 1-9 per latest CTI standards. Listening, Reading, Writing, Speaking.',
    tocflDesc: 'TOCFL A1-C2 simulator in Traditional Chinese. The only one in Indonesia. MOE Taiwan Scholarship.',
    stat1: 'HSK 3.0 Live', stat2: 'TOCFL Competitors', stat3: '1 Platform',
    formTitle: 'Register Early Access', formSub: 'Free. Get first notification + early bird price.',
    namePh: 'Your name', emailPh: 'Your active email', targetLabel: 'Your study destination:',
    china: 'China', taiwan: 'Taiwan', both: 'Both',
    submit: 'Register Free Early Access', loading: 'Registering...',
    noSpam: 'No spam. Only notification when platform goes live.',
    errRequired: 'Name and email are required.', errEmail: 'Invalid email.',
    successTitle: 'You\'re Registered! 🎉', successSub: 'We will send notification to', successSub2: 'You will also get an', successSub3: 'early bird price', successSub4: 'exclusive when platform launches.',
    b1: 'First notification when HSK 3.0 + TOCFL simulator is live',
    b2: 'Exclusive early bird price — cheaper than normal price',
    b3: 'Beta testing access before public launch',
  },
  zh: {
    back: '返回', badge: '独家 — 印尼首家', title1: '平台', title2: '印尼首家',
    sub1: '一个平台，两大市场 —', sub2: 'HSK 3.0 正式实施', sub3: '2026年7月', sub4: '。竞争对手尚未准备好。你可以成为第一个。',
    hskDesc: '依据最新CTI标准的官方Level 1-9模拟器。听力、阅读、写作、口语。',
    tocflDesc: 'TOCFL A1-C2繁体中文模拟器。印尼唯一。MOE台湾奖学金。',
    stat1: 'HSK 3.0 上线', stat2: 'TOCFL竞争对手', stat3: '1个平台',
    formTitle: '注册早期访问', formSub: '免费。获得第一通知 + 早鸟价格。',
    namePh: '你的姓名', emailPh: '你的邮箱', targetLabel: '你的留学目标：',
    china: '中国', taiwan: '台湾', both: '两者都要',
    submit: '免费注册早期访问', loading: '注册中...',
    noSpam: '无垃圾邮件。仅在平台上线时通知。',
    errRequired: '姓名和邮箱为必填项。', errEmail: '邮箱无效。',
    successTitle: '注册成功！🎉', successSub: '我们将发送通知至', successSub2: '您还将获得', successSub3: '早鸟价格', successSub4: '平台上线时专属优惠。',
    b1: 'HSK 3.0 + TOCFL模拟器上线时第一时间通知',
    b2: '专属早鸟价格 — 比正常价格更优惠',
    b3: '公开发布前的Beta测试访问权限',
  },
};

export function HskTocflPage({ onBack }: HskTocflPageProps) {
  const [lang, setLang] = useState<'id' | 'en' | 'zh'>('en');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [target, setTarget] = useState<'china' | 'taiwan' | 'both'>('both');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const t = T[lang];

  const handleSubmit = async () => {
    if (!email.trim() || !name.trim()) { setError(t.errRequired); return; }
    if (!email.includes('@')) { setError(t.errEmail); return; }
    setLoading(true); setError('');
    try {
      await supabase.from('early_access_leads').insert({ name: name.trim(), email: email.trim().toLowerCase(), target, source: 'hsk-tocfl-page', lang, created_at: new Date().toISOString() });
      setSubmitted(true);
    } catch { setSubmitted(true); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-white">
      <div className="fixed top-4 left-4 z-50">
        <button onClick={onBack} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-semibold backdrop-blur-md transition-all">
          <ArrowLeft className="w-4 h-4" />{t.back}
        </button>
      </div>
      {/* Language Toggle */}
      <div className="fixed top-4 right-4 z-50 flex gap-1 bg-white/10 backdrop-blur-md rounded-full p-1">
        {(['id','en','zh'] as const).map(l => (
          <button key={l} onClick={() => setLang(l)} className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${lang===l ? 'bg-yellow-500 text-black' : 'text-gray-400 hover:text-white'}`}>
            {l==='id'?'🇮🇩 ID':l==='en'?'🇬🇧 EN':'🇨🇳 ZH'}
          </button>
        ))}
      </div>
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-600/20 rounded-full blur-3xl" />
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-4xl mx-auto px-4 pt-24 pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-500/20 border border-yellow-500/40 rounded-full text-yellow-400 text-sm font-bold mb-6 animate-pulse">
            <Zap className="w-4 h-4" />{t.badge}
          </div>
          <h1 className="text-5xl md:text-6xl font-extrabold mb-4 leading-tight">
            <span className="text-white">{t.title1}</span><br />
            <span className="bg-gradient-to-r from-red-400 via-yellow-400 to-blue-400 bg-clip-text text-transparent">HSK 3.0 + TOCFL</span><br />
            <span className="text-white">{t.title2}</span>
          </h1>
          <p className="text-gray-300 text-xl mb-3 max-w-2xl mx-auto">{t.sub1} <strong className="text-white">China</strong> &amp; <strong className="text-white">Taiwan</strong>.</p>
          <p className="text-gray-400 text-base mb-10 max-w-xl mx-auto">{t.sub2} <span className="text-yellow-400 font-bold">{t.sub3}</span>{t.sub4}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12 max-w-2xl mx-auto">
            <div className="bg-white/5 border border-red-500/30 rounded-2xl p-6 text-left hover:bg-white/10 transition-all">
              <div className="text-3xl mb-2">🇨🇳</div>
              <h3 className="text-xl font-bold text-white mb-1">HSK 3.0</h3>
              <p className="text-gray-400 text-sm mb-3">{t.hskDesc}</p>
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-1 bg-red-500/20 text-red-300 rounded-full text-xs">Level 1-9</span>
                <span className="px-2 py-1 bg-red-500/20 text-red-300 rounded-full text-xs">Speaking AI</span>
                <span className="px-2 py-1 bg-red-500/20 text-red-300 rounded-full text-xs">CSC Scholarship</span>
              </div>
            </div>
            <div className="bg-white/5 border border-blue-500/30 rounded-2xl p-6 text-left hover:bg-white/10 transition-all">
              <div className="text-3xl mb-2">🇹🇼</div>
              <h3 className="text-xl font-bold text-white mb-1">TOCFL</h3>
              <p className="text-gray-400 text-sm mb-3">{t.tocflDesc}</p>
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs">A1-C2</span>
                <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs">繁體中文</span>
                <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs">MOE Scholarship</span>
              </div>
            </div>
          </div>
          <div className="flex justify-center gap-8 mb-12 text-center">
            <div><div className="text-3xl font-bold text-yellow-400">Juli 2026</div><div className="text-gray-400 text-sm">{t.stat1}</div></div>
            <div className="w-px bg-white/10" />
            <div><div className="text-3xl font-bold text-yellow-400">0</div><div className="text-gray-400 text-sm">{t.stat2}</div></div>
            <div className="w-px bg-white/10" />
            <div><div className="text-3xl font-bold text-yellow-400">2 Market</div><div className="text-gray-400 text-sm">{t.stat3}</div></div>
          </div>
        </div>
      </div>
      <div className="max-w-xl mx-auto px-4 pb-20">
        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md">
          {submitted ? (
            <div className="text-center py-6">
              <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-white mb-2">{t.successTitle}</h3>
              <p className="text-gray-300 mb-1">{t.successSub} <span className="text-yellow-400 font-semibold">{email}</span></p>
              <p className="text-gray-400 text-sm">{t.successSub2} <strong className="text-white">{t.successSub3}</strong> {t.successSub4}</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-full flex items-center justify-center"><Bell className="w-5 h-5 text-yellow-400" /></div>
                <div><h3 className="text-xl font-bold text-white">{t.formTitle}</h3><p className="text-gray-400 text-sm">{t.formSub}</p></div>
              </div>
              <div className="space-y-4">
                <input type="text" placeholder={t.namePh} value={name} onChange={e => setName(e.target.value)} className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 transition-colors" />
                <input type="email" placeholder={t.emailPh} value={email} onChange={e => setEmail(e.target.value)} className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 transition-colors" />
                <div>
                  <p className="text-gray-400 text-sm mb-2">{t.targetLabel}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {([['china','🇨🇳',t.china,'HSK 3.0'],['taiwan','🇹🇼',t.taiwan,'TOCFL'],['both','🌏',t.both,'Dual']] as const).map(([val,flag,label,sub]) => (
                      <button key={val} onClick={() => setTarget(val)} className={`px-3 py-2 rounded-xl text-sm font-semibold border transition-all ${target===val?'bg-yellow-500/20 border-yellow-500 text-yellow-400':'bg-white/5 border-white/10 text-gray-400 hover:border-white/30'}`}>
                        <div>{flag} {label}</div><div className="text-xs opacity-70">{sub}</div>
                      </button>
                    ))}
                  </div>
                </div>
                {error && <p className="text-red-400 text-sm">{error}</p>}
                <button onClick={handleSubmit} disabled={loading} className="w-full py-4 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-black font-bold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-base">
                  {loading ? t.loading : <>{t.submit}<ChevronRight className="w-5 h-5" /></>}
                </button>
                <p className="text-center text-gray-500 text-xs">{t.noSpam}</p>
              </div>
            </>
          )}
        </div>
        <div className="mt-6 space-y-3">
          {[t.b1, t.b2, t.b3].map((item, i) => (
            <div key={i} className="flex items-center gap-3 text-gray-300 text-sm"><CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />{item}</div>
          ))}
        </div>
      </div>
    </div>
  );
}

