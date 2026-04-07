import { useRef, useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

interface CertificateProps {
  sessionId: string;
  subject: string;
  score: number;
  predictedScore: number;
  correctAnswers: number;
  totalQuestions: number;
  submittedAt: string | null;
}

const TIERS = [
  {
    min: 90, max: 100,
    name: 'MASTER', zh: '卓越', pinyin: 'Zhuóyuè',
    subtitle: 'Certificate of Excellence',
    bg: 'linear-gradient(135deg, #0d0800 0%, #1a1000 40%, #0d0800 100%)',
    accent: '#FFD700', accent2: '#FFA500', border: '#B8860B',
    glow: 'rgba(255,215,0,0.15)',
    stars: 5,
  },
  {
    min: 75, max: 89,
    name: 'ADVANCED', zh: '优秀', pinyin: 'Yōuxiù',
    subtitle: 'Certificate of Achievement',
    bg: 'linear-gradient(135deg, #001008 0%, #001a0e 40%, #001008 100%)',
    accent: '#4ade80', accent2: '#22c55e', border: '#16a34a',
    glow: 'rgba(74,222,128,0.12)',
    stars: 4,
  },
  {
    min: 60, max: 74,
    name: 'INTERMEDIATE', zh: '良好', pinyin: 'Liánghǎo',
    subtitle: 'Certificate of Completion',
    bg: 'linear-gradient(135deg, #000d1a 0%, #001433 40%, #000d1a 100%)',
    accent: '#60a5fa', accent2: '#3b82f6', border: '#2563eb',
    glow: 'rgba(96,165,250,0.12)',
    stars: 3,
  },
  {
    min: 40, max: 59,
    name: 'BEGINNER', zh: '进步', pinyin: 'Jìnbù',
    subtitle: 'Certificate of Participation',
    bg: 'linear-gradient(135deg, #100500 0%, #1a0800 40%, #100500 100%)',
    accent: '#fb923c', accent2: '#f97316', border: '#ea580c',
    glow: 'rgba(251,146,60,0.12)',
    stars: 2,
  },
  {
    min: 0, max: 39,
    name: 'PARTICIPANT', zh: '参与', pinyin: 'Cānyù',
    subtitle: 'Certificate of Participation',
    bg: 'linear-gradient(135deg, #0a0a0a 0%, #141414 40%, #0a0a0a 100%)',
    accent: '#9ca3af', accent2: '#6b7280', border: '#374151',
    glow: 'rgba(156,163,175,0.08)',
    stars: 1,
  },
];

const getTier = (score: number) => TIERS.find(t => score >= t.min && score <= t.max) || TIERS[4];

export function Certificate({ sessionId, subject, score, correctAnswers, totalQuestions, submittedAt }: CertificateProps) {
  const { user } = useAuth();
  const certRef = useRef<HTMLDivElement>(null);
  const [fullName, setFullName] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (user) loadName();
  }, [user]);

  const loadName = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user!.id)
      .maybeSingle();
    setFullName(data?.full_name || user?.email?.split('@')[0] || 'Student');
  };

  const tier = getTier(score);

  const dateStr = submittedAt
    ? new Date(submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const handleDownload = async () => {
    if (!certRef.current) return;
    setDownloading(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(certRef.current, {
        scale: 3,
        useCORS: true,
        backgroundColor: null,
        logging: false,
      });
      const link = document.createElement('a');
      link.download = `CSCA-${tier.name}-${subject}-${fullName.replace(/\s+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setDownloading(false);
    }
  };

  const handleShare = async () => {
    if (!certRef.current) return;
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(certRef.current, { scale: 2, useCORS: true, backgroundColor: null });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], `CSCA-Certificate.png`, { type: 'image/png' });
        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `CSCA ${subject} — ${tier.name}`,
            text: `I scored ${score}/100 and achieved ${tier.name} on CSCA ${subject}! 🎓`,
            files: [file],
          });
        } else {
          handleDownload();
        }
      });
    } catch (err) {
      console.error('Share error:', err);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-bold text-[#212121] text-xl">🎓 Your Certificate</h3>
        <span className="px-3 py-1 rounded-full text-xs font-bold"
          style={{ background: tier.border, color: tier.accent }}>
          {tier.zh} {tier.name}
        </span>
      </div>

      {/* ── Certificate Design ── */}
      <div ref={certRef} style={{
        width: '800px',
        height: '560px',
        background: tier.bg,
        position: 'relative',
        overflow: 'hidden',
        fontFamily: 'Georgia, serif',
        margin: '0 auto',
        borderRadius: '8px',
      }}>

        {/* Outer border */}
        <div style={{
          position: 'absolute', inset: '10px',
          border: `2px solid ${tier.border}`,
          borderRadius: '4px', pointerEvents: 'none',
        }} />
        {/* Inner border */}
        <div style={{
          position: 'absolute', inset: '18px',
          border: `1px solid ${tier.accent}`,
          opacity: 0.3, borderRadius: '2px', pointerEvents: 'none',
        }} />

        {/* Chinese watermark */}
        <div style={{
          position: 'absolute',
          top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: '280px',
          fontFamily: 'serif',
          color: tier.accent,
          opacity: 0.03,
          userSelect: 'none',
          lineHeight: 1,
        }}>{tier.zh}</div>

        {/* Top glow */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '200px',
          background: `radial-gradient(ellipse at 50% 0%, ${tier.glow} 0%, transparent 70%)`,
        }} />

        {/* Corner ornaments */}
        {[
          { top: '24px', left: '24px', transform: 'none' },
          { top: '24px', right: '24px', transform: 'scaleX(-1)' },
          { bottom: '24px', left: '24px', transform: 'scaleY(-1)' },
          { bottom: '24px', right: '24px', transform: 'scale(-1,-1)' },
        ].map((pos, i) => (
          <svg key={i} width="40" height="40" style={{ position: 'absolute', ...pos, opacity: 0.5 }}>
            <path d={`M2 38 L2 2 L38 2`} fill="none" stroke={tier.accent} strokeWidth="1.5" />
            <circle cx="10" cy="10" r="3" fill="none" stroke={tier.accent} strokeWidth="1" />
          </svg>
        ))}

        {/* Horizontal decorative lines */}
        <div style={{
          position: 'absolute', top: '115px', left: '40px', right: '40px', height: '1px',
          background: `linear-gradient(to right, transparent, ${tier.accent}, transparent)`,
          opacity: 0.5,
        }} />
        <div style={{
          position: 'absolute', bottom: '100px', left: '40px', right: '40px', height: '1px',
          background: `linear-gradient(to right, transparent, ${tier.accent}, transparent)`,
          opacity: 0.5,
        }} />

        {/* Logo */}
        <div style={{ position: 'absolute', top: '28px', left: '50%', transform: 'translateX(-50%)' }}>
          <img
            src="/LOGO_CSCA-F.png"
            style={{ width: '56px', height: '56px', borderRadius: '50%', display: 'block' }}
            crossOrigin="anonymous"
            alt="CSCA Gateway"
          />
        </div>

        {/* Platform name */}
        <div style={{
          position: 'absolute', top: '90px', left: 0, right: 0,
          textAlign: 'center',
          fontFamily: 'Georgia, serif',
          fontSize: '11px',
          letterSpacing: '5px',
          color: tier.accent,
          textTransform: 'uppercase',
          opacity: 0.9,
        }}>CSCA · GATEWAY</div>

        {/* Tier badge */}
        <div style={{
          position: 'absolute', top: '128px', left: '50%', transform: 'translateX(-50%)',
          background: `rgba(0,0,0,0.4)`,
          border: `1px solid ${tier.border}`,
          borderRadius: '20px',
          padding: '4px 20px',
          whiteSpace: 'nowrap',
        }}>
          <span style={{ color: tier.accent, fontSize: '10px', letterSpacing: '4px', fontFamily: 'sans-serif' }}>
            {'★ '.repeat(tier.stars).trim()} {tier.name}
          </span>
        </div>

        {/* Subtitle */}
        <div style={{
          position: 'absolute', top: '168px', left: 0, right: 0,
          textAlign: 'center',
          fontFamily: 'Georgia, serif',
          fontSize: '12px',
          color: tier.accent,
          opacity: 0.6,
          fontStyle: 'italic',
        }}>{tier.subtitle}</div>

        {/* This certifies that */}
        <div style={{
          position: 'absolute', top: '200px', left: 0, right: 0,
          textAlign: 'center', fontSize: '12px',
          color: tier.accent, opacity: 0.5,
          fontFamily: 'Georgia, serif', fontStyle: 'italic',
        }}>This certifies that</div>

        {/* Name */}
        <div style={{
          position: 'absolute', top: '220px', left: '40px', right: '40px',
          textAlign: 'center',
          fontFamily: 'Georgia, serif',
          fontSize: '34px',
          fontWeight: 'bold',
          color: '#ffffff',
          letterSpacing: '1px',
        }}>{fullName || 'Student Name'}</div>

        {/* Name underline */}
        <div style={{
          position: 'absolute', top: '268px', left: '50%', transform: 'translateX(-50%)',
          width: '300px', height: '1px',
          background: `linear-gradient(to right, transparent, ${tier.accent}, transparent)`,
        }} />

        {/* Has completed */}
        <div style={{
          position: 'absolute', top: '280px', left: 0, right: 0,
          textAlign: 'center', fontSize: '12px',
          color: tier.accent, opacity: 0.5,
          fontFamily: 'Georgia, serif', fontStyle: 'italic',
        }}>has successfully completed the</div>

        {/* Subject */}
        <div style={{
          position: 'absolute', top: '302px', left: '40px', right: '40px',
          textAlign: 'center',
          fontFamily: 'Georgia, serif',
          fontSize: '18px',
          fontWeight: 'bold',
          color: tier.accent,
          letterSpacing: '1px',
        }}>CSCA {subject} Readiness Assessment</div>

        {/* Score row */}
        <div style={{
          position: 'absolute', top: '345px', left: '50%', transform: 'translateX(-50%)',
          display: 'flex', alignItems: 'center', gap: '24px',
          background: 'rgba(0,0,0,0.3)',
          border: `1px solid ${tier.border}`,
          borderRadius: '8px',
          padding: '12px 32px',
          whiteSpace: 'nowrap',
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '42px', fontWeight: 'bold', color: tier.accent, lineHeight: 1, fontFamily: 'sans-serif' }}>{score}</div>
            <div style={{ fontSize: '10px', color: tier.accent, opacity: 0.5, fontFamily: 'sans-serif' }}>/ 100</div>
          </div>
          <div style={{ width: '1px', height: '50px', background: tier.border, opacity: 0.4 }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '13px', color: tier.accent, fontFamily: 'sans-serif' }}>{correctAnswers}/{totalQuestions}</div>
            <div style={{ fontSize: '10px', color: tier.accent, opacity: 0.5, fontFamily: 'sans-serif' }}>correct</div>
          </div>
          <div style={{ width: '1px', height: '50px', background: tier.border, opacity: 0.4 }} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '16px', color: tier.accent, fontFamily: 'serif' }}>{tier.zh}</div>
            <div style={{ fontSize: '10px', color: tier.accent, opacity: 0.5, fontFamily: 'sans-serif' }}>{tier.pinyin}</div>
          </div>
        </div>

        {/* Date & ID */}
        <div style={{
          position: 'absolute', bottom: '62px', left: 0, right: 0,
          textAlign: 'center', fontSize: '10px',
          color: tier.accent, opacity: 0.4,
          fontFamily: 'sans-serif', letterSpacing: '1px',
        }}>{dateStr}  ·  ID: {sessionId.slice(0, 8).toUpperCase()}</div>

        {/* Footer */}
        <div style={{
          position: 'absolute', bottom: '30px', left: 0, right: 0,
          textAlign: 'center', fontSize: '10px',
          color: tier.accent, opacity: 0.3,
          fontFamily: 'sans-serif', letterSpacing: '3px',
        }}>CSCAGATEWAY.COM  ·  清华大学  北京大学  C9联盟高校</div>

      </div>

      {/* Responsive wrapper */}
      <style>{`
        .cert-outer { overflow-x: auto; margin: 0 -8px; }
        @media (max-width: 860px) {
          .cert-inner { transform: scale(0.85); transform-origin: top center; margin-bottom: -84px; }
        }
        @media (max-width: 680px) {
          .cert-inner { transform: scale(0.65); transform-origin: top center; margin-bottom: -196px; }
        }
      `}</style>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 justify-center mt-5">
        <button onClick={handleDownload} disabled={downloading}
          className="px-6 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-all disabled:opacity-50 flex items-center gap-2">
          {downloading ? '⏳ Generating...' : '⬇️ Download PNG'}
        </button>
        <button onClick={handleShare}
          className="px-6 py-3 bg-[#D4AF37] text-white rounded-xl font-semibold hover:opacity-90 transition-all flex items-center gap-2">
          📤 Share
        </button>
        <button onClick={() => {
          const text = `I scored ${score}/100 on CSCA ${subject} and achieved ${tier.name} (${tier.zh}) tier! 🎓 Practice at https://cscagateway.com`;
          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        }}
          className="px-6 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all">
          📱 WhatsApp
        </button>
      </div>
      <p className="text-xs text-gray-400 text-center mt-3">
        Verify at cscagateway.com/verify/{sessionId.slice(0, 8).toUpperCase()}
      </p>
    </div>
  );
}