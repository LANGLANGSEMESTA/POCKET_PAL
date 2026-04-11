import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey"
};

const WEBHOOK_URL = "https://fcptvhbgrvnopcvcvrwm.supabase.co/functions/v1/payment-webhook";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: cors });
  try {
    const KEY = Deno.env.get("MIDTRANS_SERVER_KEY") || "Mid-server-hOTepeRi7xa8Q5Rvaf694lhu";
    const b = await req.json();

    if (!b.package_id || !b.amount || !b.user_id || !b.user_email)
      throw new Error("Data tidak lengkap.");

    // order_id singkat, max 15 karakter, aman untuk Midtrans
    const oid = "CSCA-" + Date.now().toString().slice(-10);

    const payload = {
      transaction_details: { order_id: oid, gross_amount: b.amount },
      item_details: [{ id: "pkg", price: b.amount, quantity: 1, name: b.package_name.slice(0, 50) }],
      customer_details: { email: b.user_email },
      custom_field1: b.user_id,     // user UUID
      custom_field2: b.package_id,  // package UUID
      custom_callback: {
        notification_url: WEBHOOK_URL
      }
    };

    const res = await fetch("https://app.sandbox.midtrans.com/snap/v1/transactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Basic " + btoa(KEY + ":")
      },
      body: JSON.stringify(payload)
    });

    const d = await res.json();
    if (!d.token) throw new Error(Array.isArray(d.error_messages) ? d.error_messages.join(", ") : "No token");

    return new Response(
      JSON.stringify({ snap_token: d.token, order_id: oid }),
      { status: 200, headers: { ...cors, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown" }),
      { status: 500, headers: { ...cors, "Content-Type": "application/json" } }
    );
  }
});