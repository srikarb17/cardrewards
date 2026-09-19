# Card Advisor (conversational)

A new chat-style page at `/advisor` that answers spend and redemption questions in plain language, using the existing calculators only. No second reward logic, no invented data.

## Approach: deterministic parser, no AI model

The questions users ask here are narrow: an amount, a merchant or category, sometimes a list of cards they hold, sometimes a points balance. A rule-based parser handles that reliably and has three advantages over sending the question to an AI model:

- Answers can never be made up. Every number comes from the existing engine.
- No server function, no API key, no cost, instant answers.
- Fully testable.

Tradeoff: unusual phrasings may not parse. The fallback is honest and useful, not a wrong answer: the advisor says which part it did not understand and asks one short question, with example prompts always visible. If, after using it, phrasing coverage feels too narrow, a server-side model can later be added purely as a "rewrite this question into fields" step, never as the source of any reward number.

## What gets parsed

From one sentence:
- Amount: `₹50k`, `50,000`, `2 lakh`, `1L`, `₹1,00,000`.
- What they are buying: reuses the existing merchant and category search (`searchSpend`), so Amazon, DMart, Swiggy, fuel, flights already resolve exactly as they do on the Spend page.
- Cards they hold: `I have HDFC Infinia and Axis Atlas` matched against card names and common short names in the catalogue.
- Intent: earning vs redemption (`points`, `redeem`, `what can I do with` signal redemption).
- Points balance for redemption questions: `80,000 Axis Atlas points`.

## How each question is answered

- Spend question, cards named: rank only those cards through `evaluate`, exactly as the Spend page does.
- Spend question, no cards named: rank the full supported catalogue, and say so.
- Missing amount or missing purchase: ask that one thing only, keeping everything already understood.
- Axis Magnus style monthly tier in play: a one-off "already spent this month on this card" input appears with the answer. Ephemeral, never saved.
- Redemption question: reuse the Redeem data and miles-transfer helpers, verified routes clearly separated from estimated rupee ranges.

## Answer format

A compact card: **Use HDFC Infinia**, estimated reward in rupees, one plain reason. Below it a collapsed "How I calculated this" with rates, caps, exclusions, verification date and source, plus the other cards considered. Buttons link out to the Spend, Compare, Redeem and card pages.

## Files

- `src/lib/advisorParse.ts` — question to structured intent (pure).
- `src/lib/advisorAnswer.ts` — intent to answer, calling `evaluate`, redemption data and `buildTransferQuotes`.
- `src/pages/Advisor.tsx` + `src/components/advisor/*` — chat input, example prompts, answer cards.
- Route `/advisor`, nav entry "Ask".
- Tests: `advisorParse.test.ts`, `advisorAnswer.test.ts` covering all four example questions, missing info, owned-card restriction, merchant resolution, Magnus context, redemption.

Spend, Compare, Redeem and Cards stay exactly as they are. Nothing is published.
