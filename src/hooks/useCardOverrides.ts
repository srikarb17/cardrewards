import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { allCards as seedCards, type CreditCard } from "@/data/cards";

export interface CardOverride {
  card_id: string;
  category_rates: Record<string, number> | null;
  default_rate: number | null;
  cashback_cap: number | null;
  point_conversion: number | null;
  travel_conversion: number | null;
  excluded_categories: string[] | null;
  milestone: CreditCard["milestone"] | null;
  annual_fee: number | null;
  last_verified: string | null;
  warning_note: string | null;
}

function applyOverride(card: CreditCard, ov: CardOverride): CreditCard {
  return {
    ...card,
    categoryRates: ov.category_rates ?? card.categoryRates,
    defaultRate: ov.default_rate ?? card.defaultRate,
    cashbackCap: ov.cashback_cap ?? card.cashbackCap,
    pointConversion: ov.point_conversion ?? card.pointConversion,
    travelConversion: ov.travel_conversion ?? card.travelConversion,
    excludedCategories: ov.excluded_categories ?? card.excludedCategories,
    milestone: ov.milestone ?? card.milestone,
    annualFee: ov.annual_fee ?? card.annualFee,
    lastVerified: ov.last_verified ?? card.lastVerified,
    warningNote: ov.warning_note ?? card.warningNote,
  };
}

let cached: CreditCard[] | null = null;
let cachePromise: Promise<CreditCard[]> | null = null;
const listeners = new Set<(cards: CreditCard[]) => void>();

async function loadMerged(): Promise<CreditCard[]> {
  try {
    const { data, error } = await supabase.from("card_overrides").select("*");
    if (error || !data) return seedCards;
    const map = new Map(data.map((o) => [o.card_id, o as unknown as CardOverride]));
    return seedCards.map((c) => (map.has(c.id) ? applyOverride(c, map.get(c.id)!) : c));
  } catch {
    return seedCards;
  }
}

export function useMergedCards(): { cards: CreditCard[]; loading: boolean } {
  const [cards, setCards] = useState<CreditCard[]>(cached ?? seedCards);
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    let mounted = true;
    const listener = (next: CreditCard[]) => {
      if (mounted) setCards(next);
    };
    listeners.add(listener);

    if (!cached) {
      if (!cachePromise) cachePromise = loadMerged();
      cachePromise.then((merged) => {
        cached = merged;
        if (mounted) {
          setCards(merged);
          setLoading(false);
        }
      });
    }

    return () => {
      mounted = false;
      listeners.delete(listener);
    };
  }, []);

  return { cards, loading };
}

export async function invalidateCardCache() {
  cached = null;
  cachePromise = loadMerged();
  const merged = await cachePromise;
  cached = merged;
  listeners.forEach((l) => l(merged));
  return merged;
}
