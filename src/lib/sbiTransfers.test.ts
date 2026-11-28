import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { sbiTransferPartners } from '@/data/sbiTransfers';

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

describe('SBI transfers', () => {
  it('verifies all 24 Miles Elite Travel Credit ratios', () => {
    assertRatios('sbi-miles-elite', {
      'Air Arabia Air Rewards':0.5,'AirAsia Rewards':1,'Air Canada Aeroplan':1,'Air India Maharaja Club':1,'British Airways Club':1,'Cathay Asia Miles':1,
      'Emirates Skywards':0.5,'Ethiopian ShebaMiles':0.5,'Japan Airlines JAL':0.5,'Saudia AlFursan':0.5,'SpiceJet SpiceClub':1,'Thai Royal Orchid Plus':1,
      'Turkish Miles&Smiles':0.5,'United MileagePlus':0.5,'Qantas Frequent Flyer':1,'Vietnam Airlines Lotusmiles':1,
      'ALL Accor':0.5,'IHG One Rewards':1,'Club ITC':0.5,'Jumeirah One':0.5,'Orchid Rewards':1,'Wyndham Rewards':1,'Shangri-La Circle':1/6,'Radisson Rewards':1,
    });
    expect(option('sbi-miles-elite').transferPartners).toHaveLength(24);
    expect(option('sbi-miles-elite').pointCurrency).toBe('Travel Credits');
    expect(option('sbi-miles-elite').transferPartners?.every(p => p.processingDays === 21 && p.processingDayType === 'calendar')).toBe(true);
    expect(getRedemptionForCard('sbi-miles-elite')?.options.filter(o => o.icon === 'plane').map(o => o.valuePerPoint)).toEqual([0.5,0.5]);
  });
  it('verifies only Aurum Air India at 5:1 with a 500-point minimum', () => {
    assertRatios('sbi-aurum', {'Air India Maharaja Club':0.2});
    assertReported('sbi-aurum', ['Qatar Airways Privilege Club','Club ITC','AirAsia Rewards']);
    expect(buildTransferQuotes(option('sbi-aurum'), 499).find(q => q.partner.ratioVerified)?.belowMinimum).toBe(true);
    expect(buildTransferQuotes(option('sbi-aurum'), 500).find(q => q.partner.ratioVerified)?.units).toBe(100);
    expect(option('sbi-aurum').transferPartners?.[0].processingDays).toBe(3);
    expect(getRedemptionForCard('sbi-aurum')?.options.find(o => o.method === 'Aurum Catalogue')?.valuePerPoint).toBe(0.25);
    expect(option('sbi-aurum').valuePerPoint).toBeLessThan(0.25);
  });
  it.each(['sbi-elite','sbi-prime','sbi-cashback','sbi-miles','sbi-miles-prime'])('adds no transfer to %s', id => {
    expect(sbiTransferPartners(id)).toEqual([]);
    expect(findTransferOption(getRedemptionForCard(id)?.options ?? [])).toBeUndefined();
  });
});
