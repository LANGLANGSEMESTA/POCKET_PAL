import { supabase } from './supabase';

export interface AccessCheckResult {
  access: 'subscribed' | 'free' | 'none';
  remaining?: number;
  mode?: string;
  used?: number;
}

/**
 * Check user's access level in order of priority:
 * 1. Active subscription (highest priority)
 * 2. Free questions remaining
 * 3. No access (must upgrade)
 */
export async function checkUserAccess(userId: string): Promise<AccessCheckResult> {
  try {
    // 1. Check active subscription first
    const { data: subscription } = await supabase
      .from('user_subscriptions')
      .select('*, subscription_packages(*)')
      .eq('user_id', userId)
      .eq('status', 'active')
      .maybeSingle();

    if (subscription) {
      const isNotExpired =
        subscription.expires_at === null ||
        new Date(subscription.expires_at) > new Date();

      if (isNotExpired) {
        return {
          access: 'subscribed',
          mode: subscription.language_mode || 'EN'
        };
      }
    }

    // 2. Check free questions remaining
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('free_questions_used')
      .eq('id', userId)
      .maybeSingle();

    const used = profile?.free_questions_used ?? 0;

    if (used < 10) {
      return {
        access: 'free',
        remaining: 10 - used,
        used
      };
    }

    // 3. No access
    return { access: 'none', used };
  } catch (error) {
    console.error('Error checking user access:', error);
    return { access: 'none' };
  }
}

/**
 * Increment free questions counter (server-side only)
 */
export async function incrementFreeQuestions(userId: string): Promise<boolean> {
  try {
    const { error } = await supabase.rpc('increment_free_questions', {
      user_id: userId
    });

    if (error) {
      console.error('Error incrementing free questions:', error);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error incrementing free questions:', error);
    return false;
  }
}

/**
 * Get free questions status for a user
 */
export async function getFreeQuestionsStatus(userId: string) {
  try {
    const { data: profile } = await supabase
      .from('user_profiles')
      .select('free_questions_used, free_questions_exhausted')
      .eq('id', userId)
      .maybeSingle();

    return {
      used: profile?.free_questions_used ?? 0,
      remaining: Math.max(0, 10 - (profile?.free_questions_used ?? 0)),
      exhausted: profile?.free_questions_exhausted ?? false
    };
  } catch (error) {
    console.error('Error getting free questions status:', error);
    return { used: 0, remaining: 10, exhausted: false };
  }
}
