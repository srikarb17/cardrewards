import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { hsbcTransferPartners } from '@/data/hsbcTransfers';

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

const reported = ['Singapore Airlines KrisFlyer','British Airways Club','Qatar Airways Privilege Club','Etihad Guest','Flying Blue','EVA Air Infinity MileageLands','Japan Airlines JAL','Qantas Frequent Flyer','Thai Royal Orchid Plus','Vietnam Airlines Lotusmiles','AirAsia Rewards','Hainan Fortune Wings Club','Turkish Miles&Smiles','United MileagePlus','Marriott Bonvoy','IHG One Rewards','Wyndham Rewards','Shangri-La Circle'];
describe('HSBC transfers', () => {
  it.each(['hsbc-premier','hsbc-travelone','hsbc-visa-platinum'])('%s verifies only Air India and Accor', id => {
    const units = id === 'hsbc-visa-platinum' ? 0.5 : 1;
    assertRatios(id, {'Air India Maharaja Club':units,'ALL Accor':units});
    assertReported(id, reported);
    expect(option(id).transferPartners).toHaveLength(20);
    expect(option(id).transferCapPoints).toBeUndefined();
    expect(option(id).transferPartners?.every(p => p.irreversible)).toBe(true);
    expect(option(id).transferPartners?.find(p => p.program.includes('JAL'))?.processingDays).toBe(10);
    expect(option(id).transferPartners?.find(p => p.program.includes('Hainan'))?.processingDays).toBe(5);
    expect(option(id).transferPartners?.find(p => p.program.includes('Air India'))?.processingDays).toBe(5);
    expect(option(id).transferPartners?.find(p => p.program.includes('Accor'))?.processingDays).toBe(1);
  });
  it('retains the different reported AirAsia and United Platinum ratios without numbers', () => {
    const partners = hsbcTransferPartners('hsbc-visa-platinum');
    expect(partners.find(p => p.program.includes('AirAsia'))?.ratioLabel).toContain('1 point = 2 points');
    expect(partners.find(p => p.program.includes('United'))?.ratioLabel).toContain('3:1');
  });
  it.each(['hsbc-smart-value','hsbc-live-plus','hsbc-cashback'])('does not add transfer to %s', id => {
    expect(hsbcTransferPartners(id)).toEqual([]);
    expect(findTransferOption(getRedemptionForCard(id)?.options ?? [])).toBeUndefined();
  });
});
