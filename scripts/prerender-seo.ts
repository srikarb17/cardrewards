// Postbuild: emit dist/<route>/index.html with per-route <title>, <meta description>,
// <link rel="canonical">, and og:* overrides so crawlers see the right head on first byte.
// Fixes GSC "Alternate page with proper canonical tag" without runtime SSR.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";

const SITE = "https://www.bsrikar.com";
const DIST = resolve("dist");
const SHELL = resolve(DIST, "index.html");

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

  let count = 0;
  for (const route of routes) {
    // Skip writing the root shell with a static canonical.
    // Lovable hosting serves dist/index.html for ALL unknown URLs (404s, junk
    // paths, scraper params). If that shell hard-codes canonical="/", Google
    // reports every junk URL as an "Alternate page with proper canonical tag"
    // pointing at the homepage. Leave the root shell with no static canonical
    // and let useSeo set the right one client-side per route (incl. noindex
    // on unknown routes via NotFound).
    if (route.path === "/") continue;

    const html = rewriteHead(shell, route);
    const out = resolve(DIST, route.path.replace(/^\//, ""), "index.html");
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, html, "utf8");
    count++;
  }
  console.log(`[prerender-seo] wrote ${count} per-route HTML files with static canonicals; root shell left canonical-free for catch-all safety.`);
}

main();
