import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { iciciTransferPartners } from '@/data/iciciTransfers';

function option(id: string) {
  const found = findTransferOption(getRedemptionForCard(id)?.options ?? []);
  if (!found) throw new Error(`Missing transfer option for ${id}`);
  return found;
}
function assertRatios(id: string, expected: Record<string, number>) {
  const partners = option(id).transferPartners ?? [];
  const verified = partners.filter(p => p.ratioVerified);
  expect(verified.map(p => p.program).sort()).toEqual(Object.keys(expected).sort());
  for (const p of verified) {
    expect(p.unitsPerPoint, p.program).toBeCloseTo(expected[p.program], 10);
    expect(p.sourceIds?.length, p.program).toBeGreaterThan(0);
    expect(p.checkedAt).toBe('2026-11-28');
    const field = CARD_PROVENANCE[id]?.fields.find(f => f.field === `transfer_ratio:${p.program}`);
    expect(field?.status).toBe('verified');
    expect(field?.sourceIds).toEqual(p.sourceIds);
    for (const sourceId of p.sourceIds ?? []) {
      expect(SOURCES[sourceId]?.checkedAt).toBe('2026-11-28');
      expect(SOURCES[sourceId]?.url).toMatch(/^https:\/\//);
    }
  }
}

describe('ICICI Air India only', () => {
  it.each(['icici-emeralde-private','icici-times-black'])('%s transfers at 1:1', id => {
    assertRatios(id, {'Air India Maharaja Club':1});
    expect(option(id).transferPartners).toHaveLength(1);
    expect(buildTransferQuotes(option(id), 10000)[0].units).toBe(10000);
  });
  it.each(['icici-emeralde','icici-sapphiro','icici-rubyx','icici-coral','icici-platinum','icici-makemytrip','icici-manchester-united','icici-diamant'])('%s transfers at 6:1 with a 2,000-point minimum', id => {
    assertRatios(id, {'Air India Maharaja Club':1/6});
    expect(option(id).minTransferPoints).toBe(2000);
    expect(buildTransferQuotes(option(id), 1999)[0].belowMinimum).toBe(true);
    expect(buildTransferQuotes(option(id), 6000)[0].units).toBe(1000);
    expect(option(id).valuePerPoint).toBeLessThan(0.25);
    expect(option(id).transferPartners?.[0].processingDays).toBe(5);
    expect(option(id).transferPartners?.[0].processingDayType).toBe('working');
  });
  it.each(['icici-amazon-pay','icici-amazon-business','icici-hpcl-super-saver','icici-hpcl-coral','icici-adani-signature','icici-adani-platinum'])('adds no transfers to %s', id => {
    expect(iciciTransferPartners(id)).toEqual([]);
    expect(findTransferOption(getRedemptionForCard(id)?.options ?? [])).toBeUndefined();
  });
});
