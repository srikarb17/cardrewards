import { createClient } from "https://esm.sh/@supabase/supabase-js@2.95.0";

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
    if (!FIRECRAWL_API_KEY) throw new Error("FIRECRAWL_API_KEY not configured");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY not configured");

    const serviceClient = createClient(SUPABASE_URL, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false },
    });

    // Two ways to authorize this function:
    //   1. A signed-in admin user (manual button in the admin UI)
    //   2. A scheduled cron call that presents the shared CRON_SECRET header
    const cronSecret = Deno.env.get("CRON_SECRET");
    const presentedCron = req.headers.get("x-cron-secret");
    const isCron = !!cronSecret && !!presentedCron && presentedCron === cronSecret;

    if (!isCron) {
      const authHeader = req.headers.get("Authorization");
      if (!authHeader) {
        return new Response(JSON.stringify({ error: "Unauthorized: missing auth header" }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const token = authHeader.replace(/^Bearer\s+/i, "");
      const { data: userData, error: userErr } = await serviceClient.auth.getUser(token);
      if (userErr || !userData.user) {
        console.error("auth.getUser failed", userErr);
        return new Response(JSON.stringify({ error: `Unauthorized: ${userErr?.message ?? "invalid token"}` }), {
          status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const user = { id: userData.user.id, email: userData.user.email };
      const { data: roleRows, error: roleErr } = await serviceClient
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .limit(1);
      if (roleErr) {
        console.error("role check failed", roleErr);
        return new Response(JSON.stringify({ error: `Role check failed: ${roleErr.message}` }), {
          status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      console.log("admin check", { userId: user.id, email: user.email, roleRows });
      if (!roleRows || roleRows.length === 0) {
        return new Response(JSON.stringify({ error: `Forbidden: admin only (user ${user.email})` }), {
          status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      console.log("scheduled cron invocation");
    }

    const body = await req.json().catch(() => ({}));
    let knownCards: { id: string; name: string }[] = Array.isArray(body.knownCards) ? body.knownCards : [];

    // Fallback to the denormalized cards_seed table when no list is supplied
    // (scheduled cron runs, or any other caller that didn't include knownCards).
    if (knownCards.length === 0) {
      const { data: seedRows, error: seedErr } = await serviceClient
        .from("cards_seed")
        .select("id, name");
      if (seedErr) console.error("cards_seed fetch failed", seedErr);
      knownCards = seedRows ?? [];
      console.log(`loaded ${knownCards.length} cards from cards_seed`);
    }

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
    if (seen.size > 0) {
      const { data: existing } = await serviceClient
        .from("devaluation_reports")
        .select("source_url")
        .in("source_url", Array.from(seen));
      for (const row of existing ?? []) existingUrls.add(row.source_url);
    }
    const fresh = results.filter((r) => !existingUrls.has(r.url));

    let inserted = 0;
    let skipped = 0;
    for (const r of fresh.slice(0, 25)) {
      const extracted = await extractWithAI(LOVABLE_API_KEY, r.title, r.markdown);
      if (!extracted) { skipped++; continue; }
      const cardId = fuzzyMatchCardId(extracted.card_name, knownCards) ?? null;
      const { error: insErr } = await serviceClient
        .from("devaluation_reports")
        .insert({
          source_url: r.url,
          source_name: r.source,
          headline: r.title.slice(0, 500),
          summary: extracted.summary ?? null,
          card_id: cardId,
          card_name_raw: extracted.card_name ?? null,
          issuer: extracted.issuer ?? null,
          change_type: extracted.change_type ?? null,
          suggested_changes: extracted.suggested_changes ?? null,
          confidence: extracted.confidence ?? null,
        });
      if (insErr) {
        if (insErr.code === "23505") { skipped++; } // unique conflict
        else { console.error("Insert error:", insErr, { url: r.url }); skipped++; }
      } else {
        inserted++;
      }
    }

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
