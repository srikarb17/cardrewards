// Lightweight, display-only data audit for the credit-card dataset.
// This NEVER mutates cards or reward logic — it only reports issues so admins
// can prioritise verification work.

import { categories, type CreditCard } from "@/data/cards";
import type { CardRedemption } from "@/data/redemptions";

const KNOWN_CATEGORIES = new Set<string>(categories as readonly string[]);

export type AuditSeverity = "info" | "warn" | "error";

export interface AuditIssue {
  cardId: string;
  cardName: string;
  field: string;
  severity: AuditSeverity;
  message: string;
}

export interface DataHealthReport {
  totalCards: number;
  missingLastVerified: CreditCard[];
  staleVerification: CreditCard[]; // verified > STALE_DAYS ago
  missingCategoryRates: CreditCard[];
  missingRedemption: CreditCard[]; // non-cashback cards lacking a redemption mapping
  capLikelyMissing: CreditCard[]; // cashback cards without cashbackCap and without categoryCaps
  withWarnings: CreditCard[];
  duplicateIds: string[];
  malformedCards: CreditCard[]; // missing issuer/name/type
  orphanRedemptions: string[]; // redemption.cardId not in cards
  /** categoryRates / categoryCaps keys that are not real spend categories, so they can never fire. */
  unmappedCategoryKeys: { cardId: string; key: string; field: "categoryRates" | "categoryCaps" }[];
  /** categoryCaps on a category the same card also excludes, so the cap is dead. */
  deadCategoryCaps: { cardId: string; category: string }[];
  /** Cards carrying both the legacy `milestone` and the `milestones` tier list. */
  milestoneConflicts: string[];
  issues: AuditIssue[];
  generatedAt: string;
}

export const STALE_DAYS = 180;

function daysSince(iso: string, now: Date = new Date()): number {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return Number.POSITIVE_INFINITY;
  return Math.floor((now.getTime() - t) / 86_400_000);
}

export function auditCardData(
  cards: CreditCard[],
  redemptions: CardRedemption[],
  now: Date = new Date(),
): DataHealthReport {
  const issues: AuditIssue[] = [];
  const push = (c: Pick<CreditCard, "id" | "name">, field: string, severity: AuditSeverity, message: string) => {
    issues.push({ cardId: c.id, cardName: c.name ?? "(unnamed)", field, severity, message });
  };

  // Duplicate IDs
  const seen = new Map<string, number>();
  for (const c of cards) seen.set(c.id, (seen.get(c.id) ?? 0) + 1);
  const duplicateIds = [...seen.entries()].filter(([, n]) => n > 1).map(([id]) => id);
  for (const id of duplicateIds) {
    const c = cards.find((x) => x.id === id);
    if (c) push(c, "id", "error", `Duplicate card id "${id}" appears ${seen.get(id)} times.`);
  }

  // Malformed
  const malformedCards: CreditCard[] = [];
  for (const c of cards) {
    if (!c.id || !c.name || !c.issuer || !c.type) {
      malformedCards.push(c);
      push(c, "shape", "error", "Missing required field (id/name/issuer/type).");
    }
  }

  // Verification freshness
  const missingLastVerified = cards.filter((c) => !c.lastVerified && !c.discontinued);
  const staleVerification = cards.filter(
    (c) => c.lastVerified && daysSince(c.lastVerified, now) > STALE_DAYS && !c.discontinued,
  );
  for (const c of missingLastVerified) push(c, "lastVerified", "warn", "No lastVerified date.");
  for (const c of staleVerification) {
    push(c, "lastVerified", "warn", `Last verified ${daysSince(c.lastVerified!, now)} days ago (>${STALE_DAYS}).`);
  }

  // Category rates
  const missingCategoryRates = cards.filter(
    (c) => !c.categoryRates || Object.keys(c.categoryRates).length === 0,
  );
  for (const c of missingCategoryRates) {
    push(c, "categoryRates", "warn", "No categoryRates defined — only the default rate will be used.");
  }

  // Caps likely missing on cashback cards
  const capLikelyMissing = cards.filter(
    (c) =>
      c.type === "cashback" &&
      !c.discontinued &&
      (c.cashbackCap == null || c.cashbackCap === 0) &&
      (!c.categoryCaps || c.categoryCaps.length === 0) &&
      (!c.cashbackSubCaps || c.cashbackSubCaps.length === 0),
  );
  for (const c of capLikelyMissing) {
    push(c, "cashbackCap", "info", "Cashback card with no cashbackCap and no categoryCaps — verify issuer terms.");
  }

  // Redemption mapping
  const redemptionIds = new Set(redemptions.map((r) => r.cardId));
  const missingRedemption = cards.filter(
    (c) => c.type !== "cashback" && !c.discontinued && !redemptionIds.has(c.id),
  );
  for (const c of missingRedemption) {
    push(c, "redemption", "warn", "Non-cashback card has no redemption mapping.");
  }

  // Orphan redemptions
  const cardIds = new Set(cards.map((c) => c.id));
  const orphanRedemptions = redemptions.map((r) => r.cardId).filter((id) => !cardIds.has(id));
  for (const id of orphanRedemptions) {
    issues.push({
      cardId: id,
      cardName: "(orphan)",
      field: "redemption",
      severity: "error",
      message: `Redemption entry references unknown cardId "${id}".`,
    });
  }

  const withWarnings = cards.filter((c) => !!c.warningNote);

  // Rate / cap keys that are not real spend categories can never fire in the
  // reward engine, so an accelerated rate parked on one is silently dead.
  // excludedCategories is deliberately NOT checked: issuers exclude things the
  // app has no spend category for (wallet loads, EMI, jewellery) and recording
  // them there is useful documentation.
  const unmappedCategoryKeys: DataHealthReport["unmappedCategoryKeys"] = [];
  const deadCategoryCaps: DataHealthReport["deadCategoryCaps"] = [];
  const milestoneConflicts: string[] = [];
  for (const c of cards) {
    for (const key of Object.keys(c.categoryRates ?? {})) {
      if (!KNOWN_CATEGORIES.has(key)) {
        unmappedCategoryKeys.push({ cardId: c.id, key, field: "categoryRates" });
        push(c, "categoryRates", "warn", `Rate key "${key}" is not a spend category, so it never applies.`);
      }
    }
    for (const cap of c.categoryCaps ?? []) {
      if (!KNOWN_CATEGORIES.has(cap.category)) {
        unmappedCategoryKeys.push({ cardId: c.id, key: cap.category, field: "categoryCaps" });
        push(c, "categoryCaps", "warn", `Cap category "${cap.category}" is not a spend category, so it never applies.`);
      }
      if ((c.excludedCategories ?? []).includes(cap.category)) {
        deadCategoryCaps.push({ cardId: c.id, category: cap.category });
        push(c, "categoryCaps", "warn", `Cap on "${cap.category}" is dead: the card already excludes that category.`);
      }
    }
    if (c.milestone && c.milestones && c.milestones.length > 0) {
      milestoneConflicts.push(c.id);
      push(c, "milestones", "warn", "Card sets both `milestone` and `milestones`; only `milestones` is used.");
    }
  }

  return {
    totalCards: cards.length,
    missingLastVerified,
    staleVerification,
    missingCategoryRates,
    missingRedemption,
    capLikelyMissing,
    withWarnings,
    duplicateIds,
    malformedCards,
    orphanRedemptions,
    unmappedCategoryKeys,
    deadCategoryCaps,
    milestoneConflicts,
    issues,
    generatedAt: now.toISOString(),
  };
}

export function summariseReport(r: DataHealthReport) {
  return {
    total: r.totalCards,
    missingVerified: r.missingLastVerified.length,
    stale: r.staleVerification.length,
    missingCategoryRates: r.missingCategoryRates.length,
    missingRedemption: r.missingRedemption.length,
    capLikelyMissing: r.capLikelyMissing.length,
    withWarnings: r.withWarnings.length,
    duplicates: r.duplicateIds.length,
    malformed: r.malformedCards.length,
    orphanRedemptions: r.orphanRedemptions.length,
    unmappedCategoryKeys: r.unmappedCategoryKeys.length,
    deadCategoryCaps: r.deadCategoryCaps.length,
    milestoneConflicts: r.milestoneConflicts.length,
    errors: r.issues.filter((i) => i.severity === "error").length,
    warnings: r.issues.filter((i) => i.severity === "warn").length,
  };
}
