import { Sparkles, TrendingUp } from 'lucide-react';
import { calculateXPToNextLevel } from '../../lib/gamification';

interface XPBarProps {
  totalXP: number;
  level: number;
  showDetails?: boolean;
  compact?: boolean;
}

export function XPBar({ totalXP, level, showDetails = true, compact = false }: XPBarProps) {
  const { xpToNext, progress } = calculateXPToNextLevel(totalXP);

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1 px-2 py-1 bg-gradient-to-r from-amber-400 to-orange-500 rounded-lg">
          <Sparkles className="w-3 h-3 text-white" />
          <span className="text-white font-bold text-sm">Lv {level}</span>
        </div>
        <div className="text-sm text-gray-600">{totalXP.toLocaleString()} XP</div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border-2 border-blue-100 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-amber-400 to-orange-500 rounded-xl shadow-lg">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="text-2xl font-bold text-gray-900">Level {level}</div>
            {showDetails && (
              <div className="text-sm text-gray-500">
                {totalXP.toLocaleString()} XP Total
              </div>
            )}
          </div>
        </div>
        {showDetails && (
          <div className="text-right">
            <div className="flex items-center gap-1 text-blue-600 font-medium">
              <TrendingUp className="w-4 h-4" />
              <span>{xpToNext.toLocaleString()} to next</span>
            </div>
            <div className="text-xs text-gray-500">Level {level + 1}</div>
          </div>
        )}
      </div>

      <div className="relative">
        <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-cyan-500 to-teal-500 rounded-full transition-all duration-500 relative"
            style={{ width: `${Math.min(progress, 100)}%` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse" />
          </div>
        </div>
        {showDetails && (
          <div className="mt-2 text-xs text-gray-500 text-center">
            {Math.round(progress)}% progress to Level {level + 1}
          </div>
        )}
      </div>
    </div>
  );
}
