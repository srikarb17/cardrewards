## Plan: Gemini cross-check of 46 flagged cards

You want me to validate the audit findings using Gemini before applying any fixes. Here's how I'll do it efficiently and safely.

### Approach

1. **Filter to actionable flags only.** The 46 flagged cards split into:
   - **44 × VERY_LOW_RATE** — base rate < 0.3% effective. Most of these are *real* (entry-level cards with 1–2 RP / ₹100 = 0.25%), but some indicate a missing `pointConversion` or wrong base rate.
   - **2 × HIGH_RATE_NO_CAP** — Axis Flipkart, HDFC Tata Neu Infinity. Real flat 1.5% cards, just need a sanity confirmation that no monthly cap is missing.

2. **Build a single batch prompt for Gemini.** Instead of one call per card, I'll construct a JSON payload listing all 46 cards with their current config (base rate, point conversion, point value, excluded categories, fee) and ask Gemini 2.5 Pro to:
   - For each card: state the *actual* current effective base rate per public sources (issuer T&C / MITC).
   - Flag whether our entry is `correct`, `incorrect`, or `uncertain`.
   - If incorrect, give the corrected `defaultRate` / `pointConversion` / `excludedCategories` and cite a source URL.
   - Return as structured JSON via tool calling (deterministic schema).

3. **Use the `ai-gateway` skill script** with `--schema` for structured output. One Gemini call covers all 46 cards (well within context window — ~2 KB of input per card).

4. **Write Gemini's verdict to `/mnt/documents/gemini_verification.md`** as a clean review table:
   - ✅ Confirmed correct (no action)
   - ⚠️ Needs fix (with proposed change + source)
   - ❓ Uncertain (Gemini couldn't verify — flag for manual review)

5. **Stop and show you the verdict.** No code changes yet. You pick which fixes to apply, and I do them in batches of ~10 with proper citations.

### Important caveats

- **Gemini's training data has a cutoff.** Reward rates change frequently (Axis devalued Magnus, HDFC capped Tata Neu, etc.). Gemini will sometimes confidently cite an outdated rate. I'll explicitly ask it to mark anything post-2024 as "needs live verification" rather than asserting.
- **Gemini cannot fetch live URLs in this script context.** It's working from training data + reasoning. For high-stakes cards (Atlas, Magnus, Infinia, Tata Neu) I should still hit the official MITC PDF via `fetch_website` separately. The Gemini pass is best for triaging the long tail of entry-level cards where the answer is usually "0.25% is correct, this is just an entry card."
- **The `VERY_LOW_RATE` flag is largely a false-positive signal** by design — most entry cards genuinely earn 1–2 RP per ₹100 (= 0.10–0.25%). Gemini will likely confirm 30+ of these are correct as-is. The value is in finding the 5–10 that are actually wrong.

### Deliverable

`/mnt/documents/gemini_verification.md` — a single markdown table you can scan in 2 minutes, with a clear "fix queue" of cards that genuinely need correcting. Then we apply fixes in default mode.

### Cost / time

- 1 Gemini 2.5 Pro call (large structured output) ≈ 30 seconds.
- No browser fetches in this step.
- After your review, fix application is ~2–3 turns.

Approve and I'll run the Gemini pass.