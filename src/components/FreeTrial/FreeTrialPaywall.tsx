import React, { useEffect, useState } from 'react';
import { X, GraduationCap, CheckCircle, MessageCircle, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface FreeTrialPaywallProps {
  correctAnswers: number;
  totalQuestions: number;
  onClose?: () => void;
}

interface SubscriptionPackage {
  id: string;
  name: string;
  price: number;
  duration_days: number | null;
  is_popular: boolean;
  features: string[];
}

export function FreeTrialPaywall({ correctAnswers, totalQuestions, onClose }: FreeTrialPaywallProps) {
  const [packages, setPackages] = useState<SubscriptionPackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPackages();
  }, []);

  const loadPackages = async () => {
    try {
      const { data } = await supabase
        .from('subscription_packages')
        .select('*')
        .eq('is_active', true)
        .order('display_order');

      if (data) {
        setPackages(data);
      }
    } catch (error) {
      console.error('Error loading packages:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(price);
  };

  const openWhatsApp = () => {
    const message = encodeURIComponent(
      'Hi! I just used all 10 free questions and would like to upgrade my account. Can you help me activate a subscription?'
    );
    window.open(`https://wa.me/6281234567890?text=${message}`, '_blank');
  };

  const openTelegram = () => {
    const message = encodeURIComponent(
      'Hi! I just used all 10 free questions and would like to upgrade my account. Can you help me activate a subscription?'
    );
    window.open(`https://t.me/cscahelp?text=${message}`, '_blank');
  };

  const accuracy = totalQuestions > 0 ? Math.round((correctAnswers / totalQuestions) * 100) : 0;

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              You've Used All 10 Free Questions!
            </h2>
            <p className="text-gray-600">
              Great job getting started! Here's how you performed:
            </p>
          </div>

          {/* Progress Summary */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-6 mb-8">
            <div className="flex items-center justify-between mb-4">
              <div className="text-center flex-1">
                <div className="text-4xl font-bold text-blue-600 mb-1">
                  {correctAnswers}/{totalQuestions}
                </div>
                <div className="text-sm text-gray-600">Questions Correct</div>
              </div>
              <div className="h-12 w-px bg-gray-300 mx-4" />
              <div className="text-center flex-1">
                <div className="text-4xl font-bold text-blue-600 mb-1">
                  {accuracy}%
                </div>
                <div className="text-sm text-gray-600">Accuracy Rate</div>
              </div>
            </div>
            <div className="flex items-start space-x-2 text-sm text-gray-700 bg-white/50 rounded-lg p-3">
              <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
              <p>
                {accuracy >= 70
                  ? "Excellent start! You're ready to unlock your full potential."
                  : "Keep practicing! Upgrade to access unlimited questions and improve your skills."}
              </p>
            </div>
          </div>

          {/* Package Options */}
          <div className="mb-8">
            <h3 className="text-xl font-bold text-gray-900 mb-4 text-center">
              Ready to Unlock Your Full Potential?
            </h3>

            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-4">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className={`relative border-2 rounded-xl p-5 transition-all ${
                      pkg.is_popular
                        ? 'border-blue-500 bg-blue-50 shadow-lg scale-105'
                        : 'border-gray-200 bg-white hover:border-blue-300'
                    }`}
                  >
                    {pkg.is_popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-500 text-white px-3 py-1 rounded-full text-xs font-bold">
                        MOST POPULAR
                      </div>
                    )}
                    <div className="text-center mb-4">
                      <h4 className="font-bold text-lg text-gray-900 mb-2">{pkg.name}</h4>
                      <div className="text-2xl font-bold text-blue-600">
                        {formatPrice(pkg.price)}
                      </div>
                      {pkg.duration_days && (
                        <div className="text-sm text-gray-600 mt-1">
                          {pkg.duration_days} days access
                        </div>
                      )}
                    </div>
                    {pkg.features && pkg.features.length > 0 && (
                      <ul className="space-y-2 text-sm">
                        {pkg.features.map((feature, idx) => (
                          <li key={idx} className="flex items-start space-x-2">
                            <CheckCircle className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                            <span className="text-gray-700">{feature}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Contact Admin */}
          <div className="bg-gray-50 rounded-xl p-6 mb-6">
            <h3 className="font-bold text-gray-900 mb-3 text-center">
              Contact Admin to Activate After Payment
            </h3>
            <p className="text-sm text-gray-600 text-center mb-4">
              Choose your package and contact us to complete activation
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                onClick={openWhatsApp}
                className="flex items-center justify-center space-x-2 bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-lg transition-colors font-medium"
              >
                <MessageCircle className="w-5 h-5" />
                <span>WhatsApp</span>
              </button>
              <button
                onClick={openTelegram}
                className="flex items-center justify-center space-x-2 bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg transition-colors font-medium"
              >
                <Send className="w-5 h-5" />
                <span>Telegram</span>
              </button>
            </div>
          </div>

          {/* Alternative: Browse as guest */}
          {onClose && (
            <div className="text-center">
              <button
                onClick={onClose}
                className="text-sm text-gray-500 hover:text-gray-700 underline"
              >
                Maybe later
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
