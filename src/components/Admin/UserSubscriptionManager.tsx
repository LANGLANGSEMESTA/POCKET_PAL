import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import {
  Users, Calendar, Package, CreditCard as Edit2, Save, X,
  Plus, Trash2, CheckCircle2
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface User {
  id: string;
  email: string;
  full_name?: string;
}

interface SubscriptionPackage {
  id: string;
  name_id: string;
  duration_days: number | null;
  set_count: number | null;
  sessions_per_subject: number | null;
  language_mode: 'CN' | 'EN' | 'COMBO' | string;
  tier: 'starter' | 'serius' | 'fullprep' | 'lifetime' | string;
  package_type: 'subscription' | 'lifetime' | string;
  price_idr: number;
}

interface UserSubscription {
  id: string;
  user_id: string;
  package_id: string;
  status: 'active' | 'expired' | 'cancelled';
  starts_at: string;
  expires_at: string | null;
  sets_purchased: number;
  sets_remaining: number | null;
  total_paid: number;
  last_payment_at: string | null;
  subscription_packages: SubscriptionPackage;
  user_email?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const LANG_LABEL: Record<string, string> = {
  CN: '🇨🇳 Mandarin',
  EN: '🇬🇧 English',
  COMBO: '🌐 COMBO (CN+EN)',
};

const TIER_ORDER: Record<string, number> = {
  starter: 1,
  serius: 2,
  fullprep: 3,
  lifetime: 4,
};

const LANG_ORDER: Record<string, number> = { CN: 1, EN: 2, COMBO: 3 };

const tierBadge = (tier: string) => {
  const map: Record<string, string> = {
    starter: 'bg-gray-100 text-gray-600',
    serius: 'bg-blue-100 text-blue-700',
    fullprep: 'bg-purple-100 text-purple-700',
    lifetime: 'bg-yellow-100 text-yellow-700',
  };
  return map[tier] ?? 'bg-gray-100 text-gray-600';
};

const isUnlimited = (n: number | null) => n === null || n >= 99999;

// Group packages by language_mode, sorted by tier within each group
function groupPackages(packages: SubscriptionPackage[]) {
  const groups: Record<string, SubscriptionPackage[]> = {};
  for (const pkg of packages) {
    const lang = pkg.language_mode ?? 'OTHER';
    if (!groups[lang]) groups[lang] = [];
    groups[lang].push(pkg);
  }
  // Sort within each group by tier order
  for (const lang in groups) {
    groups[lang].sort((a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9));
  }
  // Sort groups by LANG_ORDER
  return Object.entries(groups).sort(
    ([a], [b]) => (LANG_ORDER[a] ?? 9) - (LANG_ORDER[b] ?? 9)
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const cls =
    status === 'active'
      ? 'bg-green-100 text-green-700'
      : status === 'expired'
      ? 'bg-red-100 text-red-700'
      : 'bg-gray-100 text-gray-500';
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-black tracking-widest ${cls}`}>
      {status.toUpperCase()}
    </span>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────

const UserSubscriptionManager: React.FC = () => {
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingSubscription, setEditingSubscription] = useState<UserSubscription | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [searchEmail, setSearchEmail] = useState('');

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [subsRes, usersRes, packagesRes] = await Promise.all([
        supabase
          .from('user_subscriptions')
          .select(`*, subscription_packages (id, name_id, duration_days, set_count, sessions_per_subject, language_mode, tier, package_type, price_idr)`)
          .order('created_at', { ascending: false }),
        supabase.from('profiles').select('id, email, full_name').order('email', { ascending: true }),
        supabase
          .from('subscription_packages')
          .select('id, name_id, duration_days, set_count, sessions_per_subject, language_mode, tier, package_type, price_idr')
          .eq('is_active', true)
          .order('display_order', { ascending: true }),
      ]);

      if (subsRes.error) throw subsRes.error;
      if (usersRes.error) throw usersRes.error;
      if (packagesRes.error) throw packagesRes.error;

      const subsWithEmail = (subsRes.data || []).map(sub => ({
        ...sub,
        user_email: usersRes.data.find((u: any) => u.id === sub.user_id)?.email || 'Unknown',
      }));

      setSubscriptions(subsWithEmail);
      setUsers(usersRes.data);
      setPackages(packagesRes.data || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (formData: Partial<UserSubscription>) => {
    try {
      const selectedPkg = packages.find(p => p.id === formData.package_id);

      // Sets: gunakan input manual jika ada, otherwise ambil dari set_count paket
      const finalSetsRemaining =
        formData.sets_remaining !== null && formData.sets_remaining !== undefined
          ? formData.sets_remaining
          : (selectedPkg?.set_count ?? 0);

      // Expiry: jika kosong dan bukan lifetime, hitung dari duration_days
      let finalExpiry = formData.expires_at ?? null;
      if (!finalExpiry && selectedPkg?.duration_days) {
        const d = new Date();
        d.setDate(d.getDate() + selectedPkg.duration_days);
        finalExpiry = d.toISOString();
      }

      if (formData.id) {
        const { error } = await supabase
          .from('user_subscriptions')
          .update({
            package_id: formData.package_id,
            status: formData.status,
            expires_at: finalExpiry,
            sets_remaining: finalSetsRemaining,
          })
          .eq('id', formData.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_subscriptions')
          .insert([{
            user_id: formData.user_id,
            package_id: formData.package_id,
            status: formData.status || 'active',
            expires_at: finalExpiry,
            sets_remaining: finalSetsRemaining,
            sets_purchased: selectedPkg?.set_count || 0,
            starts_at: new Date().toISOString(),
            total_paid: 0,
          }]);
        if (error) throw error;
      }

      await fetchData();
      setEditingSubscription(null);
      setIsCreating(false);
    } catch (error) {
      console.error('Error saving:', error);
      alert('Gagal menyimpan subskripsi. Periksa konsol untuk detail.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus subskripsi ini?')) return;
    try {
      const { error } = await supabase.from('user_subscriptions').delete().eq('id', id);
      if (error) throw error;
      await fetchData();
    } catch (error) {
      console.error('Error deleting:', error);
    }
  };

  // ── Form ──────────────────────────────────────────────────────────────────

  const SubscriptionForm: React.FC<{
    data: Partial<UserSubscription>;
    onCancel: () => void;
  }> = ({ data, onCancel }) => {
    const [form, setForm] = useState<Partial<UserSubscription>>(data);
    const grouped = groupPackages(packages);
    const selectedPkg = packages.find(p => p.id === form.package_id);

    return (
      <div className="bg-white p-6 rounded-2xl shadow-xl mb-8 border-t-4 border-blue-600">
        <h3 className="text-lg font-bold mb-6 text-gray-800 flex items-center gap-2">
          {data.id
            ? <><Edit2 className="w-5 h-5 text-blue-600" /> Edit Subskripsi</>
            : <><Plus className="w-5 h-5 text-green-600" /> Tambah Subskripsi Baru</>
          }
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

          {/* USER */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">User</label>
            <select
              value={form.user_id || ''}
              onChange={e => setForm({ ...form, user_id: e.target.value })}
              disabled={!!data.id}
              className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm disabled:bg-gray-50 disabled:text-gray-400"
            >
              <option value="">— Pilih Email User —</option>
              {users.map(u => <option key={u.id} value={u.id}>{u.email}</option>)}
            </select>
          </div>

          {/* PACKAGE — grouped by language_mode */}
          <div className="md:col-span-2">
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Paket</label>
            <select
              value={form.package_id || ''}
              onChange={e => setForm({ ...form, package_id: e.target.value, expires_at: null, sets_remaining: null })}
              className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
            >
              <option value="">— Pilih Paket —</option>
              {grouped.map(([lang, pkgs]) => (
                <optgroup key={lang} label={LANG_LABEL[lang] ?? lang}>
                  {pkgs.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name_id}
                      {' — '}
                      {isUnlimited(p.set_count) ? 'Unlimited' : `${p.sessions_per_subject ?? p.set_count} sesi/subj`}
                      {' · '}
                      {p.duration_days ? `${p.duration_days} hari` : 'Selamanya'}
                      {' · '}
                      Rp {p.price_idr?.toLocaleString('id-ID')}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            {/* Package preview card */}
            {selectedPkg && (
              <div className="mt-3 p-3 bg-blue-50 rounded-xl border border-blue-100 flex flex-wrap gap-3 text-xs">
                <span className={`px-2 py-1 rounded-full font-bold ${tierBadge(selectedPkg.tier)}`}>
                  {selectedPkg.tier.toUpperCase()}
                </span>
                <span className="text-gray-600">
                  🌐 {LANG_LABEL[selectedPkg.language_mode] ?? selectedPkg.language_mode}
                </span>
                <span className="text-gray-600">
                  📚 {isUnlimited(selectedPkg.set_count) ? 'Unlimited sesi' : `${selectedPkg.sessions_per_subject ?? selectedPkg.set_count} sesi/subj (${selectedPkg.set_count} total)`}
                </span>
                <span className="text-gray-600">
                  ⏱ {selectedPkg.duration_days ? `${selectedPkg.duration_days} hari` : 'Lifetime'}
                </span>
                <span className="text-gray-600">
                  💰 Rp {selectedPkg.price_idr?.toLocaleString('id-ID')}
                </span>
              </div>
            )}
          </div>

          {/* STATUS */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Status</label>
            <select
              value={form.status || 'active'}
              onChange={e => setForm({ ...form, status: e.target.value as any })}
              className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
            >
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* EXPIRES AT */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
              Berlaku Sampai
              <span className="ml-1 font-normal text-gray-400">(kosong = otomatis dari paket)</span>
            </label>
            <input
              type="datetime-local"
              value={form.expires_at ? new Date(form.expires_at).toISOString().slice(0, 16) : ''}
              onChange={e => setForm({ ...form, expires_at: e.target.value ? new Date(e.target.value).toISOString() : null })}
              className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
            />
          </div>

          {/* SETS REMAINING */}
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
              Sisa Sesi (Total)
              <span className="ml-1 font-normal text-gray-400">(kosong = ikut paket)</span>
            </label>
            <input
              type="number"
              min={0}
              placeholder={
                selectedPkg
                  ? isUnlimited(selectedPkg.set_count)
                    ? 'Default: 99999 (Unlimited)'
                    : `Default: ${selectedPkg.set_count}`
                  : 'Contoh: 10'
              }
              value={form.sets_remaining ?? ''}
              onChange={e => setForm({ ...form, sets_remaining: e.target.value === '' ? null : parseInt(e.target.value) })}
              className="w-full p-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none text-sm"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-gray-100">
          <button
            onClick={onCancel}
            className="px-5 py-2.5 text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors flex items-center gap-2 text-sm font-medium"
          >
            <X className="w-4 h-4" /> Batal
          </button>
          <button
            onClick={() => handleSave(form)}
            className="px-6 py-2.5 text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-all flex items-center gap-2 shadow-md text-sm font-bold"
          >
            <Save className="w-4 h-4" /> Simpan Akses User
          </button>
        </div>
      </div>
    );
  };

  // ── Table ─────────────────────────────────────────────────────────────────

  const filteredSubscriptions = subscriptions.filter(sub =>
    !searchEmail || sub.user_email?.toLowerCase().includes(searchEmail.toLowerCase())
  );

  if (loading) {
    return (
      <div className="text-white text-center py-20 animate-pulse text-xl">
        Memuat Data Subskripsi...
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
        <div>
          <h2 className="text-3xl font-bold text-white flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-green-400" />
            Manajemen Akses User
          </h2>
          <p className="text-blue-100 opacity-80 mt-1">
            Aktifkan paket ujian dan atur kuota sesi user secara manual.
          </p>
        </div>
        <button
          onClick={() => { setIsCreating(true); setEditingSubscription(null); }}
          className="bg-white text-[#1a365d] px-6 py-3 rounded-xl font-bold hover:bg-blue-50 transition-all flex items-center gap-2 shadow-xl"
        >
          <Plus className="w-5 h-5" /> Tambah Langganan
        </button>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Cari berdasarkan email user..."
        value={searchEmail}
        onChange={e => setSearchEmail(e.target.value)}
        className="w-full px-5 py-4 bg-white/10 border border-white/20 rounded-2xl text-white placeholder-white/50 focus:outline-none focus:ring-2 focus:ring-white/30 backdrop-blur-sm transition-all"
      />

      {/* Form */}
      {(isCreating || editingSubscription) && (
        <SubscriptionForm
          data={editingSubscription || {}}
          onCancel={() => { setIsCreating(false); setEditingSubscription(null); }}
        />
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-100">
            <thead className="bg-gray-50/70">
              <tr>
                {['User', 'Paket', 'Bahasa', 'Tier', 'Sisa Sesi', 'Status', 'Masa Berlaku', 'Aksi'].map(h => (
                  <th key={h} className="px-5 py-4 text-left text-xs font-bold text-gray-400 uppercase tracking-wider">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredSubscriptions.map(sub => {
                const pkg = sub.subscription_packages;
                return (
                  <tr key={sub.id} className="hover:bg-blue-50/30 transition-colors">
                    <td className="px-5 py-4 text-sm font-semibold text-gray-900 whitespace-nowrap">
                      {sub.user_email}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2 text-sm text-gray-700 whitespace-nowrap">
                        <Package className="w-4 h-4 text-blue-500 shrink-0" />
                        {pkg?.name_id || '—'}
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className="text-xs font-semibold text-gray-600">
                        {pkg?.language_mode ? (LANG_LABEL[pkg.language_mode] ?? pkg.language_mode) : '—'}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {pkg?.tier && (
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${tierBadge(pkg.tier)}`}>
                          {pkg.tier.toUpperCase()}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <span className={`text-sm font-bold ${isUnlimited(sub.sets_remaining) ? 'text-blue-600' : 'text-gray-800'}`}>
                        {isUnlimited(sub.sets_remaining) ? '∞ Unlimited' : `${sub.sets_remaining} sesi`}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <StatusBadge status={sub.status} />
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600 font-medium whitespace-nowrap">
                      {sub.expires_at
                        ? new Date(sub.expires_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
                        : <span className="text-blue-600 font-semibold">Selamanya</span>
                      }
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => { setEditingSubscription(sub); setIsCreating(false); }}
                        className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(sub.id)}
                        className="p-2 text-red-500 hover:bg-red-100 rounded-lg transition-colors"
                        title="Hapus"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredSubscriptions.length === 0 && (
          <div className="text-center py-16">
            <Users className="w-14 h-14 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">Tidak ada subskripsi ditemukan</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserSubscriptionManager;
