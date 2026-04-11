import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { CheckCircle, X, Loader } from 'lucide-react';

interface Package {
  id: string;
  name: string;
  price_idr: number;
  price_usd: number;
  language_mode: string;
  tier: string;
  sessions_per_subject: number;
  duration_days: number | null;
  is_active: boolean;
  display_order: number;
}

interface PricingSectionProps { onPaymentSuccess?: () => void; }
export function PricingSection({ onPaymentSuccess }: PricingSectionProps) {
  const { user } = useAuth();
  const [packages, setPackages] = useState<Package[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'CN' | 'EN'>('CN');
  const [subjectType, setSubjectType] = useState<'Single' | 'Combo'>('Single');
  const [pendingPkg, setPendingPkg] = useState<Package | null>(null);
  const [secondSubject, setSecondSubject] = useState<'Chemistry' | 'Physics' | null>(null);
  const [confirmPkg, setConfirmPkg] = useState<Package | null>(null);
  const [confirmSubject, setConfirmSubject] = useState<string | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    supabase.from('subscription_packages')
      .select('id, name, price_idr, price_usd, language_mode, tier, sessions_per_subject, duration_days, is_active, display_order')
      .eq('is_active', true)
      .order('display_order')
      .then(({ data }) => { if (data) setPackages(data); });
  }, []);

  const getMode = () => {
    if (tab === 'CN' && subjectType === 'Combo') return 'CN_COMBO';
    if (tab === 'EN' && subjectType === 'Combo') return 'EN_COMBO';
    return tab;
  };

  const filtered = packages.filter(p => p.language_mode === getMode());
  const isCombo = (pkg: Package) => pkg.language_mode === 'CN_COMBO' || pkg.language_mode === 'EN_COMBO';

  const formatPrice = (pkg: Package) => 'Rp ' + Number(pkg.price_idr).toLocaleString('id-ID');

  const getLabel = (pkg: Package) => {
    if (pkg.tier === 'starter') return 'Starter';
    if (pkg.tier === 'serius') return 'Serius CSCA';
    if (pkg.tier === 'fullprep') return 'Full Prep';
    if (pkg.tier === 'annual') return 'Tahunan';
    if (pkg.tier === 'lifetime') return 'Lifetime';
    return pkg.name;
  };

  const getSessionLabel = (pkg: Package) => {
    if (pkg.sessions_per_subject >= 9999) return 'Unlimited sesi';
    if (isCombo(pkg)) return pkg.sessions_per_subject + ' sesi/subject × 2 subject = ' + (pkg.sessions_per_subject * 2) + ' sesi total';
    return pkg.sessions_per_subject + ' sesi';
  };

  const getDurationLabel = (pkg: Package) => {
    if (!pkg.duration_days) return 'Selamanya';
    if (pkg.duration_days >= 365) return '1 Tahun';
    return pkg.duration_days + ' hari';
  };

  const loadSnap = () => new Promise<void>((resolve) => {
    if ((window as any).snap) return resolve();
    const s = document.createElement('script');
    s.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    s.setAttribute('data-client-key', 'Mid-client-toFuUska7vlgdsqx');
    s.onload = () => resolve();
    document.head.appendChild(s);
  });

  const handleSelectPkg = (pkg: Package) => {
    if (isCombo(pkg)) {
      setPendingPkg(pkg);
      setSecondSubject(null);
    } else {
      setConfirmPkg(pkg);
      setConfirmSubject(null);
    }
  };

  const handleConfirmSubject = () => {
    if (!secondSubject || !pendingPkg) return;
    setConfirmPkg(pendingPkg);
    setConfirmSubject(secondSubject);
    setPendingPkg(null);
  };

  const handlePayment = async () => {
  if (!confirmPkg || !user) return;

  // TEMPORARY — hapus blok ini setelah Midtrans Production approved
  const ALLOWED_TESTERS = ['irsan@jabotabekns.co.id'];
  if (!ALLOWED_TESTERS.includes(user.email || '')) {
    setError('Sistem pembayaran sedang dalam proses aktivasi. Hubungi admin via WhatsApp untuk upgrade manual.');
    return;
  }
  // END TEMPORARY

  setLoadingId(confirmPkg.id);
    setError(null);
    try {
      const resp = await fetch('https://fcptvhbgrvnopcvcvrwm.supabase.co/functions/v1/create-midtrans-transaction', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`,
  },
  body: JSON.stringify({package_id: confirmPkg.id, package_name: confirmPkg.name, amount: confirmPkg.price_idr, user_id: user.id, user_email: user.email}),
});
      const data = await resp.json();
      if (!resp.ok || !data?.snap_token) throw new Error(data?.error || 'Gagal mendapatkan token.');
      await loadSnap();
      setConfirmPkg(null);
      (window as any).snap.pay(data.snap_token, {
        onSuccess: () => { setTimeout(() => { if (onPaymentSuccess) onPaymentSuccess(); else setShowSuccess(true); }, 500); },
        onPending: () => { alert('Pembayaran pending. Selesaikan pembayaran Anda — akses aktif otomatis setelah lunas.'); },
        onError: () => { setError('Pembayaran gagal. Silakan coba lagi.'); },
        onClose: () => { setLoadingId(null); },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="py-4">
      {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm text-center">{error}</div>}

      <div className="flex justify-center gap-2 mb-4">
        {(['CN', 'EN'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={'px-4 py-2 rounded-full text-sm font-semibold transition-all ' + (tab === t ? 'bg-[#C62828] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}>
            {t === 'CN' ? '🇨🇳 Mandarin' : '🌍 English'}
          </button>
        ))}
      </div>

      <div className="flex justify-center gap-2 mb-6">
        {(['Single', 'Combo'] as const).map(s => (
          <button key={s} onClick={() => setSubjectType(s)}
            className={'px-4 py-2 rounded-full text-sm font-semibold transition-all ' + (subjectType === s ? 'bg-[#D4AF37] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200')}>
            {s === 'Single' ? '📖 Single Subject' : '📚 Combo Subject'}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map(pkg => (
          <div key={pkg.id} className={'relative rounded-2xl border-2 p-5 shadow-sm transition-all hover:shadow-lg ' + (pkg.tier === 'serius' ? 'border-[#D4AF37]' : pkg.tier === 'lifetime' ? 'border-[#C62828]' : 'border-gray-200')}>
            {pkg.tier === 'serius' && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#D4AF37] text-white px-3 py-1 text-xs rounded-full font-bold">TERPOPULER</span>}
            {pkg.tier === 'lifetime' && <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#C62828] text-white px-3 py-1 text-xs rounded-full font-bold">BEST VALUE</span>}
            <h3 className="font-bold text-[#212121] mb-1 mt-1">{getLabel(pkg)}</h3>
            <p className="text-xs text-gray-500 mb-3">{getSessionLabel(pkg)} · {getDurationLabel(pkg)}</p>
            <p className="text-2xl font-bold text-[#C62828] mb-4">{formatPrice(pkg)}</p>
            <button onClick={() => handleSelectPkg(pkg)} disabled={loadingId === pkg.id}
              className={'w-full py-2.5 rounded-xl font-semibold text-sm transition-all disabled:opacity-50 ' + (pkg.tier === 'serius' ? 'bg-[#D4AF37] text-white hover:opacity-90' : pkg.tier === 'lifetime' ? 'bg-[#C62828] text-white hover:opacity-90' : 'bg-gray-800 text-white hover:bg-gray-900')}>
              {loadingId === pkg.id ? 'Memproses...' : 'Pilih Paket'}
            </button>
          </div>
        ))}
        {filtered.length === 0 && <div className="col-span-3 text-center py-8 text-gray-400">Memuat paket...</div>}
      </div>

      {pendingPkg && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setPendingPkg(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg text-[#212121]">Pilih Subject Kedua</h3>
              <button onClick={() => setPendingPkg(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <p className="text-sm text-gray-500 mb-4">Mathematics sudah otomatis termasuk. Pilih 1 subject tambahan:</p>
            <div className="grid grid-cols-2 gap-3 mb-5">
              {(['Chemistry', 'Physics'] as const).map(s => (
                <button key={s} onClick={() => setSecondSubject(s)}
                  className={'p-4 rounded-xl border-2 text-center transition-all ' + (secondSubject === s ? 'border-[#C62828] bg-red-50' : 'border-gray-200 hover:border-gray-300')}>
                  <div className="text-2xl mb-1">{s === 'Chemistry' ? '⚗️' : '⚡'}</div>
                  <div className="font-semibold text-sm">{s}</div>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setPendingPkg(null); setSecondSubject(null); }} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm">Batal</button>
              <button onClick={handleConfirmSubject} disabled={!secondSubject} className="flex-1 py-2.5 rounded-xl bg-[#C62828] text-white font-semibold text-sm disabled:opacity-40">Lanjut →</button>
            </div>
          </div>
        </div>
      )}

      {confirmPkg && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setConfirmPkg(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold text-lg text-[#212121]">Konfirmasi Pesanan</h3>
              <button onClick={() => setConfirmPkg(null)}><X className="w-5 h-5 text-gray-400" /></button>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 mb-5 space-y-3">
              <div className="flex justify-between text-sm"><span className="text-gray-500">Paket</span><span className="font-semibold text-[#212121]">{getLabel(confirmPkg)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-500">Bahasa</span><span className="font-semibold">{confirmPkg.language_mode.startsWith('CN') ? '🇨🇳 Mandarin' : '🌍 English'}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-500">Subject</span><span className="font-semibold">{isCombo(confirmPkg) ? 'Math + ' + confirmSubject : 'Single Subject'}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-500">Sesi</span><span className="font-semibold">{getSessionLabel(confirmPkg)}</span></div>
              <div className="flex justify-between text-sm"><span className="text-gray-500">Durasi</span><span className="font-semibold">{getDurationLabel(confirmPkg)}</span></div>
              <div className="border-t border-gray-200 pt-3 flex justify-between"><span className="font-bold text-[#212121]">Total</span><span className="font-bold text-xl text-[#C62828]">{formatPrice(confirmPkg)}</span></div>
            </div>
            <p className="text-xs text-gray-400 text-center mb-4">Dengan melanjutkan, Anda menyetujui syarat & ketentuan CSCA Gateway.</p>
            <div className="flex gap-2">
              <button onClick={() => setConfirmPkg(null)} className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm">Batal</button>
              <button onClick={handlePayment} disabled={!!loadingId}
                className="flex-1 py-2.5 rounded-xl bg-[#C62828] text-white font-semibold text-sm disabled:opacity-50 flex items-center justify-center gap-2">
                {loadingId ? <><Loader className="w-4 h-4 animate-spin" />Memproses...</> : 'Bayar Sekarang'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showSuccess && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl text-center">
            <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h3 className="font-bold text-xl text-[#212121] mb-2">Pembayaran Berhasil!</h3>
            <p className="text-gray-500 text-sm mb-2">Subscription Anda telah aktif.</p>
            <p className="text-gray-500 text-sm mb-6">Silakan login ulang atau refresh halaman untuk melihat akses baru Anda.</p>
            <button onClick={() => window.location.reload()} className="w-full py-3 rounded-xl bg-[#C62828] text-white font-semibold">OK, Refresh Sekarang</button>
          </div>
        </div>
      )}
    </div>
  );
}