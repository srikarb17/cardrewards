import { useSeo } from "@/hooks/useSeo";


const LAST_UPDATED = "May 20, 2026";

export default function Privacy() {
  useSeo({
    title: "Privacy Policy | SpendSmart",
    description: "How SpendSmart handles your data: what we collect, what we don't, and your rights under India's DPDPA.",
    canonicalPath: "/privacy",
  });

  return (

      <div className="min-h-screen bg-background pt-20 pb-16 px-5 sm:px-8">
        <article className="max-w-3xl mx-auto premium-card-elevated p-8 sm:p-12 prose prose-neutral dark:prose-invert prose-headings:font-display prose-headings:text-foreground prose-p:text-muted-foreground prose-strong:text-foreground prose-li:text-muted-foreground prose-a:text-foreground">
          <p className="section-label !mb-2">Legal</p>
          <h1 className="!mt-0">Privacy Policy</h1>
          <p className="text-xs uppercase tracking-wide !text-muted-foreground">Last updated: {LAST_UPDATED}</p>

          <p>SpendSmart is a free research tool that helps Indian credit card holders compare reward value. We are designed to collect as little data as possible.</p>

          <h2>What we collect</h2>
          <ul>
            <li><strong>Email address</strong>. Only if you submit feedback or sign in as an admin.</li>
            <li><strong>Anonymous analytics events</strong>. A per-session id and the pages you view. No name, no IP storage, no advertising IDs.</li>
            <li><strong>Owned-card selections</strong>. Stored only in your browser's localStorage. They never leave your device.</li>
          </ul>

          <h2>What we never collect</h2>
          <p>SpendSmart never accepts or stores card numbers, CVV, OTP, PIN, account numbers or banking credentials. Our feedback form actively rejects 12-digit numeric strings to prevent accidental disclosure.</p>

          <h2>Third parties</h2>
          <p>We use a managed backend (Lovable Cloud) for authentication and database storage. We do not run advertising trackers, retargeting pixels or third-party analytics.</p>

          <h2>Your rights (DPDPA)</h2>
          <p>Under India's Digital Personal Data Protection Act you may request access to, correction of, or deletion of any personal data we hold about you. Write to <a href="mailto:bsrikar15@gmail.com">bsrikar15@gmail.com</a> and we will respond within 30 days.</p>

          <h2>Cookies & storage</h2>
          <ul>
            <li><strong>localStorage</strong>. Your theme preference and the cards you own.</li>
            <li><strong>sessionStorage</strong>. A short-lived anonymous analytics session id.</li>
            <li><strong>Auth cookie</strong>. Only set when an admin signs in.</li>
          </ul>
          <p>Optional cycle-to-date spending and base-cashback amounts are processed only in your browser for the current calculation. SpendSmart does not save these values or send them to its backend or analytics.</p>

          <h2>Changes</h2>
          <p>If we update this policy we will revise the "Last updated" date above. Material changes will be highlighted on the homepage.</p>
        </article>
      </div>


  );
}
