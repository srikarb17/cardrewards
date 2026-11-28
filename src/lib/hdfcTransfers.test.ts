import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { hdfcTransferPartners } from '@/data/hdfcTransfers';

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

const premium = ['hdfc-infinia','hdfc-infinia-metal','hdfc-diners-black','hdfc-diners-black-metal'];
const reported = ['Air Canada Aeroplan','AirAsia Rewards','British Airways Club','Etihad Guest','Finnair Plus','Flying Blue','Avianca LifeMiles','Vietnam Airlines Lotusmiles','United MileagePlus','Qatar Airways Privilege Club','Thai Royal Orchid Plus','SpiceJet SpiceClub','IHG One Rewards','Club ITC','Marriott Bonvoy','Radisson Rewards','Wyndham Rewards'];
describe('HDFC card-specific transfers', () => {
  it.each(premium)('%s verifies exactly five official ratios', id => {
    assertRatios(id, { 'Singapore Airlines KrisFlyer':1, 'Air India Maharaja Club':0.5, 'Cathay Asia Miles':0.5, 'ALL Accor':0.5, 'Turkish Miles&Smiles':0.5 });
    expect(option(id).transferPartners).toHaveLength(22);
    assertReported(id, reported);
    expect(option(id).redemptionFee).toBe('Handling fee waived');
  });
  it('verifies exactly four Regalia Gold ratios, leaving KrisFlyer and Marriott reported', () => {
    assertRatios('hdfc-regalia-gold', { 'Air India Maharaja Club':1/3, 'Cathay Asia Miles':1/3, 'ALL Accor':0.5, 'Turkish Miles&Smiles':0.5 });
    assertReported('hdfc-regalia-gold', ['Singapore Airlines KrisFlyer',...reported]);
    expect(option('hdfc-regalia-gold').redemptionFee).toBe('₹99 + tax per redemption');
  });
  it('gives Regalia only verified 2:1 KrisFlyer', () => {
    assertRatios('hdfc-regalia', { 'Singapore Airlines KrisFlyer':0.5 });
    expect(option('hdfc-regalia').transferPartners).toHaveLength(1);
    expect(option('hdfc-regalia').redemptionFee).toBe('₹99 + tax per redemption');
  });
  it.each(['hdfc-diners-privilege','hdfc-diners-bizblack'])('%s gets only reported KrisFlyer', id => {
    assertReported(id, ['Singapore Airlines KrisFlyer']);
    expect(option(id).transferPartners).toHaveLength(1);
    expect(CARD_PROVENANCE[id]?.fields.some(f => f.field === 'transfer_ratio')).not.toBe(true);
    expect(getRedemptionForCard(id)?.options.some(o => o.icon === 'plane')).toBe(true);
  });
  it('rounds to 100 points and enforces the 100-point minimum', () => {
    expect(buildTransferQuotes(option('hdfc-regalia'), 199)[0]).toMatchObject({pointsUsed:100,units:50,roundedDown:true});
    expect(buildTransferQuotes(option('hdfc-regalia'), 99)[0].belowMinimum).toBe(true);
  });
  it.each(['hdfc-infinia','hdfc-infinia-metal'])('%s limits transfers to the shared 150,000 RP monthly allowance', id => {
    expect(option(id).transferCapPoints).toBe(150000);
    expect(option(id).transferCapPeriod).toBe('monthly');
    const q = buildTransferQuotes(option(id), 200000).find(q => q.partner.program.includes('KrisFlyer'));
    expect(q).toMatchObject({pointsUsed:150000,units:150000,capped:true});
    expect(CARD_PROVENANCE[id].fields.find(f => f.field === 'transfer_ratio')?.sourceIds).toContain('hdfc-infinia-transfer-terms');
  });
  it('caps Regalia Gold transfers at 50,000 RP per month', () => {
    expect(buildTransferQuotes(option('hdfc-regalia-gold'), 80000).find(q => q.partner.program === 'ALL Accor')).toMatchObject({pointsUsed:50000,units:25000,capped:true});
    expect(option('hdfc-regalia-gold').transferCapPeriod).toBe('monthly');
  });
  it.each(['hdfc-bizpower','hdfc-millennia','hdfc-phonepe-uno','hdfc-phonepe-ultimo','hdfc-irctc'])('does not add transfers to %s', id => {
    expect(hdfcTransferPartners(id)).toEqual([]);
    expect(findTransferOption(getRedemptionForCard(id)?.options ?? [])).toBeUndefined();
  });
});
