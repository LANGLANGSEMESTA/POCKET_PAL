import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { Trophy, Users, Clock, Calendar, ChevronRight, X, Check, AlertCircle, ExternalLink } from 'lucide-react';

interface MockExamEvent {
  id: string;
  title: string;
  description: string | null;
  subject: string;
  language_mode: string;
  starts_at: string;
  ends_at: string;
  max_participants: number;
  is_active: boolean;
}

interface MockExamSectionProps {
  onNavigateRegister?: () => void;
  onNavigatePricing?: () => void;
  compact?: boolean;
}

export function MockExamSection({ onNavigateRegister, onNavigatePricing, compact = false }: MockExamSectionProps) {
  const { user } = useAuth();
  const [events, setEvents] = useState<MockExamEvent[]>([]);
  const [participantCounts, setParticipantCounts] = useState<Record<string, number>>({});
  const [registeredEvents, setRegisteredEvents] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<MockExamEvent | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [socialLink, setSocialLink] = useState('');
  const [checkedTag, setCheckedTag] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successEvent, setSuccessEvent] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => { loadEvents(); }, [user]);

  const loadEvents = async () => {
    setLoading(true);
    const { data } = await supabase.from('mock_exam_events').select('*').eq('is_active', true).order('starts_at', { ascending: true });
    if (data) {
      const now = new Date();
      const upcoming = data.filter(e => new Date(e.ends_at) > now);
      setEvents(upcoming);
      const counts: Record<string, number> = {};
      for (const event of upcoming) {
        const { count } = await supabase.from('mock_exam_registrations').select('*', { count: 'exact', head: true }).eq('event_id', event.id);
        counts[event.id] = count || 0;
      }
      setParticipantCounts(counts);
      if (user) {
        const { data: regs } = await supabase.from('mock_exam_registrations').select('event_id').eq('user_id', user.id);
        if (regs) setRegisteredEvents(new Set(regs.map(r => r.event_id)));
      }
    }
    setLoading(false);
  };

  const getStatus = (event: MockExamEvent) => {
    const now = new Date(); const start = new Date(event.starts_at); const end = new Date(event.ends_at);
    if (now < start) return 'upcoming';
    if (now >= start && now <= end) return 'live';
    return 'ended';
  };

  const getStatusLabel = (event: MockExamEvent) => {
    const s = getStatus(event);
    if (s === 'live') return { label: 'Sedang Berlangsung', color: 'bg-green-100 text-green-700' };
    if (s === 'upcoming') return { label: 'Akan Datang', color: 'bg-blue-100 text-blue-700' };
    return { label: 'Selesai', color: 'bg-gray-100 text-gray-500' };
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const getCountdown = (iso: string) => {
    const diff = new Date(iso).getTime() - new Date().getTime();
    if (diff <= 0) return null;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (days > 0) return `${days} hari ${hours} jam lagi`;
    if (hours > 0) return `${hours} jam ${mins} menit lagi`;
    return `${mins} menit lagi`;
  };

  const handleOpenModal = (event: MockExamEvent) => {
    if (!user) { onNavigateRegister?.(); return; }
    setSelectedEvent(event); setSocialLink(''); setCheckedTag(false); setError(''); setShowModal(true);
  };

  const handleRegister = async () => {
    if (!selectedEvent || !user) return;
    if (!socialLink.trim()) { setError('Link post wajib diisi.'); return; }
    if (!checkedTag) { setError('Centang konfirmasi tag 3 teman terlebih dahulu.'); return; }
    if (!socialLink.startsWith('http')) { setError('Link harus dimulai dengan http:// atau https://'); return; }
    setSubmitting(true); setError('');
    try {
      const { error: insertError } = await supabase.from('mock_exam_registrations').insert({ event_id: selectedEvent.id, user_id: user.id, social_post_link: socialLink.trim() });
      if (insertError) { if (insertError.code === '23505') setError('Kamu sudah terdaftar di event ini.'); else throw insertError; return; }
      setSuccessEvent(selectedEvent.id);
      setRegisteredEvents(prev => new Set([...prev, selectedEvent.id]));
      setParticipantCounts(prev => ({ ...prev, [selectedEvent.id]: (prev[selectedEvent.id] || 0) + 1 }));
      setShowModal(false);
    } catch { setError('Gagal mendaftar. Coba lagi.'); } finally { setSubmitting(false); }
  };

  if (loading) return null;
  if (events.length === 0) return null;

  return (
    <>
      <div className={compact ? 'space-y-4' : 'py-20 bg-gradient-to-br from-[#1a0a0a] to-[#2d1010]'}>
        {!compact && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-red-900/50 border border-red-500/30 rounded-full mb-4">
                <span className="w-2 h-2 bg-red-400 rounded-full animate-pulse"></span>
                <span className="text-red-300 text-sm font-semibold">Live Mock Exam</span>
              </div>
              <h2 className="text-4xl font-bold text-white mb-4">Ikut Ujian Bareng — Gratis!</h2>
              <p className="text-xl text-gray-300 max-w-2xl mx-auto">Posting di IG/TikTok/Threads + tag 3 teman = akses ujian simulasi CSCA gratis bersama ratusan peserta serentak</p>
            </div>
          </div>
        )}
        <div className={compact ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'}>
          {compact && (
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="w-5 h-5 text-[#D4AF37]" />
              <h3 className="font-bold text-lg text-[#212121]">Live Mock Exam</h3>
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse ml-1"></span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map(event => {
              const count = participantCounts[event.id] || 0;
              const isFull = count >= event.max_participants;
              const isRegistered = registeredEvents.has(event.id);
              const status = getStatusLabel(event);
              const countdown = getStatus(event) === 'upcoming' ? getCountdown(event.starts_at) : null;
              const slotPct = Math.min(100, Math.round((count / event.max_participants) * 100));
              return (
                <div key={event.id} className={`rounded-2xl border p-5 ${compact ? 'bg-white border-gray-200' : 'bg-white/10 backdrop-blur-sm border-white/10'}`}>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${status.color}`}>{status.label}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${compact ? 'bg-gray-100 text-gray-600' : 'bg-white/10 text-white'}`}>{event.subject}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${compact ? 'bg-gray-100 text-gray-600' : 'bg-white/10 text-white'}`}>{event.language_mode === 'CN' ? '🇨🇳 CN' : '🌍 EN'}</span>
                      </div>
                      <h4 className={`font-bold text-base ${compact ? 'text-[#212121]' : 'text-white'}`}>{event.title}</h4>
                      {event.description && <p className={`text-sm mt-0.5 ${compact ? 'text-gray-500' : 'text-gray-300'}`}>{event.description}</p>}
                    </div>
                  </div>
                  <div className={`flex items-center gap-4 text-xs mb-3 ${compact ? 'text-gray-500' : 'text-gray-300'}`}>
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{formatDate(event.starts_at)}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />60 menit · 48 soal</span>
                  </div>
                  {countdown && <div className="flex items-center gap-1.5 mb-3 text-xs font-semibold text-amber-500"><Clock className="w-3.5 h-3.5" />Mulai dalam {countdown}</div>}
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-1.5">
                      <div className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-gray-400" /><span className={`text-xs font-medium ${compact ? 'text-gray-500' : 'text-gray-300'}`}>Slot peserta</span></div>
                      <span className={`text-xs font-bold ${isFull ? 'text-red-500' : slotPct >= 80 ? 'text-orange-500' : compact ? 'text-gray-600' : 'text-white'}`}>{count}/{event.max_participants} terisi</span>
                    </div>
                    <div className={`w-full h-1.5 rounded-full overflow-hidden ${compact ? 'bg-gray-100' : 'bg-white/10'}`}>
                      <div className={`h-full rounded-full transition-all ${isFull ? 'bg-red-500' : slotPct >= 80 ? 'bg-orange-400' : 'bg-[#D4AF37]'}`} style={{ width: `${slotPct}%` }} />
                    </div>
                  </div>
                  {isRegistered || successEvent === event.id ? (
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm font-semibold"><Check className="w-4 h-4" />Kamu sudah terdaftar! Hadir tepat waktu.</div>
                  ) : isFull ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-4 py-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-semibold"><AlertCircle className="w-4 h-4" />Kuota gelombang ini penuh</div>
                      <p className="text-xs text-gray-400 text-center">Daftar gelombang berikutnya — atau <button onClick={onNavigatePricing} className="text-[#C62828] font-semibold hover:underline">lihat paket mulai Rp20.000</button> untuk akses kapan saja</p>
                    </div>
                  ) : (
                    <button onClick={() => handleOpenModal(event)} className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#C62828] text-white rounded-xl font-semibold text-sm hover:bg-[#A61F1F] transition-all">
                      <Trophy className="w-4 h-4" />Daftar Gratis<ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {!compact && (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { step: '1', title: 'Download frame', desc: 'Ambil frame CSCA Gateway dari halaman registrasi' },
                { step: '2', title: 'Posting + tag 3 teman', desc: 'Foto pakai frame → posting di IG/TikTok/Threads + tag 3 teman + @cscagateway' },
                { step: '3', title: 'Submit link → ikut ujian', desc: 'Paste link post → langsung dapat akses ujian gratis' },
              ].map(s => (
                <div key={s.step} className="flex items-start gap-3 bg-white/5 rounded-xl p-4 border border-white/10">
                  <div className="w-8 h-8 rounded-full bg-[#D4AF37] text-[#1a0a0a] flex items-center justify-center font-bold text-sm flex-shrink-0">{s.step}</div>
                  <div><div className="text-white font-semibold text-sm mb-0.5">{s.title}</div><div className="text-gray-400 text-xs leading-relaxed">{s.desc}</div></div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      {showModal && selectedEvent && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg text-[#212121]">Daftar Live Mock Exam</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 mb-5">
              <div className="font-semibold text-[#212121] mb-1">{selectedEvent.title}</div>
              <div className="text-sm text-gray-500">{selectedEvent.subject} · {selectedEvent.language_mode === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}</div>
              <div className="text-sm text-gray-500">{formatDate(selectedEvent.starts_at)}</div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5">
              <div className="font-semibold text-amber-800 text-sm mb-2">Cara daftar gratis:</div>
              <ol className="text-sm text-amber-700 space-y-1.5 list-decimal list-inside">
                <li>Download frame CSCA Gateway</li>
                <li>Foto diri pakai frame tersebut</li>
                <li>Posting di IG/TikTok/Threads dengan caption #CSCAGateway</li>
                <li>Tag minimal 3 teman + follow @cscagateway</li>
                <li>Paste link post di bawah ini</li>
              </ol>
              <a href="/CSCA-Gateway-MockExam-Frame.png" download className="mt-3 flex items-center gap-2 text-sm text-amber-800 font-semibold hover:underline">
                <ExternalLink className="w-4 h-4" />Download Frame CSCA Gateway
              </a>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Link post IG/TikTok/Threads *</label>
              <input type="url" value={socialLink} onChange={e => setSocialLink(e.target.value)} placeholder="https://www.instagram.com/p/..." className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828]" />
            </div>
            <label className="flex items-start gap-3 mb-5 cursor-pointer">
              <input type="checkbox" checked={checkedTag} onChange={e => setCheckedTag(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#C62828]" />
              <span className="text-sm text-gray-600">Saya sudah posting dengan frame CSCA, tag minimal 3 teman, dan follow @cscagateway</span>
            </label>
            {error && <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">{error}</div>}
            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-semibold">Batal</button>
              <button onClick={handleRegister} disabled={submitting} className="flex-1 py-2.5 bg-[#C62828] text-white rounded-xl text-sm font-semibold hover:bg-[#A61F1F] disabled:opacity-50">{submitting ? 'Mendaftar...' : 'Daftar Sekarang'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
