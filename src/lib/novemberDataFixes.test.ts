import { describe, expect, it } from 'vitest';
import { allCards } from '@/data/cards';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { getRedemptionForCard } from '@/data/redemptions';
import { AXIS_PARTNER_GROUPS } from '@/data/axisTransfers';
import { applyCardOverride, type CardOverride } from './cardOverrides';
import { calculateReward } from './rewardEngine';
import { findTransferOption, buildTransferQuotes } from './transferMiles';

function card(id: string) {
  const found = allCards.find(c => c.id === id);
  if (!found) throw new Error(`Missing card ${id}`);
  return found;
}
function transfer(id: string) {
  const found = findTransferOption(getRedemptionForCard(id)?.options ?? []);
  if (!found) throw new Error(`Missing transfer ${id}`);
  return found;
}
const stale: CardOverride = {
  card_id: 'hdfc-infinia', annual_fee: 12500, cashback_cap: 3000, last_verified: '2026-07-11',
  category_rates: null, default_rate: null, point_conversion: null, travel_conversion: null,
  excluded_categories: null, milestone: null, warning_note: null,
};

describe('Infinia stale override regression', () => {
  it('retains its ₹10,000 fee over the older ₹12,500 override', () => {
    expect(applyCardOverride(card('hdfc-infinia'), stale).annualFee).toBe(10000);
  });
  it('retains its 21 September date over the older 11 July override', () => {
    expect(applyCardOverride(card('hdfc-infinia'), stale).lastVerified).toBe('2026-09-21');
  });
  it('does not introduce the unrelated ₹3,000 cashback cap', () => {
    expect(applyCardOverride(card('hdfc-infinia'), stale).cashbackCap).toBeUndefined();
  });
  it('keeps all prefix-related IDs separate', () => {
    const pairs = allCards.flatMap(a => allCards.filter(b => b.id !== a.id && b.id.startsWith(`${a.id}-`)).map(b => [a, b]));
    expect(pairs.length).toBeGreaterThan(0);
    for (const [a, b] of pairs) {
      expect(applyCardOverride(a, { ...stale, card_id: b.id, last_verified: '2026-11-27' })).toBe(a);
    }
    expect(card('hdfc-infinia-metal').annualFee).toBe(12500);
  });
  it('still applies a newer exact-ID override', () => {
    expect(applyCardOverride(card('hdfc-infinia'), { ...stale, last_verified: '2026-11-27' }).annualFee).toBe(12500);
  });
});

describe('Amex current milestone rules', () => {
  it('removes the ₹1.9 lakh bonus milestone', () => {
    expect(card('amex-platinum-travel').milestones?.find(m => m.spendRequired === 190000)).toBeUndefined();
  });
  it('keeps 10,000 bonus MR at ₹4 lakh', () => {
    expect(card('amex-platinum-travel').milestones?.find(m => m.spendRequired === 400000)?.benefit).toBe(10000);
  });
  it('has zero bonus MR at ₹7 lakh and keeps vouchers outside transaction value', () => {
    const c = card('amex-platinum-travel');
    expect(c.milestones?.find(m => m.spendRequired === 700000)?.benefit).toBe(0);
    const result = calculateReward(c, 10000, 'dining');
    expect(result.breakdown.milestoneBonus).toBe(10000);
    expect(result.rewardValue).toBe(100);
  });
  it('verifies only milestones without changing the card-level check date', () => {
    expect(CARD_PROVENANCE['amex-platinum-travel'].fields.map(f => f.field)).toEqual(['milestone']);
    expect(SOURCES['amex-platinum-travel-faq'].effectiveFrom).toBe('2026-09-10');
    expect(card('amex-platinum-travel').lastVerified).toBe('2026-07-16');
  });
});

describe('Axis officially checked transfer schedules', () => {
  const reduced = ['ALL Accor', 'British Airways Club', 'Cathay', 'Finnair Plus', 'IndiGo BluChip', 'Qatar Privilege Club', 'Lotusmiles'];
  for (const id of ['axis-atlas', 'axis-magnus', 'axis-reserve', 'axis-horizon']) {
    it(`${id} lists all 27 current partners and omits ITC and Marriott`, () => {
      const partners = transfer(id).transferPartners ?? [];
      expect(partners.map(p => p.program).sort()).toEqual([...AXIS_PARTNER_GROUPS.A, ...AXIS_PARTNER_GROUPS.B].sort());
      expect(partners).toHaveLength(27);
      expect(partners.every(p => p.ratioVerified)).toBe(true);
    });
    it(`${id} uses its own standard and exception ratios, not an assumed introductory offer`, () => {
      for (const p of transfer(id).transferPartners ?? []) {
        const isReduced = reduced.includes(p.program);
        const expected = id === 'axis-atlas' ? (['Miles & More', 'Orchid Rewards', 'Radisson Rewards'].includes(p.program) ? 1 : isReduced ? 0.5 : 2)
          : id === 'axis-horizon' ? (isReduced ? 0.5 : 1) : (isReduced ? 0.2 : 0.4);
        expect(p.unitsPerPoint, p.program).toBe(expected);
      }
    });
    it(`${id} enforces the shared group cap and records the total annual cap`, () => {
      const option = transfer(id);
      const atlas = id === 'axis-atlas';
      expect(option.transferCapPoints).toBe(atlas ? 150000 : 500000);
      for (const quote of buildTransferQuotes(option, 600000)) {
        expect(quote.pointsUsed).toBe(atlas ? (quote.partner.group === 'A' ? 30000 : 120000) : (quote.partner.group === 'A' ? 100000 : 400000));
        expect(quote.capped).toBe(true);
      }
    });
  }
  it('links only transfer_ratio for the three requested cards to the current terms', () => {
    for (const id of ['axis-atlas', 'axis-magnus', 'axis-horizon']) {
      expect(CARD_PROVENANCE[id].fields.map(f => f.field)).toEqual(['transfer_ratio']);
      expect(CARD_PROVENANCE[id].fields[0].sourceIds).toEqual(['axis-travel-edge-transfer-terms']);
      expect(CARD_PROVENANCE[id].fields[0].checkedAt).toBe('2026-11-27');
    }
    expect(card('axis-atlas').lastVerified).toBe('2026-07-13');
    expect(card('axis-horizon').lastVerified).toBe('2026-05-26');
  });
  it('does not apply Magnus ratios to other premium EDGE RP cards', () => {
    expect(transfer('axis-select').transferPartners?.[0].ratioVerified).toBe(false);
  });
});