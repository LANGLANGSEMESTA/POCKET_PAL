import { useState, useEffect } from 'react';
import { X, AlertCircle, Lock, Mail, CreditCard, Smartphone, Ticket, Package, TrendingUp } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { canPurchaseSet, recordPurchase } from '../../lib/referral';
import { supabase } from '../../lib/supabase';
import { motion, AnimatePresence } from 'framer-motion';
import { claimCoupon, getUserCoupons, calculateDiscountedPrice } from '../../lib/coupon';
import { useLanguage } from '../../contexts/LanguageContext';
import { getUserCurrency, type Currency } from '../../lib/currency';

interface SubscriptionPackage {
  id: string;
  name: string;
  name_id: string;
  description: string;
  description_id: string;
  price: number;
  price_idr: number | null;
  price_usd: number | null;
  original_price: number | null;
  package_type: string;
  set_count: number | null;
  duration_days: number | null;
  is_popular: boolean;
}

interface PaymentModalProps {
  set: {
    id: string;
    set_number: number;
    title: string;
    price_usd: number;
    price_idr: number;
  };
  onClose: () => void;
  onSuccess: () => void;
}

export function PaymentModal({ set, onClose, onSuccess }: PaymentModalProps) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const [canPurchase, setCanPurchase] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showManualPayment, setShowManualPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'bank_transfer' | 'e_wallet' | 'other'>('bank_transfer');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState<Currency>('USD');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ discount: number; code: string } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<SubscriptionPackage | null>(null);
  const [showPackages, setShowPackages] = useState(true);

  useEffect(() => {
    checkPurchaseEligibility();
    fetchPackages();
    detectCurrency();
  }, [user, set]);

  const detectCurrency = async () => {
    const detectedCurrency = await getUserCurrency();
    setSelectedCurrency(detectedCurrency);
  };

  const fetchPackages = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_packages')
        .select('*')
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      if (error) throw error;
      setPackages(data || []);
    } catch (error) {
      console.error('Error fetching packages:', error);
    }
  };

  const checkPurchaseEligibility = async () => {
    if (!user) return;

    const result = await canPurchaseSet(user.id, set.set_number);

    setCanPurchase(result.canPurchase);
    if (!result.canPurchase && result.reason) {
      setErrorMessage(result.reason);
    }
    setLoading(false);
  };

  const handleApplyCoupon = async () => {
    if (!user || !couponCode.trim()) return;

    setCouponError('');
    const result = await claimCoupon(couponCode.trim(), user.id);

    if (result.success && result.discount_percentage) {
      setAppliedCoupon({
        discount: result.discount_percentage,
        code: couponCode.toUpperCase()
      });
      setCouponCode('');
    } else {
      setCouponError(result.error || 'Gagal menggunakan kupon');
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError('');
  };

  const getOriginalPrice = () => {
    return selectedCurrency === 'USD' ? set.price_usd : set.price_idr;
  };

  const getFinalPrice = () => {
    const originalPrice = getOriginalPrice();
    if (!appliedCoupon) return originalPrice;
    return calculateDiscountedPrice(originalPrice, appliedCoupon.discount);
  };

  const handleManualPaymentSubmission = async () => {
    if (!user || !canPurchase || !selectedPackage) return;

    setProcessing(true);

    try {
      const finalAmount = selectedPackage.price;
      const packageInfo = `Package: ${selectedPackage.name_id} - ${selectedPackage.description_id}`;

      const { error } = await supabase
        .from('manual_payment_submissions')
        .insert({
          user_id: user.id,
          set_id: set.id,
          set_number: set.set_number,
          amount: finalAmount,
          currency: 'IDR',
          payment_method: paymentMethod,
          payment_proof_notes: `${packageInfo}\n${paymentNotes}`,
          status: 'pending',
        });

      if (error) throw error;

      alert('Payment submission received! Please send your payment proof to support@cscagate.com. Admin will verify within 24 hours.');
      onClose();
    } catch (error) {
      console.error('Submission error:', error);
      setErrorMessage('Failed to submit payment. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
        >
          <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-6 text-white">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-2xl font-bold">Purchase Question Set</h3>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <p className="text-blue-100">{set.title}</p>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="text-center py-8">
                <div className="text-gray-500">Checking eligibility...</div>
              </div>
            ) : !canPurchase ? (
              <div className="space-y-4">
                <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <Lock className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-red-900 mb-1">
                      Cannot Purchase This Set
                    </div>
                    <div className="text-sm text-red-700">{errorMessage}</div>
                  </div>
                </div>

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="font-semibold text-blue-900 mb-2">
                    Sequential Purchase Required
                  </div>
                  <div className="text-sm text-blue-700 space-y-1">
                    <p>• First purchase must be Set 2</p>
                    <p>• Each purchase must be in order (2, 3, 4...)</p>
                    <p>• You cannot skip sets</p>
                    <p>• Free sets from referrals don't affect this order</p>
                  </div>
                </div>

                <button
                  onClick={onClose}
                  className="w-full px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
                >
                  Close
                </button>
              </div>
            ) : showPackages ? (
              <div className="space-y-6">
                <div className="text-center py-4">
                  <div className="text-4xl font-bold text-gray-900 mb-1">Set {set.set_number}</div>
                  <div className="text-gray-600">{set.title}</div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-blue-900 flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      Choose Subscription Package
                    </h4>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedCurrency('IDR')}
                        className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                          selectedCurrency === 'IDR' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'
                        }`}
                      >
                        IDR (Rp)
                      </button>
                      <button
                        onClick={() => setSelectedCurrency('USD')}
                        className={`px-3 py-1 rounded text-sm font-semibold transition-colors ${
                          selectedCurrency === 'USD' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700'
                        }`}
                      >
                        USD ($)
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-blue-700">
                    Each new question set purchase automatically extends your access validity!
                  </p>
                </div>

                <div className="space-y-3">
                  {packages.map((pkg) => (
                    <div
                      key={pkg.id}
                      onClick={() => {
                        setSelectedPackage(pkg);
                        setShowPackages(false);
                      }}
                      className={`relative border-2 rounded-xl p-4 cursor-pointer transition-all hover:shadow-lg ${
                        pkg.is_popular ? 'border-yellow-400 bg-yellow-50' : 'border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      {pkg.is_popular && (
                        <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 px-3 py-1 rounded-bl-lg rounded-tr-lg text-xs font-bold flex items-center gap-1">
                          <TrendingUp className="w-3 h-3" />
                          MOST POPULAR
                        </div>
                      )}

                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className="font-bold text-gray-900 text-lg">{pkg.name}</h4>
                          <p className="text-sm text-gray-600">{pkg.description}</p>
                        </div>
                        <div className="text-right">
                          {pkg.original_price && (
                            <div className="text-sm line-through text-gray-400">
                              {selectedCurrency === 'IDR' ? 'Rp' : '$'} {pkg.original_price.toLocaleString(selectedCurrency === 'IDR' ? 'id-ID' : 'en-US')}
                            </div>
                          )}
                          <div className="text-2xl font-bold text-blue-600">
                            {selectedCurrency === 'IDR'
                              ? `Rp ${(pkg.price_idr || pkg.price).toLocaleString('id-ID')}`
                              : `$${(pkg.price_usd || (pkg.price / 15000)).toFixed(2)}`
                            }
                          </div>
                        </div>
                      </div>

                      <div className="flex gap-4 text-sm text-gray-600 mt-3 pt-3 border-t border-gray-200">
                        <div>
                          <span className="font-semibold">Set Count:</span> {pkg.set_count || 'Unlimited'}
                        </div>
                        <div>
                          <span className="font-semibold">Validity:</span> {pkg.duration_days ? `${pkg.duration_days} days` : 'Forever'}
                        </div>
                      </div>

                      {pkg.package_type === 'lifetime' && (
                        <div className="mt-3 bg-green-100 border border-green-300 rounded-lg px-3 py-2 text-sm text-green-800 font-semibold">
                          Unlimited Access Forever!
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
                  <strong>Info:</strong> Each time you purchase a new question set with the same package, the validity period will automatically extend from your previous expiration date.
                </div>
              </div>
            ) : !showManualPayment ? (
              <div className="space-y-6">
                <button
                  onClick={() => setShowPackages(true)}
                  className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
                >
                  ← Back to package selection
                </button>

                <div className="text-center py-4">
                  <div className="text-4xl font-bold text-gray-900 mb-1">Set {set.set_number}</div>
                  <div className="text-gray-600">{set.title}</div>
                </div>

                {selectedPackage && (
                  <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border-2 border-blue-200 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <div className="text-sm text-gray-600 mb-1">Selected Package</div>
                        <div className="text-2xl font-bold text-gray-900">{selectedPackage.name}</div>
                        <div className="text-sm text-gray-600 mt-1">{selectedPackage.description}</div>
                      </div>
                      <div className="text-right">
                        {selectedPackage.original_price && (
                          <div className="text-sm line-through text-gray-400">
                            {selectedCurrency === 'IDR' ? 'Rp' : '$'} {selectedPackage.original_price.toLocaleString(selectedCurrency === 'IDR' ? 'id-ID' : 'en-US')}
                          </div>
                        )}
                        <div className="text-3xl font-bold text-blue-600">
                          {selectedCurrency === 'IDR'
                            ? `Rp ${(selectedPackage.price_idr || selectedPackage.price).toLocaleString('id-ID')}`
                            : `$${(selectedPackage.price_usd || (selectedPackage.price / 15000)).toFixed(2)}`
                          }
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div className="bg-white rounded-lg p-3">
                        <div className="text-gray-600">Set Count</div>
                        <div className="font-semibold text-gray-900">
                          {selectedPackage.set_count || 'Unlimited'}
                        </div>
                      </div>
                      <div className="bg-white rounded-lg p-3">
                        <div className="text-gray-600">Validity</div>
                        <div className="font-semibold text-gray-900">
                          {selectedPackage.duration_days ? `${selectedPackage.duration_days} days` : 'Forever'}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-200 rounded-xl p-6">
                  <div className="flex items-start gap-3 mb-4">
                    <Mail className="w-6 h-6 text-amber-600 flex-shrink-0 mt-1" />
                    <div>
                      <h4 className="font-bold text-gray-900 mb-2">Manual Payment Available</h4>
                      <p className="text-sm text-gray-700 mb-3">
                        Send your payment proof to <span className="font-semibold text-amber-700">support@cscagate.com</span> and our admin will verify within 24 hours.
                      </p>
                      <button
                        onClick={() => setShowManualPayment(true)}
                        disabled={processing}
                        className="w-full px-4 py-3 bg-amber-600 text-white rounded-lg font-semibold hover:bg-amber-700 transition-colors disabled:opacity-50"
                      >
                        Continue with Manual Payment
                      </button>
                    </div>
                  </div>
                </div>

                <div className="text-xs text-gray-500 text-center">
                  Automated payment via Stripe/Midtrans coming soon
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <button
                  onClick={() => setShowManualPayment(false)}
                  className="text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
                >
                  ← Back to payment options
                </button>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="font-semibold text-blue-900 mb-2">
                    Total Payment
                  </div>
                  <div className="text-3xl font-bold text-blue-600">
                    {selectedCurrency === 'IDR'
                      ? `Rp ${(selectedPackage?.price_idr || selectedPackage?.price || 0).toLocaleString('id-ID')}`
                      : `$${(selectedPackage?.price_usd || ((selectedPackage?.price || 0) / 15000)).toFixed(2)}`
                    }
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Payment Method
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="bank_transfer"
                        checked={paymentMethod === 'bank_transfer'}
                        onChange={(e) => setPaymentMethod(e.target.value as 'bank_transfer')}
                        className="w-4 h-4"
                      />
                      <CreditCard className="w-5 h-5 text-gray-600" />
                      <span className="font-medium">Bank Transfer</span>
                    </label>
                    <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="e_wallet"
                        checked={paymentMethod === 'e_wallet'}
                        onChange={(e) => setPaymentMethod(e.target.value as 'e_wallet')}
                        className="w-4 h-4"
                      />
                      <Smartphone className="w-5 h-5 text-gray-600" />
                      <span className="font-medium">E-Wallet (GoPay, OVO, Dana, etc)</span>
                    </label>
                    <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="other"
                        checked={paymentMethod === 'other'}
                        onChange={(e) => setPaymentMethod(e.target.value as 'other')}
                        className="w-4 h-4"
                      />
                      <span className="font-medium">Other</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Payment Notes (Optional)
                  </label>
                  <textarea
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={3}
                    placeholder="e.g., Paid via BCA transfer at 14:30, reference number: 123456789"
                  />
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Mail className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-gray-700">
                      <p className="font-semibold text-amber-900 mb-2">Next Steps:</p>
                      <ol className="list-decimal list-inside space-y-1">
                        <li>Click "Submit Payment" below</li>
                        <li>Send your payment proof (screenshot/photo) to: <br/>
                          <span className="font-bold text-amber-700">support@cscagate.com</span>
                        </li>
                        <li>Include your email and Set {set.set_number} in the email subject</li>
                        <li>Admin will verify within 24 hours</li>
                      </ol>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleManualPaymentSubmission}
                  disabled={processing}
                  className="w-full px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-bold text-lg hover:from-blue-700 hover:to-cyan-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {processing ? 'Submitting...' : 'Submit Payment'}
                </button>

                {errorMessage && (
                  <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-red-700">{errorMessage}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
