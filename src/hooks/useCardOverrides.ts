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

interface LoadResult {
  cards: CreditCard[];
  error: boolean;
}

let cached: CreditCard[] | null = null;
let cachedError = false;
let cachePromise: Promise<LoadResult> | null = null;
const listeners = new Set<(result: LoadResult) => void>();

async function loadMerged(): Promise<LoadResult> {
  try {
    const { data, error } = await supabase.from("card_overrides").select("*");
    if (error || !data) return { cards: seedCards, error: true };
    const map = new Map(data.map((o) => [o.card_id, o as unknown as CardOverride]));
    return {
      cards: seedCards.map((c) => (map.has(c.id) ? applyOverride(c, map.get(c.id)!) : c)),
      error: false,
    };
  } catch {
    return { cards: seedCards, error: true };
  }
}

export function useMergedCards(): { cards: CreditCard[]; loading: boolean; error: boolean } {
  const [cards, setCards] = useState<CreditCard[]>(cached ?? seedCards);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState(cachedError);

  useEffect(() => {
    let mounted = true;
    const listener = (next: LoadResult) => {
      if (!mounted) return;
      setCards(next.cards);
      setError(next.error);
    };
    listeners.add(listener);

    if (!cached) {
      if (!cachePromise) cachePromise = loadMerged();
      cachePromise.then((result) => {
        cached = result.cards;
        cachedError = result.error;
        if (mounted) {
          setCards(result.cards);
          setError(result.error);
          setLoading(false);
        }
      });
    }

    return () => {
      mounted = false;
      listeners.delete(listener);
    };
  }, []);

  return { cards, loading, error };
}

export async function invalidateCardCache() {
  cached = null;
  cachedError = false;
  cachePromise = loadMerged();
  const result = await cachePromise;
  cached = result.cards;
  cachedError = result.error;
  listeners.forEach((l) => l(result));
  return result.cards;
}
