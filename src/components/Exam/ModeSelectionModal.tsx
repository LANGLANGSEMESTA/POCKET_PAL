import { motion } from 'framer-motion';
import { Clock, Zap, Lock, CheckCircle, AlertTriangle, BookOpen } from 'lucide-react';

interface ModeSelectionModalProps {
  subject: 'Mathematics' | 'Chemistry' | 'Physics';
  hasActiveSubscription: boolean;
  sessionsRemaining: number;
  onSelectMode: (mode: 'exam' | 'practice') => void;
  onClose: () => void;
  onUpgrade: () => void;
}

export function ModeSelectionModal({
  subject,
  hasActiveSubscription,
  sessionsRemaining,
  onSelectMode,
  onClose,
  onUpgrade,
}: ModeSelectionModalProps) {
  const canAccessExamMode = hasActiveSubscription && sessionsRemaining > 0;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="p-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              Pilih Mode Ujian
            </h2>
            <p className="text-gray-600">
              {subject} CSCA Preparation
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* EXAM MODE */}
            <div
              className={`relative border-2 rounded-xl p-6 ${
                canAccessExamMode
                  ? 'border-blue-500 bg-blue-50 cursor-pointer hover:shadow-xl transition-shadow'
                  : 'border-gray-300 bg-gray-50 opacity-75'
              }`}
              onClick={() => canAccessExamMode && onSelectMode('exam')}
            >
              {!canAccessExamMode && (
                <div className="absolute top-4 right-4">
                  <Lock className="w-6 h-6 text-red-600" />
                </div>
              )}

              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-blue-600 rounded-lg">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Exam Mode</h3>
                  <p className="text-sm text-gray-600">Simulasi CSCA Asli</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    60 menit countdown timer
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    48 soal acak dengan distribusi resmi
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    Tanpa feedback selama ujian
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    Anti-cheat system aktif
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    Skor prediksi CSCA
                  </span>
                </div>
              </div>

              {canAccessExamMode ? (
                <button
                  onClick={() => onSelectMode('exam')}
                  className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                >
                  Mulai Exam Mode
                </button>
              ) : (
                <div>
                  <div className="mb-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-800 font-semibold">
                      {!hasActiveSubscription
                        ? 'Butuh paket aktif'
                        : 'Sesi habis'}
                    </p>
                  </div>
                  <button
                    onClick={onUpgrade}
                    className="w-full px-6 py-3 bg-orange-600 text-white rounded-lg font-semibold hover:bg-orange-700 transition-colors"
                  >
                    Beli Paket Sekarang
                  </button>
                </div>
              )}
            </div>

            {/* PRACTICE MODE */}
            <div
              className="border-2 border-green-500 bg-green-50 rounded-xl p-6 cursor-pointer hover:shadow-xl transition-shadow"
              onClick={() => onSelectMode('practice')}
            >
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-green-600 rounded-lg">
                  <Zap className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Practice Mode</h3>
                  <p className="text-sm text-gray-600">Latihan Gratis</p>
                </div>
              </div>

              <div className="space-y-3 mb-6">
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    Feedback langsung per soal
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    Penjelasan setelah jawab
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    Tanpa batasan waktu
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    Gratis untuk semua user
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <span className="text-sm text-gray-700">
                    Cocok untuk pembelajaran
                  </span>
                </div>
              </div>

              <button
                onClick={() => onSelectMode('practice')}
                className="w-full px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                Mulai Practice Mode
              </button>
            </div>
          </div>

          {hasActiveSubscription && (
            <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-blue-600" />
                <span className="text-sm text-blue-900 font-semibold">
                  Sesi tersisa: {sessionsRemaining}
                </span>
              </div>
            </div>
          )}

          <div className="mt-6 text-center">
            <button
              onClick={onClose}
              className="px-6 py-2 text-gray-600 hover:text-gray-900 font-semibold"
            >
              Batal
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
