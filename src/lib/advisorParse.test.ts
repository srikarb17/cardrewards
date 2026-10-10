import { describe, expect, it } from 'vitest';
import { allCards } from '@/data/cards';
import { matchOwnedCards, parseAdvisorQuestion, parseAmount, parsePoints } from './advisorParse';

describe('parseAmount', () => {
  it('reads plain grouped rupees', () => {
    expect(parseAmount('I am spending ₹2,00,000 at DMart')).toBe(200000);
  });
  it('reads k shorthand', () => {
    expect(parseAmount('spend ₹50k on Amazon')).toBe(50000);
  });
  it('reads lakh shorthand', () => {
    expect(parseAmount('spending 1 lakh on flights')).toBe(100000);
    expect(parseAmount('spending 1.5L on flights')).toBe(150000);
  });
  it('ignores small stray numbers', () => {
    expect(parseAmount('which of my 2 cards is best for dining')).toBeUndefined();
  });
});

describe('parsePoints', () => {
  it('reads a point balance', () => {
    expect(parsePoints('I have 80,000 Axis Atlas points')).toBe(80000);
  });
  it('reads shorthand balances', () => {
    expect(parsePoints('I have 1.5 lakh reward points')).toBe(150000);
  });
});

describe('matchOwnedCards', () => {
  it('matches a card by its distinctive name', () => {
    expect(matchOwnedCards('I have HDFC Infinia', allCards)).toContain('hdfc-infinia');
  });
  it('matches several cards', () => {
    const ids = matchOwnedCards('I have Axis Atlas and HDFC Infinia', allCards);
    expect(ids).toContain('axis-atlas');
    expect(ids).toContain('hdfc-infinia');
  });
  it('does not match on the issuer alone', () => {
    expect(matchOwnedCards('I have an HDFC card', allCards)).toHaveLength(0);
  });
});

describe('parseAdvisorQuestion', () => {
  it('parses owned card, amount and merchant', () => {
    const i = parseAdvisorQuestion(
      'I have HDFC Infinia and spend ₹50k on Amazon. What should I use?',
      allCards,
    );
    expect(i.kind).toBe('spend');
    expect(i.amount).toBe(50000);
    expect(i.ownedCardIds).toEqual(['hdfc-infinia']);
    expect(i.merchantId).toBe('amazon');
    expect(i.missing).toHaveLength(0);
  });

  it('resolves DMart without any owned card', () => {
    const i = parseAdvisorQuestion(
      'I am spending ₹2,00,000 at DMart. Which card should I use?',
      allCards,
    );
    expect(i.amount).toBe(200000);
    expect(i.ownedCardIds).toHaveLength(0);
    expect(i.category).toBeDefined();
  });

  it('parses two owned cards with a flights category', () => {
    const i = parseAdvisorQuestion(
      'I have Axis Atlas and HDFC Infinia, spending ₹1 lakh on flights. Which should I use?',
      allCards,
    );
    expect(i.amount).toBe(100000);
    expect(i.ownedCardIds.sort()).toEqual(['axis-atlas', 'hdfc-infinia']);
    expect(i.category).toBe('travel');
  });

  it('detects a redemption question', () => {
    const i = parseAdvisorQuestion('I have 80,000 Axis Atlas points. What can I do with them?', allCards);
    expect(i.kind).toBe('redeem');
    expect(i.points).toBe(80000);
    expect(i.ownedCardIds).toEqual(['axis-atlas']);
    expect(i.missing).toHaveLength(0);
  });

  it('flags a missing purchase', () => {
    const i = parseAdvisorQuestion('I have HDFC Infinia and spend ₹50,000', allCards);
    expect(i.missing).toContain('category');
  });

  it('flags a missing amount', () => {
    const i = parseAdvisorQuestion('Which card is best for fuel?', allCards);
    expect(i.missing).toContain('amount');
    expect(i.category).toBe('fuel');
  });

  it('notices a request for alternatives', () => {
    const i = parseAdvisorQuestion(
      'I have HDFC Infinia, spending ₹10,000 on dining. Any better card?',
      allCards,
    );
    expect(i.wantsAlternatives).toBe(true);
  });
});

describe('redeem phrasing variants', () => {
  it('parses "50000 points in regalia gold, best ways to redeem"', () => {
    const i = parseAdvisorQuestion(
      'i have 50000 points in regalia gold whats the best ways to redeem?',
      allCards,
    );
    expect(i.kind).toBe('redeem');
    expect(i.points).toBe(50000);
    expect(i.ownedCardIds).toEqual(['hdfc-regalia-gold']);
    expect(i.missing).toHaveLength(0);
  });
});
