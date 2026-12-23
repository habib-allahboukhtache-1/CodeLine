import { serve } from "https://deno.land/std@0.192.0/http/server.ts"
import { Resend } from "npm:resend@1.1.0"

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

async function sendEmail(to: string, subject: string, html: string) {
  // Resend's test address (onboarding@resend.dev) only delivers to the account
  // owner. Set RESEND_FROM_EMAIL to a verified-domain sender in production.
  const from = Deno.env.get("RESEND_FROM_EMAIL") || "CodeArena <onboarding@resend.dev>";
  return await resend.emails.send({
    from,
    to: [to],
    subject,
    html,
  });
}

serve(async (req) => {
  try {
    const payload = await req.json();

    if (payload.type === 'INSERT' && payload.table === 'profiles') {
      const { username, id } = payload.record;
      
      // We don't have the user's email directly in profiles because it's in auth.users.
      // But we can retrieve it using the Supabase admin client if needed, or if email was passed in payload.
      // However, for this prototype, if email is not in profile, we'll need a way to fetch it.
      // Let's assume the email is available, or we fetch it from Supabase auth.
      
      const supabaseAdmin = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      );
      
      const { data: user, error } = await supabaseAdmin.auth.admin.getUserById(id);
      if (error || !user) {
        throw new Error('Failed to fetch user email');
      }

      const email = user.user.email;
      
      const emailHtml = `
        <div style="background-color: #f4f5f0; padding: 40px; font-family: sans-serif; color: #1a1a1a;">
          <div style="max-width: 600px; margin: 0 auto; border: 1px solid #d1d5db; background-color: #f4f5f0;">
            <div style="padding: 24px; border-bottom: 1px solid #d1d5db;">
              <h1 style="font-size: 24px; margin: 0; font-weight: normal; letter-spacing: -0.5px;">CodeArena</h1>
            </div>
            
            <div style="padding: 40px 24px; border-bottom: 1px solid #d1d5db;">
              <h2 style="font-family: Georgia, serif; font-size: 36px; margin: 0; font-weight: normal;">Welcome to CodeArena.</h2>
            </div>
            
            <div style="padding: 24px; border-bottom: 1px solid #d1d5db;">
              <p style="margin: 0; font-size: 16px; line-height: 1.5;">
                A refined, analog workbench for your competitive programming problem-solving.
              </p>
            </div>
            
            <div style="padding: 24px;">
              <a href="${Deno.env.get('NEXT_PUBLIC_SITE_URL') || 'http://localhost:3000'}/problems" 
                 style="display: inline-block; background-color: #A53A32; color: #ffffff; padding: 14px 24px; text-decoration: none; font-weight: 500; font-size: 16px;">
                Solve your first problem
              </a>
            </div>
          </div>
        </div>
      `;

      if (email) {
        await sendEmail(
          email,
          "Welcome to CodeArena!",
          emailHtml
        );
      }
      
      return new Response(JSON.stringify({ success: true }), {
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("Error sending email:", error);
    const message = error instanceof Error ? error.message : String(error);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});

function createClient(url: string, key: string) {
  // Simple fetch-based Supabase client just for fetching user info, 
  // or we can import standard supabase-js.
  // Using native import for Edge functions:
  return require_supabase_client(url, key);
}

// Actual Supabase import
import { createClient as supabaseCreateClient } from 'npm:@supabase/supabase-js@2'
function require_supabase_client(url: string, key: string) {
  return supabaseCreateClient(url, key);
}
