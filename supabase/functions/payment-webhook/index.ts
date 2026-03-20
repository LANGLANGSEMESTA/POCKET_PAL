import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface WebhookPayload {
  provider: 'midtrans' | 'stripe';
  transaction_id: string;
  order_id: string;
  status: string;
  amount: number;
  currency: string;
  user_id?: string;
  package_id?: string;
  set_id?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const payload: WebhookPayload = await req.json();
    const { provider, transaction_id, order_id, status, amount, currency, user_id, package_id, set_id } = payload;

    // Validate webhook signature (implement based on provider)
    // For Midtrans: verify signature_key
    // For Stripe: verify webhook signature

    // Check if payment is successful
    const isSuccess =
      (provider === 'midtrans' && ['capture', 'settlement'].includes(status)) ||
      (provider === 'stripe' && status === 'succeeded');

    if (!isSuccess) {
      return new Response(
        JSON.stringify({ message: 'Payment not successful', status }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Parse order_id to extract user_id, package_id, set_id if not provided
    // Expected format: "userid_packageid_setid_timestamp"
    let parsedUserId = user_id;
    let parsedPackageId = package_id;
    let parsedSetId = set_id;

    if (!parsedUserId || !parsedPackageId || !parsedSetId) {
      const parts = order_id.split('_');
      if (parts.length >= 3) {
        parsedUserId = parts[0];
        parsedPackageId = parts[1];
        parsedSetId = parts[2];
      }
    }

    if (!parsedUserId || !parsedPackageId || !parsedSetId) {
      throw new Error('Invalid order_id format');
    }

    // Get package details
    const { data: packageData, error: packageError } = await supabase
      .from('subscription_packages')
      .select('duration_days, package_type')
      .eq('id', parsedPackageId)
      .single();

    if (packageError || !packageData) {
      throw new Error('Package not found');
    }

    // Calculate expiry date
    let expiresAt: string | null = null;

    if (packageData.duration_days) {
      // Check existing subscription
      const { data: existingAccess } = await supabase
        .from('user_set_access')
        .select('expires_at')
        .eq('user_id', parsedUserId)
        .eq('question_set_id', parsedSetId)
        .maybeSingle();

      const now = new Date();
      const baseDate = existingAccess?.expires_at && new Date(existingAccess.expires_at) > now
        ? new Date(existingAccess.expires_at)
        : now;

      baseDate.setDate(baseDate.getDate() + packageData.duration_days);
      expiresAt = baseDate.toISOString();
    }

    // Create or update subscription
    const { data: subscription, error: subError } = await supabase
      .from('user_subscriptions')
      .select('id')
      .eq('user_id', parsedUserId)
      .eq('package_id', parsedPackageId)
      .eq('status', 'active')
      .maybeSingle();

    let subscriptionId: string;

    if (subscription) {
      // Update existing subscription
      const { data: updated } = await supabase
        .from('user_subscriptions')
        .update({
          expires_at: expiresAt,
          sets_purchased: supabase.rpc('increment', { x: 1 }),
          total_paid: supabase.rpc('increment', { x: amount }),
          last_payment_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', subscription.id)
        .select('id')
        .single();

      subscriptionId = updated!.id;
    } else {
      // Create new subscription
      const { data: created } = await supabase
        .from('user_subscriptions')
        .insert({
          user_id: parsedUserId,
          package_id: parsedPackageId,
          status: 'active',
          expires_at: expiresAt,
          sets_purchased: 1,
          total_paid: amount,
          last_payment_at: new Date().toISOString(),
        })
        .select('id')
        .single();

      subscriptionId = created!.id;
    }

    // Grant access to the set
    await supabase
      .from('user_set_access')
      .upsert({
        user_id: parsedUserId,
        question_set_id: parsedSetId,
        has_access: true,
        subscription_id: subscriptionId,
        expires_at: expiresAt,
        purchased_at: new Date().toISOString(),
      });

    // Record payment
    await supabase
      .from('payment_records')
      .insert({
        user_id: parsedUserId,
        set_id: parsedSetId,
        amount,
        currency,
        payment_method: provider,
        transaction_id,
        status: 'completed',
      });

    return new Response(
      JSON.stringify({ success: true, message: 'Access granted' }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
