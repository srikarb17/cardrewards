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
      "Select the cards you own and instantly see which one gives the best reward for any spend or redemption. Built for 80+ Indian credit cards.",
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
      "Browse 80+ Indian credit cards. Filter by issuer, fee, reward type, and best categories. See caps, exclusions, and best redemption paths.",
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
    path: "/best-credit-card-for-online-shopping",
    title: "Best Credit Card for Online Shopping in India (2026)",
    description:
      "Compare top Indian credit cards for online shopping on Amazon, Flipkart and Myntra. See real reward rates, caps and which of your cards wins.",
  },
  {
    path: "/best-credit-card-for-groceries",
    title: "Best Credit Card for Groceries in India (2026)",
    description:
      "Find the best credit card for grocery spends — supermarkets, BigBasket, Blinkit and Zepto. Compare reward rates, monthly caps and your own cards in seconds.",
  },
  {
    path: "/best-credit-card-for-fuel",
    title: "Best Credit Card for Fuel in India (2026)",
    description:
      "Compare the best credit cards for petrol and diesel in India. Includes fuel surcharge waiver details, monthly caps and a calculator for your own cards.",
  },
  {
    path: "/best-credit-card-for-travel",
    title: "Best Credit Card for Travel & Flights in India (2026)",
    description:
      "Compare the best Indian travel credit cards for flights, hotels and transfer partners. See value-per-point and which of your cards wins.",
  },
  {
    path: "/best-credit-card-for-dining",
    title: "Best Credit Card for Dining in India (2026)",
    description:
      "Compare the best credit cards for restaurants, Swiggy, Zomato and dining out in India. See real reward rates and which of your cards wins.",
  },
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

  // Static routes (see routes[] above)
  let count = 0;
  for (const route of routes) {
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

  // Sitemap — static routes + non-discontinued card detail pages.
  const staticSitemapUrls: { loc: string; priority: string }[] = [
    { loc: `${SITE}/`, priority: "1.0" },
    { loc: `${SITE}/spend`, priority: "0.9" },
    { loc: `${SITE}/redeem`, priority: "0.9" },
    { loc: `${SITE}/cards`, priority: "0.9" },
    { loc: `${SITE}/best-credit-card-for-online-shopping`, priority: "0.8" },
    { loc: `${SITE}/best-credit-card-for-groceries`, priority: "0.8" },
    { loc: `${SITE}/best-credit-card-for-fuel`, priority: "0.8" },
    { loc: `${SITE}/best-credit-card-for-travel`, priority: "0.8" },
    { loc: `${SITE}/best-credit-card-for-dining`, priority: "0.8" },
    { loc: `${SITE}/methodology`, priority: "0.6" },
    { loc: `${SITE}/privacy`, priority: "0.5" },
    { loc: `${SITE}/terms`, priority: "0.5" },
  ];
  const today = new Date().toISOString().slice(0, 10);
  const cardSitemapEntries = allCards
    .filter((c) => !c.discontinued)
    .map((c) => ({ loc: `${SITE}/cards/${c.id}`, priority: "0.7" }));
  const allEntries = [...staticSitemapUrls, ...cardSitemapEntries];
  const sitemap =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    allEntries
      .map(
        (e) =>
          `  <url><loc>${e.loc}</loc><lastmod>${today}</lastmod><priority>${e.priority}</priority></url>`,
      )
      .join("\n") +
    `\n</urlset>\n`;
  writeFileSync(resolve(DIST, "sitemap.xml"), sitemap, "utf8");

  console.log(
    `[prerender-seo] wrote ${count} static + ${cardCount} card HTML files; sitemap.xml has ${allEntries.length} URLs (${cardSitemapEntries.length} card pages).`,
  );
}

main();
