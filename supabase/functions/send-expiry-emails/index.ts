import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface EmailPayload {
  to: string;
  subject: string;
  html: string;
}

async function sendEmail(payload: EmailPayload) {
  // Implement with your email provider (SendGrid, Resend, etc.)
  // For now, just log it
  console.log('Email to send:', payload);

  // Example with a hypothetical email API:
  // const response = await fetch('https://api.emailprovider.com/send', {
  //   method: 'POST',
  //   headers: { 'Authorization': `Bearer ${Deno.env.get('EMAIL_API_KEY')}` },
  //   body: JSON.stringify(payload)
  // });

  return { success: true };
}

function generateExpiryEmail(userName: string, daysRemaining: number, expiresAt: string): string {
  const expiryDate = new Date(expiresAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #2563eb 0%, #06b6d4 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
        .warning-box { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; }
        .cta-button { display: inline-block; background: linear-gradient(135deg, #2563eb 0%, #06b6d4 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; color: #6b7280; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>⏰ Your CSCA Access is Expiring Soon!</h1>
        </div>
        <div class="content">
          <p>Hi ${userName},</p>

          <div class="warning-box">
            <strong>⚠️ Important Notice</strong><br>
            Your CSCA Gateway subscription will expire in <strong>${daysRemaining} days</strong> on <strong>${expiryDate}</strong>.
          </div>

          <p>After your subscription expires, you will lose access to:</p>
          <ul>
            <li>All premium question sets</li>
            <li>Detailed performance analytics</li>
            <li>Study progress tracking</li>
            <li>Mock exam simulations</li>
          </ul>

          <p><strong>Don't let your preparation stop!</strong></p>

          <p>Renew now to continue your journey towards CSCA success and maintain your study momentum.</p>

          <center>
            <a href="${Deno.env.get('SITE_URL') || 'https://yourdomain.com'}/dashboard" class="cta-button">
              Renew My Subscription →
            </a>
          </center>

          <p>Questions? Reply to this email or contact us at <a href="mailto:support@cscagate.com">support@cscagate.com</a></p>

          <p>Best regards,<br>
          <strong>CSCA Gateway Team</strong></p>
        </div>
        <div class="footer">
          © ${new Date().getFullYear()} CSCA Gateway. All rights reserved.
        </div>
      </div>
    </body>
    </html>
  `;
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

    const now = new Date();
    const sevenDaysFromNow = new Date(now);
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    // Find subscriptions expiring in 7 days
    const { data: expiringSubscriptions, error } = await supabase
      .from('user_subscriptions')
      .select(`
        id,
        user_id,
        expires_at,
        users:user_id (
          email,
          raw_user_meta_data
        )
      `)
      .eq('status', 'active')
      .not('expires_at', 'is', null)
      .gte('expires_at', now.toISOString())
      .lte('expires_at', sevenDaysFromNow.toISOString());

    if (error) throw error;

    let emailsSent = 0;

    for (const subscription of expiringSubscriptions || []) {
      // Check if we already sent this warning
      const { data: existingLog } = await supabase
        .from('expiry_email_log')
        .select('id')
        .eq('user_id', subscription.user_id)
        .eq('subscription_id', subscription.id)
        .eq('email_type', '7_day_warning')
        .maybeSingle();

      if (existingLog) continue;

      const userEmail = subscription.users?.email;
      const userName = subscription.users?.raw_user_meta_data?.full_name || 'Student';

      if (!userEmail) continue;

      const daysRemaining = Math.ceil(
        (new Date(subscription.expires_at).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
      );

      const emailHtml = generateExpiryEmail(userName, daysRemaining, subscription.expires_at);

      await sendEmail({
        to: userEmail,
        subject: "Your CSCA Access is Expiring Soon!",
        html: emailHtml,
      });

      // Log that we sent this email
      await supabase
        .from('expiry_email_log')
        .insert({
          user_id: subscription.user_id,
          subscription_id: subscription.id,
          email_type: '7_day_warning',
          expires_at: subscription.expires_at,
        });

      emailsSent++;
    }

    return new Response(
      JSON.stringify({ success: true, emailsSent }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    console.error('Email sending error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
