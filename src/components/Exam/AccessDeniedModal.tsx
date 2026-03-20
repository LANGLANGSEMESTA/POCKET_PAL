import { motion } from 'framer-motion';
import { Lock, Zap } from 'lucide-react';

interface AccessDeniedModalProps {
  onUpgrade: () => void;
  onClose: () => void;
  isExpired: boolean;
}

export function AccessDeniedModal({ onUpgrade, onClose, isExpired }: AccessDeniedModalProps) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden"
      >
        <div className="bg-gradient-to-r from-orange-600 to-red-600 p-8 text-white text-center">
          <Lock className="w-16 h-16 mx-auto mb-4" />
          <h2 className="text-3xl font-bold mb-2">
            {isExpired ? 'Your Access Has Expired' : 'Access Denied'}
          </h2>
          <p className="text-orange-100">
            {isExpired
              ? 'Your subscription has ended. Renew now to continue learning!'
              : 'This content requires an active subscription'
            }
          </p>
        </div>

        <div className="p-8">
          <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 mb-6 border-2 border-blue-200">
            <div className="flex items-center gap-3 mb-4">
              <Zap className="w-8 h-8 text-blue-600" />
              <h3 className="text-2xl font-bold text-gray-900">Unlock Your Future</h3>
            </div>
            <p className="text-gray-700 mb-4">
              Upgrade to <span className="font-bold text-blue-600">All-in-One Pro</span> for unlimited access to:
            </p>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">✓</span>
                <span>All subjects & comprehensive mockups</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">✓</span>
                <span>Detailed performance analytics</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">✓</span>
                <span>Priority support & updates</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 font-bold">✓</span>
                <span>Study without limits</span>
              </li>
            </ul>
          </div>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
            >
              Go Back
            </button>
            <button
              onClick={onUpgrade}
              className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg font-bold hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg"
            >
              Upgrade Now
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
