import { Link } from "react-router-dom";
import { useSeo } from "@/hooks/useSeo";

export default function Methodology() {
  useSeo({
    title: "How SpendSmart works | Methodology",
    description: "How SpendSmart calculates credit card rewards, where our data comes from, what we don't do, and the limits of our estimates.",
    canonicalPath: "/methodology",
  });

  return (
    <div className="min-h-screen bg-background pt-20 pb-16 px-5 sm:px-8">
      <article className="max-w-3xl mx-auto premium-card-elevated p-8 sm:p-12 prose prose-neutral dark:prose-invert prose-headings:font-display prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-li:text-muted-foreground prose-a:text-foreground">
        <p className="section-label !mb-2">About</p>
        <h1 className="!mt-0">How SpendSmart works</h1>
        <p className="text-xs uppercase tracking-wide !text-muted-foreground">Our methodology, sources, and limits</p>

        <h2>How we rank your cards</h2>
        <p>
          SpendSmart is a calculator, not a marketplace. You tell us which cards you own, and we rank them by estimated reward value for a given spend.
        </p>
        <p>
          For each card and transaction, we look at:
        </p>
        <ul>
          <li><strong>Earn rate</strong> — the published cashback percentage or points-per-rupee for that merchant category.</li>
          <li><strong>Caps</strong> — monthly or quarterly limits set by the issuer. We flag when a cap is hit.</li>
          <li><strong>Exclusions</strong> — categories where a card explicitly earns nothing (wallet loads, insurance, fuel, etc.).</li>
          <li><strong>Redemption value</strong> — for points cards, we show both statement-credit value and travel-redemption value where available.</li>
        </ul>
        <p>
          The result is a rupee estimate, not a guarantee. It is meant to help you choose between cards you already hold, not to persuade you to apply for a new one.
        </p>

        <h2>Where our data comes from</h2>
        <p>
          Card data is compiled from official issuer documents — Most Important Terms &amp; Conditions (MITC), product pages, and reward-program terms — and cross-checked against established Indian credit-card sources.
        </p>
        <p>
          Each card in our database stores:
        </p>
        <ul>
          <li>a source link to the official document we used;</li>
          <li>a last-verified date so you know how fresh the data is.</li>
        </ul>
        <p>
          We review and update rates regularly, but issuers change terms without notice. Always confirm the current rate on your card issuer's portal before a large transaction.
        </p>

        <h2>What &ldquo;estimated&rdquo; means</h2>
        <p>
          Not all rewards are created equal, and not all can be pinned to an exact rupee value.
        </p>
        <ul>
          <li><strong>Cashback and statement credit</strong> — these are usually fixed by the bank. When we label a value as verified, it means the issuer publishes the rate directly.</li>
          <li><strong>Airline and hotel transfers</strong> — these are estimates. The actual rupee value depends on the route, cabin class, award availability, taxes, and whether the issuer has recently devalued its transfer ratio. We label these clearly as estimated and explain the assumptions.</li>
          <li><strong>Milestone bonuses</strong> — we show them as conditional footnotes, not included in the main estimate, because they depend on annual spend thresholds you may or may not meet.</li>
        </ul>

        <h2>What we don&apos;t do</h2>
        <ul>
          <li><strong>No ads, no affiliate links, no paid placements.</strong> We do not earn a commission if you apply for a card. Our ranking is based solely on published rates.</li>
          <li><strong>We do not sell your data.</strong> We collect as little as possible. Your card selections are stored only in your browser and never leave your device unless you explicitly submit feedback.</li>
          <li><strong>We are not a bank or a financial advisor.</strong> SpendSmart is a free research tool. We do not issue cards, process payments, or give investment advice.</li>
        </ul>

        <h2>Limitations</h2>
        <ul>
          <li><strong>Reward caps are monthly or quarterly.</strong> Our per-transaction estimate assumes you have not yet used the cap in the current cycle. If you have, the actual reward will be lower.</li>
          <li><strong>Merchant category codes (MCC) matter.</strong> A merchant may be classified differently than you expect. We use standard category mappings, but the actual MCC at checkout can vary.</li>
          <li><strong>Some cards and redemption guides are still being added.</strong> If a card is missing, you can request it. If a redemption mapping is incomplete, we will say so.</li>
          <li><strong>We do not model issuer-specific promotions.</strong> Limited-time offers, regional spend challenges, and partner discounts are not included in our base rates.</li>
        </ul>

        <h2>Found something wrong?</h2>
        <p>
          Card data changes constantly, and we may miss an update. If a rate looks off, you can report it directly from any spend result — look for the &ldquo;Reward looks wrong?&rdquo; link next to the estimate.
        </p>
        <p>
          If your card is not in our database yet, use the request form in the card picker or write to <a href="mailto:hello@bsrikar.com">hello@bsrikar.com</a>.
        </p>
        <p>
          We review every submission and update the database as soon as we can verify the change.
        </p>
      </article>
    </div>
  );
}
