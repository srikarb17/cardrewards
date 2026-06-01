import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate, Sequence } from "remotion";
import { COLORS, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../theme";

// Scene 3 — Spend Optimizer demo. Pick cards → enter amount → see best card.
const cards = [
  { name: "HDFC Infinia", issuer: "HDFC" },
  { name: "Amex Platinum Travel", issuer: "Amex" },
  { name: "Axis Atlas", issuer: "Axis" },
  { name: "ICICI Amazon Pay", issuer: "ICICI" },
];

const ranked = [
  { name: "Amex Platinum Travel", reward: 1250, pct: "5.0%", winner: true },
  { name: "HDFC Infinia", reward: 825, pct: "3.3%" },
  { name: "Axis Atlas", reward: 600, pct: "2.4%" },
  { name: "ICICI Amazon Pay", reward: 250, pct: "1.0%" },
];

export const SceneSpend: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const title = spring({ frame, fps, config: { damping: 200 } });
  // Amount counter 0 → 25,000 over frames 10-40
  const amount = Math.round(interpolate(frame, [10, 40], [0, 25000], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));

  return (
    <AbsoluteFill style={{ padding: "100px 140px", flexDirection: "column", gap: 50 }}>
      <div style={{ opacity: title }}>
        <div style={{ fontFamily: FONT_BODY, letterSpacing: 5, fontSize: 18, fontWeight: 600, textTransform: "uppercase", color: COLORS.emerald }}>
          Spend Optimizer
        </div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 84, lineHeight: 1.05, marginTop: 10 }}>
          ₹25,000 on travel.
        </div>
      </div>

      <div style={{ display: "flex", gap: 60, alignItems: "flex-start" }}>
        {/* Left — owned card chips + amount input */}
        <div style={{ width: 700, display: "flex", flexDirection: "column", gap: 30 }}>
          <div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: COLORS.inkSoft, letterSpacing: 2, textTransform: "uppercase", marginBottom: 14 }}>Your cards</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {cards.map((c, i) => {
                const t = spring({ frame: frame - 8 - i * 6, fps, config: { damping: 18, stiffness: 200 } });
                const y = interpolate(t, [0, 1], [16, 0]);
                return (
                  <div
                    key={c.name}
                    style={{
                      padding: "16px 22px",
                      border: `1px solid ${COLORS.ink}`,
                      background: COLORS.card,
                      borderRadius: 14,
                      opacity: t,
                      transform: `translateY(${y}px)`,
                      fontFamily: FONT_BODY,
                      fontSize: 22,
                      fontWeight: 500,
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <div style={{ width: 22, height: 22, borderRadius: 6, background: COLORS.ink, color: COLORS.bg, display: "grid", placeItems: "center", fontSize: 14, fontWeight: 700 }}>✓</div>
                    {c.name}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: COLORS.inkSoft, letterSpacing: 2, textTransform: "uppercase", marginBottom: 14 }}>Amount</div>
            <div
              style={{
                background: COLORS.card,
                border: `1px solid ${COLORS.border}`,
                borderRadius: 18,
                padding: "30px 32px",
                fontFamily: FONT_MONO,
                fontSize: 72,
                fontWeight: 600,
                color: COLORS.ink,
              }}
            >
              ₹{amount.toLocaleString("en-IN")}
            </div>
          </div>
        </div>

        {/* Right — ranked results */}
        <Sequence from={48}>
          <RankedResults />
        </Sequence>
      </div>
    </AbsoluteFill>
  );
};

const RankedResults: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const panel = spring({ frame, fps, config: { damping: 22, stiffness: 110 } });
  return (
    <div
      style={{
        flex: 1,
        background: COLORS.card,
        border: `1px solid ${COLORS.border}`,
        borderRadius: 22,
        padding: 36,
        opacity: panel,
        transform: `translateY(${interpolate(panel, [0, 1], [24, 0])}px)`,
        boxShadow: "0 30px 80px rgba(19,22,29,0.08)",
      }}
    >
      <div style={{ fontFamily: FONT_BODY, fontSize: 18, letterSpacing: 2, textTransform: "uppercase", color: COLORS.inkSoft }}>Best card</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 20 }}>
        {ranked.map((r, i) => {
          const t = spring({ frame: frame - 6 - i * 7, fps, config: { damping: 18, stiffness: 180 } });
          const y = interpolate(t, [0, 1], [18, 0]);
          return (
            <div
              key={r.name}
              style={{
                opacity: t,
                transform: `translateY(${y}px)`,
                padding: "22px 24px",
                borderRadius: 14,
                background: r.winner ? COLORS.emerald : "transparent",
                color: r.winner ? "#fff" : COLORS.ink,
                border: r.winner ? "none" : `1px solid ${COLORS.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontFamily: FONT_BODY,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 22, opacity: 0.6 }}>{i + 1}</div>
                <div style={{ fontSize: 26, fontWeight: 500 }}>{r.name}</div>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 22, opacity: 0.7 }}>{r.pct}</div>
                <div style={{ fontFamily: FONT_DISPLAY, fontSize: 38 }}>₹{r.reward.toLocaleString("en-IN")}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
