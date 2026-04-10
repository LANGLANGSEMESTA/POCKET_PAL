// src/components/Pricing/PricingSection.tsx
import { useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

declare global {
  interface Window {
    snap: {
      pay: (token: string, options: object) => void;
    };
  }
}

const PACKAGES = [
  {
    id: 'monthly_en',
    name: 'Premium Monthly (EN)',
    price: 149000,
    label: 'Rp 149.000/bulan',
    description: 'Akses penuh semua bank soal CSCA — Bahasa Inggris',
    popular: false,
  },
  {
    id: 'yearly_en',
    name: 'Professional Year (EN)',
    price: 999000,
    label: 'Rp 999.000/tahun',
    description: 'Hemat 40% dengan akses setahun',
    popular: true,
  },
];

export function PricingSection() {
  const { user } = useAuth();
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSnapScript = (): Promise<void> => {
    return new Promise((resolve) => {
      if (window.snap) return resolve();
      const script = document.createElement('script');
      // Sandbox URL — ganti ke 'app.midtrans.com' saat production
      script.src = 'https://app.sandbox.midtrans.com/snap/snap.js';
      script.setAttribute('data-client-key', 'Mid-client-toFuUska7vlgdsqx');
      script.onload = () => resolve();
      document.head.appendChild(script);
    });
  };

  const handlePayment = async (pkg: typeof PACKAGES[0]) => {
    if (!user) {
      setError('Silakan login terlebih dahulu.');
      return;
    }

    setLoadingId(pkg.id);
    setError(null);

    try {
      // Panggil Supabase Edge Function untuk buat transaksi Midtrans
      const { data, error: fnError } = await supabase.functions.invoke('create-midtrans-transaction', {
        body: {
          package_id: pkg.id,
          package_name: pkg.name,
          amount: pkg.price,
          user_id: user.id,
          user_email: user.email,
        },
      });

      if (fnError || !data?.snap_token) {
        throw new Error(fnError?.message || 'Gagal mendapatkan token pembayaran.');
      }

      await loadSnapScript();

      window.snap.pay(data.snap_token, {
        onSuccess: (result: object) => {
          console.log('Pembayaran berhasil:', result);
          alert('✅ Pembayaran berhasil! Akun Anda sedang diaktifkan...');
          // Reload halaman / refresh subscription
          window.location.reload();
        },
        onPending: (result: object) => {
          console.log('Pembayaran pending:', result);
          alert('⏳ Pembayaran pending. Selesaikan pembayaran Anda.');
        },
        onError: (result: object) => {
          console.error('Pembayaran gagal:', result);
          setError('Pembayaran gagal. Silakan coba lagi.');
        },
        onClose: () => {
          console.log('Modal ditutup tanpa bayar');
        },
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan.';
      setError(msg);
    } finally {
      setLoadingId(null);
    }
  };

  return (
    <div className="py-8 px-4">
      <h2 className="text-2xl font-bold text-center mb-2">Pilih Paket Belajar</h2>
      <p className="text-center text-gray-500 mb-8 text-sm">Pembayaran aman via Midtrans</p>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm text-center">
          {error}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
        {PACKAGES.map((pkg) => (
          <div
            key={pkg.id}
            className={`relative rounded-xl p-6 shadow-sm transition-all ${
              pkg.popular
                ? 'border-2 border-[#C62828] shadow-md'
                : 'border border-gray-200 hover:shadow-md'
            }`}
          >
            {pkg.popular && (
              <span className="absolute -top-3 right-4 bg-gradient-to-r from-[#C62828] to-[#D4AF37] text-white px-3 py-1 text-xs rounded-full font-bold">
                TERPOPULER
              </span>
            )}
            <h3 className="text-lg font-bold text-[#212121] mb-1">{pkg.name}</h3>
            <p className="text-gray-500 text-sm mb-4">{pkg.description}</p>
            <p className="text-3xl font-bold text-[#212121] mb-6">
              {pkg.label.split('/')[0]}
              <span className="text-sm font-normal text-gray-500">/{pkg.label.split('/')[1]}</span>
            </p>
            <button
              onClick={() => handlePayment(pkg)}
              disabled={loadingId === pkg.id}
              className={`w-full py-3 rounded-xl font-semibold transition-all ${
                pkg.popular
                  ? 'bg-gradient-to-r from-[#C62828] to-[#D4AF37] text-white hover:opacity-90'
                  : 'bg-gray-100 text-gray-800 hover:bg-gray-200'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {loadingId === pkg.id ? '⏳ Memproses...' : 'Pilih Paket'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}