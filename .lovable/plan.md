## Objective
Update the `hdfc-tata-neu-infinity` card entry in `src/data/cards.ts` with corrected UPI rate and an expanded warning note.

## Changes

### 1. `src/data/cards.ts` — `hdfc-tata-neu-infinity` entry (lines ~295–307)
- **categoryRates**: change `upi: 0.5` → `upi: 1.5`
- **warningNote**: append the following sentence to the existing text:
  > "UPI: 1.5% NeuCoins requires Tata Neu UPI ID. Other UPI apps earn 1.5% NeuCoins subject to 500 NeuCoins/month cap."
- **lastVerified**: bump from `'2026-04-30'` to `'2026-05-25'`

## Verification
- No other card entries or files are affected.
- The existing `categoryCaps` already has a UPI monthly cap of 500 NeuCoins (rupees), which is consistent with the appended warning note.