import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Ticket, Users, Clock, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

interface PromoCoupon {
  id: string;
  code: string;
  discount_percentage: number;
  total_quota: number;
  used_quota: number;
  expires_at: string | null;
}

export function PromoDisplay() {
  const [activeCoupons, setActiveCoupons] = useState<PromoCoupon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadActiveCoupons();

    const subscription = supabase
      .channel('promo_coupons_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'promo_coupons'
      }, () => {
        loadActiveCoupons();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const loadActiveCoupons = async () => {
    try {
      const { data, error } = await supabase
        .from('promo_coupons')
        .select('id, code, discount_percentage, total_quota, used_quota, expires_at')
        .eq('is_active', true)
        .gt('total_quota', supabase.rpc('used_quota'))
        .order('discount_percentage', { ascending: false })
        .limit(3);

      if (error) throw error;

      const validCoupons = (data || []).filter(coupon => {
        const hasQuota = coupon.used_quota < coupon.total_quota;
        const notExpired = !coupon.expires_at || new Date(coupon.expires_at) > new Date();
        return hasQuota && notExpired;
      });

      setActiveCoupons(validCoupons);
    } catch (err) {
      console.error('Error loading coupons:', err);
    } finally {
      setLoading(false);
    }
  };

  const getRemainingQuota = (coupon: PromoCoupon) => {
    return coupon.total_quota - coupon.used_quota;
  };

  const getQuotaPercentage = (coupon: PromoCoupon) => {
    return ((coupon.total_quota - coupon.used_quota) / coupon.total_quota) * 100;
  };

  const formatExpiryDate = (dateString: string | null) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = date.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) return null;
    if (diffDays === 1) return '1 hari lagi';
    if (diffDays <= 7) return `${diffDays} hari lagi`;
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading || activeCoupons.length === 0) {
    return null;
  }

  return (
    <div className="py-12 bg-gradient-to-r from-[#C62828]/5 to-[#D4AF37]/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-[#C62828] text-white rounded-full mb-4">
            <Sparkles className="w-4 h-4" />
            <span className="font-semibold">Promo Aktif</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-2">
            Dapatkan Diskon Spesial!
          </h2>
          <p className="text-gray-600">
            Gunakan kode promo di bawah untuk mendapatkan diskon
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeCoupons.map((coupon, index) => (
            <motion.div
              key={coupon.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="relative bg-white rounded-xl shadow-lg overflow-hidden border-2 border-[#D4AF37]"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#C62828] to-[#D4AF37] opacity-10 rounded-bl-full" />

              <div className="p-6 relative">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="p-2 bg-[#C62828]/10 rounded-lg">
                      <Ticket className="w-6 h-6 text-[#C62828]" />
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 font-medium">Kode Promo</p>
                      <p className="text-xl font-bold text-[#C62828]">{coupon.code}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-4xl font-bold bg-gradient-to-r from-[#C62828] to-[#D4AF37] bg-clip-text text-transparent">
                      {coupon.discount_percentage}%
                    </div>
                    <p className="text-xs text-gray-600 font-semibold">OFF</p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-600 flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        Kuota Tersisa
                      </span>
                      <span className="font-bold text-[#C62828]">
                        {getRemainingQuota(coupon)} / {coupon.total_quota}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${getQuotaPercentage(coupon)}%` }}
                        transition={{ duration: 0.5, delay: index * 0.1 + 0.3 }}
                        className={`h-full rounded-full ${
                          getQuotaPercentage(coupon) > 50
                            ? 'bg-green-500'
                            : getQuotaPercentage(coupon) > 20
                            ? 'bg-yellow-500'
                            : 'bg-red-500'
                        }`}
                      />
                    </div>
                  </div>

                  {coupon.expires_at && formatExpiryDate(coupon.expires_at) && (
                    <div className="flex items-center gap-2 text-sm text-gray-600 bg-yellow-50 px-3 py-2 rounded-lg">
                      <Clock className="w-4 h-4 text-yellow-600" />
                      <span>Berakhir {formatExpiryDate(coupon.expires_at)}</span>
                    </div>
                  )}

                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(coupon.code);
                      alert(`Kode ${coupon.code} berhasil disalin!`);
                    }}
                    className="w-full py-2 bg-gradient-to-r from-[#C62828] to-[#D4AF37] text-white font-semibold rounded-lg hover:shadow-lg transition-all"
                  >
                    Salin Kode
                  </button>
                </div>
              </div>

              {getRemainingQuota(coupon) <= 10 && (
                <div className="absolute top-4 left-4">
                  <div className="bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg animate-pulse">
                    Hampir Habis!
                  </div>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
