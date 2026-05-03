// ─────────────────────────────────────────────────────────────────────────────
// VERIFIED CARD INGESTION WORKFLOW  (Batch 14.7)
//
// Cards in src/data/needsVerification.ts are NEVER auto-promoted. They move
// into src/data/cards.ts only after a human reviewer has read an OFFICIAL
// issuer source and filled in every required field below.
//
// Allowed sources (issuer-owned only):
//   • Bank product page on the issuer's own domain
//   • MITC / "Most Important Terms & Conditions" PDF on the issuer's domain
//   • Official cardmember agreement / T&C PDF
//   • Official reward catalogue / redemption page
//
// NOT allowed as a source of truth:
//   • Blogs, aggregators, "best card" listicles
//   • YouTube / influencer reviews
//   • Reddit / forum threads
//   • Cached Google snippets
//
// Promotion checklist — every item must be true before adding to cards.ts:
//   [ ] Earn rate (base + each accelerated category) read from official source
//   [ ] All caps (per category, per cycle, monthly/quarterly) captured
//   [ ] Excluded MCCs / categories captured (rent, fuel, wallet, EMI, gov, etc.)
//   [ ] Annual fee + joining fee + fee-waiver spend captured
//   [ ] Redemption value per point ONLY if officially stated
//       (otherwise omit the redemption entry — Data Health will flag it)
//   [ ] lastVerified set to today's date (YYYY-MM-DD)
//   [ ] sourceUrl set to the exact official URL used
//
// If ANY field cannot be sourced from an official issuer page, leave the
// card in needsVerification.ts. Do not guess. Do not "estimate conservatively".
// ─────────────────────────────────────────────────────────────────────────────

import type { CreditCard } from "./cards";
import { needsVerificationCards } from "./needsVerification";

export interface PromotionCheck {
  ok: boolean;
  problems: string[];
}

/**
 * Validates that a CreditCard object meets the minimum bar to be promoted out
 * of the needs-verification queue. This is a structural check only — it does
 * NOT verify that the values themselves are correct (that requires a human
 * reading the MITC).
 */
export function validateForPromotion(card: Partial<CreditCard>): PromotionCheck {
  const problems: string[] = [];
  if (!card.id) problems.push("missing id");
  if (!card.name) problems.push("missing name");
  if (!card.issuer) problems.push("missing issuer");
  if (!card.type) problems.push("missing type");
  if (card.annualFee == null) problems.push("missing annualFee");
  if (card.defaultRate == null) problems.push("missing defaultRate");
  if (!card.categoryRates || Object.keys(card.categoryRates).length === 0) {
    problems.push("missing categoryRates");
  }
  if (!card.lastVerified) problems.push("missing lastVerified date");
  if (!card.sourceUrl) problems.push("missing sourceUrl (official issuer URL)");
  return { ok: problems.length === 0, problems };
}

/**
 * Returns the queue of cards that still need verification, sorted by issuer
 * for predictable UI grouping.
 */
export function getVerificationQueue() {
  return [...needsVerificationCards].sort((a, b) =>
    a.issuer.localeCompare(b.issuer) || a.name.localeCompare(b.name),
  );
}

export const ADMIN_INGESTION_NOTE =
  "Cards are added only after official issuer verification. Blogs, aggregators, and YouTube reviews are not accepted as sources.";
