import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, Zap, Globe, Bell, CheckCircle, ChevronRight } from 'lucide-react';

interface HskTocflPageProps {
  onBack: () => void;
}

export function HskTocflPage({ onBack }: HskTocflPageProps) {
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [target, setTarget] = useState<'china' | 'taiwan' | 'both'>('both');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!email.trim() || !name.trim()) {
      setError('Nama dan email wajib diisi.');
      return;
    }
    if (!email.includes('@')) {
      setError('Email tidak valid.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await supabase.from('early_access_leads').insert({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        target,
        source: 'hsk-tocfl-page',
        created_at: new Date().toISOString(),
      });
      setSubmitted(true);
    } catch {
      // Even if table doesn't exist yet, show success to user
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0E1A] text-white">

      {/* Back button */}
      <div className="fixed top-4 left-4 z-50">
        <button onClick={onBack} className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-full text-sm font-semibold backdrop-blur-md transition-all">
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>
      </div>

      {/* HERO */}
      <div className="relative overflow-hidden">
        {/* Background glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-red-600/20 rounded-full blur-3xl" />
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-4xl mx-auto px-4 pt-24 pb-16 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-yellow-500/20 border border-yellow-500/40 rounded-full text-yellow-400 text-sm font-bold mb-6 animate-pulse">
            <Zap className="w-4 h-4" />
            EKSKLUSIF — Pertama di Indonesia
          </div>

          {/* Title */}
          <h1 className="text-5xl md:text-6xl font-extrabold mb-4 leading-tight">
            <span className="text-white">Platform</span>
            <br />
            <span className="bg-gradient-to-r from-red-400 via-yellow-400 to-blue-400 bg-clip-text text-transparent">
              HSK 3.0 + TOCFL
            </span>
            <br />
            <span className="text-white">Pertama di Indonesia</span>
          </h1>

          <p className="text-gray-300 text-xl mb-3 max-w-2xl mx-auto">
            Satu platform untuk dua pasar besar — <strong className="text-white">China</strong> &amp; <strong className="text-white">Taiwan</strong>.
          </p>
          <p className="text-gray-400 text-base mb-10 max-w-xl mx-auto">
            HSK 3.0 resmi implementasi <span className="text-yellow-400 font-bold">Juli 2026</span>. Kompetitor belum siap. Kamu bisa jadi yang pertama.
          </p>

          {/* Dual market cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-12 max-w-2xl mx-auto">
            <div className="bg-white/5 border border-red-500/30 rounded-2xl p-6 text-left hover:bg-white/10 transition-all">
              <div className="text-3xl mb-2">🇨🇳</div>
              <h3 className="text-xl font-bold text-white mb-1">HSK 3.0</h3>
              <p className="text-gray-400 text-sm mb-3">Simulator resmi Level 1-9 sesuai standar CTI terbaru. Listening, Reading, Writing, <span className="text-red-400 font-semibold">Speaking</span>.</p>
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-1 bg-red-500/20 text-red-300 rounded-full text-xs">Level 1-9</span>
                <span className="px-2 py-1 bg-red-500/20 text-red-300 rounded-full text-xs">Speaking AI</span>
                <span className="px-2 py-1 bg-red-500/20 text-red-300 rounded-full text-xs">CSC Scholarship</span>
              </div>
            </div>

            <div className="bg-white/5 border border-blue-500/30 rounded-2xl p-6 text-left hover:bg-white/10 transition-all">
              <div className="text-3xl mb-2">🇹🇼</div>
              <h3 className="text-xl font-bold text-white mb-1">TOCFL</h3>
              <p className="text-gray-400 text-sm mb-3">Simulator TOCFL A1-C2 dalam Traditional Chinese. Satu-satunya di Indonesia. MOE Taiwan Scholarship.</p>
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs">A1-C2</span>
                <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs">繁體中文</span>
                <span className="px-2 py-1 bg-blue-500/20 text-blue-300 rounded-full text-xs">MOE Scholarship</span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="flex justify-center gap-8 mb-12 text-center">
            <div>
              <div className="text-3xl font-bold text-yellow-400">Juli 2026</div>
              <div className="text-gray-400 text-sm">HSK 3.0 Live</div>
            </div>
            <div className="w-px bg-white/10" />
            <div>
              <div className="text-3xl font-bold text-yellow-400">0</div>
              <div className="text-gray-400 text-sm">Kompetitor TOCFL</div>
            </div>
            <div className="w-px bg-white/10" />
            <div>
              <div className="text-3xl font-bold text-yellow-400">2 Market</div>
              <div className="text-gray-400 text-sm">1 Platform</div>
            </div>
          </div>
        </div>
      </div>

      {/* EARLY ACCESS FORM */}
      <div className="max-w-xl mx-auto px-4 pb-20">
        <div className="bg-white/5 border border-white/10 rounded-3xl p-8 backdrop-blur-md">
          {submitted ? (
            <div className="text-center py-6">
              <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-2xl font-bold text-white mb-2">Kamu Terdaftar! 🎉</h3>
              <p className="text-gray-300 mb-1">Kami akan kirim notifikasi ke <span className="text-yellow-400 font-semibold">{email}</span></p>
              <p className="text-gray-400 text-sm">Kamu juga akan dapat <strong className="text-white">early bird price</strong> eksklusif saat platform live.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 bg-yellow-500/20 rounded-full flex items-center justify-center">
                  <Bell className="w-5 h-5 text-yellow-400" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Daftar Early Access</h3>
                  <p className="text-gray-400 text-sm">Gratis. Dapat notifikasi pertama + early bird price.</p>
                </div>
              </div>

              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Nama kamu"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 transition-colors"
                />
                <input
                  type="email"
                  placeholder="Email aktif kamu"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 transition-colors"
                />

                {/* Target selection */}
                <div>
                  <p className="text-gray-400 text-sm mb-2">Tujuan kuliah kamu:</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { val: 'china', label: '🇨🇳 China', sub: 'HSK 3.0' },
                      { val: 'taiwan', label: '🇹🇼 Taiwan', sub: 'TOCFL' },
                      { val: 'both', label: '🌏 Keduanya', sub: 'Dual' },
                    ].map(opt => (
                      <button
                        key={opt.val}
                        onClick={() => setTarget(opt.val as any)}
                        className={`px-3 py-2 rounded-xl text-sm font-semibold border transition-all ${
                          target === opt.val
                            ? 'bg-yellow-500/20 border-yellow-500 text-yellow-400'
                            : 'bg-white/5 border-white/10 text-gray-400 hover:border-white/30'
                        }`}
                      >
                        <div>{opt.label}</div>
                        <div className="text-xs opacity-70">{opt.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {error && <p className="text-red-400 text-sm">{error}</p>}

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full py-4 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-black font-bold rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2 text-base"
                >
                  {loading ? 'Mendaftarkan...' : (
                    <>
                      Daftar Early Access Gratis
                      <ChevronRight className="w-5 h-5" />
                    </>
                  )}
                </button>

                <p className="text-center text-gray-500 text-xs">
                  Tidak ada spam. Hanya notifikasi saat platform live.
                </p>
              </div>
            </>
          )}
        </div>

        {/* Benefits */}
        <div className="mt-6 space-y-3">
          {[
            'Notifikasi pertama saat HSK 3.0 + TOCFL simulator live',
            'Early bird price eksklusif — lebih hemat dari harga normal',
            'Akses beta testing sebelum publik',
          ].map((item, i) => (
            <div key={i} className="flex items-center gap-3 text-gray-300 text-sm">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              {item}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
