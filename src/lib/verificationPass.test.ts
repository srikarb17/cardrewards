// October 2026 verification pass: Airtel Axis, Swiggy HDFC, Amazon Pay ICICI,
// ten-card reward regression and community report resolution.
import { describe, it, expect } from 'vitest';
import { allCards } from '@/data/cards';
import { calculateReward, evaluate, trustTieBreak } from '@/lib/rewardEngine';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import {
  getResultVerification, getCardVerification, UNVERIFIED_EXPLANATION, type CommunityReportFlag,
} from '@/lib/resultVerification';
import { REGRESSION_SCENARIOS } from '@/lib/rewardRegressionScenarios';
import { buildResolution, flagsFromReports, isOpenReport } from '@/lib/reportResolution';

const NOW = new Date('2026-10-10T12:00:00Z');
const card = (id: string) => allCards.find((c) => c.id === id)!;
const field = (cardId: string, f: string) => CARD_PROVENANCE[cardId].fields.find((x) => x.field === f);

function scenario(cardId: string, amount: number, category: string, merchant?: string, prefs?: Record<string, Record<string, unknown>>, ctx?: number, reports?: CommunityReportFlag[]) {
  const c = card(cardId);
  const r = calculateReward(c, amount, category as never, merchant, prefs, ctx);
  const v = getResultVerification({ card: c, category, merchant, result: r, calculationDate: NOW, communityReports: reports });
  return { r, v };
}

describe('1. source linkage for newly migrated fields', () => {
  it('Airtel Axis links fees to the product page and earn rules to the cashback terms', () => {
    expect(field('axis-airtel', 'annual_fee')?.sourceIds).toEqual(['axis-airtel-page']);
    expect(field('axis-airtel', 'rate:telecom')?.sourceIds).toContain('axis-airtel-tnc');
    expect(field('axis-airtel', 'cap_period')?.sourceIds).toEqual(['axis-airtel-tnc']);
    expect(field('axis-airtel', 'fee_waiver')?.sourceIds).toContain('axis-cc-revision-2026-08');
  });
  it('Swiggy HDFC caps and exclusions come from the product terms', () => {
    expect(field('hdfc-swiggy', 'cap')?.sourceIds).toEqual(['hdfc-swiggy-tnc']);
    expect(field('hdfc-swiggy', 'exclusions')?.sourceIds).toContain('hdfc-swiggy-tnc');
    expect(field('hdfc-swiggy', 'annual_fee')?.sourceIds).toEqual(['hdfc-swiggy-page']);
  });
  it('Amazon Pay ICICI exclusions come from the current terms', () => {
    expect(field('icici-amazon-pay', 'exclusions')?.sourceIds).toEqual(['icici-amazon-pay-tnc']);
  });
  it('every referenced source exists and every new source was checked on 10 Oct 2026', () => {
    for (const id of ['axis-airtel', 'hdfc-swiggy', 'icici-amazon-pay']) {
      for (const f of CARD_PROVENANCE[id].fields) {
        for (const s of f.sourceIds) {
          expect(SOURCES[s], `${id}:${f.field}:${s}`).toBeDefined();
          expect(SOURCES[s].checkedAt).toBe('2026-10-10');
        }
      }
    }
  });
});

describe('2. effective dates', () => {
  it('records issuer effective dates', () => {
    expect(SOURCES['axis-airtel-tnc'].effectiveFrom).toBe('2026-04-12');
    expect(SOURCES['axis-cc-revision-2026-08'].effectiveFrom).toBe('2026-08-28');
    expect(SOURCES['icici-amazon-pay-tnc'].effectiveFrom).toBe('2026-01-13');
  });
  it('an Airtel result shows the latest effective date of the fields it used', () => {
    expect(scenario('axis-airtel', 1000, 'telecom', undefined, undefined, 300).v.effectiveFrom).toBe('2026-04-12');
  });
  it('evidence goes stale after the 30-day window', () => {
    const c = card('hdfc-swiggy');
    const v = getCardVerification(c, { calculationDate: new Date('2026-11-20T00:00:00Z') });
    expect(v.status).toBe('recheck_due');
  });
});

describe('3. current terms win over older documents', () => {
  it('Amazon Pay flights and hotels earn 3% non-Prime and 5% Prime (ICICI announcement, effective 11 Oct 2025)', () => {
    expect(scenario('icici-amazon-pay', 20000, 'travel', 'amazon').r.rewardValue).toBe(600);
    expect(scenario('icici-amazon-pay', 20000, 'travel', 'amazon', { 'icici-amazon-pay': { amazon_prime_member: true } }).r.rewardValue).toBe(1000);
  });
  it('travel with no booking channel is conditional, not assumed to be Amazon Pay', () => {
    const { r, v } = scenario('icici-amazon-pay', 20000, 'travel');
    expect(r.rewardValue).toBe(200);
    expect(r.breakdown.conditionalOptions?.map((o) => o.value)).toEqual([1000, 600, 200]);
    expect(v.status).toBe('partially_verified');
    expect(v.missingFields).toEqual(['booking_channel']);
  });
  it('Swiggy HDFC 1% bucket is capped at ₹500 per billing cycle', () => {
    expect(scenario('hdfc-swiggy', 100000, 'groceries').r.rewardValue).toBe(500);
  });
  it('Airtel Axis earns nothing on education (current exclusion list)', () => {
    const { r } = scenario('axis-airtel', 10000, 'education');
    expect(r.rewardValue).toBe(0);
    expect(r.excluded).toBe(true);
  });
  it('conflicts are recorded in reviewer notes', () => {
    expect(field('axis-airtel', 'cap_period')?.reviewerNote).toMatch(/statement/i);
    expect(field('axis-airtel', 'exclusions')?.reviewerNote).toMatch(/UPI/);
    expect(field('axis-airtel', 'exclusions')?.status).toBe('verified');
  });
});

describe('4. scenario-level status', () => {
  it('Airtel Axis: sourced results are Verified now that the blanket UPI exclusion is removed', () => {
    const cases = [
      scenario('axis-airtel', 1000, 'telecom', undefined, undefined, 300),
      scenario('axis-airtel', 2000, 'utilities', undefined, undefined, 300),
      scenario('axis-airtel', 10000, 'groceries'),
      scenario('axis-airtel', 1000, 'dining', 'zomato'),
    ];
    expect(cases.map((c) => c.r.rewardValue)).toEqual([250, 200, 100, 100]);
    for (const c of cases) {
      expect(c.v.status).toBe('verified');
      expect(c.v.missingFields).toEqual([]);
    }
    expect(cases[0].v.fieldsUsed).toContain('channel');
    expect(cases[3].v.fieldsUsed).toContain('merchant:zomato');
  });
  it('Airtel Axis fuel earns 0, is Verified from the official exclusion and says so', () => {
    const { r, v } = scenario('axis-airtel', 5000, 'fuel');
    expect(r.rewardValue).toBe(0);
    expect(r.breakdown.baseExplanation).toBe('Fuel is excluded from cashback.');
    expect(v.status).toBe('verified');
    expect(v.sources.map((s) => s.id)).toContain('axis-airtel-tnc');
  });
  it('Airtel Axis eligible category with an unresolved UPI/VPA rule is Partially verified', () => {
    const { r, v } = scenario('axis-airtel', 1000, 'telecom', undefined, { 'axis-airtel': { payment_channel: 'upi' } }, 300);
    expect(r.rewardValue).toBe(250);
    expect(v.status).toBe('partially_verified');
    expect(v.missingFields).toEqual(['vpa_classification']);
  });
  it('an unresolved field on one result does not lower a fully sourced zero-reward result', () => {
    scenario('axis-airtel', 1000, 'telecom', undefined, { 'axis-airtel': { payment_channel: 'upi' } }, 300);
    expect(scenario('axis-airtel', 5000, 'fuel', undefined, { 'axis-airtel': { payment_channel: 'upi' } }).v.status).toBe('verified');
  });
  it('card-level Partially verified does not force every result to Partially verified', () => {
    const c = card('hdfc-swiggy');
    expect(scenario('hdfc-swiggy', 5000, 'online', 'myntra').v.status).toBe('partially_verified');
    expect(scenario('hdfc-swiggy', 20000, 'rent').v.status).toBe('verified');
    expect(c.id).toBe('hdfc-swiggy');
  });
  it('Swiggy HDFC: Swiggy food, other spend and excluded rent are Verified; generic online is Partially verified', () => {
    const food = scenario('hdfc-swiggy', 1000, 'dining', 'swiggy');
    expect(food.r.rewardValue).toBe(100);
    expect(food.v.status).toBe('verified');
    expect(scenario('hdfc-swiggy', 5000, 'groceries').v.status).toBe('verified');
    const rent = scenario('hdfc-swiggy', 20000, 'rent');
    expect(rent.r.rewardValue).toBe(0);
    expect(rent.v.status).toBe('verified');
    expect(scenario('hdfc-swiggy', 5000, 'online', 'myntra').v.status).toBe('partially_verified');
  });
  it('Amazon Pay ICICI: Prime, non-Prime, outside Amazon and excluded fuel are Verified', () => {
    const prime = scenario('icici-amazon-pay', 10000, 'online', 'amazon', { 'icici-amazon-pay': { amazon_prime_member: true } });
    const nonPrime = scenario('icici-amazon-pay', 10000, 'online', 'amazon');
    const outside = scenario('icici-amazon-pay', 5000, 'dining');
    const fuel = scenario('icici-amazon-pay', 5000, 'fuel');
    expect([prime.r.rewardValue, nonPrime.r.rewardValue, outside.r.rewardValue, fuel.r.rewardValue]).toEqual([500, 300, 50, 0]);
    for (const s of [prime, nonPrime, outside, fuel]) expect(s.v.status).toBe('verified');
    expect(prime.v.fieldsUsed).toContain('merchant:amazon');
  });
  it('evidence panels list only sources linked to the fields used', () => {
    const fuel = scenario('icici-amazon-pay', 5000, 'fuel');
    expect(fuel.v.sources.map((s) => s.id)).toEqual(['icici-amazon-pay-tnc']);
  });
});

describe('5. ten-card reward regression', () => {
  const EXPECTED: Record<string, number> = {
    // Amex FAQ effective 10 Sep 2026: milestones remain separate from transaction earn.
    'amex-platinum-travel|dining 10k, current milestones': 100,
    'sbi-cashback|online 10k': 500, 'sbi-cashback|dining 10k': 100, 'sbi-cashback|fuel 5k (excluded)': 0,
    'axis-cashback|online 10k blank context': 350, 'axis-cashback|online 10k after 35k': 600, 'axis-cashback|groceries 10k': 75,
    'axis-airtel|telecom 1k, base unknown': 0, 'axis-airtel|telecom 1k, base 300': 250, 'axis-airtel|utilities 2k, base 300': 200,
    'axis-airtel|groceries 10k': 100, 'axis-airtel|zomato 1k': 100, 'axis-airtel|fuel 5k (excluded)': 0,
    'hdfc-swiggy|swiggy 1k': 100, 'hdfc-swiggy|myntra 5k': 50, 'hdfc-swiggy|groceries 5k': 50, 'hdfc-swiggy|rent 20k (excluded)': 0,
    'icici-amazon-pay|amazon 10k non-Prime': 300, 'icici-amazon-pay|amazon 10k Prime': 500, 'icici-amazon-pay|dining 5k': 50,
    'icici-amazon-pay|fuel 5k (excluded)': 0, 'hdfc-infinia|groceries 10k': 167, 'hdfc-infinia|travel 50k': 833,
    'axis-atlas|travel 50k': 2500, 'axis-atlas|groceries 10k': 200, 'axis-magnus|groceries 10k': 120,
    'axis-magnus|groceries 10k after 1.5L': 350, 'hdfc-diners-black|dining 10k': 167, 'hdfc-diners-black|online 10k': 167,
    'sbi-bpcl|fuel 5k': 156, 'sbi-bpcl|groceries 10k': 125,
    // Intentional corrections (before -> after): 100 -> 0, 1000 -> 500, 600 -> 200, 1000 -> 200, 600 -> 200.
    'axis-airtel|education 10k': 0, 'hdfc-swiggy|groceries 1L (1% bucket)': 500,
    // Amazon Pay flights/hotels restored per ICICI announcement (11 Oct 2025): 600 and 1000.
    // No-channel travel stays 200 but is now shown as a conditional result.
    'icici-amazon-pay|amazon travel 20k non-Prime': 600, 'icici-amazon-pay|amazon travel 20k Prime': 1000,
    'icici-amazon-pay|travel 20k no merchant': 200,
    // Flipkart Axis SuperElite corrections, 11 Oct 2026 (before -> after): the Flipkart bonus
    // was applied to all online spend and had no per-order cap. amazon 1200 -> 200,
    // online no merchant 1200 -> 200, flipkart 1k Plus 120 -> 120, unknown status 120 -> 60
    // (conditional), flipkart 50k Plus 6002 -> 300, groceries unchanged at 200.
    'axis-flipkart-super-elite|amazon 10k': 200, 'axis-flipkart-super-elite|online 10k no merchant': 200,
    'axis-flipkart-super-elite|flipkart 1k Plus': 120, 'axis-flipkart-super-elite|flipkart 1k status unknown': 60,
    'axis-flipkart-super-elite|flipkart 50k Plus (order cap)': 300, 'axis-flipkart-super-elite|groceries 10k': 200,
    // BizGrow correction, checked 27 Nov 2026: ordinary online spends use 2 CP per ₹200
    // at ₹0.20/CP as statement credit (₹2000: 50 -> 4). Overall 15,000-CP cycle cap = ₹3,000.
    'hdfc-bizgrow|online 2k ordinary spend': 4, 'hdfc-bizgrow|other 20L overall CP cap': 3000,
    // Insurance and UPI are not excluded; UPI is capped at 500 CP/calendar month (₹100 statement value).
    'hdfc-bizgrow|insurance 2k eligible base': 4, 'hdfc-bizgrow|upi 20k eligible base': 40,
    'hdfc-bizgrow|upi 2L monthly CP cap': 100,
  };
  for (const s of REGRESSION_SCENARIOS) {
    it(`${s.cardId}: ${s.label}`, () => {
      const r = calculateReward(card(s.cardId), s.amount, s.category as never, s.merchantId, s.preferences, s.context);
      expect(Math.round(r.rewardValue)).toBe(EXPECTED[`${s.cardId}|${s.label}`]);
    });
  }
});

describe('6 to 10. community reports', () => {
  const report = (status: string, category = 'online') => ({ id: Math.random().toString(), card_id: 'icici-amazon-pay', category, status });

  it('6. an open report shows the Community report status without changing the reward', () => {
    const flags = flagsFromReports([report('new')]);
    const { r, v } = scenario('icici-amazon-pay', 10000, 'online', 'amazon', undefined, undefined, flags);
    expect(v.status).toBe('community_reported');
    expect(r.rewardValue).toBe(300);
  });
  it('7. awaiting issuer evidence keeps the report open', () => {
    expect(isOpenReport('awaiting_evidence')).toBe(true);
    expect(flagsFromReports([report('awaiting_evidence')])).toHaveLength(1);
  });
  it('8. a resolved report no longer affects the badge', () => {
    for (const s of ['confirmed_corrected', 'not_confirmed', 'duplicate']) {
      const flags = flagsFromReports([report(s)]);
      expect(scenario('icici-amazon-pay', 10000, 'online', 'amazon', undefined, undefined, flags).v.status).toBe('verified');
    }
  });
  it('9. another unresolved relevant report keeps the badge', () => {
    const flags = flagsFromReports([report('not_confirmed'), report('new')]);
    expect(scenario('icici-amazon-pay', 10000, 'online', 'amazon', undefined, undefined, flags).v.status).toBe('community_reported');
    const other = flagsFromReports([report('not_confirmed'), report('new', 'dining')]);
    expect(scenario('icici-amazon-pay', 10000, 'online', 'amazon', undefined, undefined, other).v.status).toBe('verified');
  });
  it('10. resolution does not change card calculations', () => {
    const before = calculateReward(card('icici-amazon-pay'), 10000, 'online', 'amazon').rewardValue;
    buildResolution({ reportId: 'x', status: 'not_confirmed', note: 'checked' });
    expect(calculateReward(card('icici-amazon-pay'), 10000, 'online', 'amazon').rewardValue).toBe(before);
  });
  it('confirmed requires separate data correction and a note', () => {
    expect(buildResolution({ reportId: 'x', status: 'confirmed_corrected', note: 'fixed' }).ok).toBe(false);
    expect(buildResolution({ reportId: 'x', status: 'confirmed_corrected', cardDataUpdated: true }).ok).toBe(false);
    expect(buildResolution({ reportId: 'x', status: 'confirmed_corrected', cardDataUpdated: true, note: 'Updated cap' }).ok).toBe(true);
    expect(buildResolution({ reportId: 'x', status: 'duplicate', conflictingUrl: 'http://x' }).ok).toBe(false);
  });
});

describe('11 and 12. audit trail and no financial inputs', () => {
  it('11. the resolution function writes an audit row for every decision', async () => {
    const fs = await import('fs');
    const sql = fs.readFileSync('drizzle/migrations/0002_reward_report_resolution.sql', 'utf8');
    expect(sql).toMatch(/INSERT INTO public\.reward_report_events/);
    expect(sql).toMatch(/has_role\(v_actor, 'admin'/);
  });
  it('12. resolution payload has no amount, optional input or owned-card fields', () => {
    const res = buildResolution({ reportId: 'x', status: 'not_confirmed', note: 'n' });
    expect(res.ok).toBe(true);
    if (res.ok) expect(Object.keys(res.args).sort()).toEqual(['p_conflicting_url', 'p_note', 'p_report_id', 'p_status']);
  });
});

describe('13. Unverified wording', () => {
  it('explains Unverified without claiming the data is wrong', () => {
    const v = getCardVerification(card('sbi-bpcl'), { calculationDate: NOW });
    expect(v.status).toBe('unverified');
    expect(v.confidenceExplanation).toBe('SpendSmart has not yet completed field-by-field source verification for this card.');
    expect(UNVERIFIED_EXPLANATION).not.toMatch(/incorrect|wrong/i);
  });
});

describe('verification only breaks exact ties', () => {
  it('a higher reward always ranks first regardless of status', () => {
    const res = evaluate(5000, 'dining', new Set(['axis-magnus', 'hdfc-swiggy']), allCards, 'swiggy');
    expect(res.allOwned[0].card.id).toBe('hdfc-swiggy');
  });
  it('on equal rewards the better-sourced card comes first', () => {
    const a = calculateReward(card('icici-amazon-pay'), 5000, 'dining');
    const b = calculateReward(card('axis-magnus'), 5000, 'dining');
    expect(trustTieBreak(a, b, 'dining')).toBeLessThan(0);
  });
});
