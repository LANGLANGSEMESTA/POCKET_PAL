import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Ticket, Plus, CreditCard as Edit2, Trash2, ToggleLeft, ToggleRight, Calendar, Users, Percent } from 'lucide-react';

interface Coupon {
  id: string;
  code: string;
  discount_percentage: number;
  total_quota: number;
  used_quota: number;
  max_claims_per_user: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
}

export function CouponManager() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    code: '',
    discount_percentage: 10,
    total_quota: 100,
    max_claims_per_user: 1,
    expires_at: '',
  });

  useEffect(() => {
    loadCoupons();
  }, []);

  const loadCoupons = async () => {
    try {
      const { data, error } = await supabase
        .from('promo_coupons')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCoupons(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    try {
      if (editingCoupon) {
        const { error } = await supabase
          .from('promo_coupons')
          .update({
            code: formData.code.toUpperCase(),
            discount_percentage: formData.discount_percentage,
            total_quota: formData.total_quota,
            max_claims_per_user: formData.max_claims_per_user,
            expires_at: formData.expires_at || null,
          })
          .eq('id', editingCoupon.id);

        if (error) throw error;
        setSuccess('Kupon berhasil diupdate!');
      } else {
        const { data: { user } } = await supabase.auth.getUser();

        const { error } = await supabase
          .from('promo_coupons')
          .insert({
            code: formData.code.toUpperCase(),
            discount_percentage: formData.discount_percentage,
            total_quota: formData.total_quota,
            max_claims_per_user: formData.max_claims_per_user,
            expires_at: formData.expires_at || null,
            created_by: user?.id,
          });

        if (error) throw error;
        setSuccess('Kupon berhasil dibuat!');
      }

      resetForm();
      loadCoupons();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const toggleActive = async (coupon: Coupon) => {
    try {
      const { error } = await supabase
        .from('promo_coupons')
        .update({ is_active: !coupon.is_active })
        .eq('id', coupon.id);

      if (error) throw error;
      loadCoupons();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const deleteCoupon = async (id: string) => {
    if (!confirm('Yakin ingin menghapus kupon ini?')) return;

    try {
      const { error } = await supabase
        .from('promo_coupons')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setSuccess('Kupon berhasil dihapus!');
      loadCoupons();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const startEdit = (coupon: Coupon) => {
    setEditingCoupon(coupon);
    setFormData({
      code: coupon.code,
      discount_percentage: coupon.discount_percentage,
      total_quota: coupon.total_quota,
      max_claims_per_user: coupon.max_claims_per_user,
      expires_at: coupon.expires_at ? coupon.expires_at.split('T')[0] : '',
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      code: '',
      discount_percentage: 10,
      total_quota: 100,
      max_claims_per_user: 1,
      expires_at: '',
    });
    setEditingCoupon(null);
    setShowForm(false);
  };

  const getRemainingQuota = (coupon: Coupon) => {
    return coupon.total_quota - coupon.used_quota;
  };

  const getQuotaPercentage = (coupon: Coupon) => {
    return (coupon.used_quota / coupon.total_quota) * 100;
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <Ticket className="w-8 h-8 text-[#C62828]" />
          <h2 className="text-2xl font-bold text-gray-800">Manajemen Kupon Promo</h2>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-[#C62828] text-white px-4 py-2 rounded-lg hover:bg-[#A61F1F] transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          Buat Kupon Baru
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
          {success}
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-lg shadow-lg p-6 border border-gray-200">
          <h3 className="text-xl font-bold mb-4 text-gray-800">
            {editingCoupon ? 'Edit Kupon' : 'Buat Kupon Baru'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Kode Kupon
                </label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
                  placeholder="PROMO2024"
                  required
                  maxLength={20}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Diskon (%)
                </label>
                <input
                  type="number"
                  value={formData.discount_percentage}
                  onChange={(e) => setFormData({ ...formData, discount_percentage: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
                  min="1"
                  max="100"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Total Kuota
                </label>
                <input
                  type="number"
                  value={formData.total_quota}
                  onChange={(e) => setFormData({ ...formData, total_quota: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
                  min="1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Maksimal Klaim per User (0 = Unlimited)
                </label>
                <input
                  type="number"
                  value={formData.max_claims_per_user}
                  onChange={(e) => setFormData({ ...formData, max_claims_per_user: parseInt(e.target.value) || 0 })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
                  min="0"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Tanggal Kadaluarsa (Optional)
                </label>
                <input
                  type="date"
                  value={formData.expires_at}
                  onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#C62828] focus:border-transparent"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="bg-[#C62828] text-white px-6 py-2 rounded-lg hover:bg-[#A61F1F] transition-colors"
              >
                {editingCoupon ? 'Update Kupon' : 'Buat Kupon'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {coupons.map((coupon) => (
          <div
            key={coupon.id}
            className={`bg-white rounded-lg shadow-lg p-6 border-2 ${
              coupon.is_active ? 'border-green-500' : 'border-gray-300'
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Ticket className="w-5 h-5 text-[#C62828]" />
                  <h3 className="text-xl font-bold text-gray-800">{coupon.code}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <Percent className="w-4 h-4 text-[#D4AF37]" />
                  <span className="text-2xl font-bold text-[#C62828]">{coupon.discount_percentage}%</span>
                  <span className="text-sm text-gray-600">OFF</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => toggleActive(coupon)}
                  className={`p-2 rounded-lg transition-colors ${
                    coupon.is_active
                      ? 'bg-green-100 text-green-700 hover:bg-green-200'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                  title={coupon.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                >
                  {coupon.is_active ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-3 mb-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Kuota Terpakai</span>
                  <span className="font-semibold text-gray-800">
                    {coupon.used_quota} / {coupon.total_quota}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-[#C62828] h-full rounded-full transition-all"
                    style={{ width: `${getQuotaPercentage(coupon)}%` }}
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Sisa: {getRemainingQuota(coupon)} kuota
                </p>
              </div>

              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Users className="w-4 h-4" />
                <span>
                  Max {coupon.max_claims_per_user === 0 ? 'Unlimited' : coupon.max_claims_per_user} klaim/user
                </span>
              </div>

              {coupon.expires_at && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="w-4 h-4" />
                  <span>Kadaluarsa: {new Date(coupon.expires_at).toLocaleDateString('id-ID')}</span>
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-4 border-t border-gray-200">
              <button
                onClick={() => startEdit(coupon)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
              >
                <Edit2 className="w-4 h-4" />
                Edit
              </button>
              <button
                onClick={() => deleteCoupon(coupon.id)}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>

      {coupons.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Ticket className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Belum ada kupon promo.</p>
          <p className="text-gray-500 text-sm">Klik tombol "Buat Kupon Baru" untuk memulai.</p>
        </div>
      )}
    </div>
  );
}
