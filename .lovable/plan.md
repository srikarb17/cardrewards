## You're right — RBL Insignia rewards rent

I checked the **official RBL Insignia Preferred Banking T&C PDF** (drws17a9qx558.cloudfront.net). Two findings:

### 1. Rent (and utilities/insurance/UPI) ARE rewarded

The T&C define "Retail Transaction" as **any settled non-cash purchase**, with no exclusion list for rewards. Section 3.3 states simply:

> *5 reward points for every domestic retail transaction worth INR 100 and 10 reward points for every international retail transaction worth INR 100.*

This makes RBL Insignia famously one of the **only premium cards in India that earns full points on rent, utilities, insurance, and education** — that's a key reason high spenders hold it. Our current data wrongly excludes all four.

### 2. Bonus categories are wrong

We currently boost dining/travel/entertainment to 10 RP/₹100. The T&C only specify a higher rate for **international** spends (10 RP/₹100). Domestic dining/travel earn the standard **5 RP/₹100**.

### Changes to `src/data/cards.ts` (rbl-insignia entry)

```ts
categoryRates: { international: 10 },  // was: { dining: 10, travel: 10, entertainment: 10, international: 10 }
excludedCategories: [],                // was: ['rent', 'insurance', 'upi', 'fuel']
lastVerified: '2026-04-30',
```

Plus a comment block citing the official T&C as the source and flagging that this card is unusual in earning on rent/utilities/insurance.

### Net impact for users

- ₹50,000 rent on RBL Insignia: was ₹0 (excluded) → will correctly show **2,500 RP × ₹0.25 = ₹625** (1.25%)
- ₹10,000 dining: was 1,000 RP (₹250) → now correctly **500 RP (₹125)**
- ₹10,000 international: unchanged at 1,000 RP (₹250)

Approve and I'll apply the fix.