import { describe, it, expect, beforeAll } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CARD_PROVENANCE, SOURCES } from '@/data/provenance';
import { allCards, type CreditCard } from '@/data/cards';
import { calculateReward } from './rewardEngine';
import { getResultVerification, buildCorrectionPayload } from './resultVerification';
import CardDataVerification from '@/components/CardDataVerification';

const NOW = new Date('2026-10-10T00:00:00Z');
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString().slice(0, 10);

const card = (id: string, extra: Partial<CreditCard> = {}): CreditCard => ({
  id, name: id, issuer: 'Test', type: 'cashback', annualFee: 0,
  categoryRates: { online: 5 }, defaultRate: 1, sourceUrl: 'https://www.sbicard.com/x', lastVerified: daysAgo(1), ...extra,
});
const ALL = ['exclusions', 'rate:online', 'reward_destination'];
function prov(id: string, priority: 'high' | 'medium' | 'standard', checked: Record<string, number>) {
  CARD_PROVENANCE[id] = {
    priority,
    fields: Object.entries(checked).map(([field, age]) => ({ field, status: 'verified', sourceIds: ['t-src'], checkedAt: daysAgo(age) })),
  };
}
const status = (c: CreditCard, category = 'online', reports = []) =>
  getResultVerification({ card: c, category, calculationDate: NOW, communityReports: reports }).status;

beforeAll(() => {
  SOURCES['t-src'] = { id: 't-src', sourceType: 'issuer_page', title: 'Test', url: 'https://www.sbicard.com/t', issuer: 'Test', checkedAt: daysAgo(1) };
});

describe('getResultVerification', () => {
  it('1. all critical fields sourced and fresh → Verified', () => {
    prov('t1', 'high', { exclusions: 1, 'rate:online': 1, reward_destination: 1 });
    expect(status(card('t1'))).toBe('verified');
  });
  it('2. one critical field missing → Partially verified', () => {
    prov('t2', 'high', { exclusions: 1, 'rate:online': 1 });
    expect(status(card('t2'))).toBe('partially_verified');
  });
  it('3. no critical fields sourced → Unverified', () => {
    expect(status(card('t3'))).toBe('unverified');
  });
  it('4. critical source beyond threshold → Recheck due', () => {
    prov('t4', 'standard', { exclusions: 100, 'rate:online': 100, reward_destination: 100 });
    expect(status(card('t4'))).toBe('recheck_due');
  });
  it('5. high priority at 29 days is not stale', () => {
    prov('t5', 'high', { exclusions: 29, 'rate:online': 29, reward_destination: 29 });
    expect(status(card('t5'))).toBe('verified');
  });
  it('6. high priority at 31 days → Recheck due', () => {
    prov('t6', 'high', { exclusions: 31, 'rate:online': 31, reward_destination: 31 });
    expect(status(card('t6'))).toBe('recheck_due');
  });
  it('7. medium priority at 61 days → Recheck due', () => {
    prov('t7', 'medium', { exclusions: 61, 'rate:online': 61, reward_destination: 61 });
    expect(status(card('t7'))).toBe('recheck_due');
  });
  it('8. standard priority at 91 days → Recheck due', () => {
    prov('t8', 'standard', { exclusions: 91, 'rate:online': 91, reward_destination: 91 });
    expect(status(card('t8'))).toBe('recheck_due');
  });
  it('9. newest field fresh but another used field stale → Recheck due, oldest date reported', () => {
    prov('t9', 'high', { exclusions: 1, 'rate:online': 45, reward_destination: 1 });
    const r = getResultVerification({ card: card('t9'), category: 'online', calculationDate: NOW });
    expect(r.status).toBe('recheck_due');
    expect(r.checkedAt).toBe(daysAgo(45));
  });
  it('10. online result verified while dining result for the same card is not', () => {
    prov('t10', 'high', { exclusions: 1, 'rate:online': 1, reward_destination: 1 });
    expect(status(card('t10'), 'online')).toBe('verified');
    expect(status(card('t10'), 'dining')).not.toBe('verified');
  });
  it('11. community report does not alter calculation data', () => {
    const sbi = allCards.find((c) => c.id === 'sbi-cashback')!;
    const before = calculateReward(sbi, 10000, 'online').rewardValue;
    getResultVerification({ card: sbi, category: 'online', communityReports: [{ cardId: 'sbi-cashback', category: 'online', count: 3 }] });
    expect(calculateReward(sbi, 10000, 'online').rewardValue).toBe(before);
    expect(sbi.categoryRates.online).toBe(5);
  });
  it('12. community report appears only when relevant', () => {
    prov('t12', 'high', { exclusions: 1, 'rate:online': 1, reward_destination: 1 });
    const reports = [{ cardId: 't12', category: 'dining', count: 1 }];
    expect(status(card('t12'), 'online', reports as never)).toBe('verified');
    expect(status(card('t12'), 'dining', reports as never)).toBe('community_reported');
    expect(status(card('other'), 'dining', reports as never)).not.toBe('community_reported');
  });
  it('13. existing sourceUrl alone does not guarantee Verified', () => {
    expect(status(card('t13', { sourceUrl: 'https://www.sbicard.com/a', lastVerified: daysAgo(0) }))).toBe('unverified');
  });
  it('14. wholesaleVerified alone does not guarantee Verified', () => {
    expect(status(card('t14', { wholesaleVerified: true }), 'wholesale')).toBe('unverified');
  });
  it('15. unknown cap period prevents Verified when a cap is used', () => {
    prov('t15', 'high', { exclusions: 1, 'rate:online': 1, reward_destination: 1, cap: 1, cap_period: 1 });
    expect(status(card('t15', { cashbackCap: 1000 }))).toBe('partially_verified');
    expect(status(card('t15', { cashbackCap: 1000, capPeriodBasis: 'statement_cycle' }))).toBe('verified');
  });
  it('real data: SBI Cashback online is Verified, Axis Magnus is Unverified', () => {
    const sbi = allCards.find((c) => c.id === 'sbi-cashback')!;
    const magnus = allCards.find((c) => c.id === 'axis-magnus')!;
    expect(getResultVerification({ card: sbi, category: 'online', result: calculateReward(sbi, 10000, 'online'), calculationDate: NOW }).status).toBe('verified');
    expect(getResultVerification({ card: magnus, category: 'dining', calculationDate: NOW }).status).toBe('unverified');
  });
});

describe('CardDataVerification UI and correction payload', () => {
  const c = card('ui1');
  prov('ui1', 'high', { exclusions: 1, 'rate:online': 1, reward_destination: 1 });
  const verification = () => getResultVerification({ card: c, category: 'online', calculationDate: NOW });

  it('16. evidence panel opens and closes from a native button with aria attributes', () => {
    render(<CardDataVerification card={c} verification={verification()} />);
    const btn = screen.getByRole('button', { name: /data status/i });
    expect(btn.tagName).toBe('BUTTON');
    const panel = document.getElementById(btn.getAttribute('aria-controls')!)!;
    expect(btn.getAttribute('aria-expanded')).toBe('false');
    expect(panel.hidden).toBe(true);
    btn.focus();
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    expect(panel.hidden).toBe(false);
    fireEvent.click(btn);
    expect(panel.hidden).toBe(true);
  });
  it('17. correction payload excludes spend amounts and owned-card data', () => {
    const p = buildCorrectionPayload({ card: c, category: 'online', verification: verification() });
    const keys = Object.keys(p);
    for (const banned of ['amount', 'shown_reward', 'owned', 'ownedIds', 'prior', 'base_cashback', 'email']) {
      expect(keys).not.toContain(banned);
    }
    expect(p.card_id).toBe('ui1');
  });
  it('18. external source links open safely', () => {
    render(<CardDataVerification card={c} verification={verification()} />);
    const links = document.querySelectorAll('a[href^="https://"]');
    expect(links.length).toBeGreaterThan(0);
    links.forEach((a) => {
      expect(a.getAttribute('target')).toBe('_blank');
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
    });
  });
});
