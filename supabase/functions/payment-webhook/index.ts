import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization, X-Client-Info, Apikey"};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, {status:200,headers:corsHeaders});
  try {
    const supabase = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
    const body = await req.json();
    const order_id = body.order_id;
    const transaction_status = body.transaction_status;
    const gross_amount = body.gross_amount;
    const transaction_id = body.transaction_id;
    const payment_type = body.payment_type;
    const isSuccess = transaction_status === "capture" || transaction_status === "settlement";
    if (!isSuccess) return new Response(JSON.stringify({message:"Payment not successful",status:transaction_status}),{status:200,headers:Object.assign({},corsHeaders,{"Content-Type":"application/json"})});
    const parts = order_id.split("_");
    if (parts.length < 5 || parts[0] !== "CSCA") throw new Error("Format order_id tidak valid: " + order_id);
    const partialUserId = parts[1];
    const package_id = parts[2] + "_" + parts[3];
    const amount = parseFloat(gross_amount);
    const profileRes = await supabase.from("profiles").select("id,email").like("id", partialUserId + "%").limit(1);
    if (profileRes.error || !profileRes.data || profileRes.data.length === 0) throw new Error("User tidak ditemukan: " + partialUserId);
    const user_id = profileRes.data[0].id;
    const pkgRes = await supabase.from("subscription_packages").select("id,duration_days,sessions_allowed,language_mode").eq("id", package_id).maybeSingle();
    const packageData = pkgRes.data;
    const durationDays = packageData ? packageData.duration_days : 30;
    const sessionsAllowed = packageData ? packageData.sessions_allowed : 9999;
    const languageMode = packageData ? packageData.language_mode : "EN";
    const now = new Date();
    const expiry = new Date(now);
    expiry.setDate(expiry.getDate() + durationDays);
    const expiresAt = expiry.toISOString();
    const existingRes = await supabase.from("user_subscriptions").select("id,expires_at,sessions_remaining").eq("user_id",user_id).eq("status","active").order("created_at",{ascending:false}).limit(1).maybeSingle();
    const existingSub = existingRes.data;
    let subscriptionId;
    if (existingSub) {
      const baseDate = existingSub.expires_at && new Date(existingSub.expires_at) > now ? new Date(existingSub.expires_at) : now;
      baseDate.setDate(baseDate.getDate() + durationDays);
      const newSessions = sessionsAllowed >= 9999 ? 9999 : (existingSub.sessions_remaining || 0) + sessionsAllowed;
      const upd = await supabase.from("user_subscriptions").update({expires_at:baseDate.toISOString(),sessions_remaining:newSessions,activated_at:now.toISOString(),updated_at:now.toISOString()}).eq("id",existingSub.id).select("id").single();
      if (upd.error) throw upd.error;
      subscriptionId = upd.data.id;
    } else {
      const ins = await supabase.from("user_subscriptions").insert({user_id:user_id,package_id:packageData ? packageData.id : package_id,status:"active",starts_at:now.toISOString(),expires_at:expiresAt,sessions_remaining:sessionsAllowed,language_mode:languageMode,activated_at:now.toISOString()}).select("id").single();
      if (ins.error) throw ins.error;
      subscriptionId = ins.data.id;
    }
    await supabase.from("payment_records").insert({user_id:user_id,package_id:packageData ? packageData.id : package_id,subscription_id:subscriptionId,amount:amount,currency:"IDR",payment_method:payment_type || "midtrans",transaction_id:transaction_id,order_id:order_id,status:"completed",paid_at:now.toISOString()});
    return new Response(JSON.stringify({success:true,message:"Subscription activated",subscription_id:subscriptionId}),{status:200,headers:Object.assign({},corsHeaders,{"Content-Type":"application/json"})});
  } catch(error) {
    console.error("Webhook error:", error);
    return new Response(JSON.stringify({error:error instanceof Error ? error.message : "Unknown error"}),{status:500,headers:Object.assign({},corsHeaders,{"Content-Type":"application/json"})});
  }
});