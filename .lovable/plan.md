## Goal

Stop tracking devaluations manually. Build a system that:
1. **Watcher**: Pulls fresh news from Indian credit-card aggregators on a schedule, uses AI to detect "devaluation / rate change" signals, and files them in an inbox.
2. **Admin inbox**: You review each finding, see the suggested rate change, and apply it to `src/data/cards.ts` data with one click — or dismiss it.

No fragile bank-site scraping. Sources are aggregator articles + Reddit, which are scrape-friendly and reliably updated.

---

## How it works (user-facing)

1. Open `/admin` (password-gated, just for you).
2. See an **Inbox** of detected devaluation reports — newest first.
   - Each card: source, headline, date, affected card(s), AI summary, suggested rate diff (before → after), confidence.
3. Click **Apply** → the card's `categoryRates` / `defaultRate` / `cashbackCap` etc. update in the DB, `lastVerified` bumps to today, and the change is logged. Click **Dismiss** → marked reviewed, hidden.
4. Public site reads rates from DB-backed cards (with `cards.ts` as fallback seed), so updates show instantly without redeploy.
5. Optional: weekly email digest to your inbox summarising new findings.

---

## Architecture

```text
Cron (weekly)
  └─> Edge fn: scan-devaluations
        ├─> Firecrawl search/scrape: cardinsider.com, cardexpert.in,
        │   livefromalounge.com, technofino.in, paisabazaar blog,
        │   reddit.com/r/CreditCardsIndia (tbs: past week)
        ├─> Lovable AI (gemini-2.5-flash): for each article, extract
        │     { card_name, issuer, change_type, category, old_rate,
        │       new_rate, effective_date, confidence, summary }
        ├─> Fuzzy-match card_name → cards table id
        └─> Insert into devaluation_reports (status='pending')

Admin UI (/admin)
  └─> List pending reports, Apply/Dismiss buttons
        └─> Apply: UPDATE cards SET categoryRates=..., lastVerified=now()
                   INSERT rate_change_log (who, when, before, after, source_url)
```

---

## Data model (Lovable Cloud)

- `cards` — mirror of `src/data/cards.ts` (id, name, issuer, type, annual_fee, category_rates jsonb, default_rate, cashback_cap, point_conversion, milestone jsonb, last_verified). Seeded once from existing file.
- `devaluation_reports` — id, source_url, source_name, headline, published_at, summary, card_id (nullable if unmatched), suggested_changes jsonb, confidence, status ('pending'|'applied'|'dismissed'), created_at, reviewed_at, reviewer_note.
- `rate_change_log` — id, card_id, changed_fields jsonb (before/after), source_report_id, applied_at.
- `admin_users` — user_id, role. RLS: only `admin` role can read reports / write cards. Public read on `cards` only.

---

## Sources monitored

- cardinsider.com (devaluation news + rate tables)
- cardexpert.in (active devaluation tracking)
- livefromalounge.com (premium/travel)
- technofino.in (community + reviews)
- reddit.com/r/CreditCardsIndia (filter "devaluation", "nerfed", "reduced", past week)
- Optional later: paisabazaar.com/credit-cards blog

Frequency: weekly cron (Sunday 8am IST). Manual "Scan now" button in admin for ad-hoc runs.

---

## Tech / connectors needed

- **Lovable Cloud** — DB, edge functions, cron, auth, secrets.
- **Firecrawl connector** — `search` (with `tbs: 'qdr:w'` for past week) + `scrape` for article body. Recommend the managed connection so you get the `LOVABLE50` coupon if you upgrade.
- **Lovable AI** (no extra setup) — extract structured JSON from each article via `gemini-2.5-flash`.
- One admin user, protected via Cloud auth + a `has_role(uid,'admin')` security-definer function (per Lovable user-role best practice).

---

## Migration path for `cards.ts`

- Keep `src/data/cards.ts` as the **seed file** committed to the repo.
- On first deploy, a one-shot edge function reads it and upserts into the `cards` table.
- Frontend swaps `import cards` → `useCards()` hook (React Query, fetched from DB; falls back to seed if offline).
- All existing components (`CardSelector`, `SpendResultPanel`, `rewardEngine`, etc.) keep the same `CreditCard` shape — only the source changes.

---

## Build steps

1. Enable Lovable Cloud (if not already) and connect Firecrawl.
2. DB: create `cards`, `devaluation_reports`, `rate_change_log`, `user_roles` tables + RLS + `has_role` function.
3. Seed `cards` table from `src/data/cards.ts` (one-shot script).
4. Refactor frontend to read cards from DB via `useCards()` hook (keep seed as fallback).
5. Edge function `scan-devaluations` — Firecrawl search/scrape → Lovable AI extraction → insert reports. Schedule weekly cron + manual trigger endpoint.
6. Admin auth: add `/admin` route, protect with role check; sign-in via Cloud email auth.
7. Admin UI: inbox table (pending reports), diff viewer (before/after rates side-by-side), Apply/Dismiss buttons, audit log tab.
8. Optional: weekly digest email via Resend connector.

---

## Honest caveats

- **AI extraction won't be perfect.** ~70-85% of reports will have a clean suggested diff; the rest need you to read the source link and edit manually (admin UI will let you). Confidence score helps you triage.
- **Card name matching** can miss variants ("HDFC Infinia" vs "HDFC Bank Infinia Credit Card"). Fuzzy match + a manual "link to card" dropdown for unmatched reports.
- **Firecrawl + Lovable AI cost money per scan.** Weekly is cheap (~₹5-15/week). Don't run hourly.
- Reddit scraping via Firecrawl works but is noisy — expect more dismissals from that source than from aggregators.

---

## What I'll need from you to proceed

- Confirm: Lovable Cloud + Firecrawl connector OK to enable.
- Confirm: weekly cron cadence (or do you want daily?).
- Your admin email so I can seed the admin role for it.
- Optional: want the Resend email digest in v1 or skip for later?
