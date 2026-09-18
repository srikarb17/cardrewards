# SpendSmart UX review and redesign proposal

A product review of the live app as it is today: home, navigation, Spend, Redeem, card directory, results panels and leftover tracker language. No code changed.

## What is already good

- The core promise is sharp and Indian-specific: "stop guessing which card to swipe" is an everyday problem, and the answer is a rupee number, not a points number.
- The underlying data and reward engine are the real asset: caps, exclusions, merchant rules, milestones, wholesale verification, monthly thresholds. Almost no competitor models this honestly.
- Honesty is a feature. Estimated vs verified labelling, the "we cannot see your statement" line, and issuer-confirmation prompts build trust and should stay.
- The Spend search box (type "Swiggy", "Metro", "fuel") is the single best interaction in the app and should become the front door.
- The visual language is calm, editorial and consistent. Nothing here needs a redesign.
- Results already rank the full wallet and suggest better cards the user does not own, which is a genuinely useful upsell moment.

## Where it feels heavy today

- Five competing destinations in the top bar (Cards, Compare, Optimizer, Redeem, plus the logo home), none of which is the main job. "View Best Redemption Options" as a nav label is a sentence, not a link.
- Home offers three entry points of equal visual weight, and the Portfolio Optimizer is badged "Flagship" even though the everyday job is the one-swipe question.
- Spend forces wallet setup before the user is allowed to ask anything. A first-time visitor must pick cards from a long list before seeing a single number. That is the steepest cliff in the product.
- Even after setup, the evaluate step asks for amount, then a search box, then a full grouped category grid, then an optional merchant dropdown, and then requires pressing "Reveal best card". Four inputs and a submit for a question that has two real inputs.
- The category grid duplicates the search box. Twenty tiles plus five group headings is a wall.
- Results lead with rupee value but surround it with caution blocks, unverified-wholesale warnings, MCC copy and disclaimers at the same visual level as the answer.
- The Magnus monthly-threshold input still sits in the results column for anyone holding that card, reintroducing tracker-like friction on a screen that should be read-only.
- Redeem asks users to know their exact point balance before it will say anything, and leads with a warning box rather than an answer.

## The 5 highest-impact changes

1. **Make Spend answer first, ask second.** Land on one line: amount plus "what are you buying". Show the best card the instant both are filled, with no submit button. Drop the mandatory wallet gate: for a new user, answer from all cards and label it "best card in India for this", with a quiet "I only own some of these" control that filters the same result in place. Wallet setup becomes an optional refinement, never a toll gate.
2. **Collapse four inputs into two.** Search is the primary input. The category grid becomes a fallback shown only when the search finds nothing, or behind a "browse categories" link. The merchant dropdown disappears as a separate field because search already resolves merchants.
3. **Rewrite the answer in plain English.** One card name, one rupee figure, one sentence of reason ("5% back on Amazon, and this spend stays under the monthly limit"). Everything else - caps, exclusions, MCC caveats, verification status, point conversion - moves behind a single "Why this card?" expander and a "See all your cards" list. Same data, one layer down.
4. **Cut navigation to three items.** Spend, Redeem, Cards. Compare and Optimizer stop being top-level tabs and become contextual: Compare from any two cards in a results list or card page, Optimizer from the Cards page and from home as a secondary "planning" card. This removes the two destinations a first-time user cannot evaluate.
5. **Remove the last tracker surface.** The Magnus "already spent this month" box should not live in the results column by default. Replace it with a one-line note under the Magnus row ("this rate changes after ₹1.5L in a month") that opens the one-off input only if tapped. Nothing saved, nothing implied about bank access, and the rule stays intact in the engine.

## What to remove or de-emphasize

- Remove: the mandatory card-selection step, the always-visible category grid, the standalone merchant dropdown, the "Reveal best card" submit on desktop, the results-column threshold input, the "Flagship" badge on Optimizer.
- De-emphasize: Compare and Optimizer out of the nav, the Redeem warning banner below the first answer, the disclaimer block to footnote size, sample scenarios on home to a single rotating example.
- Keep untouched: card data, reward engine, verification metadata, redemption sorting, wholesale badges, all disclaimers as text.

## Ideal navigation

```text
SpendSmart        Spend   Redeem   Cards        [theme]

Home         -> one search field, straight into Spend
/spend       -> primary job, answer-first
/redeem      -> secondary job, answer-first
/cards       -> directory, card detail, compare and optimizer live inside
```

Compare stays reachable at /compare and Optimizer at /optimizer, linked from card pages, result rows and the Cards page header, not from the global bar.

## Ideal Spend page flow

```text
1  How much?          [ ₹ 2,000 ]    500 | 2,000 | 5,000 | 10,000
2  On what?           [ Swiggy____ ]  fuzzy list: merchants + categories

   (result appears the moment both are set, no button)

   HDFC Millennia                            ₹100 back
   5% cashback on Swiggy. Under the monthly limit for this card.
   [ Why this card? ]  [ See all your cards ]

   Showing best card in India. [ Pick the cards I own ] to see yours.

   Cards that would earn more   (only when the user owns cards)
```

On mobile the result is the sticky element, not the button. The wallet picker opens as a sheet, remembers the selection as it does today, and closing it re-ranks in place.

## Technical notes

- No change to `src/lib/rewardEngine.ts`, `src/data/cards.ts`, `src/lib/capTracking.ts`, redemption data or sorting. This is presentation only.
- `SpendFlow.tsx` loses its `step` state machine; the cards step becomes a sheet. `evaluate` runs on debounced input rather than a click.
- `SpendResultPanel.tsx` gains a collapsed-by-default detail region; the existing breakdown content moves inside it unchanged.
- `TopNav.tsx` drops two links; routes stay registered.
- The Magnus one-off input keeps its current unsaved behaviour, just moved behind a disclosure.
- Existing tests for merge, suggestions, caps and Magnus tiers should all still pass; new tests cover auto-evaluate and the no-wallet default path.
