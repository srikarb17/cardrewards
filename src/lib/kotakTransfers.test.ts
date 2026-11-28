import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { kotakTransferPartners } from '@/data/kotakTransfers';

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

describe('Kotak Accor only', () => {
  it.each([['kotak-white-reserve',0.5],['kotak-zen',1/12]] as const)('%s has only its verified Accor ratio', (id,units) => {
    assertRatios(id, {'ALL Accor':units});
    assertReported(id,[]);
    expect(option(id).transferPartners).toHaveLength(1);
    expect(buildTransferQuotes(option(id), 12000)[0].units).toBe(12000*units);
  });
  it('flags Zen 12:1 as poor value', () => {
    expect(option('kotak-zen').transferPartners?.[0].unitsPerPoint).toBe(1 / 12);
    expect(option('kotak-zen').valuePerPoint).toBeLessThan(0.1);
  });
  it.each(['kotak-league-platinum','kotak-veer','kotak-811','kotak-insignia'])('no Air Miles or other transfers for %s', id => {
    expect(kotakTransferPartners(id)).toEqual([]);
    expect(findTransferOption(getRedemptionForCard(id)?.options ?? [])).toBeUndefined();
  });
});
