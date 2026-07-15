import { cards } from '../src/data/cards';
import { optimizePortfolio } from '../src/lib/portfolioOptimizer';

const yp = { online: 15000, dining: 6000, groceries: 6000, fuel: 3000, utilities: 2000, upi: 5000, entertainment: 2000, other: 5000 };
const out = optimizePortfolio({ spends: yp, ownedCardIds: [], comboSize: 2, feeFilter: 'any', cards });
console.log('bestCombo:', out.bestCombo?.cardIds, 'net annual ₹', Math.round(out.bestCombo?.netAnnual ?? 0));
console.log('routing:');
for (const r of out.bestCombo?.routing ?? []) {
  console.log(' ', r.category, '→', r.cardId, 'monthly ₹', Math.round(r.monthlyValue));
}
