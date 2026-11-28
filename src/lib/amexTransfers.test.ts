import { describe, it, expect } from 'vitest';
import { getRedemptionForCard } from '@/data/redemptions';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { amexTransferPartners, AMEX_TRANSFER_CARDS } from '@/data/amexTransfers';

function option(id: string) {
  const found = findTransferOption(getRedemptionForCard(id)?.options ?? []);
  if (!found) throw new Error(`Missing transfer option for ${id}`);
  return found;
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

const names=['Marriott Bonvoy','Singapore Airlines KrisFlyer','British Airways Club','Qatar Airways Privilege Club','Cathay Asia Miles','Air India Maharaja Club','Virgin Atlantic Flying Club','Hilton Honors'];
describe('Amex reported-only transfer table', () => {
  it.each(AMEX_TRANSFER_CARDS)('%s has no numeric conversions or ratio provenance', id => {
    assertReported(id,names);
    expect(option(id).transferRatioNumeric).toBeUndefined();
    expect(amexTransferPartners(id)).toHaveLength(8);
    expect(CARD_PROVENANCE[id]?.fields.some(f => f.field === 'transfer_ratio')).not.toBe(true);
    expect(amexTransferPartners(id).some(p => p.program === 'Flying Blue')).toBe(false);
    expect(getRedemptionForCard(id)?.options.some(o => o.icon === 'gift')).toBe(true);
  });
  it('retains the revised reported Virgin Atlantic and Hilton block ratios', () => {
    const p=amexTransferPartners('amex-mrcc');
    expect(p.find(p => p.program.includes('Virgin'))?.ratioLabel).toContain('800 MR = 640 points');
    expect(p.find(p => p.program.includes('Hilton'))?.ratioLabel).toContain('1,000 MR = 1,500 points');
  });
  it('does not enable unknown Amex variants', () => expect(amexTransferPartners('amex-unknown')).toEqual([]));
});
