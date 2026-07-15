// Shared SEO helper used by both the CardDetail page (client) and the
// prerender-seo script (build) so per-card head tags stay in lock-step.

import type { CreditCard } from "@/data/cards";
import { categoryLabels, type Category } from "@/data/cards";
import { buildEffectiveRateTable, formatEffectivePct } from "./cardEffectiveRates";

export function cardDetailPath(card: Pick<CreditCard, "id">): string {
  return `/cards/${card.id}`;
}

export function cardTitle(card: CreditCard): string {
  return `${card.name} Credit Card: Rewards, Fees & Fine Print (2026) — SpendSmart`;
}

export function cardDescription(card: CreditCard): string {
  const feeStr =
    card.annualFee > 0
      ? `₹${card.annualFee.toLocaleString("en-IN")} annual fee`
      : "lifetime free";
  const typeLabel =
    card.type === "cashback"
      ? "cashback"
      : card.type === "travel"
      ? "travel rewards"
      : "rewards points";

  const rows = buildEffectiveRateTable(card).filter((r) => !r.isDefault);
  const top = rows.slice(0, 2).map((r) => `${r.label} ${formatEffectivePct(r.effectivePct)}`).join(", ");
  const topBit = top ? ` Top rates: ${top}.` : "";

  const raw = `${card.issuer} ${card.name} — ${typeLabel} card, ${feeStr}.${topBit} Compare caps, exclusions & redemption paths.`;
  return raw.length > 158 ? raw.slice(0, 155) + "…" : raw;
}

export function cardFinancialProductJsonLd(card: CreditCard) {
  const url = `https://www.bsrikar.com${cardDetailPath(card)}`;
  return {
    "@context": "https://schema.org",
    "@type": "FinancialProduct",
    name: `${card.name} Credit Card`,
    category: "CreditCard",
    provider: {
      "@type": "BankOrCreditUnion",
      name: card.issuer,
    },
    url,
    feesAndCommissionsSpecification:
      card.annualFee > 0
        ? `Annual fee ₹${card.annualFee.toLocaleString("en-IN")}.`
        : "Lifetime free — no annual fee.",
  } as Record<string, unknown>;
}

export function cardBreadcrumbJsonLd(card: CreditCard) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: "https://www.bsrikar.com/" },
      { "@type": "ListItem", position: 2, name: "Cards", item: "https://www.bsrikar.com/cards" },
      {
        "@type": "ListItem",
        position: 3,
        name: card.name,
        item: `https://www.bsrikar.com${cardDetailPath(card)}`,
      },
    ],
  } as Record<string, unknown>;
}

// Exposed for consumers who want the label without importing categoryLabels.
export function categoryLabelFor(cat: string): string {
  return categoryLabels[cat as Category] ?? cat;
}
