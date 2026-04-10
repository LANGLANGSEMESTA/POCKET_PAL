// src/components/Pricing/PricingSection.tsx
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { CheckCircle, Star, Zap } from 'lucide-react';

declare global {
  interface Window {
    snap: {
      pay: (token: string, options: SnapOptions) => void;
    };
  }
}

interface SnapOptions {
  onSuccess: (result: object) => void;
  onPending: (result: object) => void;
  onError: (result: object) => void;
  onClose: () => void;
}

const PACKAGES = [
  {
    id: 'monthly_en',
    name: 'Premium Monthly',
    price: 149000,
    duration: 'bulan',
    description: 'Akses penuh semua bank soal CSCA',
    features: ['3 Subject (Math, Physics, Chemistry)', 'Bahasa Inggris', 'Unlimited Latihan'],
    popular: false,
    color: 'border-gray-200',
    btnClass: 'bg-gray-800 hover:bg-gray-900 text-white',
  },
  {
    id: 'yearly_en',
    name: 'Professional Year',
    price: 999000,
    duration: 'tahun',
    description: 'Hemat 40% dengan akses setahun penuh',
    features: ['3 Subject (Math, Physics, Chemistry)', 'Bahasa Inggris', 'Unlimited Latihan', 'Prioritas Support'],
    popular: true,
    color: 'border-[#C62828]',
    btnClass: 'bg-gradient-to-r from-[#C62828] to-[#D4AF37] hover:opacity-90 text-white',
  },
];

export function PricingSection() {
  const { user } = useAuth();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSnapScript = (): Promise<void> =>
    new Promise((resolve) => {
      if (window.snap) return resolve();
      const script = document.createElement('script');
      // SANDBOX — ganti ke https://app.midtrans.com/snap/snap.js saat PRODUCTION
      script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
      script.setAttribute('data-client-key', 'Mid-client-toFuUska7vlgdsqx');
      script.onload = () => resolve();
      document.head.appendChild(script);
    });

  const handlePayment = async (pkg: (typeof PACKAGES)[0]) => {
    if (!user) {
      setError('Silakan login terlebih dahulu.');
      return;
    }
    setLoadingId(pkg.id);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke(
        'create-midtrans-transaction',
        {
          body: {
            package_id: pkg.id,
            package_name: pkg.name,
            amount: pkg.price,
            user_id: user.id,
            user_email: user.email,
          },
        }
      );

      if (fnError || !data?.snap_token) {
        throw new Error(fnError?.message || 'Gagal mendapatkan token pembayaran.');
      }

      await loadSnapScript();

      window.snap.pay(data.snap_token, {
        onSuccess: () => {
          alert('✅ Pembayaran berhasil! Akun Anda sedang diaktifkan. Halaman akan dimuat ulang...');
          window.location.reload();
        },
        onPending: () => {
          alert('⏳ Pembayaran pending. Selesaikan pembayaran Anda — akses aktif otomatis setelah lunas.');
        },
        onError: () => {
          setError('❌ Pembayaran gagal. Silakan coba lagi atau hubungi support.');
        },
        onClose: () => {
          setLoadingId(null);
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan tidak dikenal.';
      setError(msg);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="py-6 px-2">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-[#212121] mb-2">Pilih Paket Belajar</h2>
        <p className="text-gray-500 text-sm flex items-center justify-center gap-1">
          <Zap className="w-4 h-4 text-[#D4AF37]" />
          Pembayaran aman & terenkripsi via Midtrans
        </p>
      </div>

      {error && (
        <div className="mb-5 p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm text-center">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 max-w-3xl mx-auto">
        {PACKAGES.map((pkg) => (
          <div
            key={pkg.id}
            className={`relative rounded-2xl border-2 ${pkg.color} p-6 shadow-sm transition-all hover:shadow-lg`}
          >
            {pkg.popular && (
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gradient-to-r from-[#C62828] to-[#D4AF37] text-white px-4 py-1 text-xs rounded-full font-bold whitespace-nowrap flex items-center gap-1">
                <Star className="w-3 h-3" /> TERPOPULER
              </span>
            )}

            <h3 className="text-lg font-bold text-[#212121] mb-1 mt-2">{pkg.name}</h3>
            <p className="text-gray-500 text-sm mb-4">{pkg.description}</p>

            <div className="mb-5">
              <span className="text-3xl font-bold text-[#212121]">
                Rp {pkg.price.toLocaleString('id-ID')}
              </span>
              <span className="text-gray-500 text-sm">/{pkg.duration}</span>
            </div>

            <ul className="space-y-2 mb-6">
              {pkg.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-700">
                  <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePayment(pkg)}
              disabled={loadingId === pkg.id}
              className={`w-full py-3 rounded-xl font-semibold transition-all ${pkg.btnClass} disabled:opacity-50 disabled:cursor-not-allowed shadow-md`}
            >
              {loadingId === pkg.id ? '⏳ Memproses...' : 'Pilih Paket →'}
            </button>
          </div>
        ))}
      </div>

      <div className="mt-6 text-center text-xs text-gray-400">
        Dengan melanjutkan, Anda menyetujui syarat & ketentuan CSCA Gateway.
      </div>
    </div>
  );
}