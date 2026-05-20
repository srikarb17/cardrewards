import { useSeo } from "@/hooks/useSeo";
import SiteFooter from "@/components/SiteFooter";

const LAST_UPDATED = "May 20, 2026";

export default function Terms() {
  useSeo({
    title: "Terms of Use | SpendSmart",
    description: "Terms of use for SpendSmart — a free Indian credit card rewards research tool. Not financial advice.",
    canonicalPath: "/terms",
  });

  return (
    <>
      <div className="min-h-screen bg-background pt-20 pb-16 px-5 sm:px-8">
        <article className="max-w-3xl mx-auto premium-card-elevated p-8 sm:p-12 prose prose-neutral dark:prose-invert prose-headings:font-display prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-li:text-muted-foreground prose-a:text-foreground">
          <p className="section-label !mb-2">Legal</p>
          <h1 className="!mt-0">Terms of Use</h1>
          <p className="text-xs uppercase tracking-wide !text-muted-foreground">Last updated: {LAST_UPDATED}</p>

          <h2>Research tool, not financial advice</h2>
          <p>SpendSmart is a free research and comparison tool for Indian credit card rewards. It is <strong>not</strong> financial, tax or investment advice. Always verify reward terms with your card issuer before making a decision.</p>

          <h2>Estimates, not guarantees</h2>
          <p>All reward rates, points values and cashback amounts shown are <strong>estimates</strong> based on published Most Important Terms &amp; Conditions (MITC). Actual rewards depend on the merchant category code (MCC), billing cycle, monthly caps, exclusions, regional offers and ongoing issuer changes. We update card data regularly but cannot guarantee accuracy.</p>

          <h2>No warranty</h2>
          <p>SpendSmart is provided "as is", free of charge, without any warranty of any kind. We are not liable for any decision, gain, loss or damage arising from use of the tool.</p>

          <h2>Corrections</h2>
          <p>Card data may contain errors. If you spot one, use the in-app feedback button or write to <a href="mailto:hello@bsrikar.com">hello@bsrikar.com</a> and we will review.</p>

          <h2>Acceptable use</h2>
          <p>Do not attempt to scrape, overload or reverse-engineer the service. Do not submit anyone else's personal or financial data through the feedback form.</p>

          <h2>Governing law</h2>
          <p>These terms are governed by the laws of India. Any dispute is subject to the exclusive jurisdiction of the courts of Bengaluru, Karnataka.</p>
        </article>
      </div>
      <SiteFooter />
    </>
  );
}
