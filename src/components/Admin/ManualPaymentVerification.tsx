import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Check, X, Mail, Clock, User, DollarSign, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';

interface ManualPayment {
  id: string;
  user_id: string;
  set_id: string;
  set_number: number;
  amount: number;
  currency: string;
  payment_method: string;
  payment_proof_notes: string;
  status: string;
  submitted_at: string;
  verified_by: string | null;
  verified_at: string | null;
  rejection_reason: string | null;
  admin_notes: string | null;
  user_profiles: {
    email: string;
    full_name: string;
  };
  question_sets: {
    title: string;
  };
}

export function ManualPaymentVerification() {
  const [payments, setPayments] = useState<ManualPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'pending' | 'verified' | 'rejected' | 'all'>('pending');
  const [selectedPayment, setSelectedPayment] = useState<ManualPayment | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    loadPayments();
  }, [filter]);

  const loadPayments = async () => {
    setLoading(true);
    try {
      let query = supabase
        .from('manual_payment_submissions')
        .select(`
          *,
          user_profiles!manual_payment_submissions_user_id_fkey (email, full_name),
          question_sets (title)
        `)
        .order('submitted_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setPayments(data || []);
    } catch (error) {
      console.error('Error loading payments:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (payment: ManualPayment) => {
    if (!confirm(`Approve payment for ${payment.user_profiles.full_name}?`)) return;

    setProcessing(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('approve_manual_payment', {
        p_submission_id: payment.id,
        p_admin_id: userData.user.id,
        p_admin_notes: adminNotes || null,
      });

      if (error) throw error;

      if (data.success) {
        alert('Payment approved successfully!');
        setSelectedPayment(null);
        setAdminNotes('');
        loadPayments();
      } else {
        alert('Error: ' + data.error);
      }
    } catch (error: any) {
      console.error('Error approving payment:', error);
      alert('Failed to approve payment: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async (payment: ManualPayment) => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    if (!confirm(`Reject payment for ${payment.user_profiles.full_name}?`)) return;

    setProcessing(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) throw new Error('Not authenticated');

      const { data, error } = await supabase.rpc('reject_manual_payment', {
        p_submission_id: payment.id,
        p_admin_id: userData.user.id,
        p_rejection_reason: rejectionReason,
        p_admin_notes: adminNotes || null,
      });

      if (error) throw error;

      if (data.success) {
        alert('Payment rejected');
        setSelectedPayment(null);
        setAdminNotes('');
        setRejectionReason('');
        loadPayments();
      } else {
        alert('Error: ' + data.error);
      }
    } catch (error: any) {
      console.error('Error rejecting payment:', error);
      alert('Failed to reject payment: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-semibold rounded-full">
            Pending
          </span>
        );
      case 'verified':
        return (
          <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
            Verified
          </span>
        );
      case 'rejected':
        return (
          <span className="px-3 py-1 bg-red-100 text-red-800 text-xs font-semibold rounded-full">
            Rejected
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Manual Payment Verification</h2>
          <p className="text-sm text-gray-600 mt-1">
            Review and verify payment proofs sent to <span className="font-semibold">support@cscagate.com</span>
          </p>
        </div>
        <button
          onClick={loadPayments}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
        >
          Refresh
        </button>
      </div>

      <div className="flex gap-2">
        {(['pending', 'verified', 'rejected', 'all'] as const).map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 rounded-lg font-semibold transition-colors ${
              filter === status
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="text-gray-500">Loading payments...</div>
        </div>
      ) : payments.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <div className="text-gray-500">No {filter !== 'all' ? filter : ''} payments found</div>
        </div>
      ) : (
        <div className="grid gap-4">
          {payments.map((payment) => (
            <motion.div
              key={payment.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:border-blue-300 transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-blue-100 rounded-lg">
                    <User className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <div className="font-bold text-lg text-gray-900">
                      {payment.user_profiles.full_name}
                    </div>
                    <div className="text-sm text-gray-600">{payment.user_profiles.email}</div>
                    <div className="mt-2 flex items-center gap-2 text-sm text-gray-500">
                      <Clock className="w-4 h-4" />
                      {new Date(payment.submitted_at).toLocaleString()}
                    </div>
                  </div>
                </div>
                {getStatusBadge(payment.status)}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-600 mb-1">Question Set</div>
                  <div className="font-semibold text-gray-900">
                    Set {payment.set_number}
                  </div>
                  <div className="text-xs text-gray-500">{payment.question_sets.title}</div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-600 mb-1">Amount</div>
                  <div className="font-semibold text-gray-900">
                    {payment.currency === 'USD'
                      ? `$${payment.amount.toFixed(2)}`
                      : `Rp ${payment.amount.toLocaleString()}`}
                  </div>
                  <div className="text-xs text-gray-500">{payment.currency}</div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-600 mb-1">Payment Method</div>
                  <div className="font-semibold text-gray-900">
                    {payment.payment_method.replace('_', ' ').toUpperCase()}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-3">
                  <div className="text-xs text-gray-600 mb-1">Status</div>
                  <div className="font-semibold text-gray-900">{payment.status}</div>
                </div>
              </div>

              {payment.payment_proof_notes && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="text-xs font-semibold text-blue-900 mb-1">User Notes:</div>
                  <div className="text-sm text-gray-700">{payment.payment_proof_notes}</div>
                </div>
              )}

              {payment.status === 'rejected' && payment.rejection_reason && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="text-xs font-semibold text-red-900 mb-1">Rejection Reason:</div>
                  <div className="text-sm text-gray-700">{payment.rejection_reason}</div>
                </div>
              )}

              {payment.status === 'pending' && (
                <div className="flex gap-3">
                  <button
                    onClick={() => setSelectedPayment(payment)}
                    className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <Check className="w-5 h-5" />
                    Approve
                  </button>
                  <button
                    onClick={() => setSelectedPayment(payment)}
                    className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <X className="w-5 h-5" />
                    Reject
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      )}

      {selectedPayment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              Verify Payment - {selectedPayment.user_profiles.full_name}
            </h3>

            <div className="space-y-4 mb-6">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="text-sm text-gray-600 mb-2">Set {selectedPayment.set_number}</div>
                <div className="text-2xl font-bold text-gray-900">
                  {selectedPayment.currency === 'USD'
                    ? `$${selectedPayment.amount.toFixed(2)}`
                    : `Rp ${selectedPayment.amount.toLocaleString()}`}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Admin Notes (Optional)
                </label>
                <textarea
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Internal notes about this verification..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Rejection Reason (Required for rejection)
                </label>
                <textarea
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="e.g., Payment proof not clear, amount mismatch, etc."
                />
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <Mail className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-gray-700">
                    Check <span className="font-semibold">support@cscagate.com</span> for payment proof from{' '}
                    <span className="font-semibold">{selectedPayment.user_profiles.email}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setSelectedPayment(null);
                  setAdminNotes('');
                  setRejectionReason('');
                }}
                className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                disabled={processing}
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(selectedPayment)}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50"
                disabled={processing}
              >
                {processing ? 'Processing...' : 'Reject'}
              </button>
              <button
                onClick={() => handleApprove(selectedPayment)}
                className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
                disabled={processing}
              >
                {processing ? 'Processing...' : 'Approve'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
