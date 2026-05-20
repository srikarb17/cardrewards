import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";
import postgres from "https://esm.sh/postgres@3.4.7";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const FIRECRAWL = "https://api.firecrawl.dev/v2";
const LOVABLE_AI = "https://ai.gateway.lovable.dev/v1/chat/completions";

interface ExtractedReport {
  card_name: string | null;
  issuer: string | null;
  change_type: string | null;
  summary: string;
  suggested_changes: Record<string, unknown> | null;
  confidence: number;
}

const QUERIES = [
  "credit card devaluation India",
  "credit card reward rate reduced India",
  "credit card nerfed India site:reddit.com/r/CreditCardsIndia",
  "site:cardexpert.in devaluation",
  "site:cardinsider.com devaluation",
  "site:livefromalounge.com devaluation",
];

async function firecrawlSearch(apiKey: string, query: string) {
  const r = await fetch(`${FIRECRAWL}/search`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      limit: 5,
      tbs: "qdr:m",
      scrapeOptions: { formats: ["markdown"] },
    }),
  });
  if (!r.ok) throw new Error(`Firecrawl search failed [${r.status}]: ${await r.text()}`);
  return await r.json();
}

async function extractWithAI(lovableKey: string, headline: string, content: string): Promise<ExtractedReport | null> {
  const sys = `You analyze articles about Indian credit card reward devaluations. Extract structured info. Return ONLY valid JSON, no markdown. If the article is NOT about a specific card devaluation/rate change/benefit reduction, return {"not_relevant": true}.`;
  const user = `Headline: ${headline}\n\nContent (first 4000 chars):\n${content.slice(0, 4000)}\n\nReturn JSON shaped like:
{
  "card_name": "exact card name e.g. HDFC Infinia",
  "issuer": "HDFC | Axis | SBI | ICICI | American Express | etc.",
  "change_type": "reward_rate | category_excluded | cap_reduced | milestone_changed | fee_increase | benefit_removed",
  "summary": "1-2 sentence plain summary",
  "suggested_changes": { "category_rates": {"online": 1.5}, "default_rate": 1.0, "cashback_cap": 500, "excluded_categories_added": ["utilities"], "effective_date": "YYYY-MM-DD" },
  "confidence": 0.0 to 1.0
}
Only include fields in suggested_changes that the article actually mentions changing. Use null if unknown.`;

  const r = await fetch(LOVABLE_AI, {
    method: "POST",
    headers: { Authorization: `Bearer ${lovableKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [{ role: "system", content: sys }, { role: "user", content: user }],
      response_format: { type: "json_object" },
    }),
  });
  if (!r.ok) {
    console.error(`AI extraction failed [${r.status}]: ${await r.text()}`);
    return null;
  }
  const data = await r.json();
  const text = data.choices?.[0]?.message?.content ?? "";
  try {
    const parsed = JSON.parse(text);
    if (parsed.not_relevant) return null;
    return parsed as ExtractedReport;
  } catch {
    return null;
  }
}

// Fuzzy match a card name against seed card list (passed in from client to avoid re-importing)
function fuzzyMatchCardId(name: string | null, knownCards: { id: string; name: string }[]): string | null {
  if (!name) return null;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const target = norm(name);
  let best: { id: string; score: number } | null = null;
  for (const c of knownCards) {
    const cn = norm(c.name);
    let score = 0;
    const tWords = target.split(" ");
    const cWords = cn.split(" ");
    for (const w of tWords) if (w.length > 2 && cWords.includes(w)) score += 1;
    if (cn.includes(target) || target.includes(cn)) score += 3;
    if (best === null || score > best.score) best = { id: c.id, score };
  }
  return best && best.score >= 2 ? best.id : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const FIRECRAWL_API_KEY = Deno.env.get("FIRECRAWL_API_KEY");
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const DATABASE_URL = Deno.env.get("SUPABASE_DB_URL");
    if (!FIRECRAWL_API_KEY) throw new Error("FIRECRAWL_API_KEY not configured");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");
    if (!DATABASE_URL) throw new Error("Database connection not configured");

    // Verify caller is admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized: missing auth header" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const serviceClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });
    const { data: userData, error: userErr } = await serviceClient.auth.getUser(token);
    if (userErr || !userData.user) {
      console.error("auth.getUser failed", userErr);
      return new Response(JSON.stringify({ error: `Unauthorized: ${userErr?.message ?? "invalid token"}` }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const user = { id: userData.user.id, email: userData.user.email };
    const sql = postgres(DATABASE_URL, { prepare: false, max: 1 });
    const roleRows = await sql<{ role: string }[]>`
      select role::text as role
      from public.user_roles
      where user_id = ${user.id}::uuid
        and role = 'admin'::public.app_role
      limit 1
    `;
    console.log("admin check", { userId: user.id, email: user.email, roleRows });
    if (!roleRows || roleRows.length === 0) {
      await sql.end({ timeout: 1 });
      return new Response(JSON.stringify({ error: `Forbidden: admin only (user ${user.email})` }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => ({}));
    const knownCards: { id: string; name: string }[] = body.knownCards ?? [];

    // Collect search results
    const seen = new Set<string>();
    const results: Array<{ url: string; title: string; markdown: string; source: string }> = [];
    for (const q of QUERIES) {
      try {
        const r = await firecrawlSearch(FIRECRAWL_API_KEY, q);
        const items = r.data?.web ?? r.web?.results ?? r.data ?? [];
        for (const item of items) {
          const url = item.url || item.link;
          if (!url || seen.has(url)) continue;
          seen.add(url);
          const md = item.markdown ?? item.description ?? item.snippet ?? "";
          if (!md || md.length < 100) continue;
          const host = new URL(url).hostname.replace("www.", "");
          results.push({ url, title: item.title || url, markdown: md, source: host });
        }
      } catch (e) {
        console.error(`Search failed for "${q}":`, e);
      }
    }

    // Skip URLs already in DB
    const existingUrls = new Set<string>();
    for (const url of seen) {
      const rows = await sql<{ source_url: string }[]>`
        select source_url
        from public.devaluation_reports
        where source_url = ${url}
        limit 1
      `;
      if (rows.length > 0) existingUrls.add(url);
    }
    const fresh = results.filter((r) => !existingUrls.has(r.url));

    let inserted = 0;
    let skipped = 0;
    for (const r of fresh.slice(0, 25)) {
      const extracted = await extractWithAI(LOVABLE_API_KEY, r.title, r.markdown);
      if (!extracted) { skipped++; continue; }
      const cardId = fuzzyMatchCardId(extracted.card_name, knownCards) ?? null;
      const nz = <T,>(v: T | undefined | null) => (v === undefined ? null : v);
      const summary = nz(extracted.summary);
      const cardName = nz(extracted.card_name);
      const issuer = nz(extracted.issuer);
      const changeType = nz(extracted.change_type);
      const confidence = nz(extracted.confidence);
      const suggested = extracted.suggested_changes == null ? null : sql.json(extracted.suggested_changes);
      try {
        await sql`
          insert into public.devaluation_reports
            (source_url, source_name, headline, summary, card_id, card_name_raw, issuer, change_type, suggested_changes, confidence)
          values
            (${r.url}, ${r.source}, ${r.title.slice(0, 500)}, ${summary}, ${cardId}, ${cardName}, ${issuer}, ${changeType}, ${suggested}, ${confidence})
          on conflict (source_url, card_id) do nothing
        `;
        inserted++;
      } catch (error) {
        console.error("Insert error:", error, { url: r.url, extracted });
        skipped++;
      }
    }

    await sql.end({ timeout: 1 });
    return new Response(JSON.stringify({ scanned: results.length, fresh: fresh.length, inserted, skipped }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("scan-devaluations error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
