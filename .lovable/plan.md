## Reconciling the two second opinions

ChatGPT confirmed Gemini on 9 cards, partially agreed on 6, and **flat-out contradicted Gemini on 6** — including one ("HDFC BizPower") that Gemini said was correct. This is exactly why the dual-LLM check was worth doing.

### Tier 1 — Both models agree (apply now, high confidence)

These are safe to fix immediately. ChatGPT confirmed Gemini's exact suggested values:

| Card | Change |
|---|---|
| ICICI Rubyx | `defaultRate: 150 → 50` |
| ICICI Coral | `defaultRate → 50`, `pointConversion → 0.25` |
| ICICI Platinum Chip | `defaultRate → 50`, `pointConversion → 0.25` |
| SBI Card Prime | `defaultRate: 100 → 50` (keep accelerated cats at 10) |
| SBI SimplyCLICK | partner online rate → 10, other online rate → 20 |
| SBI SimplySAVE RuPay | accelerated `categoryRates → 15` (denominator ₹150) |
| Amex MRCC | `defaultRate: 150 → 50`; add monthly milestone note |
| Amex SmartEarn | `defaultRate: 100 → 50`; note SmartEarn 10X/5X caps separately |
| SBI IRCTC Platinum | `defaultRate: 100 → 125`, **`pointConversion → 1.0`** (ChatGPT correctly flagged this — IRCTC RP is worth ₹1, giving 0.8% not 0.2%) |

### Tier 2 — ChatGPT corrected Gemini (apply ChatGPT's values)

| Card | Gemini said | ChatGPT corrected to |
|---|---|---|
| **SBI SimplySAVE** | `defaultRate 100`, accel rate 10 | `defaultRate: 150`, accel rate 15 (current denominator is ₹150, not ₹100) |
| **Axis Privilege** | `pointConversion: 0.40` | `pointConversion: 0.20` (Gemini's 0.40 was wrong) |
| **Axis Select** | "actual 1.33%" | actual is 1% (`defaultRate: 20`, `pointConversion: 0.20`) |
| **Amex Gold** | `defaultRate: 50` only | `defaultRate: 50` AND remove fuel/utilities from `excludedCategories` (those are capped, not blanket-excluded); keep `insurance` excluded |
| **Scapia** | 1 coin = ₹1, defaultRate 50 | 5 coins = ₹1 → `defaultRate: 10, pointConversion: 0.20` (Visa); separate RuPay path; travel `defaultRate: 5` for 4% via app |
| **IDFC First Mayura** | "doesn't exist" | Exists, public. `defaultRate: 30` for 5X, accel `defaultRate: 15` for 10X, utilities/insurance `defaultRate: 150` |

### Tier 3 — DO NOT apply Gemini's fix (needs live MITC fetch)

ChatGPT explicitly says these need live verification before any change:

- **HDFC Tata Neu Infinity** — needs MITC for current 500 NeuCoin cap and partner category rules
- **Axis Flipkart** — current base may be 1%, not 1.5%; partner list changed
- **Axis Vistara** — Vistara→Air India migration in progress; CV point value not fixed at ₹1
- **IDFC First Millennia** — current page shows 1 RP/₹200 (not ₹150); Gemini outdated
- **HDFC Shoppers Stop** — current rate is 3% on Shoppers Stop, 1% elsewhere; Gemini's model is wrong shape
- **HDFC BizPower** — Gemini said "correct"; ChatGPT says wrong (denominator is ₹150, accel categories exist)

### Tier 4 — Gemini's "26 confirmed correct" — accept as-is

ChatGPT only spot-checked one (BizPower) and found it wrong. The other 25 are entry-level cards where 0.1–0.25% is genuinely the correct base rate, so the risk is lower. We accept these unchanged but flag the cohort for periodic re-audit.

---

## Proposed execution

**Step 1 — Apply Tier 1 + Tier 2 fixes to `src/data/cards.ts`** (15 cards, one batched edit). I'll preserve existing structure, only change `defaultRate`, `pointConversion`, `categoryRates`, and `excludedCategories` fields. Each card gets a `// Verified <date> via dual LLM audit` inline comment.

**Step 2 — Live MITC fetch for Tier 3** using `code--fetch_website` against the official issuer URLs ChatGPT provided. Generate `/mnt/documents/live_mitc_verification.md` with the parsed current terms. Stop and show you before applying any Tier 3 fix.

**Step 3 — Re-run the engine audit script** to confirm the flagged-card count drops and no new errors are introduced. Update `/mnt/documents/card_audit_report.md`.

**Step 4 — Add one regression test** in `src/test/` that pins the corrected effective base rates for the 15 fixed cards (e.g., `ICICI Rubyx on ₹10,000 online → ₹50 reward`), so future devaluations or accidental edits get caught.

### What I will NOT do without further approval

- Touch any Tier 3 card (HDFC Tata Neu, Axis Flipkart/Vistara, IDFC Millennia, HDFC Shoppers Stop, HDFC BizPower) until live MITC is fetched and you approve
- Modify the 25 "confirmed correct" entry cards
- Add new cards or change the database schema
- Touch the disclaimer / legal text (per memory)

### Time estimate

~3–4 turns total: one large `cards.ts` edit, one fetch+report turn, one verification turn, one test turn.

Approve and I'll execute Tier 1 + Tier 2 in the next message, then pause for your sign-off before Tier 3.
