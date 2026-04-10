import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization, X-Client-Info, Apikey"};

const MIDTRANS_BASE_URL = "https://app.sandbox.midtrans.com";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, {status:200,headers:corsHeaders});
  try {
    const MIDTRANS_SERVER_KEY = Deno.env.get("MIDTRANS_SERVER_KEY") || "Mid-server-hOTepeRi7xa8Q5Rvaf694lhu";
    const body = await req.json();
    const package_id = body.package_id;
    const package_name = body.package_name;
    const amount = body.amount;
    const user_id = body.user_id;
    const user_email = body.user_email;
    if (!package_id || !amount || !user_id || !user_email) throw new Error("Data tidak lengkap.");
    const order_id = "CSCA_" + user_id.slice(0,8) + "_" + package_id + "_" + Date.now();
    const payload = {transaction_details:{order_id:order_id,gross_amount:amount},item_details:[{id:package_id,price:amount,quantity:1,name:package_name}],customer_details:{email:user_email}};
    const authString = btoa(MIDTRANS_SERVER_KEY + ":");
    const res = await fetch(MIDTRANS_BASE_URL + "/snap/v1/transactions", {method:"POST",headers:{"Content-Type":"application/json","Authorization":"Basic " + authString},body:JSON.stringify(payload)});
    const data = await res.json();
    console.log("Midtrans response:", JSON.stringify(data));
    if (!data.token) throw new Error(Array.isArray(data.error_messages) ? data.error_messages.join(", ") : "Midtrans tidak mengembalikan token.");
    return new Response(JSON.stringify({snap_token:data.token,order_id:order_id}),{status:200,headers:Object.assign({},corsHeaders,{"Content-Type":"application/json"})});
  } catch(error) {
    console.error("Error:", error instanceof Error ? error.message : error);
    return new Response(JSON.stringify({error:error instanceof Error ? error.message : "Unknown error"}),{status:500,headers:Object.assign({},corsHeaders,{"Content-Type":"application/json"})});
  }
});