import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate, Sequence } from "remotion";
import { COLORS, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../theme";
import { Cursor } from "../components/Cursor";

// Scene 3 — Spend Optimizer click-through demo.
// User journey: select 3 owned cards → enter ₹25,000 → see ranked results.

type Card = { name: string; issuer: string; x: number; y: number };

const CARD_W = 340;
const CARD_H = 70;
const COL_X1 = 140;
const COL_X2 = COL_X1 + CARD_W + 14;
const ROW_Y1 = 320;
const ROW_Y2 = ROW_Y1 + CARD_H + 14;

const cards: Card[] = [
  { name: "HDFC Infinia", issuer: "HDFC", x: COL_X1, y: ROW_Y1 },
  { name: "Amex Platinum Travel", issuer: "Amex", x: COL_X2, y: ROW_Y1 },
  { name: "Axis Atlas", issuer: "Axis", x: COL_X1, y: ROW_Y2 },
  { name: "ICICI Amazon Pay", issuer: "ICICI", x: COL_X2, y: ROW_Y2 },
];

// Frames at which each card gets "clicked"
const SELECT_FRAMES = [28, 44, 60];   // select first 3
const AMOUNT_CLICK_FRAME = 78;
const AMOUNT_START = 82;
const AMOUNT_END = 110;
const RESULTS_FRAME = 120;

const ranked = [
  { name: "Amex Platinum Travel", reward: 1250, pct: "5.0%", winner: true },
  { name: "HDFC Infinia", reward: 825, pct: "3.3%" },
  { name: "Axis Atlas", reward: 600, pct: "2.4%" },
];

export const SceneSpend: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const title = spring({ frame, fps, config: { damping: 200 } });
  const amount = Math.round(
    interpolate(frame, [AMOUNT_START, AMOUNT_END], [0, 25000], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  // Cursor path: enter from bottom-right → card1 → card2 → card3 → amount field
  const cursorPath = [
    { frame: 0, x: 1700, y: 900 },
    { frame: 22, x: cards[0].x + 60, y: cards[0].y + 35 },
    { frame: SELECT_FRAMES[0], x: cards[0].x + 60, y: cards[0].y + 35, click: true },
    { frame: 38, x: cards[1].x + 60, y: cards[1].y + 35 },
    { frame: SELECT_FRAMES[1], x: cards[1].x + 60, y: cards[1].y + 35, click: true },
    { frame: 54, x: cards[2].x + 60, y: cards[2].y + 35 },
    { frame: SELECT_FRAMES[2], x: cards[2].x + 60, y: cards[2].y + 35, click: true },
    { frame: 74, x: 360, y: 555 },
    { frame: AMOUNT_CLICK_FRAME, x: 360, y: 555, click: true },
    { frame: 115, x: 1200, y: 600 },
  ];

  return (
    <AbsoluteFill style={{ padding: "100px 140px 0", flexDirection: "column" }}>
      <div style={{ opacity: title }}>
        <div style={{ fontFamily: FONT_BODY, letterSpacing: 5, fontSize: 18, fontWeight: 600, textTransform: "uppercase", color: COLORS.emerald }}>
          Spend Optimizer
        </div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 76, lineHeight: 1.05, marginTop: 8 }}>
          Pick your cards. See the winner.
        </div>
      </div>

      {/* Left column label */}
      <div style={{ position: "absolute", left: 140, top: 280, fontFamily: FONT_BODY, fontSize: 16, color: COLORS.inkSoft, letterSpacing: 2, textTransform: "uppercase" }}>
        Your cards
      </div>

      {/* Cards */}
      {cards.map((c, i) => {
        const appear = spring({ frame: frame - 10 - i * 4, fps, config: { damping: 18, stiffness: 200 } });
        const selectIdx = SELECT_FRAMES.indexOf(i < 3 ? SELECT_FRAMES[i] : -1);
        const selectFrame = i < 3 ? SELECT_FRAMES[i] : Infinity;
        const isSelected = frame >= selectFrame;
        const selectAnim = spring({ frame: frame - selectFrame, fps, config: { damping: 14, stiffness: 220 } });
        const scale = isSelected ? interpolate(selectAnim, [0, 1], [1.08, 1]) : 1;
        return (
          <div
            key={c.name}
            style={{
              position: "absolute",
              left: c.x,
              top: c.y,
              width: CARD_W,
              height: CARD_H,
              padding: "0 22px",
              border: isSelected ? `2px solid ${COLORS.emerald}` : `1px solid ${COLORS.border}`,
              background: isSelected ? "rgba(49,143,112,0.08)" : COLORS.card,
              borderRadius: 14,
              opacity: appear,
              transform: `scale(${scale})`,
              fontFamily: FONT_BODY,
              fontSize: 22,
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              gap: 14,
              transformOrigin: "center",
            }}
          >
            <div
              style={{
                width: 26,
                height: 26,
                borderRadius: 8,
                background: isSelected ? COLORS.emerald : "transparent",
                border: isSelected ? "none" : `2px solid ${COLORS.border}`,
                color: "#fff",
                display: "grid",
                placeItems: "center",
                fontSize: 16,
                fontWeight: 700,
              }}
            >
              {isSelected ? "✓" : ""}
            </div>
            {c.name}
          </div>
        );
      })}

      {/* Amount label */}
      <div style={{ position: "absolute", left: 140, top: 495, fontFamily: FONT_BODY, fontSize: 16, color: COLORS.inkSoft, letterSpacing: 2, textTransform: "uppercase" }}>
        Spend on travel
      </div>

      {/* Amount input */}
      <div
        style={{
          position: "absolute",
          left: 140,
          top: 525,
          width: 694,
          background: COLORS.card,
          border: `2px solid ${frame >= AMOUNT_CLICK_FRAME ? COLORS.emerald : COLORS.border}`,
          borderRadius: 18,
          padding: "26px 32px",
          fontFamily: FONT_MONO,
          fontSize: 64,
          fontWeight: 600,
          color: COLORS.ink,
        }}
      >
        ₹{amount.toLocaleString("en-IN")}
        {frame >= AMOUNT_CLICK_FRAME && frame < AMOUNT_END && (
          <span style={{ opacity: Math.floor(frame / 6) % 2 === 0 ? 1 : 0 }}>|</span>
        )}
      </div>

      {/* Results panel */}
      <Sequence from={RESULTS_FRAME}>
        <RankedResults />
      </Sequence>

      <Cursor keyframes={cursorPath} appearAt={4} />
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
        position: "absolute",
        left: 900,
        top: 280,
        width: 880,
        background: COLORS.card,
        border: `1px solid ${COLORS.border}`,
        borderRadius: 22,
        padding: 32,
        opacity: panel,
        transform: `translateY(${interpolate(panel, [0, 1], [24, 0])}px)`,
        boxShadow: "0 30px 80px rgba(19,22,29,0.10)",
      }}
    >
      <div style={{ fontFamily: FONT_BODY, fontSize: 16, letterSpacing: 2, textTransform: "uppercase", color: COLORS.inkSoft }}>
        Best card for this spend
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 20 }}>
        {ranked.map((r, i) => {
          const t = spring({ frame: frame - 4 - i * 8, fps, config: { damping: 18, stiffness: 180 } });
          const y = interpolate(t, [0, 1], [18, 0]);
          return (
            <div
              key={r.name}
              style={{
                opacity: t,
                transform: `translateY(${y}px)`,
                padding: "20px 24px",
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
                <div style={{ fontSize: 24, fontWeight: 500 }}>{r.name}</div>
              </div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 14 }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 20, opacity: 0.7 }}>{r.pct}</div>
                <div style={{ fontFamily: FONT_DISPLAY, fontSize: 36 }}>₹{r.reward.toLocaleString("en-IN")}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
