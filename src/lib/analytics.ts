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
  | "spend_flow_started"
  | "spend_wallet_filter"
  | "spend_result_viewed"
  | "card_selected"
  | "redeem_flow_started"
  | "redeem_result_viewed"
  | "sample_cards_used"
  | "seo_page_cta_clicked"
  | "feedback_opened"
  | "feedback_submitted"
  | "reward_report_submitted"
  | "card_request_submitted"
  | "preference_changed"
  | "market_result_shown"
  | "upgrade_suggestion_shown"
  | "swipe_logged"
  | "monthly_total_set"
  | "cap_warning_shown"
  | "milestone_unlocked"
  | "advisor_question_asked";

// Bucket a rupee amount into coarse ranges so we never log raw transaction values.
export function amountBucket(amount: number): string {
  if (!Number.isFinite(amount) || amount <= 0) return "0";
  if (amount < 500) return "<500";
  if (amount < 2000) return "500-2k";
  if (amount < 5000) return "2k-5k";
  if (amount < 10000) return "5k-10k";
  if (amount < 25000) return "10k-25k";
  if (amount < 50000) return "25k-50k";
  if (amount < 100000) return "50k-1L";
  return "1L+";
}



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
