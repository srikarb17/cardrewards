// Client-side guardrails for user-submitted feedback.
// Mirrors (loosely) the database-side trigger so users get instant, friendly errors.

const SENSITIVE_KEYWORDS = /\b(cvv|cvc|otp|pin\s*number|password|net\s*banking|netbanking\s*password|secure\s*code)\b/i;
const CARD_NUMBER_LIKE = /\d{12,}/;

export interface SensitiveCheck {
  ok: boolean;
  reason?: string;
}

export function containsSensitiveData(input: string): SensitiveCheck {
  const stripped = input.replace(/[\s-]/g, "");
  if (CARD_NUMBER_LIKE.test(stripped)) {
    return { ok: false, reason: "Please remove card numbers before submitting." };
  }
  if (SENSITIVE_KEYWORDS.test(input)) {
    return { ok: false, reason: "Don't share CVV, OTP, PIN, passwords, or banking credentials." };
  }
  return { ok: true };
}

export function isHttpUrl(value: string): boolean {
  if (!value) return true;
  return /^https?:\/\//i.test(value);
}

// Lightweight per-session cooldown for feedback submissions.
const COOLDOWN_KEY = "ss_feedback_last_submit";
const RECENT_HASHES_KEY = "ss_feedback_recent_hashes";
export const FEEDBACK_COOLDOWN_MS = 15_000;

export function getCooldownRemaining(now: number = Date.now()): number {
  try {
    const last = Number(sessionStorage.getItem(COOLDOWN_KEY) ?? "0");
    if (!last) return 0;
    return Math.max(0, FEEDBACK_COOLDOWN_MS - (now - last));
  } catch {
    return 0;
  }
}

export function markSubmitted(now: number = Date.now()): void {
  try {
    sessionStorage.setItem(COOLDOWN_KEY, String(now));
  } catch {
    /* no-op */
  }
}

// Best-effort duplicate detection using a tiny hash + recent submission list.
function hash(str: string): string {
  let h = 5381;
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) | 0;
  return String(h);
}

export function isDuplicateSubmission(payload: { cardId?: string | null; issueType: string; message: string }): boolean {
  try {
    const key = hash(`${payload.cardId ?? ""}|${payload.issueType}|${payload.message.trim()}`);
    const raw = sessionStorage.getItem(RECENT_HASHES_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    return list.includes(key);
  } catch {
    return false;
  }
}

export function rememberSubmission(payload: { cardId?: string | null; issueType: string; message: string }): void {
  try {
    const key = hash(`${payload.cardId ?? ""}|${payload.issueType}|${payload.message.trim()}`);
    const raw = sessionStorage.getItem(RECENT_HASHES_KEY);
    const list: string[] = raw ? JSON.parse(raw) : [];
    const next = [key, ...list.filter((k) => k !== key)].slice(0, 20);
    sessionStorage.setItem(RECENT_HASHES_KEY, JSON.stringify(next));
  } catch {
    /* no-op */
  }
}
