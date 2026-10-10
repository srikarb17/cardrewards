import type { LandingConfig } from "@/pages/CategoryLanding";

export const landingPages: LandingConfig[] = [
  {
    slug: "online-shopping",
    category: "online",
    title: "Best credit card for online shopping in India",
    metaTitle: "Best Credit Card for Online Shopping in India (2026)",
    metaDescription:
      "Compare top Indian credit cards for online shopping on Amazon, Flipkart and Myntra. See real reward rates, caps and which of your cards wins.",
    intro:
      "Online spends are the easiest place to leak rewards — most cards quietly cap or exclude wallet-loads, gift cards and certain merchants. SpendSmart compares the cards you already own against your actual spend to show which one wins this transaction.",
    bullets: [
      "Look for cards with a true online accelerator (5%+ on most e-commerce MCCs), not just an Amazon/Flipkart co-brand.",
      "Check the monthly cashback or points cap — many cards stop accelerating after ₹2,000–₹5,000.",
      "Verify wallet-loads and gift cards are not excluded; this is the most common silent exclusion.",
      "Co-brand cards (Amazon Pay ICICI, Flipkart Axis) win on their home merchant but lose on others.",
    ],
    topPicks: [
      { card: "Amazon Pay ICICI", rate: "5% on Amazon (Prime), 1% elsewhere", fee: "Lifetime free", bestFor: "Amazon-heavy buyers with Prime" },
      { card: "Flipkart Axis Bank", rate: "5% on Flipkart, 4% on partner merchants, 1.5% rest", fee: "₹500 + GST", bestFor: "Flipkart, Myntra, Cleartrip regulars" },
      { card: "HDFC Millennia", rate: "5% on 20+ partner sites, 1% rest", fee: "₹1,000 + GST", bestFor: "Multi-merchant online buyers" },
      { card: "Axis ACE", rate: "5% bill-pay via Google Pay, 4% Swiggy/Zomato/Ola, 2% all else", fee: "₹499 + GST", bestFor: "Bill-pay + mixed online spend" },
      { card: "SBI Cashback", rate: "5% on all online spends, 1% offline", fee: "₹999 + GST", bestFor: "Broadest online accelerator with no merchant lock-in" },
    ],
    sections: [
      {
        heading: "How online cards earn (and where they quietly stop)",
        body:
          "Almost every Indian online accelerator stops earning at a monthly cap — Amazon Pay ICICI is uncapped but most others cap between ₹2,000 and ₹5,000 of cashback per month. Once you breach the cap, the card reverts to the base rate (often 1%) and a flat-rate card silently becomes the better choice. SpendSmart tracks this month-by-month so the ranking changes as you spend.",
      },
      {
        heading: "Co-brand vs flat-rate: which actually wins",
        body:
          "Co-brand cards (Amazon Pay ICICI, Flipkart Axis, Tata Neu HDFC) post the highest headline rate on their home merchant but earn close to 1% everywhere else. If more than ~70% of your online spend goes to one merchant, the co-brand wins. Otherwise, a flat 5% online card like SBI Cashback usually nets more rupees over a year, even after the annual fee.",
      },
      {
        heading: "The exclusions that bite",
        body:
          "Wallet top-ups (Paytm, Mobikwik, Amazon Pay balance), gift-card purchases on the merchant's own site, rent payments, government services and education fees are excluded by almost every issuer's online accelerator. SBI explicitly excludes 1Pay/Razorpay redirects; HDFC excludes EMI conversions; Axis ACE excludes anything not coded as a recognised partner. Always assume an exclusion until your statement proves otherwise.",
      },
    ],
    faqs: [
      { q: "Which is the best credit card for Amazon in India?", a: "Amazon Pay ICICI gives 5% back to Prime members on Amazon and 1% elsewhere. If you spend across multiple sites, a flat-rate card like SBI Cashback (5% on all online) or HDFC Millennia can beat it overall." },
      { q: "Do online rewards apply to wallet top-ups?", a: "Usually no. Most issuers exclude wallet loads, gift cards, fuel and rent from accelerated reward categories. Always check your card's MITC (Most Important Terms & Conditions)." },
      { q: "Is there an online cashback cap?", a: "Yes. SBI Cashback caps online cashback at ₹2,000 per statement cycle (₹4,000 aggregate with offline), HDFC Millennia at ₹1,000/month, Axis ACE at ₹500/month per category. Amazon Pay ICICI is uncapped on Amazon." },
      { q: "Are EMI online purchases rewarded?", a: "Most cards exclude EMI conversions from the accelerated online rate. The transaction earns base rate (usually 1%) or nothing at all." },
      { q: "How does SpendSmart calculate the best card?", a: "It applies your card's real category rate, monthly cap, exclusions and point conversion to your transaction amount, then ranks every card you own by net rupee value." },
    ],
    related: ["dining", "groceries", "travel"],
  },
  {
    slug: "groceries",
    category: "groceries",
    title: "Best credit card for groceries in India",
    metaTitle: "Best Credit Card for Groceries in India (2026)",
    metaDescription:
      "Find the best credit card for grocery spends — supermarkets, BigBasket, Blinkit and Zepto. Compare reward rates, monthly caps and your own cards in seconds.",
    intro:
      "Grocery is one of the most consistent monthly spends, which makes it the highest-leverage category to optimise. A 1% difference on ₹15,000/month is ₹1,800 a year — every year.",
    bullets: [
      "Departmental store and supermarket MCCs are usually rewarded; quick-commerce apps may fall under 'online' instead.",
      "Cards with a grocery-specific accelerator (HDFC Swiggy, SBI Cashback for online groceries) often outperform flat-rate cards.",
      "Watch monthly grocery caps — some cards limit accelerated rewards to ₹4,000–₹8,000 of spend.",
      "BigBasket, Blinkit and Zepto can code differently — check your last statement to see which MCC your purchases hit.",
    ],
    topPicks: [
      { card: "HDFC Swiggy", rate: "10% on Swiggy (incl. Instamart), 5% on online merchants", fee: "₹500 + GST", bestFor: "Instamart-first quick-commerce buyers" },
      { card: "SBI Cashback", rate: "5% on online groceries (BigBasket, Blinkit, Zepto)", fee: "₹999 + GST", bestFor: "Online grocery across all apps" },
      { card: "Axis ACE", rate: "4% on Swiggy / Zomato / Ola, 2% on all other spends", fee: "₹499 + GST", bestFor: "Mixed quick-commerce + delivery" },
      { card: "Amazon Pay ICICI", rate: "5% on Amazon Fresh (Prime), 1% elsewhere", fee: "Lifetime free", bestFor: "Amazon Fresh subscribers" },
      { card: "HDFC Millennia", rate: "5% on BigBasket among 20+ partners, 1% rest", fee: "₹1,000 + GST", bestFor: "BigBasket regulars wanting wider partner list" },
    ],
    sections: [
      {
        heading: "Offline vs online groceries — they're different categories",
        body:
          "Almost no Indian card has a true offline-grocery accelerator anymore. DMart, Reliance Fresh and More usually code under MCC 5411 (grocery stores) but only earn the base rate on most cards. The real reward action is online: SBI Cashback gives a flat 5% on every online grocery transaction, while HDFC Swiggy gives 10% on Instamart. If you split your grocery between offline and online, optimise the online half.",
      },
      {
        heading: "How quick-commerce apps actually code",
        body:
          "Blinkit (now Zomato) and Zepto are typically coded as online merchants (MCC 5999 or 5411 depending on the acquirer). Instamart sits under the Swiggy umbrella and earns Swiggy's category rate. BigBasket usually codes as 5411 (grocery) for online cards but as 'partner merchant' on Millennia. The fastest way to know: check the MCC on your last statement before assuming any rate.",
      },
      {
        heading: "When the grocery accelerator stops paying",
        body:
          "SBI Cashback earns 5% on eligible online spending, capped at ₹2,000 per statement cycle for the online bucket. This corresponds to ₹40,000 of eligible online spending, subject to the ₹4,000 aggregate cashback cap and excluded MCCs. HDFC Swiggy caps Instamart's 10% at ₹1,500 in cashback equivalent per month. Axis ACE's 4% Swiggy rate caps at ₹500. Once capped, the card reverts to 1% and the ranking flips. SpendSmart applies the issuer's published cap to this estimate. It cannot know how much of your current statement-cycle or monthly cap you have already used unless you enter your cycle-to-date spending.",
      },
    ],
    faqs: [
      { q: "Which credit card gives the most rewards on groceries?", a: "It depends on whether you shop offline (DMart, Reliance Fresh) or via apps (Blinkit, BigBasket, Instamart). For online groceries, SBI Cashback or HDFC Swiggy lead. SpendSmart compares both paths against the cards you already own." },
      { q: "Are quick-commerce apps treated as groceries?", a: "Sometimes. Blinkit and Zepto often code as online merchants rather than supermarkets, which means a different reward rate may apply." },
      { q: "Is there a monthly cap on grocery rewards?", a: "Most cards cap accelerated grocery rewards monthly — typically ₹500 to ₹5,000 in cashback. SpendSmart applies the issuer's published cap to this estimate. It cannot know how much of your current statement-cycle or monthly cap you have already used unless you enter your cycle-to-date spending." },
      { q: "Are DMart and Reliance Fresh rewarded?", a: "Both code as MCC 5411 (grocery) but most cards no longer offer an accelerated rate on offline groceries. You earn base rate (usually 1%)." },
      { q: "Do UPI grocery payments earn rewards?", a: "Only on a handful of RuPay credit cards on UPI (e.g., HDFC RuPay variants). Most Visa/Mastercard credit-card grocery spends via UPI earn nothing." },
    ],
    related: ["online-shopping", "dining", "fuel"],
  },
  {
    slug: "fuel",
    category: "fuel",
    title: "Best credit card for fuel in India",
    metaTitle: "Best Credit Card for Fuel in India (2026)",
    metaDescription:
      "Compare the best credit cards for petrol and diesel in India. Includes fuel surcharge waiver details, monthly caps and a calculator for your own cards.",
    intro:
      "Fuel is a special category in India: most cards exclude it from regular reward earnings but offer a 1% fuel surcharge waiver instead. A handful of co-brand cards (BPCL SBI, IndianOil HDFC) actually accelerate fuel — and that's where the real value lives.",
    bullets: [
      "Almost every card waives the 1% fuel surcharge between ₹400 and ₹4,000 per transaction.",
      "Co-brand fuel cards (BPCL, IndianOil, HPCL) can return 4–5% but only at their partner pumps.",
      "General-purpose cards usually do NOT earn reward points on fuel — check your card's exclusion list.",
      "If you spend over ₹5,000/month on fuel, a co-brand card almost always pays back its annual fee.",
    ],
    topPicks: [
      { card: "BPCL SBI Octane", rate: "7.25% value-back at BPCL pumps", fee: "₹1,499 + GST", bestFor: "Heavy BPCL drivers (₹5K+/month)" },
      { card: "IndianOil HDFC", rate: "5% on IOCL fuel + 5% on groceries/bill-pay", fee: "₹500 + GST", bestFor: "IOCL drivers with mixed spend" },
      { card: "ICICI HPCL Coral", rate: "2.5% back at HPCL + surcharge waiver", fee: "₹199 + GST", bestFor: "HPCL drivers, low-fee option" },
      { card: "IDFC FIRST Power+", rate: "6.5% on HPCL, 5% on groceries/utilities", fee: "₹499 + GST", bestFor: "HPCL drivers wanting a broader rewards card" },
      { card: "Axis Magnus / Atlas / Reserve", rate: "No fuel accelerator, but no spend exclusion either", fee: "Premium tier", bestFor: "Already-premium holders not optimising fuel" },
    ],
    sections: [
      {
        heading: "The 1% surcharge waiver, decoded",
        body:
          "Every fuel transaction in India attaches a 1% surcharge at the petrol pump. Almost every credit card waives this between ₹400 and ₹4,000 per transaction (sometimes higher on premium cards), capped at ₹100–₹400 per month. The waiver is a refund of the surcharge, not cashback on the fuel itself — they're different things, and most general-purpose cards stop there.",
      },
      {
        heading: "Why most cards earn ZERO points on fuel",
        body:
          "Fuel is one of the most commonly excluded categories from reward earning in India. HDFC Infinia, ICICI Emeralde, Axis Magnus, SBI Elite — none of them earn base reward points on fuel transactions. The MITC document for each card lists fuel under 'spend categories not eligible for reward points'. Co-brand fuel cards are the only general path to actual fuel rewards.",
      },
      {
        heading: "Break-even math: when a fuel co-brand pays for itself",
        body:
          "A BPCL SBI Octane gives roughly 6% incremental value over a no-fuel-reward card. Annual fee is ₹1,499. Break-even: ₹25,000/year of BPCL fuel — about ₹2,100/month. Below that, a no-annual-fee card with just the surcharge waiver is better. Above it, the co-brand wins. SpendSmart's calculator handles the fee amortisation automatically.",
      },
    ],
    faqs: [
      { q: "Which is the best credit card for fuel in India?", a: "BPCL SBI Octane and IndianOil HDFC are the top picks for accelerated fuel rewards. For mixed spends, a card with both a surcharge waiver and category rewards on other spends is often better overall." },
      { q: "Is fuel surcharge waiver the same as cashback?", a: "No. The waiver only refunds the 1% surcharge added at petrol pumps. Co-brand cards add reward points on top of the waiver." },
      { q: "Are EV charging spends rewarded?", a: "Most issuers code EV charging differently from petrol pumps (often as utilities or merchant services), and rewards vary widely. Check your statement MCC before assuming a rate." },
      { q: "Does the surcharge waiver have a cap?", a: "Yes — most cards cap the waiver between ₹100 and ₹400 per statement cycle. The transaction-size eligible window is typically ₹400 to ₹4,000." },
      { q: "Can I use UPI on a credit card for fuel?", a: "Only on RuPay credit cards linked to UPI, and even then most fuel rewards rules still apply. Visa/Mastercard credit cards cannot be used via UPI at pumps." },
    ],
    related: ["travel", "groceries", "online-shopping"],
  },
  {
    slug: "travel",
    category: "travel",
    title: "Best credit card for travel in India",
    metaTitle: "Best Credit Card for Travel & Flights in India (2026)",
    metaDescription:
      "Compare the best Indian travel credit cards for flights, hotels and transfer partners. See value-per-point and which of your cards wins.",
    intro:
      "Travel is where reward currencies matter most. A 1 RP card might be worth ₹0.25 on cashback but ₹0.50+ when transferred to a partner like Marriott or Singapore KrisFlyer. SpendSmart calculates the real per-rupee value across both spend and redemption.",
    bullets: [
      "Travel portals (Smartbuy, Axis Travel Edge, ixigo) often add a 5–10x multiplier on the base rate.",
      "Transfer partners (Marriott, Accor, Singapore Airlines) typically yield ₹0.50–₹1.20 per point.",
      "Foreign currency markups (FX fee) of 3.5% can wipe out reward value — premium cards drop this to 0–2%.",
      "Lounge access, travel insurance and concierge are real value, but only for frequent travellers.",
    ],
    topPicks: [
      { card: "HDFC Infinia", rate: "10x on Smartbuy (33%+ value), unlimited lounge", fee: "₹12,500 + GST", bestFor: "Heavy travellers using Smartbuy for hotels/flights" },
      { card: "Axis Atlas", rate: "5x EDGE Miles on travel, 2x on everything else", fee: "₹5,000 + GST", bestFor: "Frequent flyers with airline transfer needs" },
      { card: "ICICI Emeralde Private Metal", rate: "6 points/₹200, 1.5% FX, Taj Epicure", fee: "₹12,499 + GST", bestFor: "International spend + Taj/IHCL nights" },
      { card: "American Express Platinum Travel", rate: "Free vouchers at ₹1.9L and ₹4L milestones", fee: "₹5,000 + GST", bestFor: "Predictable annual spenders" },
      { card: "IndusInd Avios Visa Infinite", rate: "6 Avios per ₹200 at preferred destinations", fee: "Mid-premium", bestFor: "Qatar Airways / British Airways flyers" },
    ],
    sections: [
      {
        heading: "Spend-side vs redeem-side value",
        body:
          "A travel card's headline 'reward rate' only tells half the story. A card earning 3 points per ₹200 looks weaker than one earning 4 — until you discover the first card's points convert to airline miles at 1:1 (₹0.50 each) and the second only to vouchers at ₹0.20. The honest comparison is rupees-in-your-pocket per ₹1 spent, after redemption. SpendSmart's redeem optimiser shows this for every card-redemption pair.",
      },
      {
        heading: "The portal multiplier most people miss",
        body:
          "HDFC Smartbuy, Axis Travel Edge and ICICI iShop apply 5–10x multipliers on hotels and flights booked through them — not just lounge perks. On HDFC Infinia, a ₹50,000 hotel booking via Smartbuy earns 16,500 points (worth roughly ₹16,500 when redeemed on Smartbuy itself). The same booking direct earns 1,650 points. The portal almost always wins, even if you have to refund and rebook.",
      },
      {
        heading: "Forex markup: the silent tax on international travel",
        body:
          "A 3.5% FX markup on $1,000 of international spend is ₹3,000 — almost always more than the rewards you earn back. Premium cards drop this to 2% (HDFC Infinia), 1.5% (ICICI Emeralde Private Metal) or 0% (Axis Burgundy Private). For frequent overseas travellers, a low-FX card is almost always more valuable than chasing the highest reward rate.",
      },
    ],
    faqs: [
      { q: "Which is the best credit card for international travel?", a: "Cards with low FX markup (HDFC Infinia at 2%, Axis Magnus at 2%, ICICI Emeralde Private Metal at 1.5%) are best for foreign spend. SpendSmart's redeem optimiser shows which of your cards converts to the best partner." },
      { q: "Are hotel and flight bookings rewarded the same?", a: "Not always. Many cards reward portal bookings (Smartbuy, Travel Edge) at a much higher rate than direct hotel/airline bookings. Booking via the portal is almost always more rewarding." },
      { q: "How is value-per-point calculated?", a: "SpendSmart looks at every redemption path for a card — cashback, statement credit, voucher, transfer partner — and ranks them by real rupee value per point." },
      { q: "Are airline transfer partners worth it?", a: "Often yes — 1 HDFC Reward Point transferred to Marriott Bonvoy or Singapore KrisFlyer can be worth ₹0.50 to ₹1.20, versus ₹0.30 on cashback. But transfers are irreversible, so verify the redemption availability first." },
      { q: "Do railway and Uber rides count as travel?", a: "Generally no. Cab rides (Uber, Ola) and IRCTC bookings code as services or e-commerce, not 'travel' for accelerator purposes. Check your card's category mapping." },
    ],
    related: ["dining", "online-shopping", "fuel"],
  },
  {
    slug: "dining",
    category: "dining",
    title: "Best credit card for dining in India",
    metaTitle: "Best Credit Card for Dining & Restaurants in India (2026)",
    metaDescription:
      "Compare the best Indian credit cards for dining, Swiggy, Zomato and EazyDiner. See real reward rates, monthly caps and which card you own gives the best return.",
    intro:
      "Dining splits into three quietly different MCCs: physical restaurants, food-delivery apps and dining portals. The best card for one is rarely the best for all three.",
    bullets: [
      "Restaurant MCCs (5812/5814) are rewarded by most premium cards — typically 3–5x.",
      "Swiggy and Zomato often code as online merchants, not dining — check your statement.",
      "EazyDiner Prime via Axis can stack a flat 25% off with card rewards on partner restaurants.",
      "Co-brand cards (HDFC Swiggy, RBL Zomato) win on their home app but underperform elsewhere.",
    ],
    topPicks: [
      { card: "HDFC Swiggy", rate: "10% on Swiggy, 5% on online merchants, 1% rest", fee: "₹500 + GST", bestFor: "Swiggy regulars (food + Instamart + Dineout)" },
      { card: "HDFC Diners Black", rate: "2x on weekend dining + 10x via Smartbuy", fee: "₹10,000 + GST", bestFor: "Premium dining at standalone restaurants" },
      { card: "Axis Magnus / Atlas", rate: "5 EDGE Miles per ₹100 on dining (Atlas)", fee: "₹5,000+ + GST", bestFor: "Restaurant-heavy spenders" },
      { card: "Swiggy HDFC (UPI variant)", rate: "5% on UPI dining transactions", fee: "Low-fee", bestFor: "UPI-first dine-in users" },
      { card: "EazyDiner Indusind", rate: "Stacks 25% EazyDiner discount + card rewards", fee: "Mid-tier", bestFor: "Frequent EazyDiner partner-restaurant users" },
    ],
    sections: [
      {
        heading: "Three MCCs masquerading as one category",
        body:
          "When you say 'dining', issuers see three things. Standalone restaurants code as MCC 5812/5814 and get the dining accelerator on premium cards. Food-delivery apps (Swiggy, Zomato) usually code as e-commerce (MCC 5999) and only earn the online rate. Dining portals (EazyDiner, Dineout) split the bill into a portal fee + restaurant charge — each leg can earn at a different rate. The 'best dining card' depends on which MCC dominates your spend.",
      },
      {
        heading: "Swiggy and Zomato co-brand math",
        body:
          "HDFC Swiggy at 10% on Swiggy beats almost everything for delivery, but caps at roughly ₹1,500/month equivalent. Above the cap it reverts to 1%. For someone spending ₹20,000/month on Swiggy, the first ₹15,000 earns 10% and the rest earns 1% — the effective rate is closer to 7.5%. SpendSmart applies the issuer's published cap to this estimate. It cannot know how much of your current statement-cycle or monthly cap you have already used unless you enter your cycle-to-date spending.",
      },
      {
        heading: "Stacking discounts: the often-overlooked tier",
        body:
          "EazyDiner Prime offers up to 50% off at partner restaurants, and the discount stacks with card rewards (the card earns on the discounted bill). Magicpin and Zomato Gold work similarly. The 'effective discount' for a dinner can be 25% (portal) + 5% (card) = ~30% off, which dwarfs any pure card-reward play. SpendSmart's dining model only factors card rewards; remember to layer the portal discount separately.",
      },
    ],
    faqs: [
      { q: "Which credit card gives the best dining rewards?", a: "For Swiggy delivery: HDFC Swiggy at 10%. For weekend restaurant dining: HDFC Diners Black or Axis Magnus / Atlas. SpendSmart shows which one wins for the cards you actually hold." },
      { q: "Do food-delivery apps count as dining or online?", a: "Usually online. Swiggy and Zomato are coded as e-commerce by most acquirers, which means your dining accelerator may not apply." },
      { q: "Is there a cap on dining rewards?", a: "Many premium cards cap dining accelerators (e.g., ₹5,000 cashback/month, or 10,000 RP). HDFC Swiggy caps at ~₹1,500 cashback/month. SpendSmart applies the issuer's published cap to this estimate. It cannot know how much of your current statement-cycle or monthly cap you have already used unless you enter your cycle-to-date spending." },
      { q: "Does EazyDiner Prime work with any card?", a: "The 25–50% discount applies regardless of card. The IndusInd EazyDiner co-brand simply makes Prime free and gives bonus rewards on top." },
      { q: "Are bar tabs and pubs treated as dining?", a: "Usually yes — MCC 5813 (drinking places) is grouped with restaurants on most card accelerators. Hotel-restaurant bills sometimes code as 'hotel' instead and earn the travel rate." },
    ],
    related: ["online-shopping", "travel", "groceries"],
  },
];
