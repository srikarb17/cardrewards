import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SITE = "https://www.bsrikar.com/";
const SITE_ENC = encodeURIComponent(SITE);
const GATEWAY = "https://connector-gateway.lovable.dev/google_search_console";

function ymd(d: Date) {
  return d.toISOString().slice(0, 10);
}

async function gscFetch(path: string, init: RequestInit = {}) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  const GSC_KEY = Deno.env.get("GOOGLE_SEARCH_CONSOLE_API_KEY");
  if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");
  if (!GSC_KEY) throw new Error("GOOGLE_SEARCH_CONSOLE_API_KEY missing");
  const res = await fetch(`${GATEWAY}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "X-Connection-Api-Key": GSC_KEY,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const body = await res.text();
  if (!res.ok) {
    throw new Error(`GSC ${path} [${res.status}]: ${body.slice(0, 300)}`);
  }
  return body ? JSON.parse(body) : {};
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    if (!token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } }
    );

    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: `Unauthorized: ${userErr?.message ?? "no user"}` }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: role, error: roleErr } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userData.user.id)
      .eq("role", "admin")
      .maybeSingle();
    if (roleErr || !role) {
      return new Response(JSON.stringify({ error: `Forbidden: ${roleErr?.message ?? `no admin role for ${userData.user.email} (id ${userData.user.id})`}` }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const end = new Date();
    end.setDate(end.getDate() - 2); // GSC has ~2-day lag
    const start = new Date(end);
    start.setDate(start.getDate() - 27);
    const startDate = ymd(start);
    const endDate = ymd(end);

    const saPath = `/webmasters/v3/sites/${SITE_ENC}/searchAnalytics/query`;

    const [byDate, byQuery, byPage, sitemapsRes] = await Promise.all([
      gscFetch(saPath, {
        method: "POST",
        body: JSON.stringify({ startDate, endDate, dimensions: ["date"], rowLimit: 100 }),
      }).catch((e) => ({ __error: String(e) })),
      gscFetch(saPath, {
        method: "POST",
        body: JSON.stringify({ startDate, endDate, dimensions: ["query"], rowLimit: 15 }),
      }).catch((e) => ({ __error: String(e) })),
      gscFetch(saPath, {
        method: "POST",
        body: JSON.stringify({ startDate, endDate, dimensions: ["page"], rowLimit: 15 }),
      }).catch((e) => ({ __error: String(e) })),
      gscFetch(`/webmasters/v3/sites/${SITE_ENC}/sitemaps`).catch((e) => ({ __error: String(e) })),
    ]);

    return new Response(
      JSON.stringify({
        range: { startDate, endDate },
        byDate,
        byQuery,
        byPage,
        sitemaps: sitemapsRes,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
