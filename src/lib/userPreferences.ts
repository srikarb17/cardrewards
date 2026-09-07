// Per-card user preferences (v1: 3 cards, 3 boolean toggles).
// localStorage is the authoritative source for the current device/session.
// We mirror writes to the `user_card_preferences` table for admin visibility
// and so preferences can survive across browser-session-id rotations on the
// same device (best-effort hydrate by session_id).

import { sessionScopedSupabase } from './sessionClient';

export type PreferenceKey =
  | 'amazon_prime_member'
  | 'tata_neu_upi_id'
  | 'kiwi_neon_member'
  // HDFC Pixel Play — user picks any 2 of 5 packs (5% each) and 1 of 3 e-comm
  // (3%). Modeled as booleans so a user can reflect their exact card setup.
  | 'pixel_play_pack_dining_entertainment'
  | 'pixel_play_pack_fashion'
  | 'pixel_play_pack_electronics'
  | 'pixel_play_pack_travel'
  | 'pixel_play_pack_grocery'
  | 'pixel_play_ecom_amazon'
  | 'pixel_play_ecom_flipkart';

export interface CardPreferenceDef {
  cardId: string;
  key: PreferenceKey;
  label: string;
  helper: string;
}

// Single source of truth for which cards have v1 preferences.
export const CARD_PREFERENCES: CardPreferenceDef[] = [
  {
    cardId: 'icici-amazon-pay',
    key: 'amazon_prime_member',
    label: "I'm an Amazon Prime member",
    helper: 'Lifts your rate on Amazon.in from 3% to 5%.',
  },
  {
    cardId: 'hdfc-tata-neu-infinity',
    key: 'tata_neu_upi_id',
    label: 'I use the Tata Neu UPI ID',
    helper: 'Lifts your UPI rate from 0% to 1.5% NeuCoins (capped 500/mo).',
  },
  {
    cardId: 'kiwi-rupay',
    key: 'kiwi_neon_member',
    label: 'I have Kiwi Neon membership (₹999/yr)',
    helper: 'Lifts your UPI scan rate from 1.5% to 5% (subject to cap).',
  },
  // ── Pixel Play packs (pick any 2 of 5 — user-configurable every 3 months) ──
  {
    cardId: 'hdfc-pixel-play',
    key: 'pixel_play_pack_dining_entertainment',
    label: 'Pack: Dining & Entertainment (5%)',
    helper: '5% on dining and entertainment merchants like BookMyShow and Zomato. 500 CashPoints/month cap.',
  },
  {
    cardId: 'hdfc-pixel-play',
    key: 'pixel_play_pack_fashion',
    label: 'Pack: Fashion (5%)',
    helper: '5% on fashion merchants like Myntra and Nykaa. 500 CashPoints/month cap.',
  },
  {
    cardId: 'hdfc-pixel-play',
    key: 'pixel_play_pack_electronics',
    label: 'Pack: Electronics (5%)',
    helper: '5% on electronics merchants like Reliance Digital and Croma. 500 CashPoints/month cap.',
  },
  {
    cardId: 'hdfc-pixel-play',
    key: 'pixel_play_pack_travel',
    label: 'Pack: Travel (5%)',
    helper: '5% on travel spends. 500 CashPoints/month cap.',
  },
  {
    cardId: 'hdfc-pixel-play',
    key: 'pixel_play_pack_grocery',
    label: 'Pack: Grocery (5%)',
    helper: '5% on grocery merchants. 500 CashPoints/month cap.',
  },
  {
    cardId: 'hdfc-pixel-play',
    key: 'pixel_play_ecom_amazon',
    label: 'E-comm choice: Amazon (3%)',
    helper: '3% on Amazon.in spends. 500 CashPoints/month cap.',
  },
  {
    cardId: 'hdfc-pixel-play',
    key: 'pixel_play_ecom_flipkart',
    label: 'E-comm choice: Flipkart (3%)',
    helper: '3% on Flipkart spends. 500 CashPoints/month cap.',
  },
];

export function getPreferencesForCard(cardId: string): CardPreferenceDef[] {
  return CARD_PREFERENCES.filter((p) => p.cardId === cardId);
}

export type PreferencesMap = Record<string, Record<string, unknown>>;

const LS_KEY = 'ss_card_preferences_v1';
const SID_KEY = 'ss_pref_session_id'; // persistent across tabs (localStorage)

export function getPrefSessionId(): string {
  try {
    let id = localStorage.getItem(SID_KEY);
    if (!id) {
      id = (crypto.randomUUID?.() ?? `p_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`).slice(0, 64);
      localStorage.setItem(SID_KEY, id);
    }
    return id;
  } catch {
    return 'anon';
  }
}

export function loadPreferences(): PreferencesMap {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as PreferencesMap) : {};
  } catch {
    return {};
  }
}

function savePreferences(map: PreferencesMap) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(map));
  } catch {
    /* swallow quota errors */
  }
}

export function getPreference(map: PreferencesMap, cardId: string, key: PreferenceKey): unknown {
  return map[cardId]?.[key];
}

export function setPreference(
  map: PreferencesMap,
  cardId: string,
  key: PreferenceKey,
  value: unknown,
): PreferencesMap {
  const next: PreferencesMap = { ...map, [cardId]: { ...(map[cardId] ?? {}), [key]: value } };
  savePreferences(next);
  void persistRemote(cardId, key, value);
  return next;
}

async function persistRemote(cardId: string, key: PreferenceKey, value: unknown) {
  try {
    const session_id = getPrefSessionId();
    // Cast to any: this table is not yet in the generated types.
    await (sessionScopedSupabase(session_id) as any)
      .from('user_card_preferences')
      .upsert(
        {
          session_id,
          card_id: cardId,
          preference_key: key,
          preference_value: value as any,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'session_id,card_id,preference_key' },
      );
  } catch {
    /* fire-and-forget */
  }
}

// Hydrate localStorage from DB on app start — only fills gaps, never overwrites
// a value the user has set on this device.
export async function hydratePreferencesFromRemote(): Promise<PreferencesMap> {
  const local = loadPreferences();
  try {
    const session_id = getPrefSessionId();
    const { data } = await (sessionScopedSupabase(session_id) as any)
      .from('user_card_preferences')
      .select('card_id, preference_key, preference_value')
      .eq('session_id', session_id);
    if (Array.isArray(data)) {
      let changed = false;
      const next: PreferencesMap = { ...local };
      for (const row of data) {
        const cid = row.card_id as string;
        const k = row.preference_key as string;
        if (next[cid]?.[k] === undefined) {
          next[cid] = { ...(next[cid] ?? {}), [k]: row.preference_value };
          changed = true;
        }
      }
      if (changed) savePreferences(next);
      return next;
    }
  } catch {
    /* ignore */
  }
  return local;
}
