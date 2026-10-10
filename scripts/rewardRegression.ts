// Fixed ten-card reward regression scenarios. Run: bun scripts/rewardRegression.ts <out.json>
import { allCards as CREDIT_CARDS } from '../src/data/cards';
import { calculateReward } from '../src/lib/rewardEngine';
import { REGRESSION_SCENARIOS } from '../src/lib/rewardRegressionScenarios';
import { writeFileSync } from 'fs';
const out = REGRESSION_SCENARIOS.map((s) => {
  const card = CREDIT_CARDS.find((c) => c.id === s.cardId)!;
  const r = calculateReward(card, s.amount, s.category as any, s.merchantId, s.preferences as any, s.context);
  return { ...s, reward: Math.round(r.rewardValue * 100) / 100 };
});
writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
for (const o of out) console.log(o.cardId.padEnd(18), o.label.padEnd(36), o.reward);
