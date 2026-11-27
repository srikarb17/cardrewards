import type { CreditCard } from "@/data/cards";

/** Former names people still search for after the Citi India card migration to Axis Bank. */
export const FORMER_CARD_NAMES: Record<string, string[]> = {
  "axis-cashback": ["Citi Cashback", "Citibank Cashback"],
  "axis-rewards": ["Citi Rewards", "Citibank Rewards"],
  "axis-horizon": ["Citi PremierMiles", "Citibank PremierMiles"],
};

export function cardMatchesSearch(card: CreditCard, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = [card.name, card.issuer, ...(FORMER_CARD_NAMES[card.id] ?? [])].join(" ").toLowerCase();
  return hay.includes(q);
}
