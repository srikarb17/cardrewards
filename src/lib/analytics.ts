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
  | "feedback_submitted"
  | "reward_report_submitted"
  | "preference_changed";


// Keys that must NEVER be sent as analytics properties (PII / financial / free-text).
const FORBIDDEN_KEYS = new Set([
  "email", "amount", "spend", "card_number", "cardnumber", "pan",
  "cvv", "cvc", "otp", "password", "phone", "mobile",
  "message", "note", "notes",
]);

const CARD_NUMBER_LIKE = /\d{12,}/;

export function sanitizeProperties(
  properties: Record<string, string | number | boolean | null>,
): Record<string, string | number | boolean | null> {
  const safe: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(properties)) {
    if (!k || k.length > 40) continue;
    if (FORBIDDEN_KEYS.has(k.toLowerCase())) continue;
    if (typeof v === "string") {
      const trimmed = v.length > 120 ? v.slice(0, 120) : v;
      // Drop strings that look like card numbers
      if (CARD_NUMBER_LIKE.test(trimmed.replace(/[\s-]/g, ""))) continue;
      safe[k] = trimmed;
    } else if (v === null || typeof v === "number" || typeof v === "boolean") {
      safe[k] = v;
    }
  }
  return safe;
}

export async function track(
  event: AnalyticsEvent,
  properties: Record<string, string | number | boolean | null> = {},
): Promise<void> {
  try {
    const safe = sanitizeProperties(properties);
    await supabase.from("client_events").insert({
      event_name: event,
      session_id: getSessionId(),
      properties: safe,
    });
  } catch {
    /* no-op */
  }
}
