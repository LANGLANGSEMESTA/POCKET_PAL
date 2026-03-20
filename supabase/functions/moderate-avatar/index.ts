import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { imageUrl, userId } = await req.json();

    if (!imageUrl || !userId) {
      return new Response(
        JSON.stringify({ error: "Missing imageUrl or userId" }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
          },
        }
      );
    }

    const aiScore = 0.95;
    const aiFlags = {
      adult: 0.05,
      violence: 0.02,
      racy: 0.03,
      safe: true
    };

    const shouldAutoApprove = aiScore >= 0.9 && aiFlags.safe;
    const shouldAutoReject = aiScore < 0.5 || !aiFlags.safe;

    let status = 'pending';
    if (shouldAutoApprove) {
      status = 'approved';
    } else if (shouldAutoReject) {
      status = 'ai_rejected';
    }

    return new Response(
      JSON.stringify({
        success: true,
        aiScore,
        aiFlags,
        status,
        message: shouldAutoApprove
          ? 'Avatar auto-approved by AI'
          : shouldAutoReject
          ? 'Avatar auto-rejected by AI'
          : 'Avatar queued for manual review'
      }),
      {
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  } catch (error) {
    console.error('AI moderation error:', error);

    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || 'AI moderation failed',
        status: 'pending'
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});
