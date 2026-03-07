import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders })
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    )

    const authHeader = req.headers.get("Authorization")
    const token = authHeader?.replace("Bearer ", "")
    if (!token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(token)
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    const { email } = await req.json()
    if (!email || typeof email !== "string") {
      return new Response(JSON.stringify({ error: "email required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    // Check invites remaining
    const { data: profile, error: profileErr } = await supabase
      .from("profiles")
      .select("invites_remaining")
      .eq("id", user.id)
      .single()

    if (profileErr || !profile) {
      return new Response(JSON.stringify({ error: "Profile not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    if (profile.invites_remaining <= 0) {
      return new Response(JSON.stringify({ error: "No invites remaining" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    // Check if email already has a pending invite
    const { data: existing } = await supabase
      .from("invites")
      .select("id, status")
      .eq("email", email.toLowerCase())
      .eq("status", "pending")
      .maybeSingle()

    if (existing) {
      return new Response(JSON.stringify({ error: "This email already has a pending invite" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    // Check if email is already a registered user
    const { data: existingUsers } = await supabase.auth.admin.listUsers()
    const alreadyRegistered = existingUsers?.users?.some(
      (u) => u.email?.toLowerCase() === email.toLowerCase()
    )
    if (alreadyRegistered) {
      return new Response(JSON.stringify({ error: "This email is already registered" }), {
        status: 409,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      })
    }

    // Insert invite record
    const { data: invite, error: insertErr } = await supabase
      .from("invites")
      .insert({
        inviter_id: user.id,
        email: email.toLowerCase(),
        status: "pending",
      })
      .select("id")
      .single()

    if (insertErr) throw insertErr

    // Decrement invites_remaining
    await supabase
      .from("profiles")
      .update({ invites_remaining: profile.invites_remaining - 1 })
      .eq("id", user.id)

    // Send the magic link invite email via Supabase Auth
    const siteUrl = Deno.env.get("SITE_URL") ?? Deno.env.get("SUPABASE_URL") ?? ""
    const { error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(
      email.toLowerCase(),
      { redirectTo: `${siteUrl}/auth/callback` },
    )

    if (inviteErr) {
      // Rollback: delete invite and restore count
      await supabase.from("invites").delete().eq("id", invite.id)
      await supabase
        .from("profiles")
        .update({ invites_remaining: profile.invites_remaining })
        .eq("id", user.id)
      throw inviteErr
    }

    return new Response(JSON.stringify({ id: invite.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    })
  }
})
