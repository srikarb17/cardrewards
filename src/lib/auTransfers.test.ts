import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { auTransferPartners } from '@/data/auTransfers';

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

describe('AU Air India transfers', () => {
  it('verifies Zenith+ at 1.5:1', () => {
    assertRatios('au-zenith', {'Air India Maharaja Club':1/1.5});
    expect(buildTransferQuotes(option('au-zenith'), 15000)[0].units).toBe(10000);
  });
  it.each(['au-altura-plus','au-vetta','au-lit'])('%s verifies 6:1', id => {
    assertRatios(id, {'Air India Maharaja Club':1/6});
    assertReported(id,[]);
    expect(buildTransferQuotes(option(id), 6000)[0].units).toBe(1000);
    expect(option(id).transferPartners?.[0].processingDays).toBe(7);
    expect(option(id).transferPartners?.[0].processingDayType).toBe('working');
    expect(option(id).transferPartners?.[0].irreversible).toBe(true);
  });
  it('keeps Xcite Ace reported because the official variant is ambiguous', () => {
    assertReported('au-xcite-ace',['Air India Maharaja Club']);
    expect(auTransferPartners('au-xcite-ace')[0].ratioLabel).toContain('6:1');
    expect(CARD_PROVENANCE['au-xcite-ace']?.fields.some(f => f.field === 'transfer_ratio')).not.toBe(true);
  });
  it.each(['au-altura','au-ixigo'])('adds no transfer to %s', id => {
    expect(auTransferPartners(id)).toEqual([]);
    expect(findTransferOption(getRedemptionForCard(id)?.options ?? [])).toBeUndefined();
  });
});
