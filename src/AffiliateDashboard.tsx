import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { ArrowLeft, Copy, CheckCircle, TrendingUp, DollarSign, Users, Clock, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface AgentProfile {
  id: string;
  agent_code: string;
  full_name: string;
  email: string;
  phone: string | null;
  bank_name: string | null;
  bank_account_number: string | null;
  bank_account_name: string | null;
  status: string;
  total_sales: number;
  total_commission_earned: number;
  total_commission_paid: number;
}

interface CommissionRecord {
  id: string;
  sale_amount_idr: number;
  commission_amount_idr: number;
  status: string;
  created_at: string;
}

interface WithdrawalRequest {
  id: string;
  amount_idr: number;
  status: string;
  requested_at: string;
  admin_note: string | null;
}

interface AffiliateDashboardProps {
  onBack: () => void;
}

export default function AffiliateDashboard({ onBack }: AffiliateDashboardProps) {
  const { user } = useAuth();
  const [agent, setAgent] = useState<AgentProfile | null>(null);
  const [commissions, setCommissions] = useState<CommissionRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [showRegister, setShowRegister] = useState(false);
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);
  const [showBankForm, setShowBankForm] = useState(false);
  const [registerForm, setRegisterForm] = useState({ phone: '', bank_name: '', bank_account_number: '', bank_account_name: '' });
  const [withdrawForm, setWithdrawForm] = useState({ amount_idr: '', bank_name: '', bank_account_number: '', bank_account_name: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: agentData } = await supabase
        .from('agent_profiles')
        .select('*')
        .eq('user_id', user!.id)
        .maybeSingle();

      if (agentData) {
        setAgent(agentData);
        const { data: commData } = await supabase
          .from('commission_records')
          .select('*')
          .eq('agent_id', agentData.id)
          .order('created_at', { ascending: false })
          .limit(20);
        if (commData) setCommissions(commData);

        const { data: wdData } = await supabase
          .from('withdrawal_requests')
          .select('*')
          .eq('agent_id', agentData.id)
          .order('requested_at', { ascending: false })
          .limit(10);
        if (wdData) setWithdrawals(wdData);
      }
    } catch (err) {
      console.error('Error loading affiliate data:', err);
    } finally {
      setLoading(false);
    }
  };

  const generateAgentCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  };

  const handleRegister = async () => {
    setSubmitting(true);
    setError('');
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, email')
        .eq('id', user!.id)
        .maybeSingle();

      const agentCode = generateAgentCode();
      const { error: insertError } = await supabase
        .from('agent_profiles')
        .insert({
          user_id: user!.id,
          agent_code: agentCode,
          full_name: profile?.full_name || 'Agent',
          email: profile?.email || user!.email,
          phone: registerForm.phone || null,
          bank_name: registerForm.bank_name || null,
          bank_account_number: registerForm.bank_account_number || null,
          bank_account_name: registerForm.bank_account_name || null,
        });

      if (insertError) throw insertError;
      setSuccess('Akun afiliasi berhasil dibuat!');
      setShowRegister(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Gagal mendaftar');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWithdraw = async () => {
    setSubmitting(true);
    setError('');
    try {
      const amount = parseInt(withdrawForm.amount_idr);
      const available = (agent?.total_commission_earned || 0) - (agent?.total_commission_paid || 0);

      if (amount < 500000) throw new Error('Minimum withdrawal Rp 500.000');
      if (amount > available) throw new Error('Saldo tidak mencukupi');

      const { error: insertError } = await supabase
        .from('withdrawal_requests')
        .insert({
          agent_id: agent!.id,
          amount_idr: amount,
          bank_name: withdrawForm.bank_name || agent!.bank_name || '',
          bank_account_number: withdrawForm.bank_account_number || agent!.bank_account_number || '',
          bank_account_name: withdrawForm.bank_account_name || agent!.bank_account_name || '',
        });

      if (insertError) throw insertError;
      setSuccess('Request withdrawal berhasil dikirim! Admin akan memproses dalam 3 hari kerja.');
      setShowWithdrawForm(false);
      await loadData();
    } catch (err: any) {
      setError(err.message || 'Gagal request withdrawal');
    } finally {
      setSubmitting(false);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(agent?.agent_code || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyLink = () => {
    navigator.clipboard.writeText(`https://cscagateway.com?ref=${agent?.agent_code}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const available = (agent?.total_commission_earned || 0) - (agent?.total_commission_paid || 0);
  const pendingWd = withdrawals.filter(w => w.status === 'pending').reduce((sum, w) => sum + w.amount_idr, 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#C62828] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <button onClick={onBack} className="flex items-center gap-2 text-gray-600 hover:text-[#C62828]">
            <ArrowLeft className="w-5 h-5" /><span>Back to Dashboard</span>
          </button>
          <h1 className="text-xl font-bold text-[#212121]">CSCA Gateway Affiliate</h1>
          <div className="w-32" />
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">

        {/* Alert */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}
        {success && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0" />
            <p className="text-green-700 text-sm">{success}</p>
          </div>
        )}

        {!agent ? (
          /* ── BELUM DAFTAR ── */
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-[#C62828] to-[#D4AF37] p-8 text-white text-center">
                <DollarSign className="w-16 h-16 mx-auto mb-4 opacity-90" />
                <h2 className="text-3xl font-bold mb-2">Bergabung sebagai Afiliasi</h2>
                <p className="text-white/80">Dapatkan komisi 15% untuk setiap penjualan melalui kode Anda</p>
              </div>
              <div className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                  {[
                    { icon: DollarSign, title: 'Komisi 15%', desc: 'Dari setiap penjualan via kode Anda' },
                    { icon: Users, title: 'Daftar Gratis', desc: 'Tidak ada biaya pendaftaran' },
                    { icon: TrendingUp, title: 'Min. Withdrawal', desc: 'Rp 500.000 (IDR) / $100 (USD)' },
                  ].map((item, i) => (
                    <div key={i} className="text-center p-4 bg-gray-50 rounded-xl">
                      <item.icon className="w-8 h-8 mx-auto mb-2 text-[#C62828]" />
                      <p className="font-semibold text-[#212121]">{item.title}</p>
                      <p className="text-sm text-gray-500 mt-1">{item.desc}</p>
                    </div>
                  ))}
                </div>

                {!showRegister ? (
                  <div className="text-center">
                    <button
                      onClick={() => setShowRegister(true)}
                      className="px-8 py-4 bg-gradient-to-r from-[#C62828] to-[#D4AF37] text-white rounded-xl font-bold text-lg hover:opacity-90 transition-all"
                    >
                      Daftar Sekarang — Gratis
                    </button>
                    <p className="text-sm text-gray-500 mt-3">Kode afiliasi aktif langsung setelah daftar</p>
                  </div>
                ) : (
                  <div className="max-w-md mx-auto space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nomor HP (opsional)</label>
                      <input type="tel" placeholder="+62 8xx xxxx xxxx"
                        value={registerForm.phone}
                        onChange={e => setRegisterForm({ ...registerForm, phone: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-[#C62828]" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nama Bank (opsional)</label>
                      <input type="text" placeholder="BCA, Mandiri, BRI, dll"
                        value={registerForm.bank_name}
                        onChange={e => setRegisterForm({ ...registerForm, bank_name: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-[#C62828]" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nomor Rekening (opsional)</label>
                      <input type="text" placeholder="1234567890"
                        value={registerForm.bank_account_number}
                        onChange={e => setRegisterForm({ ...registerForm, bank_account_number: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-[#C62828]" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nama Rekening (opsional)</label>
                      <input type="text" placeholder="Nama sesuai rekening"
                        value={registerForm.bank_account_name}
                        onChange={e => setRegisterForm({ ...registerForm, bank_account_name: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-[#C62828]" />
                    </div>
                    <p className="text-xs text-gray-500">Info bank bisa dilengkapi nanti sebelum withdrawal.</p>
                    <div className="flex gap-3">
                      <button onClick={() => setShowRegister(false)}
                        className="flex-1 py-3 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-50">
                        Batal
                      </button>
                      <button onClick={handleRegister} disabled={submitting}
                        className="flex-1 py-3 bg-[#C62828] text-white rounded-xl font-semibold hover:bg-[#A61F1F] disabled:opacity-50">
                        {submitting ? 'Memproses...' : 'Daftar Sekarang'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          /* ── SUDAH DAFTAR ── */
          <>
            {/* Stats */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Total Penjualan', value: agent.total_sales, suffix: ' sale', icon: Users, color: 'text-blue-600' },
                  { label: 'Total Komisi', value: `Rp ${agent.total_commission_earned.toLocaleString('id-ID')}`, suffix: '', icon: TrendingUp, color: 'text-green-600' },
                  { label: 'Saldo Tersedia', value: `Rp ${available.toLocaleString('id-ID')}`, suffix: '', icon: DollarSign, color: 'text-[#C62828]' },
                  { label: 'Pending WD', value: `Rp ${pendingWd.toLocaleString('id-ID')}`, suffix: '', icon: Clock, color: 'text-amber-600' },
                ].map((stat, i) => (
                  <div key={i} className="bg-white rounded-2xl shadow-sm p-5 border border-gray-100">
                    <stat.icon className={`w-6 h-6 ${stat.color} mb-2`} />
                    <p className="text-xs text-gray-500">{stat.label}</p>
                    <p className={`text-xl font-bold mt-1 ${stat.color}`}>{stat.value}{stat.suffix}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Kode Afiliasi */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
              <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
                <h3 className="font-bold text-[#212121] mb-4">Kode & Link Afiliasi Anda</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Kode Afiliasi</p>
                    <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-4">
                      <span className="text-2xl font-bold text-[#C62828] tracking-widest flex-1">{agent.agent_code}</span>
                      <button onClick={copyCode} className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
                        {copied ? <CheckCircle className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5 text-gray-500" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-2">Link Referral</p>
                    <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-4">
                      <span className="text-sm text-gray-700 flex-1 truncate">cscagateway.com?ref={agent.agent_code}</span>
                      <button onClick={copyLink} className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
                        {copied ? <CheckCircle className="w-5 h-5 text-green-600" /> : <Copy className="w-5 h-5 text-gray-500" />}
                      </button>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-3">Bagikan kode atau link ini ke calon pembeli. Komisi otomatis tercatat saat mereka membeli.</p>
              </div>
            </motion.div>

            {/* Withdrawal */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
              <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-[#212121]">Withdrawal Komisi</h3>
                  <button
                    onClick={() => setShowWithdrawForm(!showWithdrawForm)}
                    disabled={available < 500000}
                    className="px-4 py-2 bg-[#C62828] text-white rounded-xl text-sm font-semibold hover:bg-[#A61F1F] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Request Withdrawal
                  </button>
                </div>

                {available < 500000 && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                    <p className="text-amber-700 text-sm">Saldo belum mencapai minimum withdrawal Rp 500.000. Saldo saat ini: <strong>Rp {available.toLocaleString('id-ID')}</strong></p>
                  </div>
                )}

                {showWithdrawForm && (
                  <div className="bg-gray-50 rounded-xl p-5 mb-4 space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Jumlah Withdrawal (Rp)</label>
                      <input type="number" placeholder="500000"
                        value={withdrawForm.amount_idr}
                        onChange={e => setWithdrawForm({ ...withdrawForm, amount_idr: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-[#C62828]" />
                      <p className="text-xs text-gray-500 mt-1">Saldo tersedia: Rp {available.toLocaleString('id-ID')}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nama Bank</label>
                      <input type="text" placeholder={agent.bank_name || 'BCA, Mandiri, dll'}
                        value={withdrawForm.bank_name}
                        onChange={e => setWithdrawForm({ ...withdrawForm, bank_name: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-[#C62828]" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nomor Rekening</label>
                      <input type="text" placeholder={agent.bank_account_number || '1234567890'}
                        value={withdrawForm.bank_account_number}
                        onChange={e => setWithdrawForm({ ...withdrawForm, bank_account_number: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-[#C62828]" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Nama Rekening</label>
                      <input type="text" placeholder={agent.bank_account_name || 'Nama sesuai rekening'}
                        value={withdrawForm.bank_account_name}
                        onChange={e => setWithdrawForm({ ...withdrawForm, bank_account_name: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:outline-none focus:border-[#C62828]" />
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => setShowWithdrawForm(false)}
                        className="flex-1 py-2 border border-gray-300 rounded-xl text-gray-600 hover:bg-gray-100 text-sm">
                        Batal
                      </button>
                      <button onClick={handleWithdraw} disabled={submitting}
                        className="flex-1 py-2 bg-[#C62828] text-white rounded-xl text-sm font-semibold hover:bg-[#A61F1F] disabled:opacity-50">
                        {submitting ? 'Memproses...' : 'Kirim Request'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Riwayat Withdrawal */}
                {withdrawals.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-gray-700">Riwayat Withdrawal</p>
                    {withdrawals.map(wd => (
                      <div key={wd.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <div>
                          <p className="text-sm font-semibold text-[#212121]">Rp {wd.amount_idr.toLocaleString('id-ID')}</p>
                          <p className="text-xs text-gray-500">{new Date(wd.requested_at).toLocaleDateString('id-ID')}</p>
                          {wd.admin_note && <p className="text-xs text-gray-500 mt-1">{wd.admin_note}</p>}
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          wd.status === 'paid' ? 'bg-green-100 text-green-700' :
                          wd.status === 'approved' ? 'bg-blue-100 text-blue-700' :
                          wd.status === 'rejected' ? 'bg-red-100 text-red-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {wd.status === 'paid' ? 'Dibayar' : wd.status === 'approved' ? 'Disetujui' : wd.status === 'rejected' ? 'Ditolak' : 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>

            {/* Riwayat Komisi */}
            {commissions.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                <div className="bg-white rounded-2xl shadow-sm p-6 border border-gray-100">
                  <h3 className="font-bold text-[#212121] mb-4">Riwayat Komisi</h3>
                  <div className="space-y-2">
                    {commissions.map(c => (
                      <div key={c.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                        <div>
                          <p className="text-sm font-semibold text-[#212121]">Rp {c.commission_amount_idr.toLocaleString('id-ID')}</p>
                          <p className="text-xs text-gray-500">Dari penjualan Rp {c.sale_amount_idr.toLocaleString('id-ID')} · {new Date(c.created_at).toLocaleDateString('id-ID')}</p>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          c.status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {c.status === 'paid' ? 'Dibayar' : 'Pending'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Ketentuan */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
                <p className="text-sm font-semibold text-amber-800 mb-2">Ketentuan Program</p>
                <ul className="text-sm text-amber-700 space-y-1 list-disc list-inside">
                  <li>Komisi 15% dihitung dari harga gross — payment fee ditanggung platform</li>
                  <li>Min. withdrawal Rp 500.000 (IDR) atau $100 (USD via PayPal)</li>
                  <li>Akun tidak aktif jika tidak ada penjualan selama 6 bulan</li>
                  <li>Dilarang menggunakan kode afiliasi sendiri untuk pembelian pribadi</li>
                  <li>Pembayaran diproses dalam 3 hari kerja setelah request disetujui</li>
                </ul>
              </div>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}