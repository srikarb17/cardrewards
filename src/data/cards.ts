export type CardType = 'cashback' | 'rewards' | 'travel';

export interface Milestone {
  spendRequired: number;
  benefit: number; // in ₹
  period: 'monthly' | 'quarterly';
}

export interface CreditCard {
  id: string;
  name: string;
  issuer: string;
  type: CardType;
  annualFee: number;
  // Category-specific reward rates
  categoryRates: Record<string, number>; // percentage for cashback, or spend_ratio for rewards
  defaultRate: number;
  // For cashback cards
  cashbackCap?: number; // monthly cap in ₹
  // For reward point cards
  pointConversion?: number; // ₹ value per point
  travelConversion?: number; // ₹ value per point for travel
  spendRatio?: number; // ₹ spent per point (only for reward cards)
  // Exclusions
  excludedCategories?: string[];
  // Milestones
  milestone?: Milestone;
  // Owned by user
  owned?: boolean;
}

export const categories = [
  'online', 'groceries', 'dining', 'travel', 'utilities',
  'insurance', 'rent', 'upi', 'fuel', 'entertainment',
  'fashion', 'electronics', 'pharmacy'
] as const;

export type Category = typeof categories[number];

export const categoryLabels: Record<Category, string> = {
  online: 'Online Shopping',
  groceries: 'Groceries',
  dining: 'Dining',
  travel: 'Travel',
  utilities: 'Utilities',
  insurance: 'Insurance',
  rent: 'Rent',
  upi: 'UPI',
  fuel: 'Fuel',
  entertainment: 'Entertainment',
  fashion: 'Fashion',
  electronics: 'Electronics',
  pharmacy: 'Pharmacy',
};

export const allCards: CreditCard[] = [
  // --- User's owned cards ---
  {
    id: 'amazon-icici',
    name: 'Amazon Pay ICICI',
    issuer: 'ICICI',
    type: 'cashback',
    annualFee: 0,
    categoryRates: { online: 5, groceries: 2, dining: 1, fuel: 1 },
    defaultRate: 1,
    cashbackCap: 2000,
    excludedCategories: ['insurance', 'rent', 'upi'],
    owned: true,
  },
  {
    id: 'hdfc-regalia',
    name: 'HDFC Regalia',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 2500,
    categoryRates: { travel: 100, dining: 100, online: 150 },
    defaultRate: 150,
    pointConversion: 0.30,
    travelConversion: 0.50,
    spendRatio: 150,
    excludedCategories: ['rent', 'insurance', 'upi'],
    milestone: { spendRequired: 800000, benefit: 10000, period: 'quarterly' },
    owned: true,
  },
  {
    id: 'sbi-cashback',
    name: 'SBI Cashback',
    issuer: 'SBI',
    type: 'cashback',
    annualFee: 999,
    categoryRates: { online: 5, dining: 1, groceries: 1 },
    defaultRate: 1,
    cashbackCap: 5000,
    excludedCategories: ['rent', 'insurance', 'upi', 'fuel'],
    owned: true,
  },
  // --- Market cards (not owned) ---
  {
    id: 'hdfc-infinia',
    name: 'HDFC Infinia',
    issuer: 'HDFC',
    type: 'rewards',
    annualFee: 12500,
    categoryRates: { travel: 100, dining: 100, online: 100 },
    defaultRate: 100,
    pointConversion: 0.50,
    travelConversion: 1.00,
    spendRatio: 100,
    excludedCategories: ['rent', 'insurance'],
    milestone: { spendRequired: 1000000, benefit: 15000, period: 'quarterly' },
    owned: false,
  },
  {
    id: 'axis-atlas',
    name: 'Axis Atlas',
    issuer: 'Axis',
    type: 'travel',
    annualFee: 5000,
    categoryRates: { travel: 50, dining: 100, online: 100 },
    defaultRate: 100,
    pointConversion: 0.50,
    travelConversion: 0.75,
    spendRatio: 100,
    excludedCategories: ['rent', 'insurance', 'upi'],
    owned: false,
  },
  {
    id: 'au-lit',
    name: 'AU LIT',
    issuer: 'AU Bank',
    type: 'cashback',
    annualFee: 4999,
    categoryRates: { online: 3.5, groceries: 3.5, dining: 3.5, entertainment: 3.5, travel: 3.5 },
    defaultRate: 1.5,
    cashbackCap: 10000,
    excludedCategories: ['rent', 'insurance', 'upi'],
    owned: false,
  },
  {
    id: 'onecard',
    name: 'OneCard',
    issuer: 'OneCard',
    type: 'cashback',
    annualFee: 0,
    categoryRates: {},
    defaultRate: 1,
    cashbackCap: 1000,
    excludedCategories: ['rent', 'insurance'],
    owned: false,
  },
  {
    id: 'idfc-select',
    name: 'IDFC Select',
    issuer: 'IDFC First',
    type: 'rewards',
    annualFee: 999,
    categoryRates: { dining: 50, travel: 50, entertainment: 50 },
    defaultRate: 100,
    pointConversion: 0.25,
    travelConversion: 0.50,
    spendRatio: 100,
    excludedCategories: ['rent', 'insurance', 'upi'],
    milestone: { spendRequired: 200000, benefit: 2500, period: 'monthly' },
    owned: false,
  },
];
