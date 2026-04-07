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
    bg: 'linear-gradient(160deg, #0d0800 0%, #2a1800 50%, #0d0800 100%)',
    accent: '#FFD700', accent2: '#FFA500', border: '#B8860B',
    glow: 'rgba(255,215,0,0.18)', stars: 5,
  },
  {
    min: 75, max: 89,
    name: 'ADVANCED', zh: '优秀', pinyin: 'Yōuxiù',
    subtitle: 'Certificate of Achievement',
    bg: 'linear-gradient(160deg, #001008 0%, #002a14 50%, #001008 100%)',
    accent: '#4ade80', accent2: '#22c55e', border: '#16a34a',
    glow: 'rgba(74,222,128,0.15)', stars: 4,
  },
  {
    min: 60, max: 74,
    name: 'INTERMEDIATE', zh: '良好', pinyin: 'Liánghǎo',
    subtitle: 'Certificate of Completion',
    bg: 'linear-gradient(160deg, #000d1a 0%, #001a3d 50%, #000d1a 100%)',
    accent: '#60a5fa', accent2: '#3b82f6', border: '#2563eb',
    glow: 'rgba(96,165,250,0.15)', stars: 3,
  },
  {
    min: 40, max: 59,
    name: 'BEGINNER', zh: '进步', pinyin: 'Jìnbù',
    subtitle: 'Certificate of Participation',
    bg: 'linear-gradient(160deg, #100500 0%, #2a0e00 50%, #100500 100%)',
    accent: '#fb923c', accent2: '#f97316', border: '#ea580c',
    glow: 'rgba(251,146,60,0.15)', stars: 2,
  },
  {
    min: 0, max: 39,
    name: 'PARTICIPANT', zh: '参与', pinyin: 'Cānyù',
    subtitle: 'Certificate of Participation',
    bg: 'linear-gradient(160deg, #0a0a0a 0%, #1c1c1c 50%, #0a0a0a 100%)',
    accent: '#9ca3af', accent2: '#6b7280', border: '#374151',
    glow: 'rgba(156,163,175,0.08)', stars: 1,
  },
];

const getTier = (score: number) => TIERS.find(t => score >= t.min && score <= t.max) || TIERS[4];

type Format = 'ig' | 'square';

export function Certificate({ sessionId, subject, score, correctAnswers, totalQuestions, submittedAt }: CertificateProps) {
  const { user } = useAuth();
  const certIgRef = useRef<HTMLDivElement>(null);
  const certSqRef = useRef<HTMLDivElement>(null);
  const [fullName, setFullName] = useState('');
  const [downloading, setDownloading] = useState<Format | null>(null);
  const [previewFormat, setPreviewFormat] = useState<Format>('ig');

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

  const handleDownload = async (format: Format) => {
    const ref = format === 'ig' ? certIgRef : certSqRef;
    if (!ref.current) return;
    setDownloading(format);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(ref.current, {
        scale: 3,
        useCORS: true,
        allowTaint: true,
        backgroundColor: null,
        logging: false,
      });
      const link = document.createElement('a');
      const fmt = format === 'ig' ? 'Instagram-4x5' : 'Square-1x1';
      link.download = `CSCA-${tier.name}-${subject}-${fmt}-${fullName.replace(/\s+/g, '-')}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setDownloading(null);
    }
  };

  const handleShare = async () => {
    const ref = previewFormat === 'ig' ? certIgRef : certSqRef;
    if (!ref.current) return;
    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(ref.current, { scale: 2, useCORS: true, allowTaint: true, backgroundColor: null });
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'CSCA-Certificate.png', { type: 'image/png' });
        if (navigator.share && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `CSCA ${subject} — ${tier.name}`,
            text: `I scored ${score}/100 on CSCA ${subject} and achieved ${tier.name} (${tier.zh})! 🎓`,
            files: [file],
          });
        } else {
          handleDownload(previewFormat);
        }
      });
    } catch (err) {
      console.error('Share error:', err);
    }
  };

  // ── Shared certificate content ──
  const CertContent = ({ width, height }: { width: number; height: number }) => {
    const isPortrait = height > width;
    const logoSize = isPortrait ? 72 : 60;
    const nameSize = isPortrait ? 38 : 32;
    const scoreSize = isPortrait ? 56 : 46;
    const subjectSize = isPortrait ? 20 : 17;

    return (
      <div style={{
        width: `${width}px`, height: `${height}px`,
        background: tier.bg,
        position: 'relative', overflow: 'hidden',
        fontFamily: 'Georgia, serif',
      }}>
        {/* Outer border */}
        <div style={{ position: 'absolute', inset: '12px', border: `2px solid ${tier.border}`, borderRadius: '6px', pointerEvents: 'none' }} />
        {/* Inner border */}
        <div style={{ position: 'absolute', inset: '20px', border: `1px solid ${tier.accent}`, opacity: 0.25, borderRadius: '3px', pointerEvents: 'none' }} />

        {/* BIG Chinese watermark */}
        <div style={{
          position: 'absolute', top: '50%', left: '50%',
          transform: 'translate(-50%, -50%)',
          fontSize: isPortrait ? '320px' : '260px',
          fontFamily: 'serif', color: tier.accent, opacity: 0.04,
          userSelect: 'none', lineHeight: 1, whiteSpace: 'nowrap',
        }}>{tier.zh}</div>

        {/* Top glow */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          height: isPortrait ? '280px' : '220px',
          background: `radial-gradient(ellipse at 50% 0%, ${tier.glow} 0%, transparent 70%)`,
        }} />

        {/* Corner ornaments */}
        {[
          { top: '28px', left: '28px', flipX: false, flipY: false },
          { top: '28px', right: '28px', flipX: true, flipY: false },
          { bottom: '28px', left: '28px', flipX: false, flipY: true },
          { bottom: '28px', right: '28px', flipX: true, flipY: true },
        ].map((c, i) => (
          <svg key={i} width="44" height="44" style={{
            position: 'absolute',
            top: c.top, bottom: (c as any).bottom,
            left: (c as any).left, right: (c as any).right,
            opacity: 0.45,
            transform: `scale(${c.flipX ? -1 : 1}, ${c.flipY ? -1 : 1})`,
          }}>
            <path d="M3 41 L3 3 L41 3" fill="none" stroke={tier.accent} strokeWidth="1.5" />
            <circle cx="11" cy="11" r="3.5" fill="none" stroke={tier.accent} strokeWidth="1" />
            <circle cx="11" cy="11" r="1" fill={tier.accent} />
          </svg>
        ))}

        {/* Top decorative line */}
        <div style={{
          position: 'absolute', top: isPortrait ? '128px' : '108px',
          left: '50px', right: '50px', height: '1px',
          background: `linear-gradient(to right, transparent, ${tier.accent}, transparent)`, opacity: 0.5,
        }} />

        {/* Bottom decorative line */}
        <div style={{
          position: 'absolute', bottom: isPortrait ? '118px' : '95px',
          left: '50px', right: '50px', height: '1px',
          background: `linear-gradient(to right, transparent, ${tier.accent}, transparent)`, opacity: 0.5,
        }} />

        {/* Logo */}
        <div style={{
          position: 'absolute', top: '32px', left: '50%',
          transform: 'translateX(-50%)',
        }}>
          <img
            src="/LOGO_CSCA-F.png"
            style={{ width: `${logoSize}px`, height: `${logoSize}px`, borderRadius: '50%', display: 'block' }}
            crossOrigin="anonymous"
            alt="CSCA Gateway"
          />
        </div>

        {/* Platform name */}
        <div style={{
          position: 'absolute',
          top: `${32 + logoSize + 8}px`,
          left: 0, right: 0, textAlign: 'center',
          fontSize: '11px', letterSpacing: '5px',
          color: tier.accent, fontFamily: 'Georgia, serif',
          textTransform: 'uppercase', opacity: 0.85,
        }}>CSCA · GATEWAY</div>

        {/* Tier badge */}
        <div style={{
          position: 'absolute',
          top: `${32 + logoSize + 32}px`,
          left: '50%', transform: 'translateX(-50%)',
          background: 'rgba(0,0,0,0.45)',
          border: `1px solid ${tier.border}`,
          borderRadius: '20px', padding: '5px 22px',
          whiteSpace: 'nowrap',
        }}>
          <span style={{ color: tier.accent, fontSize: '10px', letterSpacing: '3px', fontFamily: 'sans-serif', fontWeight: 'bold' }}>
            {'★ '.repeat(tier.stars).trim()}  {tier.name}
          </span>
        </div>

        {/* Subtitle */}
        <div style={{
          position: 'absolute',
          top: `${32 + logoSize + 70}px`,
          left: 0, right: 0, textAlign: 'center',
          fontSize: '12px', color: tier.accent, opacity: 0.55,
          fontFamily: 'Georgia, serif', fontStyle: 'italic',
        }}>{tier.subtitle}</div>

        {/* This certifies that */}
        <div style={{
          position: 'absolute',
          top: isPortrait ? '290px' : '235px',
          left: 0, right: 0, textAlign: 'center',
          fontSize: '12px', color: tier.accent, opacity: 0.45,
          fontFamily: 'Georgia, serif', fontStyle: 'italic',
        }}>This certifies that</div>

        {/* Name */}
        <div style={{
          position: 'absolute',
          top: isPortrait ? '312px' : '255px',
          left: '40px', right: '40px', textAlign: 'center',
          fontSize: `${nameSize}px`, fontWeight: 'bold',
          color: '#ffffff', fontFamily: 'Georgia, serif',
          letterSpacing: '1px', lineHeight: 1.2,
        }}>{fullName || 'Student Name'}</div>

        {/* Name underline */}
        <div style={{
          position: 'absolute',
          top: isPortrait ? `${312 + nameSize + 12}px` : `${255 + nameSize + 10}px`,
          left: '50%', transform: 'translateX(-50%)',
          width: '280px', height: '1px',
          background: `linear-gradient(to right, transparent, ${tier.accent}, transparent)`,
        }} />

        {/* Has completed */}
        <div style={{
          position: 'absolute',
          top: isPortrait ? `${312 + nameSize + 24}px` : `${255 + nameSize + 22}px`,
          left: 0, right: 0, textAlign: 'center',
          fontSize: '12px', color: tier.accent, opacity: 0.45,
          fontFamily: 'Georgia, serif', fontStyle: 'italic',
        }}>has successfully completed the</div>

        {/* Subject */}
        <div style={{
          position: 'absolute',
          top: isPortrait ? `${312 + nameSize + 46}px` : `${255 + nameSize + 44}px`,
          left: '40px', right: '40px', textAlign: 'center',
          fontSize: `${subjectSize}px`, fontWeight: 'bold',
          color: tier.accent, fontFamily: 'Georgia, serif',
          letterSpacing: '1px',
        }}>{subject} Readiness Assessment</div>

        {/* Score card */}
        <div style={{
          position: 'absolute',
          top: isPortrait ? `${312 + nameSize + 86}px` : `${255 + nameSize + 80}px`,
          left: '50%', transform: 'translateX(-50%)',
          display: 'flex', alignItems: 'center', gap: '20px',
          background: 'rgba(0,0,0,0.35)',
          border: `1px solid ${tier.border}`,
          borderRadius: '10px', padding: '14px 28px',
          whiteSpace: 'nowrap',
        }}>
          {/* Score */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: `${scoreSize}px`, fontWeight: 'bold', color: tier.accent, lineHeight: 1, fontFamily: 'sans-serif' }}>{score}</div>
            <div style={{ fontSize: '10px', color: tier.accent, opacity: 0.5, fontFamily: 'sans-serif' }}>/ 100</div>
          </div>
          <div style={{ width: '1px', height: '55px', background: tier.border, opacity: 0.4 }} />
          {/* Correct */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '14px', fontWeight: 'bold', color: tier.accent, fontFamily: 'sans-serif' }}>{correctAnswers}/{totalQuestions}</div>
            <div style={{ fontSize: '10px', color: tier.accent, opacity: 0.5, fontFamily: 'sans-serif' }}>correct</div>
          </div>
          <div style={{ width: '1px', height: '55px', background: tier.border, opacity: 0.4 }} />
          {/* Chinese tier */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '22px', color: tier.accent, fontFamily: 'serif' }}>{tier.zh}</div>
            <div style={{ fontSize: '10px', color: tier.accent, opacity: 0.5, fontFamily: 'sans-serif' }}>{tier.pinyin}</div>
          </div>
        </div>

        {/* Date & ID */}
        <div style={{
          position: 'absolute', bottom: isPortrait ? '75px' : '60px',
          left: 0, right: 0, textAlign: 'center',
          fontSize: '10px', color: tier.accent, opacity: 0.4,
          fontFamily: 'sans-serif', letterSpacing: '1px',
        }}>{dateStr}  ·  ID: {sessionId.slice(0, 8).toUpperCase()}</div>

        {/* Footer */}
        <div style={{
          position: 'absolute', bottom: isPortrait ? '42px' : '32px',
          left: 0, right: 0, textAlign: 'center',
          fontSize: '10px', color: tier.accent, opacity: 0.28,
          fontFamily: 'sans-serif', letterSpacing: '3px',
        }}>CSCAGATEWAY.COM  ·  清华大学  北京大学  C9联盟高校</div>

      </div>
    );
  };

  // ── Preview scale ──
  const previewScale = 0.45;
  const igW = 1080; const igH = 1350; // 4:5
  const sqW = 1080; const sqH = 1080; // 1:1

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-bold text-[#212121] text-xl">🎓 Your Certificate</h3>
        <span className="px-3 py-1 rounded-full text-xs font-bold"
          style={{ background: tier.border, color: tier.accent }}>
          {tier.zh} {tier.name}
        </span>
      </div>

      {/* Format toggle */}
      <div className="flex gap-2 mb-5 justify-center">
        <button
          onClick={() => setPreviewFormat('ig')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            previewFormat === 'ig' ? 'bg-[#C62828] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          📱 Instagram 4:5
        </button>
        <button
          onClick={() => setPreviewFormat('square')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
            previewFormat === 'square' ? 'bg-[#C62828] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          ⬜ Square 1:1
        </button>
      </div>

      {/* Preview area */}
      <div className="flex justify-center mb-5 overflow-hidden">
        {/* Instagram 4:5 preview */}
        <div style={{ display: previewFormat === 'ig' ? 'block' : 'none' }}>
          <div style={{
            transform: `scale(${previewScale})`,
            transformOrigin: 'top center',
            marginBottom: `${-(igH * (1 - previewScale))}px`,
          }}>
            <div ref={certIgRef}>
              <CertContent width={igW} height={igH} />
            </div>
          </div>
        </div>

        {/* Square 1:1 preview */}
        <div style={{ display: previewFormat === 'square' ? 'block' : 'none' }}>
          <div style={{
            transform: `scale(${previewScale})`,
            transformOrigin: 'top center',
            marginBottom: `${-(sqH * (1 - previewScale))}px`,
          }}>
            <div ref={certSqRef}>
              <CertContent width={sqW} height={sqH} />
            </div>
          </div>
        </div>
      </div>

      {/* Download buttons */}
      <div className="flex flex-wrap gap-3 justify-center mt-4">
        <button
          onClick={() => handleDownload('ig')}
          disabled={downloading === 'ig'}
          className="px-5 py-3 bg-gradient-to-r from-[#C62828] to-[#E53935] text-white rounded-xl font-semibold hover:opacity-90 transition-all disabled:opacity-50 flex items-center gap-2 text-sm"
        >
          {downloading === 'ig' ? '⏳' : '📱'} {downloading === 'ig' ? 'Generating...' : 'Download for Instagram'}
        </button>
        <button
          onClick={() => handleDownload('square')}
          disabled={downloading === 'square'}
          className="px-5 py-3 bg-[#374151] text-white rounded-xl font-semibold hover:bg-[#1f2937] transition-all disabled:opacity-50 flex items-center gap-2 text-sm"
        >
          {downloading === 'square' ? '⏳' : '⬜'} {downloading === 'square' ? 'Generating...' : 'Download Square'}
        </button>
        <button
          onClick={handleShare}
          className="px-5 py-3 bg-[#D4AF37] text-white rounded-xl font-semibold hover:opacity-90 transition-all flex items-center gap-2 text-sm"
        >
          📤 Share
        </button>
        <button
          onClick={() => {
            const text = `I scored ${score}/100 on CSCA ${subject} and achieved ${tier.name} (${tier.zh})! 🎓 Practice at https://cscagateway.com`;
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
          }}
          className="px-5 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all text-sm"
        >
          📱 WhatsApp
        </button>
      </div>

      <p className="text-xs text-gray-400 text-center mt-3">
        Certificate ID: {sessionId.slice(0, 8).toUpperCase()}
      </p>
    </div>
  );
}