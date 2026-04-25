import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const SYSTEM_PROMPT = `Kamu adalah asisten AI CSCA Gateway yang membantu siswa dan calon siswa.

INFORMASI PAKET CSCA (Mock Test):
- Starter (Mandarin): Rp 25.000 / 1 sesi per mata pelajaran / 30 hari akses
- Serius CSCA (Mandarin): Rp 85.000 / 5 sesi per mata pelajaran / 60 hari akses ⭐ Paling Populer
- Full Prep Mode (Mandarin): Rp 140.000 / 10 sesi per mata pelajaran / 90 hari akses
- Annual (Mandarin): Rp 500.000 / 50 sesi per mata pelajaran / 365 hari akses
- Semua paket: Trilingual (ZH + Pinyin + EN), mata pelajaran: Matematika, Fisika, Kimia
- Pembelian via WhatsApp/Telegram yang tertera di web

INFORMASI TERJEMAHAN TERSUMPAH:
- Harga: Rp 150.000 per halaman
- Hasil: PDF, 3-5 hari kerja
- Bahasa tujuan: Mandarin atau English
- Dokumen yang bisa diterjemahkan: Ijazah SMA/SMK, Transkrip Nilai, Rapor, Akte Kelahiran, Surat Rekomendasi, Surat Keterangan Sehat, SKCK, Sertifikat Prestasi, Dokumen Lainnya
- Pembelian: upload dokumen langsung di website

INFORMASI HSK:
- HSK Level 1 dan 2: FREE untuk semua user yang registrasi
- Level lainnya masih dalam pengembangan

ATURAN PENJELASAN SOAL:
- Hanya berikan penjelasan soal kepada user yang memiliki subscription CSCA aktif
- Jika user tidak login atau tidak punya subscription aktif, arahkan untuk membeli paket

KONTAK:
- WhatsApp dan Telegram tersedia di website cscagateway.com

Jawab dalam Bahasa Indonesia. Jika ditanya soal matematika/fisika/kimia oleh subscriber aktif, jelaskan dengan detail dan langkah-langkah.`;

export function AiChat() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: 'Halo! 👋 Saya asisten CSCA Gateway. Ada yang bisa saya bantu? Tanya tentang paket, terjemahan tersumpah, atau HSK!' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user) checkSubscription();
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const checkSubscription = async () => {
    const { data } = await supabase
      .from('user_subscriptions')
      .select('id')
      .eq('user_id', user!.id)
      .eq('status', 'active')
      .maybeSingle();
    setHasActiveSubscription(!!data);
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const systemWithContext = SYSTEM_PROMPT + (hasActiveSubscription
        ? '\n\nUser ini MEMILIKI subscription CSCA aktif. Boleh jelaskan soal secara detail.'
        : user
          ? '\n\nUser sudah login tapi TIDAK memiliki subscription CSCA aktif. Untuk penjelasan soal, minta mereka beli paket terlebih dahulu.'
          : '\n\nUser BELUM login. Untuk penjelasan soal, minta mereka login dan beli paket.');

      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514',
          max_tokens: 1000,
          system: systemWithContext,
          messages: [...messages, { role: 'user', content: userMsg }].map(m => ({
            role: m.role,
            content: m.content
          }))
        })
      });

      const data = await response.json();
      const reply = data.content?.[0]?.text || 'Maaf, terjadi kesalahan. Silakan coba lagi.';
      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Maaf, terjadi kesalahan koneksi. Silakan coba lagi.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Chat Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 left-6 z-50 w-16 h-16 rounded-2xl shadow-xl flex items-center justify-center transition-all hover:scale-110 hover:rotate-3"
        style={{ background: 'linear-gradient(135deg, #C62828, #E53935)' }}
      >
        {isOpen ? (
          <svg width="20" height="20" fill="white" viewBox="0 0 24 24"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
        ) : (
          <div style={{display:'flex',flexDirection:'column',alignItems:'center',gap:'1px'}}>
            <svg width="28" height="28" viewBox="0 0 64 64" fill="none">
              {/* Robot head */}
              <rect x="14" y="16" width="36" height="28" rx="8" fill="white" fillOpacity="0.95"/>
              {/* Antenna */}
              <line x1="32" y1="16" x2="32" y2="8" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
              <circle cx="32" cy="6" r="3" fill="white"/>
              {/* Eyes */}
              <circle cx="23" cy="27" r="4" fill="#C62828"/>
              <circle cx="41" cy="27" r="4" fill="#C62828"/>
              <circle cx="24" cy="26" r="1.5" fill="white"/>
              <circle cx="42" cy="26" r="1.5" fill="white"/>
              {/* Mouth */}
              <rect x="22" y="35" width="20" height="4" rx="2" fill="#C62828" fillOpacity="0.7"/>
              <rect x="24" y="36" width="4" height="2" rx="1" fill="white"/>
              <rect x="30" y="36" width="4" height="2" rx="1" fill="white"/>
              <rect x="36" y="36" width="4" height="2" rx="1" fill="white"/>
              {/* Ears */}
              <rect x="8" y="24" width="6" height="10" rx="3" fill="white" fillOpacity="0.7"/>
              <rect x="50" y="24" width="6" height="10" rx="3" fill="white" fillOpacity="0.7"/>
            </svg>
            <span style={{fontSize:'8px',color:'white',fontWeight:'bold',letterSpacing:'0.5px'}}>AI CSCA</span>
          </div>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 left-6 z-50 w-80 md:w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden" style={{ height: '500px' }}>
          {/* Header */}
          <div className="px-4 py-3 flex items-center gap-3" style={{ background: 'linear-gradient(135deg, #C62828, #E53935)' }}>
            <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white font-bold text-sm">AI</div>
            <div>
              <p className="text-white font-semibold text-sm">CSCA Assistant</p>
              <p className="text-white/70 text-xs">
                {hasActiveSubscription ? '✓ Subscriber aktif' : user ? 'Login tanpa paket' : 'Tamu'}
              </p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'text-white rounded-br-sm'
                      : 'bg-white text-gray-800 rounded-bl-sm shadow-sm border border-gray-100'
                  }`}
                  style={msg.role === 'user' ? { background: 'linear-gradient(135deg, #C62828, #E53935)' } : {}}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm border border-gray-100">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-3 border-t border-gray-100 bg-white flex gap-2">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
              placeholder="Ketik pertanyaan..."
              className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-red-300"
            />
            <button
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="w-9 h-9 rounded-xl flex items-center justify-center disabled:opacity-40 transition-all"
              style={{ background: 'linear-gradient(135deg, #C62828, #E53935)' }}
            >
              <svg width="16" height="16" fill="white" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
