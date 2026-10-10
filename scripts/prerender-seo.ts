// Postbuild: emit dist/<route>/index.html with per-route <title>, <meta description>,
// <link rel="canonical">, and og:* overrides so crawlers see the right head on first byte.
// Also emits dist/sitemap.xml including every non-discontinued card page.
// Fixes GSC "Alternate page with proper canonical tag" without runtime SSR.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { allCards, type CreditCard } from "../src/data/cards";
import { popularComparisons } from "../src/data/comparisons";

// Extract landing-page metadata directly from src/data/landingPages.ts source.
// The module itself imports the LandingConfig type from src/pages/CategoryLanding,
// which pulls in React and can't be imported from a Node script.
function loadLandingMeta(): { slug: string; title: string; description: string }[] {
  const src = readFileSync(resolve("src/data/landingPages.ts"), "utf8");
  const out: { slug: string; title: string; description: string }[] = [];
  const re = /slug:\s*"([^"]+)"[\s\S]*?metaTitle:\s*"([^"]+)"[\s\S]*?metaDescription:\s*\n?\s*"([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src)) !== null) {
    out.push({ slug: m[1], title: m[2], description: m[3] });
  }
  return out;
}

const SITE = "https://www.bsrikar.com";
const DIST = resolve("dist");
const SHELL = resolve(DIST, "index.html");

// Duplicated locally to avoid pulling in @/ path-aliased helpers from a
// build-time script. Keep in sync with src/lib/cardSeo.ts if that logic changes.
function cardTitle(card: CreditCard): string {
  return `${card.name} Credit Card: Rewards, Fees & Fine Print (2026) — SpendSmart`;
}
function cardDescription(card: CreditCard): string {
  const feeStr =
    card.annualFee > 0
      ? `₹${card.annualFee.toLocaleString("en-IN")} annual fee`
      : "lifetime free";
  const typeLabel =
    card.type === "cashback"
      ? "cashback"
      : card.type === "travel"
      ? "travel rewards"
      : "rewards points";
  const raw = `${card.issuer} ${card.name} — ${typeLabel} card, ${feeStr}. Compare rewards, caps, exclusions & redemption paths.`;
  return raw.length > 158 ? raw.slice(0, 155) + "…" : raw;
}

interface RouteMeta {
  path: string;
  title: string;
  description: string;
  ogDescription?: string;
}

// Mirror of useSeo() values across pages. Keep in sync with src/pages/*.tsx.
const routes: RouteMeta[] = [
  {
    path: "/",
    title: "SpendSmart — Best Credit Card Rewards Calculator India",
    description:
      "Select the cards you own and instantly see which one gives the best reward for any spend or redemption. Built for 160+ Indian credit cards.",
  },
  {
    path: "/spend",
    title: "Spend Optimizer — Best card for this purchase | SpendSmart",
    description:
      "Enter your spend amount and category, and SpendSmart ranks the cards you own by real estimated reward value.",
  },
  {
    path: "/redeem",
    title: "Redeem Optimizer — Best value for your points | SpendSmart",
    description:
      "See which redemption path gives your reward points, miles or cashback the highest real rupee value.",
  },
  {
    path: "/cards",
    title: "All Indian Credit Cards — Compare Rewards | SpendSmart",
    description:
      "Browse 160+ Indian credit cards. Filter by issuer, fee, reward type, and best categories. See caps, exclusions, and best redemption paths.",
  },
  {
    path: "/privacy",
    title: "Privacy Policy | SpendSmart",
    description:
      "How SpendSmart handles your data: what we collect, what we don't, and your rights under India's DPDPA.",
  },
  {
    path: "/methodology",
    title: "How SpendSmart works | Methodology",
    description:
      "How SpendSmart calculates credit card rewards, where our data comes from, what we don't do, and the limits of our estimates.",
  },
  {
    path: "/compare",
    title: "Compare credit cards side by side — SpendSmart",
    description:
      "Pick any two Indian credit cards and see rewards, caps, fees and which one wins for every spend category. Free, unbiased, verified data.",
  },
  {
    path: "/optimizer",
    title: "Best Credit Card Combo for Your Spends — Free Optimizer (2026) | SpendSmart",
    description:
      "Enter your monthly spends and SpendSmart finds the best 1-3 card combo for your profile — net of fees, caps and exclusions. Free, unbiased.",
  },
  // Category landing pages are appended dynamically from src/data/landingPages.ts below.
];

function escapeAttr(s: string) {
  return s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
}

function rewriteHead(shell: string, route: RouteMeta): string {
  const href = `${SITE}${route.path}`;
  const title = escapeAttr(route.title);
  const desc = escapeAttr(route.description);

  let html = shell;

  // Replace <title>
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`);

  // Replace or insert meta tags by attribute matching.
  const setMetaByName = (name: string, content: string) => {
    const re = new RegExp(`<meta\\s+name="${name}"[^>]*>`);
    const tag = `<meta name="${name}" content="${escapeAttr(content)}" />`;
    if (re.test(html)) html = html.replace(re, tag);
    else html = html.replace("</head>", `    ${tag}\n  </head>`);
  };
  const setMetaByProp = (prop: string, content: string) => {
    const re = new RegExp(`<meta\\s+property="${prop}"[^>]*>`);
    const tag = `<meta property="${prop}" content="${escapeAttr(content)}" />`;
    if (re.test(html)) html = html.replace(re, tag);
    else html = html.replace("</head>", `    ${tag}\n  </head>`);
  };

  setMetaByName("description", route.description);
  setMetaByProp("og:title", route.title);
  setMetaByProp("og:description", route.description);
  setMetaByProp("og:url", href);
  setMetaByName("twitter:title", route.title);
  setMetaByName("twitter:description", route.description);

  // Insert canonical (none exists in the shell today).
  if (!/rel="canonical"/.test(html)) {
    html = html.replace(
      "</head>",
      `    <link rel="canonical" href="${href}" />\n  </head>`
    );
  } else {
    html = html.replace(
      /<link\s+rel="canonical"[^>]*>/,
      `<link rel="canonical" href="${href}" />`
    );
  }

  return html;
}

function main() {
  if (!existsSync(SHELL)) {
    console.error(`[prerender-seo] dist/index.html not found at ${SHELL}; skipping.`);
    return;
  }
  const shell = readFileSync(SHELL, "utf8");

  // Dynamic landing pages sourced from src/data/landingPages.ts (no hard-coded list).
  const landingMeta = loadLandingMeta();
  const landingRoutes: RouteMeta[] = landingMeta.map((l) => ({
    path: `/best-credit-card-for-${l.slug}`,
    title: l.title,
    description: l.description,
  }));

  // Static routes (see routes[] above) + landing routes.
  let count = 0;
  for (const route of [...routes, ...landingRoutes]) {
    if (route.path === "/") continue;
    const html = rewriteHead(shell, route);
    const out = resolve(DIST, route.path.replace(/^\//, ""), "index.html");
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html, "utf8");
    count++;
  }

  // Per-card routes — one HTML file per card in the seed dataset.
  const cardRoutes: RouteMeta[] = allCards.map((c) => ({
    path: `/cards/${c.id}`,
    title: cardTitle(c),
    description: cardDescription(c),
  }));
  let cardCount = 0;
  for (const route of cardRoutes) {
    const html = rewriteHead(shell, route);
    const out = resolve(DIST, route.path.replace(/^\//, ""), "index.html");
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html, "utf8");
    cardCount++;
  }

  // Curated compare pages — one HTML file per popular pair.
  const cardById = new Map(allCards.map((c) => [c.id, c] as const));
  const compareRoutes: RouteMeta[] = [];
  for (const [x, y] of popularComparisons) {
    const [a, b] = [x, y].sort();
    const ca = cardById.get(a);
    const cb = cardById.get(b);
    if (!ca || !cb) {
      console.warn(`[prerender-seo] skipping compare pair with unknown id: ${a} vs ${b}`);
      continue;
    }
    const title = `${ca.name} vs ${cb.name} (2026): Rewards, Fees & Which Wins — SpendSmart`;
    const raw = `${ca.name} vs ${cb.name}: side-by-side rewards, caps, fees and category winners for Indian shoppers. Verified against issuer terms.`;
    const description = raw.length > 158 ? raw.slice(0, 155) + "…" : raw;
    compareRoutes.push({
      path: `/compare/${a}-vs-${b}`,
      title,
      description,
    });
  }
  let compareCount = 0;
  for (const route of compareRoutes) {
    const html = rewriteHead(shell, route);
    const out = resolve(DIST, route.path.replace(/^\//, ""), "index.html");
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html, "utf8");
    compareCount++;
  }

  // Sitemap — static routes + landing pages (dynamic) + non-discontinued cards + curated compare pairs.
  const staticSitemapUrls: { loc: string; priority: string }[] = [
    { loc: `${SITE}/`, priority: "1.0" },
    { loc: `${SITE}/spend`, priority: "0.9" },
    { loc: `${SITE}/redeem`, priority: "0.9" },
    { loc: `${SITE}/cards`, priority: "0.9" },
    { loc: `${SITE}/compare`, priority: "0.8" },
    { loc: `${SITE}/optimizer`, priority: "0.9" },
    { loc: `${SITE}/methodology`, priority: "0.6" },
    { loc: `${SITE}/privacy`, priority: "0.5" },
    { loc: `${SITE}/terms`, priority: "0.5" },
  ];
  const landingSitemapEntries = landingMeta.map((l) => ({
    loc: `${SITE}/best-credit-card-for-${l.slug}`,
    priority: "0.8",
  }));
  // No <lastmod>: we have no page-specific change timestamp, and stamping the
  // build date on every URL teaches Google to ignore the field entirely.
  const cardSitemapEntries = allCards
    .filter((c) => !c.discontinued)
    .map((c) => ({ loc: `${SITE}/cards/${c.id}`, priority: "0.7" }));
  const compareSitemapEntries = compareRoutes.map((r) => ({
    loc: `${SITE}${r.path}`,
    priority: "0.7",
  }));
  const allEntries = [
    ...staticSitemapUrls,
    ...landingSitemapEntries,
    ...cardSitemapEntries,
    ...compareSitemapEntries,
  ];
  const sitemap =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    allEntries
      .map(
        (e) =>
          `  <url><loc>${e.loc}</loc><priority>${e.priority}</priority></url>`,
      )
      .join("\n") +
    `\n</urlset>\n`;
  writeFileSync(resolve(DIST, "sitemap.xml"), sitemap, "utf8");

  console.log(
    `[prerender-seo] wrote ${count} static + ${cardCount} card + ${compareCount} compare HTML files; sitemap.xml has ${allEntries.length} URLs (${landingSitemapEntries.length} landing, ${cardSitemapEntries.length} cards, ${compareSitemapEntries.length} compare).`,
  );
}

main();
