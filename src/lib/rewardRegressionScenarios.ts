// Fixed scenarios for the ten-card reward regression (see rewardRegression.test.ts).
// Expected values are the engine outputs recorded before the October 2026
// verification pass. A changed value must trace to a documented issuer-rule fix.
export interface RegressionScenario {
  cardId: string;
  label: string;
  amount: number;
  category: string;
  merchantId?: string;
  preferences?: Record<string, Record<string, unknown>>;
  context?: number;
}

export const REGRESSION_SCENARIOS: RegressionScenario[] = [
  { cardId: 'amex-platinum-travel', label: 'dining 10k, current milestones', amount: 10000, category: 'dining' },
  { cardId: 'sbi-cashback', label: 'online 10k', amount: 10000, category: 'online' },
  { cardId: 'sbi-cashback', label: 'dining 10k', amount: 10000, category: 'dining' },
  { cardId: 'sbi-cashback', label: 'fuel 5k (excluded)', amount: 5000, category: 'fuel' },
  { cardId: 'axis-cashback', label: 'online 10k blank context', amount: 10000, category: 'online' },
  { cardId: 'axis-cashback', label: 'online 10k after 35k', amount: 10000, category: 'online', context: 35000 },
  { cardId: 'axis-cashback', label: 'groceries 10k', amount: 10000, category: 'groceries' },
  { cardId: 'axis-airtel', label: 'telecom 1k, base unknown', amount: 1000, category: 'telecom' },
  { cardId: 'axis-airtel', label: 'telecom 1k, base 300', amount: 1000, category: 'telecom', context: 300 },
  { cardId: 'axis-airtel', label: 'utilities 2k, base 300', amount: 2000, category: 'utilities', context: 300 },
  { cardId: 'axis-airtel', label: 'groceries 10k', amount: 10000, category: 'groceries' },
  { cardId: 'axis-airtel', label: 'zomato 1k', amount: 1000, category: 'dining', merchantId: 'zomato' },
  { cardId: 'axis-airtel', label: 'fuel 5k (excluded)', amount: 5000, category: 'fuel' },
  { cardId: 'hdfc-swiggy', label: 'swiggy 1k', amount: 1000, category: 'dining', merchantId: 'swiggy' },
  { cardId: 'hdfc-swiggy', label: 'myntra 5k', amount: 5000, category: 'online', merchantId: 'myntra' },
  { cardId: 'hdfc-swiggy', label: 'groceries 5k', amount: 5000, category: 'groceries' },
  { cardId: 'hdfc-swiggy', label: 'rent 20k (excluded)', amount: 20000, category: 'rent' },
  { cardId: 'icici-amazon-pay', label: 'amazon 10k non-Prime', amount: 10000, category: 'online', merchantId: 'amazon' },
  { cardId: 'icici-amazon-pay', label: 'amazon 10k Prime', amount: 10000, category: 'online', merchantId: 'amazon', preferences: { 'icici-amazon-pay': { amazon_prime_member: true } } },
  { cardId: 'icici-amazon-pay', label: 'dining 5k', amount: 5000, category: 'dining' },
  { cardId: 'icici-amazon-pay', label: 'fuel 5k (excluded)', amount: 5000, category: 'fuel' },
  { cardId: 'hdfc-infinia', label: 'groceries 10k', amount: 10000, category: 'groceries' },
  { cardId: 'hdfc-infinia', label: 'travel 50k', amount: 50000, category: 'travel' },
  { cardId: 'axis-atlas', label: 'travel 50k', amount: 50000, category: 'travel' },
  { cardId: 'axis-atlas', label: 'groceries 10k', amount: 10000, category: 'groceries' },
  { cardId: 'axis-magnus', label: 'groceries 10k', amount: 10000, category: 'groceries' },
  { cardId: 'axis-magnus', label: 'groceries 10k after 1.5L', amount: 10000, category: 'groceries', context: 150000 },
  { cardId: 'hdfc-diners-black', label: 'dining 10k', amount: 10000, category: 'dining' },
  { cardId: 'hdfc-diners-black', label: 'online 10k', amount: 10000, category: 'online' },
  { cardId: 'sbi-bpcl', label: 'fuel 5k', amount: 5000, category: 'fuel' },
  { cardId: 'sbi-bpcl', label: 'groceries 10k', amount: 10000, category: 'groceries' },
  { cardId: 'axis-airtel', label: 'education 10k', amount: 10000, category: 'education' },
  { cardId: 'hdfc-swiggy', label: 'groceries 1L (1% bucket)', amount: 100000, category: 'groceries' },
  { cardId: 'icici-amazon-pay', label: 'amazon travel 20k non-Prime', amount: 20000, category: 'travel', merchantId: 'amazon' },
  { cardId: 'icici-amazon-pay', label: 'amazon travel 20k Prime', amount: 20000, category: 'travel', merchantId: 'amazon', preferences: { 'icici-amazon-pay': { amazon_prime_member: true } } },
  { cardId: 'icici-amazon-pay', label: 'travel 20k no merchant', amount: 20000, category: 'travel' },
  { cardId: 'axis-flipkart-super-elite', label: 'amazon 10k', amount: 10000, category: 'online', merchantId: 'amazon' },
  { cardId: 'axis-flipkart-super-elite', label: 'online 10k no merchant', amount: 10000, category: 'online' },
  { cardId: 'axis-flipkart-super-elite', label: 'flipkart 1k Plus', amount: 1000, category: 'online', merchantId: 'flipkart', preferences: { 'axis-flipkart-super-elite': { flipkart_plus_member: true } } },
  { cardId: 'axis-flipkart-super-elite', label: 'flipkart 1k status unknown', amount: 1000, category: 'online', merchantId: 'flipkart' },
  { cardId: 'axis-flipkart-super-elite', label: 'flipkart 50k Plus (order cap)', amount: 50000, category: 'online', merchantId: 'flipkart', preferences: { 'axis-flipkart-super-elite': { flipkart_plus_member: true } } },
  { cardId: 'axis-flipkart-super-elite', label: 'groceries 10k', amount: 10000, category: 'groceries' },
  { cardId: 'hdfc-bizgrow', label: 'online 2k ordinary spend', amount: 2000, category: 'online' },
  { cardId: 'hdfc-bizgrow', label: 'other 20L overall CP cap', amount: 2000000, category: 'other' },
  { cardId: 'hdfc-bizgrow', label: 'insurance 2k eligible base', amount: 2000, category: 'insurance' },
  { cardId: 'hdfc-bizgrow', label: 'upi 20k eligible base', amount: 20000, category: 'upi' },
  { cardId: 'hdfc-bizgrow', label: 'upi 2L monthly CP cap', amount: 200000, category: 'upi' },
];
