import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate } from "remotion";
import { COLORS, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../theme";

// Scene 4 — Redeem Optimizer. Points → ₹ paths compared.
const options = [
  { label: "Cashback / statement credit", vpp: 0.30, value: 15000, dim: true },
  { label: "Flight via Vistara partner", vpp: 0.72, value: 36000, dim: true },
  { label: "Marriott Bonvoy transfer", vpp: 1.05, value: 52500, winner: true },
  { label: "Tata CLiQ voucher", vpp: 0.50, value: 25000, dim: true },
];

export const SceneRedeem: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = spring({ frame, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill style={{ padding: "100px 140px", flexDirection: "column", gap: 50 }}>
      <div style={{ opacity: title }}>
        <div style={{ fontFamily: FONT_BODY, letterSpacing: 5, fontSize: 18, fontWeight: 600, textTransform: "uppercase", color: COLORS.gold }}>
          Redeem Optimizer
        </div>
        <div style={{ fontFamily: FONT_DISPLAY, fontSize: 84, lineHeight: 1.05, marginTop: 10 }}>
          50,000 points. Where do they go?
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {options.map((opt, i) => {
          const t = spring({ frame: frame - 14 - i * 9, fps, config: { damping: 20, stiffness: 140 } });
          const x = interpolate(t, [0, 1], [-30, 0]);
          // Bar fill width relative to best option (52500 = 100%)
          const widthPct = (opt.value / 52500) * 100;
          const grow = interpolate(spring({ frame: frame - 26 - i * 9, fps, config: { damping: 200 } }), [0, 1], [0, widthPct]);
          return (
            <div
              key={opt.label}
              style={{
                opacity: t,
                transform: `translateX(${x}px)`,
                display: "flex",
                alignItems: "center",
                gap: 28,
              }}
            >
              <div style={{ width: 480, fontFamily: FONT_BODY, fontSize: 28, color: opt.winner ? COLORS.ink : COLORS.inkSoft, fontWeight: opt.winner ? 600 : 400 }}>
                {opt.label}
              </div>
              <div style={{ flex: 1, height: 56, background: "rgba(19,22,29,0.05)", borderRadius: 8, position: "relative", overflow: "hidden" }}>
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: `${grow}%`,
                    background: opt.winner ? COLORS.gold : COLORS.ink,
                    opacity: opt.winner ? 1 : 0.18,
                    borderRadius: 8,
                  }}
                />
                {opt.winner && (
                  <div
                    style={{
                      position: "absolute",
                      right: 18,
                      top: "50%",
                      transform: "translateY(-50%)",
                      color: "#fff",
                      fontFamily: FONT_BODY,
                      fontSize: 16,
                      letterSpacing: 2,
                      textTransform: "uppercase",
                      fontWeight: 600,
                    }}
                  >
                    Best value
                  </div>
                )}
              </div>
              <div style={{ width: 280, textAlign: "right", display: "flex", flexDirection: "column" }}>
                <div style={{ fontFamily: FONT_DISPLAY, fontSize: 44, color: opt.winner ? COLORS.gold : COLORS.ink }}>
                  ₹{Math.round(opt.value).toLocaleString("en-IN")}
                </div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 18, color: COLORS.inkSoft }}>₹{opt.vpp.toFixed(2)}/pt</div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
