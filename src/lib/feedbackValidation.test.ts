import { describe, it, expect, beforeEach } from "vitest";
import {
  containsSensitiveData,
  isHttpUrl,
  isDuplicateSubmission,
  rememberSubmission,
  getCooldownRemaining,
  markSubmitted,
  FEEDBACK_COOLDOWN_MS,
} from "./feedbackValidation";

beforeEach(() => {
  try { sessionStorage.clear(); } catch { /* ignore */ }
});

describe("containsSensitiveData", () => {
  it("flags 12+ digit sequences as card numbers", () => {
    expect(containsSensitiveData("my card is 4111 1111 1111 1111").ok).toBe(false);
    expect(containsSensitiveData("4111-1111-1111-1111").ok).toBe(false);
  });
  it("flags CVV / OTP / password keywords", () => {
    expect(containsSensitiveData("CVV is 123").ok).toBe(false);
    expect(containsSensitiveData("OTP arrived").ok).toBe(false);
    expect(containsSensitiveData("netbanking password").ok).toBe(false);
  });
  it("allows normal feedback text", () => {
    expect(containsSensitiveData("Cap on grocery looks wrong, should be 1000/month").ok).toBe(true);
  });
  it("allows short numeric tokens like amounts", () => {
    expect(containsSensitiveData("Cap should be 1000 not 5000").ok).toBe(true);
  });
});

describe("isHttpUrl", () => {
  it("accepts http(s) and empty", () => {
    expect(isHttpUrl("")).toBe(true);
    expect(isHttpUrl("https://hdfc.com")).toBe(true);
    expect(isHttpUrl("http://x.com")).toBe(true);
  });
  it("rejects other schemes", () => {
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpUrl("ftp://x.com")).toBe(false);
  });
});

describe("duplicate submission detection", () => {
  it("flags repeats of identical payloads", () => {
    const p = { cardId: "hdfc-millennia", issueType: "wrong_rate", message: "rate is wrong" };
    expect(isDuplicateSubmission(p)).toBe(false);
    rememberSubmission(p);
    expect(isDuplicateSubmission(p)).toBe(true);
  });
  it("does not flag different payloads", () => {
    rememberSubmission({ cardId: "a", issueType: "wrong_rate", message: "x" });
    expect(isDuplicateSubmission({ cardId: "b", issueType: "wrong_rate", message: "x" })).toBe(false);
  });
});

describe("cooldown", () => {
  it("returns remaining time after marking submission", () => {
    markSubmitted(1000);
    expect(getCooldownRemaining(1000)).toBe(FEEDBACK_COOLDOWN_MS);
    expect(getCooldownRemaining(1000 + FEEDBACK_COOLDOWN_MS + 1)).toBe(0);
  });
});
