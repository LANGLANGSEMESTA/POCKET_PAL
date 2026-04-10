import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { CheckCircle, Star, Zap } from 'lucide-react';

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

export function PricingSection() {
  const { user } = useAuth();
  const [packages, setPackages] = useState<Package[]>([]);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [pendingPkg, setPendingPkg] = useState<Package | null>(null);
  const [secondSubject, setSecondSubject] = useState<'Chemistry' | 'Physics' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'CN' | 'EN'>('CN');
  const [subjectType, setSubjectType] = useState<'Single' | 'Combo'>('Single');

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

  const loadSnap = () => new Promise<void>((resolve) => {
    if ((window as any).snap) return resolve();
    const s = document.createElement('script');
    s.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
    s.setAttribute('data-client-key', 'Mid-client-toFuUska7vlgdsqx');
    s.onload = () => resolve();
    document.head.appendChild(s);
  });

  const isCombo = (pkg: Package) => pkg.language_mode === 'CN_COMBO' || pkg.language_mode === 'EN_COMBO';

  const handlePayment = async (pkg: Package) => {
    if (isCombo(pkg) && !secondSubject) {
      setPendingPkg(pkg);
      return;
    }
    if (!user) { setError('Silakan login terlebih dahulu.'); return; }
    setLoadingId(pkg.id);
    setError(null);
    try {
      const resp = await fetch('https://fcptvhbgrvnopcvcvrwm.supabase.co/functions/v1/create-midtrans-transaction', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({package_id: pkg.id, package_name: pkg.name, amount: pkg.price_idr, user_id: user.id, user_email: user.email}),
      });
      const data = await resp.json();
      const fnError = !resp.ok ? data : null;
      if (!resp.ok || !data?.snap_token) throw new Error(data?.error || 'Gagal mendapatkan token.');
      await loadSnap();
      (window as any).snap.pay(data.snap_token, {
        onSuccess: () => { alert('Pembayaran berhasil! Akun sedang diaktifkan.'); window.location.reload(); },
        onPending: () => { alert('Pembayaran pending. Selesaikan pembayaran Anda.'); },
        onError: () => { setError('Pembayaran gagal. Silakan coba lagi.'); },
        onClose: () => { setLoadingId(null); },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setLoadingId(null);
    }
  };

  const formatPrice = (pkg: Package) => 'Rp ' + Number(pkg.price_idr).toLocaleString('id-ID');

  const getLabel = (pkg: Package) => {
    if (pkg.tier === 'starter') return 'Starter';
    if (pkg.tier === 'serius') return 'Serius CSCA';
    if (pkg.tier === 'fullprep') return 'Full Prep';
    if (pkg.tier === 'annual') return 'Tahunan';
    if (pkg.tier === 'lifetime') return 'Lifetime';
    return pkg.name;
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
            <p className="text-xs text-gray-500 mb-3">{pkg.sessions_per_subject >= 9999 ? 'Unlimited sesi' : pkg.sessions_per_subject + ' sesi/subject'} · {pkg.duration_days ? pkg.duration_days + ' hari' : 'Selamanya'}</p>
            <p className="text-2xl font-bold text-[#C62828] mb-4">{formatPrice(pkg)}</p>
            <button onClick={() => handlePayment(pkg)} disabled={loadingId === pkg.id}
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
            <h3 className="font-bold text-lg text-[#212121] mb-1">Pilih Subject Kedua</h3>
            <p className="text-sm text-gray-500 mb-4">Math sudah otomatis termasuk. Pilih 1 subject tambahan:</p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {(['Chemistry', 'Physics'] as const).map(s => (
                <button key={s} onClick={() => setSecondSubject(s)}
                  className={'p-4 rounded-xl border-2 text-center transition-all ' + (secondSubject === s ? 'border-[#C62828] bg-red-50' : 'border-gray-200 hover:border-gray-300')}>
                  <div className="text-2xl mb-1">{s === 'Chemistry' ? '⚗️' : '⚡'}</div>
                  <div className="font-semibold text-sm">{s}</div>
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => { setPendingPkg(null); setSecondSubject(null); }}
                className="flex-1 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm">Batal</button>
              <button onClick={() => { if (secondSubject) { const pkg = pendingPkg; setPendingPkg(null); handlePayment(pkg!); } }}
                disabled={!secondSubject}
                className="flex-1 py-2 rounded-xl bg-[#C62828] text-white font-semibold text-sm disabled:opacity-40">
                Lanjut Bayar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}/ /   u p d a t e d  
 