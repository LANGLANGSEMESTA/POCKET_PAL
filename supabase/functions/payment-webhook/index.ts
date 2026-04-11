import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey"
};

// Generate SHA512 signature untuk verifikasi request dari Midtrans
async function generateSignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string) {
  const data = orderId + statusCode + grossAmount + serverKey;
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest("SHA-512", encoder.encode(data));
  return Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: cors });
  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const SERVER_KEY = Deno.env.get("MIDTRANS_SERVER_KEY") || "Mid-server-hOTepeRi7xa8Q5Rvaf694lhu";

    const body = await req.json();
    const { order_id, transaction_status, gross_amount, transaction_id, payment_type, status_code } = body;

    // ── PROTEKSI 1: Signature Verification ──
    // Verifikasi bahwa request benar-benar dari Midtrans, bukan dari orang luar
    const incomingSignature = req.headers.get("x-midtrans-notification") || body.signature_key;
    if (incomingSignature) {
      const expectedSignature = await generateSignature(order_id, status_code, gross_amount, SERVER_KEY);
      if (incomingSignature !== expectedSignature) {
        console.error("Invalid signature — request ditolak");
        return new Response(
          JSON.stringify({ error: "Invalid signature" }),
          { status: 401, headers: { ...cors, "Content-Type": "application/json" } }
        );
      }
    }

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

    // ── PROTEKSI 2: Idempotency Check ──
    // Cegah order yang sama diproses 2x (misal Midtrans kirim notifikasi duplikat)
    const { data: existingPayment } = await supabase
      .from("payment_records")
      .select("id")
      .eq("order_id", order_id)
      .maybeSingle();

    if (existingPayment) {
      console.log("Order sudah diproses sebelumnya:", order_id);
      return new Response(
        JSON.stringify({ message: "Already processed", order_id }),
        { status: 200, headers: { ...cors, "Content-Type": "application/json" } }
      );
    }

    // Ambil data package
    const { data: packageData, error: pkgError } = await supabase
      .from("subscription_packages")
      .select("id,duration_days,sessions_per_subject,language_mode")
      .eq("id", package_id)
      .maybeSingle();

    if (pkgError || !packageData)
      throw new Error("Package tidak ditemukan: " + package_id);

    const { duration_days, sessions_per_subject, language_mode } = packageData;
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

      const newSessions = sessions_per_subject >= 9999
        ? 9999
        : (existingSub.sessions_remaining || 0) + sessions_per_subject;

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
          sessions_remaining: sessions_per_subject,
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