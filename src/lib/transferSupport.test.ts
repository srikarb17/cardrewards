import { describe, expect, it } from 'vitest';
import { reportedPartner, transferBase, transferOption } from '@/data/transferSupport';
import { getRedemptionForCard } from '@/data/redemptions';
import { buildTransferQuotes, findTransferOption } from './transferMiles';

describe('transfer provenance boundary', () => {
  it('strips numeric ratios and official provenance from reported rows even when supplied', () => {
    const partner = reportedPartner('Reported partner', 'airline', 'miles', '2:1', {
      unitsPerPoint: 0.5, ratioVerified: true, sourceIds: ['issuer-source'], checkedAt: '2026-11-28',
    });
    expect(partner.ratioVerified).toBe(false);
    expect(partner.unitsPerPoint).toBeUndefined();
    expect(partner.sourceIds).toBeUndefined();
    expect(partner.checkedAt).toBeUndefined();
    const option = transferOption(transferBase([]), [partner]);
    if (!option) throw new Error('Missing reported option');
    const quote = buildTransferQuotes(option, 10000)[0];
    expect(quote.units).toBeNull();
    expect(quote.valueLow).toBeNull();
    expect(quote.valueHigh).toBeNull();
  });

  it.each([
    'idfc-wealth', 'idfc-select', 'idfc-classic', 'idfc-ashva', 'idfc-mayura', 'idfc-wow',
    'bob-eterna', 'bob-easy', 'bob-premier', 'federal-celesta', 'federal-imperio',
    'scapia-federal', 'scapia-federal-rupay', 'canara-insignia', 'union-regalia',
    'pnb-rupay-select', 'indian-bank-signature', 'equitas-selfe',
  ])('leaves %s without a transfer programme', id => {
    expect(findTransferOption(getRedemptionForCard(id)?.options ?? [])).toBeUndefined();
  });
});