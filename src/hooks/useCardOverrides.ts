import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { allCards as seedCards, type CreditCard } from "@/data/cards";
import { applyCardOverride, type CardOverride } from "@/lib/cardOverrides";
export type { CardOverride } from "@/lib/cardOverrides";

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
      cards: seedCards.map((c) => {
        const override = map.get(c.id);
        return override ? applyCardOverride(c, override) : c;
      }),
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
