import { describe, expect, it } from 'vitest';
import { allCards } from '@/data/cards';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { findTransferOption, buildTransferQuotes } from './transferMiles';
import { calculateReward } from './rewardEngine';
import { getRedemptionForCard } from '@/data/redemptions';
import { RBL_TRANSFER_PARTNERS, RBL_TRANSFER_RATIOS, type RblTransferCard } from '@/data/rblTransfers';

function card(id: string) {
  const found = allCards.find(c => c.id === id);
  if (!found) throw new Error(`Missing card ${id}`);
  return found;
}

function transfer(id: string) {
  const found = findTransferOption(getRedemptionForCard(id)?.options ?? []);
  if (!found) throw new Error(`Missing transfer ${id}`);
  return found;
}

const eligible: RblTransferCard[] = ['rbl-lumiere', 'rbl-nova', 'rbl-insignia', 'rbl-world-safari-plus', 'rbl-iglobe'];

describe('RBL Miles Transfer Programme', () => {
  it.each(eligible)('%s has the official ratio on all 12 partners', id => {
    const ratio = RBL_TRANSFER_RATIOS[id];
    const option = transfer(id);
    expect(option.transferRatioNumeric).toBe(1 / ratio);
    expect(option.transferMultiple).toBe(ratio);
    expect(option.maxTransferPointsPerRequest).toBe(50000);
    expect(option.maxTransferRequestsPerMonth).toBe(2);
    expect(option.transferPartners).toHaveLength(12);
    expect(option.transferPartners?.map(p => p.program)).toEqual(RBL_TRANSFER_PARTNERS.map(p => p.program));
    for (const partner of option.transferPartners ?? []) {
      expect(partner.unitsPerPoint).toBe(1 / ratio);
      expect(partner.ratioVerified).toBe(true);
      expect(partner.transferMultiple).toBe(ratio);
    }
  });

  it('gives only World Safari Plus the ₹99 + taxes transfer fee', () => {
    for (const id of eligible) {
      const expected = id === 'rbl-world-safari-plus' ? '₹99 + taxes per transfer request' : undefined;
      expect(transfer(id).redemptionFee).toBe(expected);
    }
  });

  it('rounds Insignia points down to a multiple of 3 without inventing a minimum', () => {
    const option = transfer('rbl-insignia');
    const quote = buildTransferQuotes(option, 10003)[0];
    expect(option.minTransferPoints).toBeUndefined();
    expect(quote.pointsUsed).toBe(10002);
    expect(quote.units).toBe(3334);
    expect(quote.roundedDown).toBe(true);
    expect(quote.belowMinimum).toBe(false);
  });

  it('rounds Nova points down to a multiple of 2', () => {
    const quote = buildTransferQuotes(transfer('rbl-nova'), 1001)[0];
    expect(quote.pointsUsed).toBe(1000);
    expect(quote.units).toBe(500);
    expect(quote.roundedDown).toBe(true);
  });

  it('applies the 50,000-point per-request cap before the iGlobe multiple', () => {
    const quote = buildTransferQuotes(transfer('rbl-iglobe'), 60004)[0];
    expect(quote.pointsUsed).toBe(50000);
    expect(quote.units).toBe(12500);
    expect(quote.requestLimited).toBe(true);
    expect(quote.roundedDown).toBe(false);
  });

  it('applies both the request cap and the 3-point multiple', () => {
    const quote = buildTransferQuotes(transfer('rbl-insignia'), 60000)[0];
    expect(quote.pointsUsed).toBe(49998);
    expect(quote.units).toBe(16666);
    expect(quote.requestLimited).toBe(true);
    expect(quote.roundedDown).toBe(true);
  });

  it('does not add transfers to World Safari, Icon or other RBL cards', () => {
    for (const c of allCards.filter(c => c.issuer === 'RBL' && !eligible.includes(c.id as RblTransferCard))) {
      expect(findTransferOption(getRedemptionForCard(c.id)?.options ?? []), c.id).toBeUndefined();
    }
    expect(findTransferOption(getRedemptionForCard('rbl-world-safari')?.options ?? [])).toBeUndefined();
    expect(findTransferOption(getRedemptionForCard('rbl-icon')?.options ?? [])).toBeUndefined();
  });
});

describe('RBL card reward records', () => {
  it('calculates Lumière base rewards at 4 RP per ₹200 and ₹1 per point', () => {
    const result = calculateReward(card('rbl-lumiere'), 10000, 'other');
    expect(result.breakdown.baseReward).toBe(200);
    expect(card('rbl-lumiere').annualFee).toBe(50000);
    expect(card('rbl-lumiere').feeWaiver).toBeUndefined();
  });

  it('calculates Nova base rewards, excludes fuel and keeps its anniversary waiver', () => {
    expect(calculateReward(card('rbl-nova'), 10000, 'other').rewardValue).toBe(200);
    expect(calculateReward(card('rbl-nova'), 10000, 'fuel').excluded).toBe(true);
    expect(card('rbl-nova').feeWaiver).toEqual({ spendRequired: 1000000, period: 'yearly' });
    expect(card('rbl-nova').milestones?.[0]).toMatchObject({ spendRequired: 300000, benefit: 10000, period: 'quarterly' });
  });

  it('separates World Safari Plus domestic travel and its two point values', () => {
    const result = calculateReward(card('rbl-world-safari-plus'), 10000, 'travel');
    expect(result.breakdown.baseReward).toBe(20);
    expect(result.breakdown.travelValue).toBe(200);
    expect(calculateReward(card('rbl-world-safari-plus'), 10000, 'international').breakdown.baseExplanation).toContain('₹100/pt');
    expect(card('rbl-world-safari-plus').warningNote).toContain('International earn needs verification');
  });

  it('calculates iGlobe domestic and international earn with its estimate labelled unverified', () => {
    expect(calculateReward(card('rbl-iglobe'), 10000, 'other').rewardValue).toBe(125);
    expect(calculateReward(card('rbl-iglobe'), 10000, 'international').rewardValue).toBe(250);
    expect(card('rbl-iglobe').warningNote).toContain('only by standing instruction from an RBL NRE savings account');
    expect(CARD_PROVENANCE['rbl-iglobe'].fields.find(f => f.field === 'point_value')?.status).toBe('unverified');
  });

  it('preserves Insignia earn rates, fee and card-level verification date', () => {
    const insignia = card('rbl-insignia');
    expect(insignia.defaultRate).toBe(20);
    expect(insignia.categoryRates.international).toBe(10);
    expect(insignia.annualFee).toBe(7000);
    expect(insignia.lastVerified).toBe('2026-04-30');
    expect(insignia.warningNote).toContain('₹99 + GST reward redemption fee does not apply');
    expect(insignia.warningNote).toContain('Forex markup is 1.5%');
  });

  it('links only checked fields to official RBL sources', () => {
    for (const id of eligible) {
      for (const field of CARD_PROVENANCE[id].fields) {
        expect(field.sourceIds.length).toBeGreaterThan(0);
        for (const sourceId of field.sourceIds) {
          expect(SOURCES[sourceId].issuer).toBe('RBL Bank');
          expect(SOURCES[sourceId].checkedAt).toBe('2026-11-28');
        }
      }
    }
    expect(CARD_PROVENANCE['rbl-insignia'].fields.map(f => f.field)).toEqual(['transfer_ratio']);
    expect(CARD_PROVENANCE['rbl-world-safari-plus'].fields.find(f => f.field === 'rate:international')?.status).toBe('unverified');
  });
});
