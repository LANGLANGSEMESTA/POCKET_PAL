import { useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { useState } from 'react';

interface CertificateProps {
  sessionId: string;
  subject: string;
  score: number;
  predictedScore: number;
  correctAnswers: number;
  totalQuestions: number;
  submittedAt: string | null;
}

export function Certificate({ sessionId, subject, score, predictedScore, correctAnswers, totalQuestions, submittedAt }: CertificateProps) {
  const { user } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fullName, setFullName] = useState('');
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (user) loadName();
  }, [user]);

  useEffect(() => {
    if (fullName) drawCertificate();
  }, [fullName, score]);

  const loadName = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user!.id)
      .maybeSingle();
    setFullName(data?.full_name || user?.email?.split('@')[0] || 'Student');
  };

  const getScoreLabel = (s: number) => {
    if (s >= 80) return { label: 'Excellent', color: '#16a34a' };
    if (s >= 60) return { label: 'Good', color: '#d97706' };
    return { label: 'Keep Practicing', color: '#dc2626' };
  };

  const drawCertificate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 900;
    const H = 636;
    canvas.width = W;
    canvas.height = H;

    // Background
    ctx.fillStyle = '#FFF8E7';
    ctx.fillRect(0, 0, W, H);

    // Border outer
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // Border inner
    ctx.strokeStyle = '#C62828';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Header background
    ctx.fillStyle = '#C62828';
    ctx.fillRect(24, 24, W - 48, 100);

    // Gold accent line
    ctx.fillStyle = '#D4AF37';
    ctx.fillRect(24, 124, W - 48, 6);

    // Platform name
    ctx.fillStyle = '#D4AF37';
    ctx.font = 'bold 32px serif';
    ctx.textAlign = 'center';
    ctx.fillText('CSCA GATEWAY', W / 2, 80);

    // Subtitle
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '14px sans-serif';
    ctx.fillText('Official Exam Readiness Certificate', W / 2, 105);

    // Certificate title
    ctx.fillStyle = '#1a1a1a';
    ctx.font = 'bold 22px serif';
    ctx.fillText('CERTIFICATE OF COMPLETION', W / 2, 175);

    // This certifies that
    ctx.fillStyle = '#555';
    ctx.font = '15px sans-serif';
    ctx.fillText('This certifies that', W / 2, 215);

    // Name
    ctx.fillStyle = '#C62828';
    ctx.font = 'bold 36px serif';
    ctx.fillText(fullName, W / 2, 265);

    // Underline name
    const nameWidth = ctx.measureText(fullName).width;
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - nameWidth / 2, 272);
    ctx.lineTo(W / 2 + nameWidth / 2, 272);
    ctx.stroke();

    // Has completed
    ctx.fillStyle = '#555';
    ctx.font = '15px sans-serif';
    ctx.fillText('has successfully completed the', W / 2, 305);

    // Subject
    ctx.fillStyle = '#1a1a1a';
    ctx.font = 'bold 24px serif';
    ctx.fillText(`CSCA ${subject} Readiness Assessment`, W / 2, 340);

    // Score box
    const scoreLabel = getScoreLabel(score);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.1)';
    ctx.shadowBlur = 10;
    roundRect(ctx, W / 2 - 200, 360, 400, 90, 12);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = scoreLabel.color;
    ctx.lineWidth = 2;
    roundRect(ctx, W / 2 - 200, 360, 400, 90, 12);
    ctx.stroke();

    // Score number
    ctx.fillStyle = scoreLabel.color;
    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(`${score}/100`, W / 2, 408);

    ctx.fillStyle = '#888';
    ctx.font = '13px sans-serif';
    ctx.fillText(`${correctAnswers} of ${totalQuestions} correct  •  ${scoreLabel.label}`, W / 2, 432);

    // Date & Session
    const dateStr = submittedAt
      ? new Date(submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

    ctx.fillStyle = '#888';
    ctx.font = '13px sans-serif';
    ctx.fillText(`Date: ${dateStr}  •  ID: ${sessionId.slice(0, 8).toUpperCase()}`, W / 2, 478);

    // Footer
    ctx.fillStyle = '#C62828';
    ctx.fillRect(24, H - 80, W - 48, 56);

    ctx.fillStyle = '#D4AF37';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('cscagateway.com', W / 2, H - 56);

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '11px sans-serif';
    ctx.fillText('Prepare for Tsinghua, Peking University & C9 Universities', W / 2, H - 36);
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
    setDownloading(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `CSCA-Certificate-${subject}-${fullName.replace(/\s+/g, '-')}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    setDownloading(false);
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `CSCA-Certificate-${subject}.png`, { type: 'image/png' });
      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `My CSCA ${subject} Certificate`,
          text: `I scored ${score}/100 on CSCA ${subject} Readiness Assessment! 🎓`,
          files: [file],
        });
      } else {
        handleDownload();
      }
    });
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100">
      <h3 className="font-bold text-[#212121] mb-4 flex items-center gap-2 text-xl">
        🎓 Your Certificate
      </h3>

      {/* Preview */}
      <div className="w-full overflow-x-auto mb-5">
        <canvas
          ref={canvasRef}
          className="rounded-xl border border-gray-200 max-w-full"
          style={{ display: 'block', margin: '0 auto' }}
        />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-3 justify-center">
        <button
          onClick={handleDownload}
          disabled={downloading}
          className="px-6 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] transition-all flex items-center gap-2"
        >
          ⬇️ Download PNG
        </button>
        <button
          onClick={handleShare}
          className="px-6 py-3 bg-[#D4AF37] text-white rounded-xl font-semibold hover:opacity-90 transition-all flex items-center gap-2"
        >
          📤 Share
        </button>
        <button
          onClick={() => {
            const text = `I scored ${score}/100 on CSCA ${subject} Readiness Assessment! 🎓 Practice at https://cscagateway.com`;
            window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
          }}
          className="px-6 py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all flex items-center gap-2"
        >
          📱 WhatsApp
        </button>
      </div>
      <p className="text-xs text-gray-400 text-center mt-3">Certificate ID: {sessionId.slice(0, 8).toUpperCase()}</p>
    </div>
  );
}