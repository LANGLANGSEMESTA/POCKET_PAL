import { supabase } from './supabase';

export interface ReferralStats {
  referralCode: string;
  totalReferrals: number;
  paidReferrals: number;
  rewardsEarned: number;
  progressToNextReward: number;
}

export async function getUserReferralStats(userId: string): Promise<ReferralStats | null> {
  try {
    const { data, error } = await supabase
      .from('user_referrals')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) {
      console.error('Error fetching referral stats:', error);
      return null;
    }

    const progressToNextReward = data.paid_referrals % 3;

    return {
      referralCode: data.referral_code,
      totalReferrals: data.total_referrals,
      paidReferrals: data.paid_referrals,
      rewardsEarned: data.rewards_earned,
      progressToNextReward,
    };
  } catch (error) {
    console.error('Error in getUserReferralStats:', error);
    return null;
  }
}

export async function validateReferralCode(code: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('user_referrals')
      .select('referral_code')
      .eq('referral_code', code.toUpperCase())
      .maybeSingle();

    return !error && !!data;
  } catch (error) {
    console.error('Error validating referral code:', error);
    return false;
  }
}

export async function applyReferralCode(refereeId: string, referralCode: string): Promise<boolean> {
  try {
    const { data: referrerData } = await supabase
      .from('user_referrals')
      .select('user_id')
      .eq('referral_code', referralCode.toUpperCase())
      .maybeSingle();

    if (!referrerData) {
      return false;
    }

    if (referrerData.user_id === refereeId) {
      return false;
    }

    const { error: signupError } = await supabase
      .from('referral_signups')
      .insert({
        referrer_id: referrerData.user_id,
        referee_id: refereeId,
        referral_code: referralCode.toUpperCase(),
      });

    if (signupError) {
      console.error('Error creating referral signup:', signupError);
      return false;
    }

    const { error: updateError } = await supabase
      .from('user_referrals')
      .update({
        total_referrals: supabase.rpc('increment', { x: 1 }),
      })
      .eq('user_id', referrerData.user_id);

    if (updateError) {
      console.error('Error updating referral count:', updateError);
    }

    return true;
  } catch (error) {
    console.error('Error in applyReferralCode:', error);
    return false;
  }
}

export async function getReferralLink(referralCode: string): Promise<string> {
  const baseUrl = window.location.origin;
  return `${baseUrl}?ref=${referralCode}`;
}

export async function getMyReferrals(userId: string) {
  try {
    const { data, error } = await supabase
      .from('referral_signups')
      .select(`
        id,
        referee_id,
        has_purchased,
        first_purchase_at,
        created_at,
        user_profiles!referral_signups_referee_id_fkey (
          email,
          full_name
        )
      `)
      .eq('referrer_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching referrals:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error in getMyReferrals:', error);
    return [];
  }
}

export async function canPurchaseSet(userId: string, setNumber: number): Promise<{
  canPurchase: boolean;
  reason?: string;
  nextRequiredSet?: number;
}> {
  try {
    const { data, error } = await supabase.rpc('validate_sequential_purchase', {
      p_user_id: userId,
      p_set_number: setNumber,
    });

    if (error) {
      console.error('Error validating purchase:', error);
      return { canPurchase: false, reason: 'Validation error' };
    }

    if (!data) {
      const { data: history } = await supabase
        .from('user_purchase_history')
        .select('set_number')
        .eq('user_id', userId)
        .eq('is_referral_reward', false)
        .order('set_number', { ascending: false })
        .limit(1)
        .maybeSingle();

      const highestOwned = history?.set_number || 1;
      const nextRequired = highestOwned + 1;

      return {
        canPurchase: false,
        reason: `You must purchase Set ${nextRequired} first. Sets must be purchased in order.`,
        nextRequiredSet: nextRequired,
      };
    }

    return { canPurchase: true };
  } catch (error) {
    console.error('Error in canPurchaseSet:', error);
    return { canPurchase: false, reason: 'Error checking purchase eligibility' };
  }
}

export async function recordPurchase(
  userId: string,
  setId: string,
  setNumber: number,
  amount: number,
  currency: string,
  paymentRecordId?: string
): Promise<boolean> {
  try {
    const { error: insertError } = await supabase
      .from('user_purchase_history')
      .insert({
        user_id: userId,
        set_id: setId,
        set_number: setNumber,
        amount,
        currency,
        is_referral_reward: false,
        payment_record_id: paymentRecordId,
      });

    if (insertError) {
      console.error('Error recording purchase:', insertError);
      return false;
    }

    const { error: processError } = await supabase.rpc('process_referral_purchase', {
      p_referee_id: userId,
    });

    if (processError) {
      console.error('Error processing referral reward:', processError);
    }

    return true;
  } catch (error) {
    console.error('Error in recordPurchase:', error);
    return false;
  }
}
