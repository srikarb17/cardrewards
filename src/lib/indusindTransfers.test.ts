import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { indusindTransferPartners } from '@/data/indusindTransfers';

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

describe('IndusInd transfers', () => {
  it('verifies both Heritage ratios at 2:1', () => assertRatios('indusind-pioneer-heritage', {'Air India Maharaja Club':0.5,'Singapore Airlines KrisFlyer':0.5}));
  it.each([['indusind-pinnacle',0.5],['indusind-legend',0.25]] as const)('%s verifies only Air India', (id,units) => {
    assertRatios(id, {'Air India Maharaja Club':units});
    assertReported(id,['Singapore Airlines KrisFlyer']);
  });
  it('keeps Tiger conflicting Air India and 4:1 KrisFlyer reported', () => {
    assertReported('indusind-tiger',['Air India Maharaja Club','Singapore Airlines KrisFlyer']);
    expect(indusindTransferPartners('indusind-tiger')[0].ratioLabel).toContain('1:1 or 2:1');
    expect(CARD_PROVENANCE['indusind-tiger']?.fields.some(f => f.field === 'transfer_ratio')).not.toBe(true);
  });
  it.each(['indusind-nexxt','indusind-platinum-aura'])('%s has only reported KrisFlyer at 4:1', id => {
    assertReported(id,['Singapore Airlines KrisFlyer']);
    expect(indusindTransferPartners(id)[0].ratioLabel).toContain('4:1');
  });
  it('enforces minimum 500, multiples 100 and separate monthly programme caps', () => {
    const quotes=buildTransferQuotes(option('indusind-pioneer-heritage'), 30049);
    expect(quotes.find(q => q.partner.program.includes('Air India'))).toMatchObject({pointsUsed:25000,units:12500,capped:true});
    expect(quotes.find(q => q.partner.program.includes('KrisFlyer'))).toMatchObject({pointsUsed:10000,units:5000,capped:true});
    expect(buildTransferQuotes(option('indusind-pioneer-heritage'), 549).every(q => q.pointsUsed === 500 && q.units === 250)).toBe(true);
    expect(buildTransferQuotes(option('indusind-pioneer-heritage'), 499).every(q => q.belowMinimum)).toBe(true);
    expect(indusindTransferPartners('indusind-pioneer-heritage').every(p => p.capPeriod === 'monthly')).toBe(true);
  });
  it('has no InterMiles or Club Vistara and leaves Duo without transfers', () => {
    expect(indusindTransferPartners('indusind-pioneer-heritage').some(p => /InterMiles|Vistara/.test(p.program))).toBe(false);
    expect(indusindTransferPartners('indusind-duo')).toEqual([]);
    expect(findTransferOption(getRedemptionForCard('indusind-duo')?.options ?? [])).toBeUndefined();
  });
});
