import { Flame, Award } from 'lucide-react';

interface StreakDisplayProps {
  currentStreak: number;
  longestStreak: number;
  compact?: boolean;
}

export function StreakDisplay({ currentStreak, longestStreak, compact = false }: StreakDisplayProps) {
  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-orange-500 to-red-500 rounded-lg">
        <Flame className="w-5 h-5 text-white" />
        <span className="text-white font-bold">{currentStreak} day streak</span>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-orange-50 to-red-50 rounded-xl p-6 border-2 border-orange-200 shadow-sm">
      <div className="flex items-center gap-4 mb-4">
        <div className="p-3 bg-gradient-to-br from-orange-400 to-red-500 rounded-xl shadow-lg">
          <Flame className="w-8 h-8 text-white" />
        </div>
        <div>
          <div className="text-3xl font-bold text-gray-900">{currentStreak}</div>
          <div className="text-sm text-gray-600">Day Streak</div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-4 border-t border-orange-200">
        <div className="flex items-center gap-2 text-gray-600">
          <Award className="w-4 h-4" />
          <span className="text-sm">Personal Best</span>
        </div>
        <div className="text-lg font-bold text-orange-600">{longestStreak} days</div>
      </div>

      {currentStreak > 0 && (
        <div className="mt-4 p-3 bg-white rounded-lg border border-orange-200">
          <div className="text-xs text-gray-600 mb-2">Keep it up!</div>
          <div className="flex gap-1">
            {[...Array(7)].map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-2 rounded-full ${
                  i < currentStreak % 7
                    ? 'bg-gradient-to-r from-orange-400 to-red-500'
                    : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
          <div className="text-xs text-gray-500 mt-2 text-center">
            {currentStreak >= 7
              ? `${Math.floor(currentStreak / 7)} week${Math.floor(currentStreak / 7) > 1 ? 's' : ''} completed!`
              : `${7 - (currentStreak % 7)} days until 1 week`}
          </div>
        </div>
      )}
    </div>
  );
}
