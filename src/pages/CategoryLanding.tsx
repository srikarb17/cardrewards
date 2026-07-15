import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useSeo } from "@/hooks/useSeo";
import { Category, allCards } from "@/data/cards";
import { track } from "@/lib/analytics";

function findCardIdByName(name: string): string | null {
  const norm = name.toLowerCase().replace(/[^a-z0-9]+/g, "");
  const match = allCards.find(
    (c) => c.name.toLowerCase().replace(/[^a-z0-9]+/g, "") === norm,
  );
  if (match) return match.id;
  // Fallback: fuzzy contains match on issuer+name.
  const loose = allCards.find((c) => {
    const hay = `${c.issuer} ${c.name}`.toLowerCase().replace(/[^a-z0-9]+/g, "");
    return hay.includes(norm) || norm.includes(hay);
  });
  return loose?.id ?? null;
}

export interface LandingConfig {
  slug: string;
  category: Category;
  title: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  bullets: string[];
  faqs: { q: string; a: string }[];
  topPicks?: { card: string; rate: string; fee: string; bestFor: string }[];
  sections?: { heading: string; body: string }[];
  related?: string[];
}

export default function CategoryLanding({ config }: { config: LandingConfig }) {
  const path = `/best-credit-card-for-${config.slug}`;
  useSeo({
    title: config.metaTitle,
    description: config.metaDescription,
    canonicalPath: path,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: config.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: "https://www.bsrikar.com/" },
          { "@type": "ListItem", position: 2, name: config.title, item: `https://www.bsrikar.com${path}` },
        ],
      },
    ],
  });

  return (
    <div className="min-h-screen bg-background pt-14">
      <article className="max-w-3xl mx-auto px-5 sm:px-8 py-12 md:py-20">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <p className="section-label mb-4">SpendSmart guide</p>
          <h1 className="font-display text-4xl sm:text-5xl md:text-6xl text-foreground tracking-tight leading-[1.1] mb-6">
            {config.title}
          </h1>
          <p className="text-muted-foreground text-base sm:text-lg leading-relaxed mb-8">
            {config.intro}
          </p>

          <Link
            to={`/spend?category=${config.category}`}
            onClick={() => track('seo_page_cta_clicked', { category: config.category, slot: 'top' })}
            className="inline-flex items-center gap-2 rounded-md bg-foreground text-background px-5 py-3 text-sm font-medium hover:opacity-90 transition mb-12"
          >
            Find my best card for {config.category}
            <ArrowRight className="h-4 w-4" />
          </Link>

          <section className="mb-12">
            <h2 className="font-display text-2xl sm:text-3xl text-foreground mb-5">What to look for</h2>
            <ul className="space-y-3">
              {config.bullets.map((b, i) => (
                <li key={i} className="flex gap-3 text-sm sm:text-base text-foreground/90 leading-relaxed">
                  <CheckCircle2 className="h-5 w-5 text-reward shrink-0 mt-0.5" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </section>

          {config.topPicks && config.topPicks.length > 0 && (
            <section className="mb-12">
              <h2 className="font-display text-2xl sm:text-3xl text-foreground mb-5">Top picks right now</h2>
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/40 text-left">
                    <tr>
                      <th className="px-4 py-3 font-medium text-foreground">Card</th>
                      <th className="px-4 py-3 font-medium text-foreground">Reward rate</th>
                      <th className="px-4 py-3 font-medium text-foreground">Annual fee</th>
                      <th className="px-4 py-3 font-medium text-foreground">Best for</th>
                    </tr>
                  </thead>
                  <tbody>
                    {config.topPicks.map((p, i) => {
                      const cardId = findCardIdByName(p.card);
                      return (
                        <tr key={i} className="border-t border-border align-top">
                          <td className="px-4 py-3 font-medium text-foreground whitespace-nowrap">
                            {cardId ? (
                              <Link
                                to={`/cards/${cardId}`}
                                className="underline underline-offset-2 hover:text-foreground/70"
                              >
                                {p.card}
                              </Link>
                            ) : (
                              p.card
                            )}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">{p.rate}</td>
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{p.fee}</td>
                          <td className="px-4 py-3 text-muted-foreground">{p.bestFor}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-muted-foreground/70 mt-3">
                Rates are estimates from publicly available terms. Confirm with the issuer before applying.
              </p>
            </section>
          )}

          {config.sections?.map((s, i) => (
            <section key={i} className="mb-10">
              <h2 className="font-display text-2xl sm:text-3xl text-foreground mb-4">{s.heading}</h2>
              <p className="text-sm sm:text-base text-foreground/90 leading-relaxed">{s.body}</p>
            </section>
          ))}

          <section className="mb-12">
            <h2 className="font-display text-2xl sm:text-3xl text-foreground mb-5">Frequently asked</h2>
            <div className="space-y-5">
              {config.faqs.map((f, i) => (
                <div key={i}>
                  <h3 className="font-medium text-foreground mb-1.5">{f.q}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.a}</p>
                </div>
              ))}
            </div>
          </section>

          {config.related && config.related.length > 0 && (
            <section className="mb-12">
              <h2 className="font-display text-2xl sm:text-3xl text-foreground mb-5">Related guides</h2>
              <div className="grid sm:grid-cols-3 gap-3">
                {config.related.map((slug) => (
                  <Link
                    key={slug}
                    to={`/best-credit-card-for-${slug}`}
                    className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground hover:border-foreground/30 transition"
                  >
                    Best card for {slug.replace(/-/g, " ")}
                    <ArrowRight className="inline h-3.5 w-3.5 ml-1.5 -mt-0.5" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="mb-10 rounded-xl border border-border bg-card p-5">
            <h2 className="font-display text-xl text-foreground mb-2">Explore the full card directory</h2>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4">
              Want to <Link to={`/cards?category=${config.category}`} className="underline underline-offset-2 hover:text-foreground">browse all supported Indian credit cards for {config.category}</Link>? Compare fees, caps, and reward styles before using the calculator.
            </p>
            <Link
              to={`/cards?category=${config.category}`}
              onClick={() => track('seo_page_cta_clicked', { category: config.category, slot: 'directory' })}
              className="inline-flex items-center gap-2 text-sm font-medium text-foreground hover:gap-3 transition-all"
            >
              Browse cards for {config.category}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>

          <div className="border-t border-border pt-8">
            <p className="text-xs text-muted-foreground/70 leading-relaxed mb-4">
              Reward rates are estimates based on publicly available terms and may vary by MCC, monthly cap, billing cycle and exclusions. Always verify with your card issuer before a large purchase.
            </p>
            <Link
              to={`/spend?category=${config.category}`}
              onClick={() => track('seo_page_cta_clicked', { category: config.category, slot: 'bottom' })}
              className="inline-flex items-center gap-2 text-sm font-medium text-foreground hover:gap-3 transition-all"
            >
              Compare your own cards
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </article>
    </div>
  );
}
