import { useEffect, useState } from 'react';
import { CheckCircle, BookOpen, Sparkles, ArrowRight, Calendar, Clock } from 'lucide-react';

interface Props {
  onBack: () => void;
}

export default function PaymentSuccess({ onBack }: Props) {
  const [countdown, setCountdown] = useState(10);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setTimeout(() => setVisible(true), 100);
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) { clearInterval(timer); onBack(); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f0c29 0%, #1a1a4e 40%, #24243e 100%)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '2rem', fontFamily: "'Georgia', serif", position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', top: '-100px', right: '-100px', width: '400px', height: '400px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(212,175,55,0.15) 0%, transparent 70%)', pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: '-150px', left: '-100px', width: '500px', height: '500px', borderRadius: '50%', background: 'radial-gradient(circle, rgba(198,40,40,0.1) 0%, transparent 70%)', pointerEvents: 'none' }} />

      <style>{`
        @keyframes fadeUp { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scaleIn { from { transform: scale(0); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes shimmer { 0% { background-position: -200% center; } 100% { background-position: 200% center; } }
        @keyframes pulse { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.05); } }
      `}</style>

      <div style={{
        background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)',
        border: '1px solid rgba(212,175,55,0.3)', borderRadius: '24px',
        padding: '3rem', maxWidth: '480px', width: '100%', textAlign: 'center',
        boxShadow: '0 0 60px rgba(212,175,55,0.2), 0 30px 80px rgba(0,0,0,0.5)',
        opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(40px)',
        transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
      }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '2rem', opacity: 0.7 }}>
          <BookOpen style={{ width: '20px', height: '20px', color: '#D4AF37' }} />
          <span style={{ color: '#D4AF37', fontSize: '14px', letterSpacing: '3px', textTransform: 'uppercase' }}>CSCA Gateway</span>
        </div>

        {/* Check icon */}
        <div style={{
          width: '100px', height: '100px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #1a6b1a, #2d9e2d)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 2rem',
          animation: 'scaleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.3s both',
          boxShadow: '0 0 40px rgba(45,158,45,0.4)',
        }}>
          <CheckCircle style={{ width: '52px', height: '52px', color: 'white' }} />
        </div>

        {/* Title */}
        <div style={{ animation: 'fadeUp 0.6s ease 0.5s both' }}>
          <h1 style={{
            fontSize: '2rem', fontWeight: 'bold',
            background: 'linear-gradient(90deg, #D4AF37, #FFE88A, #D4AF37)',
            backgroundSize: '200% auto',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            animation: 'shimmer 3s linear infinite', marginBottom: '0.5rem',
          }}>Pembayaran Berhasil!</h1>
          <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.95rem', marginBottom: '2rem' }}>
            Subscription Anda telah aktif. Selamat belajar!
          </p>
        </div>

        {/* Info cards */}
        <div style={{ animation: 'fadeUp 0.6s ease 0.7s both', display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '2rem' }}>
          {[
            { icon: CheckCircle, label: 'Status', value: 'Aktif', color: '#4ade80' },
            { icon: Calendar, label: 'Tanggal', value: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }), color: '#D4AF37' },
            { icon: Clock, label: 'Aktivasi', value: 'Otomatis', color: '#60a5fa' },
          ].map((item, i) => {
            const Icon = item.icon;
            return (
              <div key={i} style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 16px', background: 'rgba(255,255,255,0.05)',
                borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Icon style={{ width: '16px', height: '16px', color: item.color }} />
                  <span style={{ color: 'rgba(255,255,255,0.5)', fontSize: '13px' }}>{item.label}</span>
                </div>
                <span style={{ color: 'white', fontSize: '13px', fontWeight: '600' }}>{item.value}</span>
              </div>
            );
          })}
        </div>

        {/* Banner */}
        <div style={{
          animation: 'fadeUp 0.6s ease 0.9s both',
          background: 'linear-gradient(135deg, rgba(198,40,40,0.2), rgba(212,175,55,0.2))',
          border: '1px solid rgba(212,175,55,0.3)', borderRadius: '12px',
          padding: '14px', marginBottom: '2rem',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
        }}>
          <Sparkles style={{ width: '16px', height: '16px', color: '#D4AF37' }} />
          <span style={{ color: '#D4AF37', fontSize: '13px', fontWeight: '600' }}>Akses penuh ke semua soal latihan sudah aktif!</span>
          <Sparkles style={{ width: '16px', height: '16px', color: '#D4AF37' }} />
        </div>

        {/* CTA */}
        <div style={{ animation: 'fadeUp 0.6s ease 1.1s both' }}>
          <button onClick={onBack} style={{
            width: '100%', padding: '14px', borderRadius: '14px',
            background: 'linear-gradient(135deg, #C62828, #D4AF37)',
            border: 'none', color: 'white', fontSize: '15px', fontWeight: '700',
            cursor: 'pointer', display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: '8px', marginBottom: '12px',
            animation: 'pulse 2s ease-in-out infinite',
          }}>
            Mulai Belajar Sekarang
            <ArrowRight style={{ width: '18px', height: '18px' }} />
          </button>
          <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>
            Redirect otomatis ke dashboard dalam {countdown} detik...
          </p>
        </div>
      </div>
    </div>
  );
}