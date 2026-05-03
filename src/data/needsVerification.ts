// ─────────────────────────────────────────────────────────────────────────────
// NEEDS-VERIFICATION QUEUE  (Batch 14.6)
//
// These cards are NOT in allCards on purpose. Per project rule we do not add
// approximate / assumed / "conservative" reward values to the public dataset.
// A card moves from this list into src/data/cards.ts ONLY when every one of
// the following is verified from an OFFICIAL issuer source (bank product
// page, MITC PDF, official T&C, official reward catalogue, or official
// cardmember agreement) — not from blogs, aggregators, or YouTube reviews:
//
//   • exact earn rate (per category and base)
//   • monthly / cycle / annual caps
//   • category exclusions (rent, fuel, wallet, EMI, gov, insurance, etc.)
//   • annual fee + joining fee + fee-waiver spend
//   • redemption value per point (cashback / catalog / transfer)
//
// While a card is in this list it MUST NOT appear in:
//   • Spend Optimizer rankings
//   • Redeem Optimizer rankings
//   • SEO landing page claims
//   • "popular cards" carousels
//
// Data Health is allowed to flag the *absence* of these cards. That is the
// correct UX — better to be honest about gaps than invent numbers.
// ─────────────────────────────────────────────────────────────────────────────

export interface NeedsVerificationCard {
  id: string;
  name: string;
  issuer: string;
  reason: string;
  officialSourceCandidates: string[];
}

export const needsVerificationCards: NeedsVerificationCard[] = [
  {
    id: 'au-ixigo',
    name: 'ixigo AU Credit Card',
    issuer: 'AU Small Finance Bank',
    reason: 'Earn rate on ixigo bookings vs. other spends, train/flight cap structure, and reward redemption value need MITC verification.',
    officialSourceCandidates: [
      'https://www.aubank.in/credit-cards',
      'https://www.ixigo.com/credit-card',
    ],
  },
  {
    id: 'au-traverse',
    name: 'AU Traverse',
    issuer: 'AU Small Finance Bank',
    reason: 'Travel earn multiplier, lounge entitlements and point value not confirmed from official MITC.',
    officialSourceCandidates: ['https://www.aubank.in/credit-cards'],
  },
  {
    id: 'sbi-miles',
    name: 'SBI Card MILES',
    issuer: 'SBI',
    reason: 'Travel Credit earn rate, milestone benefits and Travel Credit rupee value require official SBI Card MILES MITC.',
    officialSourceCandidates: ['https://www.sbicard.com/en/personal/credit-cards/travel/sbi-card-miles.page'],
  },
  {
    id: 'sbi-miles-prime',
    name: 'SBI Card MILES PRIME',
    issuer: 'SBI',
    reason: 'PRIME tier earn / milestones / fee-waiver thresholds and Travel Credit value need official MITC.',
    officialSourceCandidates: ['https://www.sbicard.com/en/personal/credit-cards/travel/sbi-card-miles-prime.page'],
  },
  {
    id: 'icici-emirates-skywards',
    name: 'ICICI Emirates Skywards Sapphiro / Rubyx',
    issuer: 'ICICI',
    reason: 'Skywards Miles earn rate per ₹100 across categories and bonus on Emirates spends not confirmed from official ICICI / Emirates page.',
    officialSourceCandidates: [
      'https://www.icicibank.com/personal-banking/cards/credit-card/emirates-skywards-credit-card',
    ],
  },
  {
    id: 'icici-adani-one-signature',
    name: 'Adani One ICICI Signature',
    issuer: 'ICICI',
    reason: 'Adani Reward Points earn rates inside / outside Adani ecosystem and AdaniOne redemption value need official confirmation.',
    officialSourceCandidates: [
      'https://www.icicibank.com/personal-banking/cards/credit-card/adani-one-credit-card',
      'https://www.adanione.com/credit-card',
    ],
  },
  {
    id: 'icici-adani-one-platinum',
    name: 'Adani One ICICI Platinum',
    issuer: 'ICICI',
    reason: 'Platinum-tier earn rates and redemption values not yet sourced from official MITC.',
    officialSourceCandidates: [
      'https://www.icicibank.com/personal-banking/cards/credit-card/adani-one-credit-card',
    ],
  },
  {
    id: 'indusind-avios-infinite',
    name: 'IndusInd Avios Visa Infinite',
    issuer: 'IndusInd',
    reason: 'Avios earn per ₹100 and BA Executive Club transfer ratio + caps need official IndusInd Avios T&C.',
    officialSourceCandidates: ['https://www.indusind.com/in/en/personal/cards/credit-card.html'],
  },
  {
    id: 'indusind-crest',
    name: 'IndusInd Crest',
    issuer: 'IndusInd',
    reason: 'Reward Points earn structure and redemption catalogue values not confirmed from official MITC.',
    officialSourceCandidates: ['https://www.indusind.com/in/en/personal/cards/credit-card.html'],
  },
  {
    id: 'indusind-celesta',
    name: 'IndusInd Celesta',
    issuer: 'IndusInd',
    reason: 'Reward Points earn / milestone / fee-waiver and per-point value need official MITC.',
    officialSourceCandidates: ['https://www.indusind.com/in/en/personal/cards/credit-card.html'],
  },
  {
    id: 'axis-olympus',
    name: 'Axis Olympus',
    issuer: 'Axis',
    reason: 'Earn rates, milestone benefits and EDGE Reward / EDGE Miles structure not yet confirmed from Axis MITC.',
    officialSourceCandidates: ['https://www.axisbank.com/retail/cards/credit-card'],
  },
  {
    id: 'idfc-ashva',
    name: 'IDFC FIRST Ashva',
    issuer: 'IDFC First',
    reason: 'Reward Points earn per ₹150, accelerated category list and partner transfer values need official MITC.',
    officialSourceCandidates: ['https://www.idfcfirstbank.com/credit-card'],
  },
  {
    id: 'idfc-mayura',
    name: 'IDFC FIRST Mayura',
    issuer: 'IDFC First',
    reason: 'A placeholder Mayura entry exists in cards.ts — full earn matrix, exclusions and redemption value still need fresh MITC verification.',
    officialSourceCandidates: ['https://www.idfcfirstbank.com/credit-card/mayura-credit-card'],
  },
  {
    id: 'idfc-diamond-reserve',
    name: 'IDFC FIRST Diamond Reserve',
    issuer: 'IDFC First',
    reason: 'Reserve-tier earn / milestone / lounge & golf entitlements and per-point value need official MITC.',
    officialSourceCandidates: ['https://www.idfcfirstbank.com/credit-card'],
  },
];
