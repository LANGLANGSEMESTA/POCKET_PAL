import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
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
  const { language } = useLanguage();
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

  const t = {
    liveTag: language === 'en' ? 'Live Mock Exam' : '现场模拟考试',
    title: language === 'en' ? 'Join the Exam Together — Free!' : '一起参加考试——免费！',
    subtitle: language === 'en'
      ? 'Post on IG/TikTok/Threads + tag 3 friends = free CSCA simulation exam with hundreds of participants simultaneously'
      : '在IG/TikTok/Threads发帖 + 标记3位朋友 = 与数百名参与者同时免费参加CSCA模拟考试',
    upcoming: language === 'en' ? 'Upcoming' : '即将开始',
    live: language === 'en' ? 'Live Now' : '进行中',
    ended: language === 'en' ? 'Ended' : '已结束',
    slotLabel: language === 'en' ? 'Participant slots' : '参与名额',
    slotFull: language === 'en' ? 'This batch is full' : '本批次已满',
    slotFullSub: language === 'en' ? 'Register for next batch — or ' : '注册下一批次——或',
    viewPackage: language === 'en' ? 'see packages from Rp20,000' : '查看套餐',
    registerFree: language === 'en' ? 'Register Free' : '免费报名',
    registered: language === 'en' ? "You're registered! Be on time." : '您已报名！请准时参加。',
    startIn: language === 'en' ? 'Starts in' : '距开始',
    mins: language === 'en' ? 'minutes' : '分钟',
    step1title: language === 'en' ? 'Download frame' : '下载框架',
    step1desc: language === 'en' ? 'Get the CSCA Gateway frame from the registration page' : '从注册页面获取CSCA Gateway框架',
    step2title: language === 'en' ? 'Post + tag 3 friends' : '发帖 + 标记3位朋友',
    step2desc: language === 'en' ? 'Photo with frame → post on IG/TikTok/Threads + tag 3 friends + @cscagateway' : '使用框架拍照 → 发布到IG/TikTok/Threads + 标记3位朋友 + @cscagateway',
    step3title: language === 'en' ? 'Submit link → join exam' : '提交链接 → 参加考试',
    step3desc: language === 'en' ? 'Paste post link → get free exam access immediately' : '粘贴帖子链接 → 立即获得免费考试访问权限',
    modalTitle: language === 'en' ? 'Register Live Mock Exam' : '报名现场模拟考试',
    howTitle: language === 'en' ? 'How to register for free:' : '如何免费报名：',
    how1: language === 'en' ? 'Download CSCA Gateway frame' : '下载CSCA Gateway框架',
    how2: language === 'en' ? 'Take a photo using the frame' : '使用框架拍照',
    how3: language === 'en' ? 'Post on IG/TikTok/Threads with #CSCAGateway' : '在IG/TikTok/Threads发帖，附上#CSCAGateway',
    how4: language === 'en' ? 'Tag at least 3 friends + follow @cscagateway' : '标记至少3位朋友 + 关注@cscagateway',
    how5: language === 'en' ? 'Paste post link below' : '在下方粘贴帖子链接',
    downloadFrame: language === 'en' ? 'Download CSCA Gateway Frame' : '下载CSCA Gateway框架',
    linkLabel: language === 'en' ? 'IG/TikTok/Threads post link *' : 'IG/TikTok/Threads帖子链接 *',
    linkPlaceholder: 'https://www.instagram.com/p/...',
    checkLabel: language === 'en' ? 'I have posted with the CSCA frame, tagged at least 3 friends, and followed @cscagateway' : '我已使用CSCA框架发帖，标记了至少3位朋友，并关注了@cscagateway',
    cancel: language === 'en' ? 'Cancel' : '取消',
    registerNow: language === 'en' ? 'Register Now' : '立即报名',
    registering: language === 'en' ? 'Registering...' : '报名中...',
    errLink: language === 'en' ? 'Post link is required.' : '帖子链接为必填项。',
    errTag: language === 'en' ? 'Please check the confirmation first.' : '请先勾选确认。',
    errHttp: language === 'en' ? 'Link must start with http:// or https://' : '链接必须以http://或https://开头',
    errDup: language === 'en' ? 'You are already registered for this event.' : '您已报名参加此活动。',
    errFail: language === 'en' ? 'Registration failed. Please try again.' : '报名失败，请重试。',
    duration: language === 'en' ? '60 min · 48 questions' : '60分钟 · 48道题',
  };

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
    if (s === 'live') return { label: t.live, color: 'bg-green-100 text-green-700' };
    if (s === 'upcoming') return { label: t.upcoming, color: 'bg-blue-100 text-blue-700' };
    return { label: t.ended, color: 'bg-gray-100 text-gray-500' };
  };

  const formatDate = (iso: string) => new Date(iso).toLocaleString(language === 'en' ? 'en-US' : 'zh-CN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  const getCountdown = (iso: string) => {
    const diff = new Date(iso).getTime() - new Date().getTime();
    if (diff <= 0) return null;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    if (language === 'en') {
      if (days > 0) return `${days} days ${hours} hours`;
      if (hours > 0) return `${hours} hours ${mins} min`;
      return `${mins} min`;
    } else {
      if (days > 0) return `${days}天${hours}小时`;
      if (hours > 0) return `${hours}小时${mins}分钟`;
      return `${mins}分钟`;
    }
  };

  const handleOpenModal = (event: MockExamEvent) => {
    if (!user) { onNavigateRegister?.(); return; }
    setSelectedEvent(event); setSocialLink(''); setCheckedTag(false); setError(''); setShowModal(true);
  };

  const handleRegister = async () => {
    if (!selectedEvent || !user) return;
    if (!socialLink.trim()) { setError(t.errLink); return; }
    if (!checkedTag) { setError(t.errTag); return; }
    if (!socialLink.startsWith('http')) { setError(t.errHttp); return; }
    setSubmitting(true); setError('');
    try {
      const { error: insertError } = await supabase.from('mock_exam_registrations').insert({ event_id: selectedEvent.id, user_id: user.id, social_post_link: socialLink.trim() });
      if (insertError) { if (insertError.code === '23505') setError(t.errDup); else throw insertError; return; }
      setSuccessEvent(selectedEvent.id);
      setRegisteredEvents(prev => new Set([...prev, selectedEvent.id]));
      setParticipantCounts(prev => ({ ...prev, [selectedEvent.id]: (prev[selectedEvent.id] || 0) + 1 }));
      setShowModal(false);
    } catch { setError(t.errFail); } finally { setSubmitting(false); }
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
                <span className="text-red-300 text-sm font-semibold">{t.liveTag}</span>
              </div>
              <h2 className="text-4xl font-bold text-white mb-4">{t.title}</h2>
              <p className="text-xl text-gray-300 max-w-2xl mx-auto">{t.subtitle}</p>
            </div>
          </div>
        )}
        <div className={compact ? '' : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'}>
          {compact && (
            <div className="flex items-center gap-2 mb-4">
              <Trophy className="w-5 h-5 text-[#D4AF37]" />
              <h3 className="font-bold text-lg text-[#212121]">{t.liveTag}</h3>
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
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{t.duration}</span>
                  </div>
                  {countdown && <div className="flex items-center gap-1.5 mb-3 text-xs font-semibold text-amber-500"><Clock className="w-3.5 h-3.5" />{t.startIn} {countdown}</div>}
                  <div className="mb-4">
                    <div className="flex justify-between items-center mb-1.5">
                      <div className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-gray-400" /><span className={`text-xs font-medium ${compact ? 'text-gray-500' : 'text-gray-300'}`}>{t.slotLabel}</span></div>
                      <span className={`text-xs font-bold ${isFull ? 'text-red-500' : slotPct >= 80 ? 'text-orange-500' : compact ? 'text-gray-600' : 'text-white'}`}>{count}/{event.max_participants}</span>
                    </div>
                    <div className={`w-full h-1.5 rounded-full overflow-hidden ${compact ? 'bg-gray-100' : 'bg-white/10'}`}>
                      <div className={`h-full rounded-full transition-all ${isFull ? 'bg-red-500' : slotPct >= 80 ? 'bg-orange-400' : 'bg-[#D4AF37]'}`} style={{ width: `${slotPct}%` }} />
                    </div>
                  </div>
                  {isRegistered || successEvent === event.id ? (
                    <div className="flex items-center gap-2 px-4 py-2.5 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm font-semibold"><Check className="w-4 h-4" />{t.registered}</div>
                  ) : isFull ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 px-4 py-2.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm font-semibold"><AlertCircle className="w-4 h-4" />{t.slotFull}</div>
                      <p className="text-xs text-gray-400 text-center">{t.slotFullSub} <button onClick={onNavigatePricing} className="text-[#C62828] font-semibold hover:underline">{t.viewPackage}</button></p>
                    </div>
                  ) : (
                    <button onClick={() => handleOpenModal(event)} className="w-full flex items-center justify-center gap-2 py-2.5 bg-[#C62828] text-white rounded-xl font-semibold text-sm hover:bg-[#A61F1F] transition-all">
                      <Trophy className="w-4 h-4" />{t.registerFree}<ChevronRight className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {!compact && (
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { step: '1', title: t.step1title, desc: t.step1desc },
                { step: '2', title: t.step2title, desc: t.step2desc },
                { step: '3', title: t.step3title, desc: t.step3desc },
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
              <h3 className="font-bold text-lg text-[#212121]">{t.modalTitle}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 mb-5">
              <div className="font-semibold text-[#212121] mb-1">{selectedEvent.title}</div>
              <div className="text-sm text-gray-500">{selectedEvent.subject} · {selectedEvent.language_mode === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}</div>
              <div className="text-sm text-gray-500">{formatDate(selectedEvent.starts_at)}</div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5">
              <div className="font-semibold text-amber-800 text-sm mb-2">{t.howTitle}</div>
              <ol className="text-sm text-amber-700 space-y-1.5 list-decimal list-inside">
                <li>{t.how1}</li>
                <li>{t.how2}</li>
                <li>{t.how3}</li>
                <li>{t.how4}</li>
                <li>{t.how5}</li>
              </ol>
              <a href="/CSCA-Gateway-MockExam-Frame.png" download className="mt-3 flex items-center gap-2 text-sm text-amber-800 font-semibold hover:underline">
                <ExternalLink className="w-4 h-4" />{t.downloadFrame}
              </a>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">{t.linkLabel}</label>
              <input type="url" value={socialLink} onChange={e => setSocialLink(e.target.value)} placeholder={t.linkPlaceholder} className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:border-[#C62828]" />
            </div>
            <label className="flex items-start gap-3 mb-5 cursor-pointer">
              <input type="checkbox" checked={checkedTag} onChange={e => setCheckedTag(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#C62828]" />
              <span className="text-sm text-gray-600">{t.checkLabel}</span>
            </label>
            {error && <div className="mb-4 px-3 py-2.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">{error}</div>}
            <div className="flex gap-3">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-semibold">{t.cancel}</button>
              <button onClick={handleRegister} disabled={submitting} className="flex-1 py-2.5 bg-[#C62828] text-white rounded-xl text-sm font-semibold hover:bg-[#A61F1F] disabled:opacity-50">{submitting ? t.registering : t.registerNow}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
