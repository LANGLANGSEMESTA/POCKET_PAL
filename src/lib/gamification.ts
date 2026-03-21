import { supabase } from './supabase';

export type XPActivityType =
  | 'question_correct'
  | 'question_wrong'
  | 'streak_bonus'
  | 'badge_earned'
  | 'daily_login'
  | 'exam_completed'
  | 'perfect_score';

export interface XPReward {
  type: XPActivityType;
  amount: number;
}

export const XP_REWARDS: Record<XPActivityType, number> = {
  question_correct: 10,
  question_wrong: -2,
  daily_login: 5,
  exam_completed: 20,
  perfect_score: 100,
  streak_bonus: 50,
  badge_earned: 25,
};

export async function awardXP(
  userId: string,
  activityType: XPActivityType,
  relatedId?: string,
  metadata?: Record<string, any>
): Promise<{ success: boolean; xpEarned: number; newTotal: number; leveledUp: boolean }> {
  try {
    const xpEarned = XP_REWARDS[activityType];

    const { data: currentStats } = await supabase
      .from('user_gamification')
      .select('total_xp, level')
      .eq('user_id', userId)
      .maybeSingle();

    const currentXP = currentStats?.total_xp || 0;
    const currentLevel = currentStats?.level || 1;
    const newTotal = Math.max(0, currentXP + xpEarned);

    const { error: activityError } = await supabase
      .from('xp_activities')
      .insert({
        user_id: userId,
        activity_type: activityType,
        xp_earned: xpEarned,
        related_id: relatedId,
        metadata: metadata || {},
      });

    if (activityError) throw activityError;

    const { error: updateError } = await supabase
      .from('user_gamification')
      .upsert({
        user_id: userId,
        total_xp: newTotal,
      }, {
        onConflict: 'user_id'
      });

    if (updateError) throw updateError;

    const { data: updatedStats } = await supabase
      .from('user_gamification')
      .select('level')
      .eq('user_id', userId)
      .single();

    const newLevel = updatedStats?.level || currentLevel;
    const leveledUp = newLevel > currentLevel;

    if (leveledUp) {
      await supabase.from('notifications').insert({
        user_id: userId,
        title: 'Level Up!',
        message: `Congratulations! You've reached level ${newLevel}!`,
        type: 'achievement',
      });
    }

    return {
      success: true,
      xpEarned,
      newTotal,
      leveledUp,
    };
  } catch (error) {
    console.error('Error awarding XP:', error);
    return {
      success: false,
      xpEarned: 0,
      newTotal: 0,
      leveledUp: false,
    };
  }
}

export async function updateStreak(userId: string): Promise<{
  currentStreak: number;
  longestStreak: number;
  bonusXP: number;
}> {
  try {
    const { data: streakData } = await supabase
      .from('learning_streaks')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    const today = new Date().toISOString().split('T')[0];
    const lastActivity = streakData?.last_activity_date;

    let newStreak = 1;
    let bonusXP = 0;

    if (lastActivity) {
      const lastDate = new Date(lastActivity);
      const todayDate = new Date(today);
      const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

      if (diffDays === 0) {
        return {
          currentStreak: streakData.current_streak,
          longestStreak: streakData.longest_streak,
          bonusXP: 0,
        };
      } else if (diffDays === 1) {
        newStreak = streakData.current_streak + 1;
      } else {
        newStreak = 1;
      }
    }

    const longestStreak = Math.max(newStreak, streakData?.longest_streak || 0);

    if (newStreak === 3) bonusXP = 50;
    else if (newStreak === 7) bonusXP = 100;
    else if (newStreak === 30) bonusXP = 300;
    else if (newStreak === 100) bonusXP = 1000;

    await supabase
      .from('learning_streaks')
      .upsert({
        user_id: userId,
        current_streak: newStreak,
        longest_streak: longestStreak,
        last_activity_date: today,
      }, {
        onConflict: 'user_id'
      });

    if (bonusXP > 0) {
      await awardXP(userId, 'streak_bonus', undefined, { streak: newStreak });
    }

    return {
      currentStreak: newStreak,
      longestStreak,
      bonusXP,
    };
  } catch (error) {
    console.error('Error updating streak:', error);
    return {
      currentStreak: 0,
      longestStreak: 0,
      bonusXP: 0,
    };
  }
}

export async function updateQuestionStats(
  userId: string,
  isCorrect: boolean,
  questionId?: string
): Promise<void> {
  try {
    const { data: stats } = await supabase
      .from('user_gamification')
      .select('total_questions_answered, total_correct_answers')
      .eq('user_id', userId)
      .maybeSingle();

    const totalQuestions = (stats?.total_questions_answered || 0) + 1;
    const totalCorrect = (stats?.total_correct_answers || 0) + (isCorrect ? 1 : 0);

    await supabase
      .from('user_gamification')
      .upsert({
        user_id: userId,
        total_questions_answered: totalQuestions,
        total_correct_answers: totalCorrect,
      }, {
        onConflict: 'user_id'
      });

    const activityType: XPActivityType = isCorrect ? 'question_correct' : 'question_wrong';
    await awardXP(userId, activityType, questionId);
  } catch (error) {
    console.error('Error updating question stats:', error);
  }
}

export function calculateLevel(xp: number): number {
  return Math.floor(Math.sqrt(xp / 100)) + 1;
}

export function calculateXPForLevel(level: number): number {
  return (level - 1) * (level - 1) * 100;
}

export function calculateXPToNextLevel(currentXP: number): {
  currentLevel: number;
  xpToNext: number;
  progress: number;
} {
  const currentLevel = calculateLevel(currentXP);
  const currentLevelXP = calculateXPForLevel(currentLevel);
  const nextLevelXP = calculateXPForLevel(currentLevel + 1);
  const xpToNext = nextLevelXP - currentLevelXP;
  const xpInCurrentLevel = currentXP - currentLevelXP;
  const progress = (xpInCurrentLevel / xpToNext) * 100;

  return {
    currentLevel,
    xpToNext: xpToNext - xpInCurrentLevel,
    progress,
  };
}
