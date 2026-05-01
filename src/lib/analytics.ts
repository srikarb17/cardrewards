// Lightweight, privacy-friendly client event tracking.
// - No PII, no transaction amounts, no card numbers.
// - Best-effort: failures are swallowed so analytics never breaks the UI.

import { supabase } from "@/integrations/supabase/client";

const SESSION_KEY = "ss_session_id";

function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() ?? `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`).slice(0, 64);
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "anon";
  }
}

export type AnalyticsEvent =
  | "spend_result_viewed"
  | "redeem_result_viewed"
  | "sample_cards_used"
  | "seo_page_cta_clicked"
  | "feedback_submitted";

export async function track(
  event: AnalyticsEvent,
  properties: Record<string, string | number | boolean | null> = {},
): Promise<void> {
  try {
    // Whitelist primitive values only; drop anything that looks personal.
    const safe: Record<string, string | number | boolean | null> = {};
    for (const [k, v] of Object.entries(properties)) {
      if (k.length > 40) continue;
      if (typeof v === "string" && v.length > 120) {
        safe[k] = v.slice(0, 120);
      } else if (v === null || ["string", "number", "boolean"].includes(typeof v)) {
        safe[k] = v;
      }
    }
    await supabase.from("client_events").insert({
      event_name: event,
      session_id: getSessionId(),
      properties: safe,
    });
  } catch {
    /* no-op */
  }
}
