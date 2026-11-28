import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { yesTransferPartners, YES_TRANSFER_CARDS } from '@/data/yesTransfers';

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
function assertReported(id: string, names: string[]) {
  const quotes = buildTransferQuotes(option(id), 123456);
  const reported = quotes.filter(q => !q.partner.ratioVerified);
  expect(reported.map(q => q.partner.program).sort()).toEqual([...names].sort());
  for (const q of reported) {
    expect(q.partner.unitsPerPoint).toBeUndefined();
    expect(q.partner.sourceIds).toBeUndefined();
    expect(q.partner.checkedAt).toBeUndefined();
    expect(q.units).toBeNull();
    expect(q.valueLow).toBeNull();
    expect(q.valueHigh).toBeNull();
    expect(CARD_PROVENANCE[id]?.fields.some(f => f.field === `transfer_ratio:${q.partner.program}`)).not.toBe(true);
  }
}

describe('YES Air India transfers', () => {
  it.each(YES_TRANSFER_CARDS)('%s verifies 10:1 and flags poor value', id => {
    assertRatios(id, {'Air India Maharaja Club':0.1});
    assertReported(id,[]);
    expect(buildTransferQuotes(option(id), 2000)[0].units).toBe(200);
    expect(option(id).valuePerPoint).toBeLessThan(0.25);
    expect(option(id).transferPartners?.[0].firstTransferMinPoints).toBe(2000);
    expect(option(id).minTransferPoints).toBeUndefined();
    expect(option(id).transferPartners?.[0].processingDays).toBe(7);
    expect(option(id).transferPartners?.[0].processingDayType).toBe('working');
    expect(option(id).transferPartners?.[0].irreversible).toBe(true);
  });
  it('does not add transfers to PaisaSave', () => {
    expect(yesTransferPartners('yes-paisasave')).toEqual([]);
    expect(findTransferOption(getRedemptionForCard('yes-paisasave')?.options ?? [])).toBeUndefined();
  });
});
