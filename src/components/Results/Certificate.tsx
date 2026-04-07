import { useEffect, useRef, useState } from 'react';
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
  { min: 90, max: 100, name: 'MASTER',       zh: '卓越',   subtitle: 'Certificate of Excellence',    bg: ['#1a0f00', '#2d1a00'], accent: '#FFD700', border: '#B8860B', badge: '#8B6914' },
  { min: 75, max: 89,  name: 'ADVANCED',     zh: '优秀',   subtitle: 'Certificate of Achievement',   bg: ['#001208', '#001f0e'], accent: '#4ade80', border: '#16a34a', badge: '#15803d' },
  { min: 60, max: 74,  name: 'INTERMEDIATE', zh: '良好',   subtitle: 'Certificate of Completion',    bg: ['#000d1a', '#001433'], accent: '#60a5fa', border: '#2563eb', badge: '#1d4ed8' },
  { min: 40, max: 59,  name: 'BEGINNER',     zh: '进步',   subtitle: 'Certificate of Participation', bg: ['#1a0800', '#2d1000'], accent: '#fb923c', border: '#ea580c', badge: '#c2410c' },
  { min: 0,  max: 39,  name: 'PARTICIPANT',  zh: '参与',   subtitle: 'Certificate of Participation', bg: ['#0f0f0f', '#1a1a1a'], accent: '#9ca3af', border: '#374151', badge: '#374151' },
];

const getTier = (score: number) => TIERS.find(t => score >= t.min && score <= t.max) || TIERS[4];

export function Certificate({ sessionId, subject, score, correctAnswers, totalQuestions, submittedAt }: CertificateProps) {
  const { user } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fullName, setFullName] = useState('');
  const [logoLoaded, setLogoLoaded] = useState(false);
  const logoRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (user) loadName();
    const logo = new Image();
    logo.src = '/LOGO_CSCA-F.png';
    logo.onload = () => { logoRef.current = logo; setLogoLoaded(true); };
    logo.onerror = () => setLogoLoaded(true);
  }, [user]);

  useEffect(() => {
    if (fullName) drawCertificate();
  }, [fullName, logoLoaded]);

  const loadName = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user!.id)
      .maybeSingle();
    setFullName(data?.full_name || user?.email?.split('@')[0] || 'Student');
  };

  const drawCertificate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1000;
    const H = 700;
    canvas.width = W;
    canvas.height = H;

    const tier = getTier(score);

    // ── Background ──
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, tier.bg[0]);
    bgGrad.addColorStop(1, tier.bg[1]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // ── Chinese watermark characters (大) ──
    ctx.save();
    ctx.globalAlpha = 0.04;
    ctx.fillStyle = tier.accent;
    ctx.font = 'bold 320px serif';
    ctx.textAlign = 'center';
    ctx.fillText(tier.zh, W / 2, H / 2 + 120);
    ctx.restore();

    // ── Outer border ──
    ctx.strokeStyle = tier.border;
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, W - 32, H - 32);

    // ── Inner border ──
    ctx.strokeStyle = tier.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    // ── Corner ornaments (Chinese cloud pattern) ──
    drawCornerOrnament(ctx, 40, 40, tier.accent);
    drawCornerOrnament(ctx, W - 40, 40, tier.accent, true);
    drawCornerOrnament(ctx, 40, H - 40, tier.accent, false, true);
    drawCornerOrnament(ctx, W - 40, H - 40, tier.accent, true, true);

    // ── Top decorative line ──
    const lineGrad = ctx.createLinearGradient(0, 0, W, 0);
    lineGrad.addColorStop(0, 'transparent');
    lineGrad.addColorStop(0.3, tier.accent);
    lineGrad.addColorStop(0.7, tier.accent);
    lineGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = lineGrad;
    ctx.fillRect(40, 110, W - 80, 1.5);

    // ── Bottom decorative line ──
    ctx.fillStyle = lineGrad;
    ctx.fillRect(40, H - 110, W - 80, 1.5);

    // ── Logo ──
    if (logoRef.current) {
      const logoSize = 70;
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, 75, logoSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logoRef.current, W / 2 - logoSize / 2, 40, logoSize, logoSize);
      ctx.restore();
    }

    // ── Platform name ──
    ctx.textAlign = 'center';
    ctx.fillStyle = tier.accent;
    ctx.font = 'bold 13px sans-serif';
    ctx.letterSpacing = '4px';
    ctx.fillText('CSCA  GATEWAY', W / 2, 132);
    ctx.letterSpacing = '0px';

    // ── Chinese subtitle watermark ──
    ctx.fillStyle = tier.accent;
    ctx.globalAlpha = 0.5;
    ctx.font = '11px serif';
    ctx.fillText('通往中国顶尖大学的桥梁', W / 2, 152);
    ctx.globalAlpha = 1;

    // ── Tier badge ──
    const badgeW = 160;
    const badgeH = 28;
    const badgeX = W / 2 - badgeW / 2;
    ctx.fillStyle = tier.badge;
    roundRect(ctx, badgeX, 165, badgeW, badgeH, 14);
    ctx.fill();
    ctx.strokeStyle = tier.accent;
    ctx.lineWidth = 1;
    roundRect(ctx, badgeX, 165, badgeW, badgeH, 14);
    ctx.stroke();
    ctx.fillStyle = tier.accent;
    ctx.font = 'bold 11px sans-serif';
    ctx.letterSpacing = '3px';
    ctx.fillText(`${tier.zh}  ${tier.name}`, W / 2, 184);
    ctx.letterSpacing = '0px';

    // ── Subtitle ──
    ctx.fillStyle = tier.accent;
    ctx.globalAlpha = 0.7;
    ctx.font = '13px serif';
    ctx.fillText(tier.subtitle, W / 2, 222);
    ctx.globalAlpha = 1;

    // ── "This certifies that" ──
    ctx.fillStyle = tier.accent;
    ctx.globalAlpha = 0.6;
    ctx.font = '13px serif';
    ctx.fillText('This certifies that', W / 2, 258);
    ctx.globalAlpha = 1;

    // ── Name ──
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 38px serif';
    ctx.fillText(fullName, W / 2, 305);

    // ── Name underline ──
    const nw = ctx.measureText(fullName).width;
    const lineGrad2 = ctx.createLinearGradient(W / 2 - nw / 2, 0, W / 2 + nw / 2, 0);
    lineGrad2.addColorStop(0, 'transparent');
    lineGrad2.addColorStop(0.5, tier.accent);
    lineGrad2.addColorStop(1, 'transparent');
    ctx.fillStyle = lineGrad2;
    ctx.fillRect(W / 2 - nw / 2, 312, nw, 1.5);

    // ── Has completed ──
    ctx.fillStyle = tier.accent;
    ctx.globalAlpha = 0.6;
    ctx.font = '13px serif';
    ctx.fillText('has successfully completed the', W / 2, 345);
    ctx.globalAlpha = 1;

    // ── Subject ──
    ctx.fillStyle = tier.accent;
    ctx.font = 'bold 20px serif';
    ctx.fillText(`CSCA ${subject} Readiness Assessment`, W / 2, 378);

    // ── Score card ──
    const cardW = 360;
    const cardH = 100;
    const cardX = W / 2 - cardW / 2;
    const cardY = 400;

    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    roundRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.fill();
    ctx.strokeStyle = tier.border;
    ctx.lineWidth = 1.5;
    roundRect(ctx, cardX, cardY, cardW, cardH, 12);
    ctx.stroke();

    // Score
    ctx.fillStyle = tier.accent;
    ctx.font = 'bold 52px sans-serif';
    ctx.fillText(`${score}`, W / 2 - 60, cardY + 65);

    ctx.fillStyle = tier.accent;
    ctx.globalAlpha = 0.5;
    ctx.font = '18px sans-serif';
    ctx.fillText('/100', W / 2 + 30, cardY + 65);
    ctx.globalAlpha = 1;

    ctx.fillStyle = tier.accent;
    ctx.globalAlpha = 0.5;
    ctx.font = '12px sans-serif';
    ctx.fillText(`${correctAnswers} of ${totalQuestions} correct`, W / 2, cardY + 88);
    ctx.globalAlpha = 1;

    // ── Date & ID ──
    const dateStr = submittedAt
      ? new Date(submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    ctx.fillStyle = tier.accent;
    ctx.globalAlpha = 0.5;
    ctx.font = '11px sans-serif';
    ctx.fillText(`${dateStr}  ·  Certificate ID: ${sessionId.slice(0, 8).toUpperCase()}`, W / 2, 524);
    ctx.globalAlpha = 1;

    // ── Footer ──
    ctx.fillStyle = tier.accent;
    ctx.globalAlpha = 0.4;
    ctx.font = '10px sans-serif';
    ctx.letterSpacing = '2px';
    ctx.fillText('CSCAGATEWAY.COM  ·  清华大学  北京大学  C9联盟', W / 2, H - 45);
    ctx.letterSpacing = '0px';
    ctx.globalAlpha = 1;
  };

  const drawCornerOrnament = (
    ctx: CanvasRenderingContext2D,
    x: number, y: number,
    color: string,
    flipX = false,
    flipY = false
  ) => {
    ctx.save();
    ctx.translate(x, y);
    if (flipX) ctx.scale(-1, 1);
    if (flipY) ctx.scale(1, -1);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(0, 20); ctx.lineTo(0, 0); ctx.lineTo(20, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8, 8, 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };

  const roundRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `CSCA-Certificate-${subject}-${getTier(score).name}-${fullName.replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `CSCA-Certificate.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `My CSCA ${subject} Certificate — ${getTier(score).name}`,
          text: `I scored ${score}/100 on CSCA ${subject} and achieved ${getTier(score).name} tier! 🎓`,
          files: [file],
        });
      } else {
        handleDownload();
      }
    });
  };

  const tier = getTier(score);

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-[#212121] text-xl flex items-center gap-2">
          🎓 Your Certificate
        </h3>
        <span className="px-3 py-1 rounded-full text-xs font-bold"
          style={{ background: tier.badge, color: tier.accent }}>
          {tier.zh} {tier.name}
        </span>
      </div>

      <div className="w-full overflow-x-auto mb-5">
        <canvas
          ref={canvasRef}
          className="rounded-xl border border-gray-200 max-w-full"
          style={{ display: 'block', margin: '0 auto' }}
        />
      </div>

      <div className="flex flex-wrap gap-3 justify-center">
        <button onClick={handleDownload}
          className="px-6 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-all">
          ⬇️ Download PNG
        </button>
        <button onClick={handleShare}
          className="px-6 py-3 bg-[#D4AF37] text-white rounded-xl font-semibold hover:opacity-90 transition-all">
          📤 Share
        </button>
        <button onClick={() => {
          const text = `I scored ${score}/100 on CSCA ${subject} and achieved ${tier.name} tier! 🎓 Practice at https://cscagateway.com`;
          window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
        }}
          className="px-6 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all">
          📱 WhatsApp
        </button>
      </div>
      <p className="text-xs text-gray-400 text-center mt-3">
        Certificate ID: {sessionId.slice(0, 8).toUpperCase()}
      </p>
    </div>
  );
}