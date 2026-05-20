# Round 1 — Production foundation

Implements sections 1–5 of the go-live prompt. Pure frontend + repo-hygiene changes; no DB/auth changes, no design changes.

## 1. Repo hygiene & site URL

- Add `.env`, `.env.local` to `.gitignore` (Lovable Cloud auto-manages `.env`, but we still want it ignored from any local checkout).
- Create `.env.example` documenting `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` with blank values.
- Update `src/hooks/useSeo.ts`: replace hardcoded `SITE_ORIGIN = "https://www.bsrikar.com"` with a fallback chain — `window.location.origin` at runtime, default to `https://www.bsrikar.com` during SSR/initial. (Skipping the `VITE_SITE_URL` env-var idea from the source prompt because Lovable Cloud manages `.env` automatically; the constant + `window.location.origin` fallback is the safer pattern.)

## 2. ErrorBoundary

- New file `src/components/ErrorBoundary.tsx` — React class component using `premium-card` styling and semantic tokens. Fallback UI: "Something went wrong" heading (DM Serif Display), short body copy, "Try again" button (reloads), "Go home" link. Logs `error` + `componentStack` to `console.error` only when `import.meta.env.DEV`.
- Wrap `<Routes>` in `App.tsx` with `<ErrorBoundary>`.

## 3. Code splitting

- In `src/App.tsx`, convert `Admin`, `Cards`, `RedeemFlow`, `SpendFlow`, `CategoryLanding`, `Auth` to `React.lazy()`. Keep `Home` and `NotFound` eager.
- Wrap `<Routes>` in `<Suspense>` with a centered `<Loader2 className="animate-spin" />` fallback, min-h matching viewport so there is no layout shift below `TopNav`.

## 4. Dark-mode FOUC fix

- Remove `class="dark"` from `<html>` in `index.html`.
- Add a blocking inline `<script>` in `<head>` (before the Vite module script) that reads `localStorage.theme` and `prefers-color-scheme`, applies `dark` class to `documentElement` synchronously. Wrapped in `try/catch`.
- Verify `ThemeToggle.tsx` still toggles correctly (no edits expected).

## 5. Toast consolidation

Current shadcn toast usages: `src/pages/Auth.tsx`, `src/pages/Admin.tsx` (plus the shadcn primitive files themselves).

- Remove `<Toaster />` (shadcn) from `App.tsx`; keep only `<Sonner />`.
- In `Auth.tsx` and `Admin.tsx`: swap `import { toast } from "@/hooks/use-toast"` → `import { toast } from "sonner"`. Convert call sites:
  - `toast({ title, description })` → `toast(title, { description })`
  - `toast({ title, description, variant: "destructive" })` → `toast.error(title, { description })`
- Delete `src/hooks/use-toast.ts`, `src/components/ui/use-toast.ts`, `src/components/ui/toaster.tsx`, `src/components/ui/toast.tsx` once no imports remain.

## Files touched

New:
- `src/components/ErrorBoundary.tsx`
- `.env.example`

Edited:
- `.gitignore`
- `index.html`
- `src/App.tsx`
- `src/hooks/useSeo.ts`
- `src/pages/Auth.tsx`
- `src/pages/Admin.tsx`

Deleted:
- `src/hooks/use-toast.ts`
- `src/components/ui/use-toast.ts`
- `src/components/ui/toaster.tsx`
- `src/components/ui/toast.tsx`

## Out of scope (later rounds)

- Round 2: OG image + favicons + manifest, Privacy/Terms pages, footer
- Round 3: Network-resilience banner, sitemap `<lastmod>` + generator, NotFound refresh, skip-to-main, README

Approve to implement Round 1.

---

# Round 4 — Performance & a11y polish

- TopNav logo: `loading="eager"` + `fetchpriority="high"` + `decoding="async"` (above-fold LCP candidate).
- Moved Google Fonts out of CSS `@import` (render-blocking) into `<head>`:
  - `preconnect` to `fonts.googleapis.com` and `fonts.gstatic.com`
  - `preload as=style` + `onload` swap to stylesheet (non-blocking)
  - `<noscript>` fallback for users without JS
- All external links now use `rel="noopener noreferrer"` (security + perf).

Out of scope: PWA/service-worker, analytics, web-vitals reporting.
