import { supabase } from './supabase';

export interface CouponClaimResult {
  success: boolean;
  error?: string;
  discount_percentage?: number;
  claim_id?: string;
}

export async function claimCoupon(couponCode: string, userId: string): Promise<CouponClaimResult> {
  try {
    const { data, error } = await supabase.rpc('claim_coupon', {
      p_coupon_code: couponCode.toUpperCase(),
      p_user_id: userId
    });

    if (error) throw error;

    return data as CouponClaimResult;
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Gagal mengklaim kupon'
    };
  }
}

export async function getUserCoupons(userId: string) {
  try {
    const { data, error } = await supabase
      .from('coupon_claims')
      .select(`
        id,
        claimed_at,
        used_at,
        used_for_set_id,
        promo_coupons (
          code,
          discount_percentage
        )
      `)
      .eq('user_id', userId)
      .order('claimed_at', { ascending: false });

    if (error) throw error;
    return { data, error: null };
  } catch (error: any) {
    return { data: null, error: error.message };
  }
}

export async function getAvailableCoupons() {
  try {
    const { data, error } = await supabase
      .from('promo_coupons')
      .select('id, code, discount_percentage, total_quota, used_quota, expires_at')
      .eq('is_active', true)
      .order('discount_percentage', { ascending: false });

    if (error) throw error;

    const validCoupons = (data || []).filter(coupon => {
      const hasQuota = coupon.used_quota < coupon.total_quota;
      const notExpired = !coupon.expires_at || new Date(coupon.expires_at) > new Date();
      return hasQuota && notExpired;
    });

    return { data: validCoupons, error: null };
  } catch (error: any) {
    return { data: null, error: error.message };
  }
}

export async function applyCouponToPayment(userId: string, couponCode: string, setId: string) {
  try {
    const { data: couponData, error: couponError } = await supabase
      .from('promo_coupons')
      .select('id, discount_percentage')
      .eq('code', couponCode.toUpperCase())
      .eq('is_active', true)
      .maybeSingle();

    if (couponError) throw couponError;
    if (!couponData) {
      return { success: false, error: 'Kupon tidak valid' };
    }

    const { data: claimData, error: claimError } = await supabase
      .from('coupon_claims')
      .select('id, used_at')
      .eq('user_id', userId)
      .eq('coupon_id', couponData.id)
      .maybeSingle();

    if (claimError) throw claimError;
    if (!claimData) {
      return { success: false, error: 'Anda belum mengklaim kupon ini' };
    }

    if (claimData.used_at) {
      return { success: false, error: 'Kupon sudah pernah digunakan' };
    }

    const { error: updateError } = await supabase
      .from('coupon_claims')
      .update({
        used_at: new Date().toISOString(),
        used_for_set_id: setId
      })
      .eq('id', claimData.id);

    if (updateError) throw updateError;

    return {
      success: true,
      discount_percentage: couponData.discount_percentage
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || 'Gagal menggunakan kupon'
    };
  }
}

export function calculateDiscountedPrice(originalPrice: number, discountPercentage: number): number {
  const discount = (originalPrice * discountPercentage) / 100;
  return Math.max(0, originalPrice - discount);
}
