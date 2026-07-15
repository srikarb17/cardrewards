// Curated pairs used to power the /compare picker chips, the "more comparisons"
// footer on each pair page, and the prerendered/sitemapped compare URLs.
// Each pair is stored in alphabetical order so the canonical URL matches directly.
//
// Kept alias-free (no `@/` imports) so scripts/prerender-seo.ts can import it
// relatively at build time without pulling in card data.

type Pair = readonly [string, string];

function s(a: string, b: string): Pair {
  return [a, b].sort() as unknown as Pair;
}

export const popularComparisons: Pair[] = [
  s("sbi-cashback", "axis-ace"),
  s("sbi-cashback", "icici-amazon-pay"),
  s("axis-ace", "icici-amazon-pay"),
  s("sbi-cashback", "bob-cashback"),
  s("hdfc-millennia", "sbi-cashback"),
  s("hdfc-millennia", "axis-ace"),
  s("hdfc-millennia", "sbi-simply-click"),
  s("hsbc-live-plus", "axis-ace"),
  s("hsbc-live-plus", "sbi-cashback"),
  s("axis-cashback", "sbi-cashback"),
  s("hdfc-infinia", "axis-magnus"),
  s("hdfc-infinia", "icici-emeralde-private"),
  s("hdfc-diners-black", "hdfc-infinia"),
  s("axis-magnus", "icici-emeralde-private"),
  s("hdfc-infinia", "sc-ultimate"),
  s("axis-reserve", "hdfc-infinia"),
  s("amex-platinum-travel", "axis-atlas"),
  s("axis-atlas", "hsbc-travelone"),
  s("axis-atlas", "axis-horizon"),
  s("axis-atlas", "hdfc-regalia-gold"),
  s("hsbc-travelone", "axis-horizon"),
  s("scapia-federal", "niyo-global"),
  s("axis-olympus", "axis-atlas"),
  s("hdfc-regalia-gold", "axis-select"),
  s("sbi-prime", "sbi-elite"),
  s("hdfc-regalia", "hdfc-regalia-gold"),
  s("icici-coral", "icici-rubyx"),
  s("hdfc-tata-neu-infinity", "sbi-cashback"),
  s("kiwi-rupay", "axis-supermoney-rupay"),
  s("hdfc-tata-neu-plus", "hdfc-tata-neu-infinity"),
  s("jupiter-edge-plus", "kiwi-rupay"),
  s("hdfc-upi-rupay", "kiwi-rupay"),
  s("hdfc-swiggy", "hdfc-swiggy-blck"),
  s("hdfc-swiggy-blck", "indusind-eazy-diner"),
  s("axis-flipkart", "icici-amazon-pay"),
  s("hdfc-millennia", "axis-flipkart"),
  s("sbi-irctc", "hdfc-irctc"),
  s("sbi-irctc-premier", "hdfc-irctc"),
  s("bob-irctc", "sbi-irctc"),
  s("sbi-bpcl-octane", "icici-hpcl-super-saver"),
  s("hdfc-indianoil", "axis-indian-oil"),
  s("hdfc-phonepe-ultimo", "sbi-phonepe-select-black"),
];
