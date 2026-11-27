import type { CreditCard } from '@/data/cards';

export interface CardOverride {
  card_id: string;
  category_rates: Record<string, number> | null;
  default_rate: number | null;
  cashback_cap: number | null;
  point_conversion: number | null;
  travel_conversion: number | null;
  excluded_categories: string[] | null;
  milestone: CreditCard['milestone'] | null;
  annual_fee: number | null;
  last_verified: string | null;
  warning_note: string | null;
}

export function applyCardOverride(card: CreditCard, override: CardOverride): CreditCard {
  // A dated snapshot must not replace a more recently checked catalogue record.
  if (override.card_id !== card.id ||
      (card.lastVerified && override.last_verified && override.last_verified < card.lastVerified)) {
    return card;
  }
  return {
    ...card,
    categoryRates: override.category_rates ?? card.categoryRates,
    defaultRate: override.default_rate ?? card.defaultRate,
    cashbackCap: override.cashback_cap ?? card.cashbackCap,
    pointConversion: override.point_conversion ?? card.pointConversion,
    travelConversion: override.travel_conversion ?? card.travelConversion,
    excludedCategories: override.excluded_categories ?? card.excludedCategories,
    milestone: override.milestone ?? card.milestone,
    annualFee: override.annual_fee ?? card.annualFee,
    lastVerified: override.last_verified ?? card.lastVerified,
    warningNote: override.warning_note ?? card.warningNote,
  };
}