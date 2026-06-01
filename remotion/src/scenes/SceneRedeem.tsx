import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate, Sequence } from "remotion";
import { COLORS, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../theme";
import { Cursor } from "../components/Cursor";

// Scene 4 — Redeem Optimizer click-through.
// User journey: pick the card holding points → enter points balance → see best redemption path.

type Card = { name: string; points: string; x: number; y: number };

const CARD_W = 340;
const CARD_H = 70;
const COL_X1 = 140;
const COL_X2 = COL_X1 + CARD_W + 14;
const ROW_Y = 320;

const pointsCards: Card[] = [
  { name: "HDFC Infinia", points: "1,20,000 pts", x: COL_X1, y: ROW_Y },
  { name: "Amex MRCC", points: "50,000 pts", x: COL_X2, y: ROW_Y },
  { name: "Axis Magnus", points: "32,000 pts", x: COL_X1, y: ROW_Y + CARD_H + 14 },
  { name: "ICICI Emeralde", points: "18,000 pts", x: COL_X2, y: ROW_Y + CARD_H + 14 },
];

const SELECT_FRAME = 30;          // pick Amex MRCC
const AMOUNT_CLICK = 50;
const AMOUNT_START = 54;
const AMOUNT_END = 82;
const RESULTS_FRAME = 92;

const options = [
  { label: "Cashback / statement credit", vpp: 0.30, value: 15000 },
  { label: "Flight via Vistara partner", vpp: 0.72, value: 36000 },
  { label: "Marriott Bonvoy transfer", vpp: 1.05, value: 52500, winner: true },
  { label: "Tata CLiQ voucher", vpp: 0.50, value: 25000 },
];

export const SceneRedeem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = spring({ frame, fps, config: { damping: 200 } });

  const amount = Math.round(
    interpolate(frame, [AMOUNT_START, AMOUNT_END], [0, 50000], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  const cursorPath = [
    { frame: 0, x: 1700, y: 900 },
    { frame: 24, x: pointsCards[1].x + 60, y: pointsCards[1].y + 35 },
    { frame: SELECT_FRAME, x: pointsCards[1].x + 60, y: pointsCards[1].y + 35, click: true },
    { frame: 46, x: 360, y: 555 },
    { frame: AMOUNT_CLICK, x: 360, y: 555, click: true },
    { frame: 90, x: 1200, y: 600 },
  ];

  return (
    <AbsoluteFill style={{ padding: "100px 140px 0", flexDirection: "column" }}>
      <div style={{ opacity: title }}>
        <div style={{ fontFamily: FONT_BODY, letterSpacing: 5, fontSize: 18, fontWeight: 600, textTransform: "uppercase", color: COLORS.gold }}>
          Redeem Optimizer
        </div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 76, lineHeight: 1.05, marginTop: 8 }}>
          Pick a card. Find the best path.
        </div>
      </div>

      <div style={{ position: "absolute", left: 140, top: 280, fontFamily: FONT_BODY, fontSize: 16, color: COLORS.inkSoft, letterSpacing: 2, textTransform: "uppercase" }}>
        Cards with points
      </div>

      {pointsCards.map((c, i) => {
        const appear = spring({ frame: frame - 8 - i * 4, fps, config: { damping: 18, stiffness: 200 } });
        const isSelected = i === 1 && frame >= SELECT_FRAME;
        const selectAnim = spring({ frame: frame - SELECT_FRAME, fps, config: { damping: 14, stiffness: 220 } });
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
              border: isSelected ? `2px solid ${COLORS.gold}` : `1px solid ${COLORS.border}`,
              background: isSelected ? "rgba(212,162,58,0.10)" : COLORS.card,
              borderRadius: 14,
              opacity: appear,
              transform: `scale(${scale})`,
              fontFamily: FONT_BODY,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 8,
                  background: isSelected ? COLORS.gold : "transparent",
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
              <div style={{ fontSize: 20, fontWeight: 500 }}>{c.name}</div>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 15, color: COLORS.inkSoft }}>{c.points}</div>
          </div>
        );
      })}

      <div style={{ position: "absolute", left: 140, top: 495, fontFamily: FONT_BODY, fontSize: 16, color: COLORS.inkSoft, letterSpacing: 2, textTransform: "uppercase" }}>
        Points to redeem
      </div>

      <div
        style={{
          position: "absolute",
          left: 140,
          top: 525,
          width: 694,
          background: COLORS.card,
          border: `2px solid ${frame >= AMOUNT_CLICK ? COLORS.gold : COLORS.border}`,
          borderRadius: 18,
          padding: "26px 32px",
          fontFamily: FONT_MONO,
          fontSize: 64,
          fontWeight: 600,
          color: COLORS.ink,
        }}
      >
        {amount.toLocaleString("en-IN")} <span style={{ fontSize: 32, color: COLORS.inkSoft }}>pts</span>
        {frame >= AMOUNT_CLICK && frame < AMOUNT_END && (
          <span style={{ opacity: Math.floor(frame / 6) % 2 === 0 ? 1 : 0 }}>|</span>
        )}
      </div>

      <Sequence from={RESULTS_FRAME}>
        <RedeemResults />
      </Sequence>

      <Cursor keyframes={cursorPath} appearAt={4} />
    </AbsoluteFill>
  );
};

const RedeemResults: React.FC = () => {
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
        padding: 28,
        opacity: panel,
        transform: `translateY(${interpolate(panel, [0, 1], [24, 0])}px)`,
        boxShadow: "0 30px 80px rgba(19,22,29,0.10)",
      }}
    >
      <div style={{ fontFamily: FONT_BODY, fontSize: 16, letterSpacing: 2, textTransform: "uppercase", color: COLORS.inkSoft, marginBottom: 18 }}>
        Ranked redemptions
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {options.map((opt, i) => {
          const t = spring({ frame: frame - 4 - i * 7, fps, config: { damping: 20, stiffness: 160 } });
          const widthPct = (opt.value / 52500) * 100;
          const grow = interpolate(
            spring({ frame: frame - 14 - i * 7, fps, config: { damping: 200 } }),
            [0, 1],
            [0, widthPct]
          );
          return (
            <div
              key={opt.label}
              style={{
                opacity: t,
                transform: `translateX(${interpolate(t, [0, 1], [-20, 0])}px)`,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: opt.winner ? COLORS.ink : COLORS.inkSoft, fontWeight: opt.winner ? 600 : 400 }}>
                  {opt.label}
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <span style={{ fontFamily: FONT_MONO, fontSize: 14, color: COLORS.inkSoft }}>₹{opt.vpp.toFixed(2)}/pt</span>
                  <span style={{ fontFamily: FONT_DISPLAY, fontSize: 26, color: opt.winner ? COLORS.gold : COLORS.ink }}>
                    ₹{opt.value.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
              <div style={{ height: 14, background: "rgba(19,22,29,0.05)", borderRadius: 6, overflow: "hidden", position: "relative" }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: `${grow}%`,
                    background: opt.winner ? COLORS.gold : COLORS.ink,
                    opacity: opt.winner ? 1 : 0.2,
                    borderRadius: 6,
                  }}
                />
              </div>
              {opt.winner && (
                <div style={{ marginTop: 6, fontFamily: FONT_BODY, fontSize: 12, letterSpacing: 2, textTransform: "uppercase", color: COLORS.gold, fontWeight: 600 }}>
                  Best value
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
