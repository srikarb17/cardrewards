import { describe, it, expect } from 'vitest';
import { buildTransferQuotes, findTransferOption } from './transferMiles';
import { getRedemptionForCard, kotakSolitaireOptions } from '@/data/redemptions';
import type { RedemptionOption } from '@/data/redemptions';

function transferOptionFor(cardId: string): RedemptionOption {
  const mapping = getRedemptionForCard(cardId);
  expect(mapping, `no redemption mapping for ${cardId}`).toBeTruthy();
  const option = findTransferOption(mapping!.options);
  expect(option, `no transfer option for ${cardId}`).toBeTruthy();
  return option!;
}

describe('buildTransferQuotes', () => {
  it('converts Atlas at 1:2 for KrisFlyer and 2:1 for Accor within the shared Group A cap', () => {
    const quotes = buildTransferQuotes(transferOptionFor('axis-atlas'), 85000);
    const krisflyer = quotes.find(q => q.partner.program.includes('KrisFlyer'))!;
    const accor = quotes.find(q => q.partner.program.includes('Accor'));
    expect(krisflyer.units).toBe(60000);
    expect(accor?.units).toBe(15000);
  });

  it('applies the Atlas 30,000 Group A cap and 1,20,000 Group B cap', () => {
    const quotes = buildTransferQuotes(transferOptionFor('axis-atlas'), 200000);
    const krisflyer = quotes.find(q => q.partner.program.includes('KrisFlyer'))!;
    expect(krisflyer.pointsUsed).toBe(30000);
    expect(krisflyer.units).toBe(60000);
    expect(krisflyer.capped).toBe(true);
    expect(quotes.find(q => q.partner.program === 'IHG One Rewards')?.pointsUsed).toBe(120000);
    expect(transferOptionFor('axis-atlas').transferCapPoints).toBe(150000);
  });

  it('uses the documented rupee range rather than inferring one', () => {
    const option = transferOptionFor('axis-atlas');
    const krisflyer = buildTransferQuotes(option, 10000).find(q => q.partner.program.includes('KrisFlyer'))!;
    expect(option.estValueRange).toEqual([1.0, 1.3]);
    expect(krisflyer.valueLow).toBe(10000);
    expect(krisflyer.valueHigh).toBe(13000);
  });

  it('does not convert reported Amex ratios, including the revised Hilton ratio', () => {
    const quotes = buildTransferQuotes(transferOptionFor('amex-platinum-charge'), 100000);
    expect(quotes.every(q => q.units === null && q.valueLow === null)).toBe(true);
    expect(quotes.find(q => q.partner.program.includes('Hilton'))?.partner.ratioLabel).toContain('1,000 MR = 1,500 points');
  });

  it('flags balances below the Kotak Solitaire 2,000 Air Mile minimum', () => {
    const option = findTransferOption(kotakSolitaireOptions)!;
    const quotes = buildTransferQuotes(option, 1000);
    expect(quotes.every(q => q.belowMinimum)).toBe(true);
    expect(quotes.find(q => q.partner.program.includes('Air India'))!.units).toBe(1000);
  });

  it('never shows a conversion when the ratio is not verified data', () => {
    const quotes = buildTransferQuotes(transferOptionFor('hsbc-travelone'), 50000).filter(q => !q.partner.ratioVerified);
    expect(quotes.length).toBeGreaterThan(0);
    expect(quotes.every(q => q.units === null)).toBe(true);
    expect(quotes.every(q => q.valueLow === null)).toBe(true);
  });

  it('puts partners with a known conversion before unverified ones', () => {
    const option: RedemptionOption = {
      ...transferOptionFor('axis-atlas'),
      transferPartners: [
        { program: 'Unknown', type: 'airline', currency: 'miles', ratioLabel: 'unverified', ratioVerified: false },
        { program: 'Known', type: 'airline', currency: 'miles', unitsPerPoint: 1, ratioLabel: '1:1', ratioVerified: true },
      ],
    };
    expect(buildTransferQuotes(option, 1000).map(q => q.partner.program)).toEqual(['Known', 'Unknown']);
  });

  it('rejects a numeric ratio when its verification flag is false', () => {
    const option: RedemptionOption = {
      ...transferOptionFor('axis-atlas'),
      transferPartners: [{ program: 'Reported', type: 'airline', currency: 'miles', unitsPerPoint: 0.5, ratioLabel: 'Reported 2:1', ratioVerified: false }],
    };
    const quote = buildTransferQuotes(option, 10000)[0];
    expect(quote.units).toBeNull();
    expect(quote.valueLow).toBeNull();
    expect(quote.valueHigh).toBeNull();
  });

  it('returns zero conversions for an empty balance without crashing', () => {
    const quotes = buildTransferQuotes(transferOptionFor('axis-atlas'), 0);
    expect(quotes.every(q => q.units === 0 || q.units === null)).toBe(true);
  });
});

describe('transfer data integrity', () => {
  it('keeps the verified Kotak Solitaire ratios intact', () => {
    const option = findTransferOption(kotakSolitaireOptions)!;
    const byName = (n: string) => option.transferPartners!.find(p => p.program.includes(n))!;
    expect(byName('Air India').unitsPerPoint).toBe(1);
    expect(byName('Etihad').unitsPerPoint).toBe(0.5);
    expect(byName('Marriott').unitsPerPoint).toBeCloseTo(1 / 3, 5);
    expect(byName('Etihad').minTransferPoints).toBe(2000);
  });

  it('retains source metadata on every transfer option', () => {
    ['axis-atlas', 'amex-mrcc', 'hdfc-infinia', 'hsbc-travelone', 'icici-emeralde'].forEach(id => {
      const option = transferOptionFor(id);
      expect(option.sourceUrl).toBeTruthy();
      expect(option.sourceLabel).toBeTruthy();
    });
  });
});
