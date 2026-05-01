import type { LandingConfig } from "@/pages/CategoryLanding";

export const landingPages: LandingConfig[] = [
  {
    slug: "online-shopping",
    category: "online",
    title: "Best credit card for online shopping in India",
    metaTitle: "Best Credit Card for Online Shopping in India (2026)",
    metaDescription: "Compare the top Indian credit cards for online shopping on Amazon, Flipkart and Myntra. See real reward rates, caps and which card you already own gives the best return.",
    intro: "Online spends are the easiest place to leak rewards — most cards quietly cap or exclude wallet-loads, gift cards and certain merchants. SpendSmart compares the cards you already own against your actual spend to show which one wins this transaction.",
    bullets: [
      "Look for cards with a true online accelerator (5%+ on most e-commerce MCCs), not just a Amazon/Flipkart co-brand.",
      "Check the monthly cashback or points cap — many cards stop accelerating after ₹2,000–₹5,000.",
      "Verify wallet-loads and gift cards are not excluded; this is the most common silent exclusion.",
      "Co-brand cards (Amazon Pay ICICI, Flipkart Axis) win on their home merchant but lose on others.",
    ],
    faqs: [
      { q: "Which is the best credit card for Amazon in India?", a: "Amazon Pay ICICI gives 5% back to Prime members on Amazon and 1% elsewhere. If you spend across multiple sites, a flat-rate card like HDFC Millennia or Axis Ace can beat it overall." },
      { q: "Do online rewards apply to wallet top-ups?", a: "Usually no. Most issuers exclude wallet loads, gift cards, fuel and rent from accelerated reward categories. Always check your card's MITC." },
      { q: "How does SpendSmart calculate the best card?", a: "It applies your card's real category rate, monthly cap, exclusions and point conversion to your transaction amount, then ranks every card you own by net rupee value." },
    ],
  },
  {
    slug: "groceries",
    category: "groceries",
    title: "Best credit card for groceries in India",
    metaTitle: "Best Credit Card for Groceries in India (2026)",
    metaDescription: "Find the best credit card for grocery spends — supermarkets, BigBasket, Blinkit and Zepto. Compare reward rates, monthly caps and your own cards in seconds.",
    intro: "Grocery is one of the most consistent monthly spends, which makes it the highest-leverage category to optimise. A 1% difference on ₹15,000/month is ₹1,800 a year — every year.",
    bullets: [
      "Departmental store and supermarket MCCs are usually rewarded; quick-commerce apps may fall under 'online' instead.",
      "Cards with a grocery-specific accelerator (HDFC Swiggy, SBI Cashback for online groceries) often outperform flat-rate cards.",
      "Watch monthly grocery caps — some cards limit accelerated rewards to ₹4,000–₹8,000 of spend.",
      "BigBasket, Blinkit and Zepto can code differently — check your last statement to see which MCC your purchases hit.",
    ],
    faqs: [
      { q: "Which credit card gives the most rewards on groceries?", a: "It depends on whether you shop offline (DMart, Reliance Fresh) or via apps (Blinkit, BigBasket). SpendSmart compares both paths against the cards you already own." },
      { q: "Are quick-commerce apps treated as groceries?", a: "Sometimes. Blinkit and Zepto often code as online merchants rather than supermarkets, which means a different reward rate may apply." },
      { q: "Is there a monthly cap on grocery rewards?", a: "Most cards cap accelerated grocery rewards monthly. SpendSmart factors this in automatically when ranking your cards." },
    ],
  },
  {
    slug: "fuel",
    category: "fuel",
    title: "Best credit card for fuel in India",
    metaTitle: "Best Credit Card for Fuel in India (2026)",
    metaDescription: "Compare the best credit cards for petrol and diesel in India. Includes fuel surcharge waiver details, monthly caps and a calculator for your own cards.",
    intro: "Fuel is a special category in India: most cards exclude it from regular reward earnings but offer a 1% fuel surcharge waiver instead. A handful of co-brand cards (BPCL SBI, IndianOil HDFC) actually accelerate fuel — and that's where the real value lives.",
    bullets: [
      "Almost every card waives the 1% fuel surcharge between ₹400 and ₹4,000 per transaction.",
      "Co-brand fuel cards (BPCL, IndianOil, HPCL) can return 4–5% but only at their partner pumps.",
      "General-purpose cards usually do NOT earn reward points on fuel — check your card's exclusion list.",
      "If you spend over ₹5,000/month on fuel, a co-brand card almost always pays back its annual fee.",
    ],
    faqs: [
      { q: "Which is the best credit card for fuel in India?", a: "BPCL SBI Octane and IOCL HDFC are the top picks for accelerated fuel rewards. For mixed spends, a card with both a surcharge waiver and category rewards on other spends is often better overall." },
      { q: "Is fuel surcharge waiver the same as cashback?", a: "No. The waiver only refunds the 1% surcharge added at petrol pumps. Co-brand cards add reward points on top of the waiver." },
      { q: "Are EV charging spends rewarded?", a: "Most issuers code EV charging differently from petrol pumps, and rewards vary widely. Check your statement MCC before assuming a rate." },
    ],
  },
  {
    slug: "travel",
    category: "travel",
    title: "Best credit card for travel in India",
    metaTitle: "Best Credit Card for Travel & Flights in India (2026)",
    metaDescription: "Compare the best Indian travel credit cards for flights, hotels and transfer partners. See real value-per-point, transfer ratios and which of your cards wins.",
    intro: "Travel is where reward currencies matter most. A 1 RP card might be worth ₹0.25 on cashback but ₹0.50+ when transferred to a partner like Marriott or Singapore KrisFlyer. SpendSmart calculates the real per-rupee value across both spend and redemption.",
    bullets: [
      "Travel portals (Smartbuy, EazyDiner, Axis Travel Edge) often add a 5–10x multiplier on the base rate.",
      "Transfer partners (Marriott, Accor, Singapore Airlines) typically yield ₹0.50–₹1.20 per point.",
      "Foreign currency markups (FX fee) of 3.5% can wipe out reward value — premium cards drop this to 0–2%.",
      "Lounge access, travel insurance and concierge are real value, but only for frequent travellers.",
    ],
    faqs: [
      { q: "Which is the best credit card for international travel?", a: "Cards with low FX markup (HDFC Infinia, Axis Magnus, ICICI Emeralde) are best for foreign spend. SpendSmart's redeem optimiser shows which of your cards converts to the best partner." },
      { q: "Are hotel and flight bookings rewarded the same?", a: "Not always. Many cards reward portal bookings (Smartbuy, Travel Edge) at a much higher rate than direct hotel/airline bookings. Booking via the portal is almost always more rewarding." },
      { q: "How is value-per-point calculated?", a: "SpendSmart looks at every redemption path for a card — cashback, statement credit, voucher, transfer partner — and ranks them by real rupee value per point." },
    ],
  },
  {
    slug: "dining",
    category: "dining",
    title: "Best credit card for dining in India",
    metaTitle: "Best Credit Card for Dining & Restaurants in India (2026)",
    metaDescription: "Compare the best Indian credit cards for dining, Swiggy, Zomato and EazyDiner. See real reward rates, monthly caps and which card you own gives the best return.",
    intro: "Dining splits into three quietly different MCCs: physical restaurants, food-delivery apps and dining portals. The best card for one is rarely the best for all three.",
    bullets: [
      "Restaurant MCCs (5812/5814) are rewarded by most premium cards — typically 3–5x.",
      "Swiggy and Zomato often code as online merchants, not dining — check your statement.",
      "EazyDiner Prime via Axis can stack a flat 25% off with card rewards on partner restaurants.",
      "Co-brand cards (HDFC Swiggy, Kotak Zomato) win on their home app but underperform elsewhere.",
    ],
    faqs: [
      { q: "Which credit card gives the best dining rewards?", a: "For Swiggy: HDFC Swiggy. For restaurants: HDFC Diners Black or Axis Magnus. SpendSmart shows which one wins for the cards you actually hold." },
      { q: "Do food-delivery apps count as dining or online?", a: "Usually online. Swiggy and Zomato are coded as e-commerce by most acquirers, which means your dining accelerator may not apply." },
      { q: "Is there a cap on dining rewards?", a: "Many premium cards cap dining accelerators (e.g., ₹5,000 cashback/month). SpendSmart factors this in automatically." },
    ],
  },
];
