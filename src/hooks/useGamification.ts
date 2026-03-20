import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export interface GamificationStats {
  totalXP: number;
  level: number;
  xpToNextLevel: number;
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
  accuracyRate: number;
  currentStreak: number;
  longestStreak: number;
  badgeCount: number;
}

export function useGamification() {
  const { user } = useAuth();
  const [stats, setStats] = useState<GamificationStats | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const [gamificationData, streakData, badgesData] = await Promise.all([
        supabase
          .from('user_gamification')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('learning_streaks')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle(),
        supabase
          .from('user_badges')
          .select('id', { count: 'exact' })
          .eq('user_id', user.id),
      ]);

      const gamification = gamificationData.data;
      const streak = streakData.data;
      const badgeCount = badgesData.count || 0;

      setStats({
        totalXP: gamification?.total_xp || 0,
        level: gamification?.level || 1,
        xpToNextLevel: gamification?.xp_to_next_level || 100,
        totalQuestionsAnswered: gamification?.total_questions_answered || 0,
        totalCorrectAnswers: gamification?.total_correct_answers || 0,
        accuracyRate: gamification?.accuracy_rate || 0,
        currentStreak: streak?.current_streak || 0,
        longestStreak: streak?.longest_streak || 0,
        badgeCount,
      });
    } catch (error) {
      console.error('Error fetching gamification stats:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();

    const channel = supabase
      .channel('gamification_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_gamification',
          filter: `user_id=eq.${user?.id}`,
        },
        () => {
          fetchStats();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'learning_streaks',
          filter: `user_id=eq.${user?.id}`,
        },
        () => {
          fetchStats();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  return { stats, loading, refetch: fetchStats };
}
