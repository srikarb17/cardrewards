# Fix Google's "Alternate page with proper canonical tag"

## What Google is telling us

Google found several URLs on the site that look like duplicates of another page, so it picked one as canonical and dropped the rest from the index. "Alternate page with proper canonical tag" is not an error — it's Google saying *"we obeyed a canonical signal and skipped these"*. The problem is that the wrong pages are being clustered.

## Root cause

The site is a Vite SPA. Every route (`/`, `/spend`, `/cards`, `/best-credit-card-for-fuel`, …) is served by the same `index.html` shell. That shell has:

- A static `<title>`, `<meta description>`, and `<meta og:url>` that all say "SpendSmart / homepage"
- **No `<link rel="canonical">` at all** in the raw HTML
- Per-route canonical/title/description injected client-side by `src/hooks/useSeo.ts` *after* React hydrates

When Googlebot fetches `/spend` or `/cards`, the first thing it sees is HTML identical to `/`. Its rendering queue runs JS later (sometimes much later), and in the meantime it clusters these URLs as duplicates of `/` and marks them "Alternate page with proper canonical tag". That's why the indexing report is flagging them despite the sitemap listing all 11 URLs.

Secondary contributors:
- `https://bsrikar.com/` and `https://cardrewards.lovable.app/` 302-redirect to `https://www.bsrikar.com/`. 302 is "temporary" — Google may keep the old URL in the index. Should be 301 (out of our control on the apex/lovable.app hosts; we can only signal canonical from inside the app).
- No host guard, so if anyone links to `cardrewards.lovable.app/spend` Google may try to index it and pick the bsrikar.com version as canonical (which is what we want, but it shows up as "Alternate" noise).

## The fix: prerender per-route HTML at build time

Add `vite-plugin-prerender` (or `react-snap` — see "Technical details") to snapshot each public route to its own static `index.html` during build. With the existing `useSeo` hook driving `<title>`, `<meta description>`, `<link rel="canonical">`, and JSON-LD, every prerendered file will ship with the *correct* per-route head baked in — exactly what crawlers need on the first byte.

After this change, when Googlebot fetches `/spend`, the raw HTML response will already contain:

```html
<title>Best Card for Any Spend | SpendSmart</title>
<link rel="canonical" href="https://www.bsrikar.com/spend" />
<meta property="og:url" content="https://www.bsrikar.com/spend" />
```

No JS execution required. Clusters resolve, the "Alternate" verdict goes away, and each route can be indexed on its own merits.

## Plan

1. **Add prerendering to the Vite build.**
   - Install `vite-plugin-prerender` as a dev dependency.
   - Configure it in `vite.config.ts` with the 11 routes already in `public/sitemap.xml`:
     `/`, `/spend`, `/redeem`, `/cards`, `/best-credit-card-for-online-shopping`, `/best-credit-card-for-groceries`, `/best-credit-card-for-fuel`, `/best-credit-card-for-travel`, `/best-credit-card-for-dining`, `/privacy`, `/terms`.
   - Hook it after the React build so each route gets its own `<route>/index.html` snapshot.

2. **Remove the static `<link rel="canonical">` risk in `index.html`.**
   - `index.html` currently has no canonical (good — nothing to remove). Leave the sitewide `og:*` tags as fallbacks for non-JS social crawlers (LinkedIn/Slack). The prerenderer will overwrite `og:url`, `og:title`, `og:description` per route from the `useSeo` output.

3. **Add a host guard for non-canonical domains.**
   - In `useSeo.ts`, when `window.location.hostname` is not `www.bsrikar.com` (i.e. it's `cardrewards.lovable.app`, the id-preview URL, or `bsrikar.com` apex), inject `<meta name="robots" content="noindex, follow">`. Prerendered output is always for `www.bsrikar.com`, so this only affects live runtime on duplicate hosts.

4. **Refresh `sitemap.xml` `<lastmod>` to today** so Google re-crawls promptly.

5. **After deploy: in Google Search Console**, open the "Alternate page with proper canonical tag" report and click **Validate Fix**. Google will recrawl the flagged URLs; they should re-enter the index over the next 1–4 weeks.

## What this will NOT do

- It won't make Google index every page instantly — recrawl + validation is on Google's schedule.
- It won't 301 the apex `bsrikar.com` or `cardrewards.lovable.app` (those redirects are managed by Lovable's hosting layer, not the app).
- It won't change visible UI or any reward-engine behavior.

## Technical details

- **Why prerender, not react-helmet-async?** `react-helmet-async` only mutates `document.head` after hydration — same client-side timing problem `useSeo` already has. It wouldn't change what Googlebot sees on first byte.
- **Why prerender, not full SSR?** SSR would need a Node server; the project is a static SPA on Lovable hosting. Build-time prerendering produces plain `.html` files that Lovable's static host serves directly, so no infra change.
- **Plugin choice**: `vite-plugin-prerender` is the most maintained option for Vite + React Router. If it proves flaky with our `react-router-dom` setup, fall back to `react-snap` (puppeteer-based, slower but more forgiving). Both run during `bun run build` and write `<route>/index.html` into `dist/`.
- **Bundle size**: zero runtime cost — prerender is build-time only.
- **`useSeo` already does the right thing** (sets title, description, canonical, JSON-LD, robots). No changes needed inside it beyond the new host-guard noindex.
- **404 behavior preserved**: `NotFound.tsx` already calls `useSeo({ noindex: true })`, so prerendering it (if we choose to) emits the noindex meta.

## Estimated impact

- ~5–10 KB extra in `dist/` (one extra `index.html` per route, gzipped).
- Build time +5–15 s (one headless render per route).
- Expected GSC recovery: 11 URLs move from "Alternate page with proper canonical tag" to "Indexed" over 1–4 weeks after Validate Fix.
