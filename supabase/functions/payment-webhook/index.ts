import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey"
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: cors });
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const body = await req.json();
    const { order_id, transaction_status, gross_amount, transaction_id, payment_type } = body;

    // Ambil user_id dan package_id dari custom_field
    const user_id = body.custom_field1;
    const package_id = body.custom_field2;

    if (!user_id || !package_id)
      throw new Error("custom_field1/2 kosong — user_id atau package_id tidak ditemukan");

    // Hanya proses jika transaksi sukses
    const isSuccess = transaction_status === "capture" || transaction_status === "settlement";
    if (!isSuccess) return new Response(
      JSON.stringify({ message: "Payment not successful", status: transaction_status }),
      { status: 200, headers: { ...cors, "Content-Type": "application/json" } }
    );

    // Ambil data package
    const { data: packageData, error: pkgError } = await supabase
      .from("subscription_packages")
      .select("id,duration_days,sessions_allowed,language_mode")
      .eq("id", package_id)
      .maybeSingle();

    if (pkgError || !packageData)
      throw new Error("Package tidak ditemukan: " + package_id);

    const { duration_days, sessions_allowed, language_mode } = packageData;
    const now = new Date();

    // Cek apakah user sudah punya subscription aktif
    const { data: existingSub } = await supabase
      .from("user_subscriptions")
      .select("id,expires_at,sessions_remaining")
      .eq("user_id", user_id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let subscriptionId;

    if (existingSub) {
      // Perpanjang dari tanggal expiry yang ada (atau dari sekarang jika sudah lewat)
      const baseDate = existingSub.expires_at && new Date(existingSub.expires_at) > now
        ? new Date(existingSub.expires_at)
        : new Date(now);
      baseDate.setDate(baseDate.getDate() + duration_days);

      const newSessions = sessions_allowed >= 9999
        ? 9999
        : (existingSub.sessions_remaining || 0) + sessions_allowed;

      const { data: upd, error: updError } = await supabase
        .from("user_subscriptions")
        .update({
          expires_at: baseDate.toISOString(),
          sessions_remaining: newSessions,
          activated_at: now.toISOString(),
          updated_at: now.toISOString()
        })
        .eq("id", existingSub.id)
        .select("id")
        .single();

      if (updError) throw updError;
      subscriptionId = upd.id;
    } else {
      // Buat subscription baru
      const expiresAt = new Date(now);
      expiresAt.setDate(expiresAt.getDate() + duration_days);

      const { data: ins, error: insError } = await supabase
        .from("user_subscriptions")
        .insert({
          user_id,
          package_id: packageData.id,
          status: "active",
          starts_at: now.toISOString(),
          expires_at: expiresAt.toISOString(),
          sessions_remaining: sessions_allowed,
          language_mode,
          activated_at: now.toISOString()
        })
        .select("id")
        .single();

      if (insError) throw insError;
      subscriptionId = ins.id;
    }

    // Simpan payment record
    await supabase.from("payment_records").insert({
      user_id,
      package_id: packageData.id,
      subscription_id: subscriptionId,
      amount: parseFloat(gross_amount),
      currency: "IDR",
      payment_method: payment_type || "midtrans",
      transaction_id,
      order_id,
      status: "completed",
      paid_at: now.toISOString()
    });

    return new Response(
      JSON.stringify({ success: true, message: "Subscription activated", subscription_id: subscriptionId }),
      { status: 200, headers: { ...cors, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Webhook error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...cors, "Content-Type": "application/json" } }
    );
  }
});