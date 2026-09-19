import { describe, expect, it } from 'vitest';
import { allCards } from '@/data/cards';
import { parseAdvisorQuestion } from './advisorParse';
import { buildAdvisorAnswer } from './advisorAnswer';

function ask(q: string, opts?: Parameters<typeof buildAdvisorAnswer>[2]) {
  return buildAdvisorAnswer(parseAdvisorQuestion(q, allCards), allCards, opts);
}

describe('buildAdvisorAnswer', () => {
  it('restricts the answer to the cards the user named', () => {
    const a = ask('I have HDFC Infinia and spend ₹50k on Amazon. What should I use?');
    expect(a.kind).toBe('spend');
    if (a.kind !== 'spend') return;
    expect(a.scope).toBe('owned');
    expect(a.best.card.id).toBe('hdfc-infinia');
    expect(a.others).toHaveLength(0);
    expect(a.best.rewardValue).toBeGreaterThan(0);
  });

  it('ranks the full catalogue when no card is named', () => {
    const a = ask('I am spending ₹2,00,000 at DMart. Which card should I use?');
    expect(a.kind).toBe('spend');
    if (a.kind !== 'spend') return;
    expect(a.scope).toBe('catalog');
    expect(a.others.length).toBeGreaterThan(5);
  });

  it('compares only the two named cards for flights', () => {
    const a = ask('I have Axis Atlas and HDFC Infinia, spending ₹1 lakh on flights. Which should I use?');
    expect(a.kind).toBe('spend');
    if (a.kind !== 'spend') return;
    const ids = [a.best.card.id, ...a.others.map((o) => o.card.id)].sort();
    expect(ids).toEqual(['axis-atlas', 'hdfc-infinia']);
    expect(a.reason).toMatch(/Atlas|Infinia/);
  });

  it('opens the catalogue when the user asks for alternatives', () => {
    const a = ask('I have HDFC Infinia, spending ₹10,000 on dining. Any better card?');
    expect(a.kind).toBe('spend');
    if (a.kind !== 'spend') return;
    expect(a.scope).toBe('catalog');
  });

  it('asks only for the missing purchase', () => {
    const a = ask('I have HDFC Infinia and spend ₹50,000');
    expect(a.kind).toBe('clarify');
    if (a.kind !== 'clarify') return;
    expect(a.question).toMatch(/purchase/i);
  });

  it('asks only for the missing amount', () => {
    const a = ask('Which card is best for fuel?');
    expect(a.kind).toBe('clarify');
    if (a.kind !== 'clarify') return;
    expect(a.question).toMatch(/how much/i);
  });

  it('surfaces monthly threshold cards so a one-off context can be asked for', () => {
    const a = ask('I have Axis Magnus, spending ₹20,000 on dining. Which card should I use?');
    expect(a.kind).toBe('spend');
    if (a.kind !== 'spend') return;
    expect(a.tierCards.map((c) => c.id)).toContain('axis-magnus');
  });

  it('applies ephemeral prior monthly spend to a threshold card', () => {
    const q = 'I have Axis Magnus, spending ₹20,000 on dining. Which card should I use?';
    const plain = ask(q);
    const withPrior = ask(q, { priorMonthlySpend: { 'axis-magnus': 140000 } });
    expect(plain.kind).toBe('spend');
    expect(withPrior.kind).toBe('spend');
    if (plain.kind !== 'spend' || withPrior.kind !== 'spend') return;
    expect(withPrior.best.rewardValue).not.toBe(plain.best.rewardValue);
  });

  it('answers a redemption question from verified redemption data', () => {
    const a = ask('I have 80,000 Axis Atlas points. What can I do with them?');
    expect(a.kind).toBe('redeem');
    if (a.kind !== 'redeem') return;
    expect(a.card.id).toBe('axis-atlas');
    expect(a.points).toBe(80000);
    expect(a.options.length).toBeGreaterThan(0);
    expect(a.bestValue).toBeGreaterThan(0);
    expect(a.transferQuotes.length).toBeGreaterThan(0);
    expect(a.transferQuotes.every((q) => q.units === null || q.partner.ratioVerified)).toBe(true);
  });

  it('asks which card the points sit on', () => {
    const a = ask('I have 50,000 points. What can I do with them?');
    expect(a.kind).toBe('clarify');
    if (a.kind !== 'clarify') return;
    expect(a.question).toMatch(/which card/i);
  });
});
