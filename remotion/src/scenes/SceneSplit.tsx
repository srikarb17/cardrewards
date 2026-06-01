import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate } from "remotion";
import { COLORS, FONT_DISPLAY, FONT_BODY } from "../theme";

// Scene 2 — Two modes side by side. Reveals the dual-mode architecture.
export const SceneSplit: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const left = spring({ frame, fps, config: { damping: 22, stiffness: 90 } });
  const right = spring({ frame: frame - 8, fps, config: { damping: 22, stiffness: 90 } });
  const divider = spring({ frame: frame - 4, fps, config: { damping: 200 } });

  const xL = interpolate(left, [0, 1], [-120, 0]);
  const xR = interpolate(right, [0, 1], [120, 0]);

  const Card: React.FC<{ kicker: string; title: string; sub: string; color: string; x: number; opacity: number; align: "left" | "right" }> = ({ kicker, title, sub, color, x, opacity, align }) => (
    <div
      style={{
        flex: 1,
        padding: 80,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        opacity,
        transform: `translateX(${x}px)`,
        alignItems: align === "left" ? "flex-start" : "flex-end",
        textAlign: align,
      }}
    >
      <div
        style={{
          fontFamily: FONT_BODY,
          letterSpacing: 5,
          fontSize: 20,
          fontWeight: 600,
          textTransform: "uppercase",
          color,
        }}
      >
        {kicker}
      </div>
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: 132,
          lineHeight: 1,
          marginTop: 22,
          color: COLORS.ink,
        }}
      >
        {title}
      </div>
      <div
        style={{
          marginTop: 28,
          fontFamily: FONT_BODY,
          fontSize: 30,
          color: COLORS.inkSoft,
          maxWidth: 520,
          lineHeight: 1.3,
        }}
      >
        {sub}
      </div>
    </div>
  );

  return (
    <AbsoluteFill style={{ flexDirection: "row" }}>
      <Card kicker="Mode 01" title={"Spend\nOptimizer"} sub={"The best card for this very purchase."} color={COLORS.emerald} x={xL} opacity={left} align="left" />
      <div
        style={{
          position: "absolute",
          left: width / 2,
          top: height * 0.18,
          width: 2,
          height: (height * 0.64) * divider,
          background: COLORS.ink,
          opacity: 0.5,
          transform: "translateX(-1px)",
        }}
      />
      <Card kicker="Mode 02" title={"Redeem\nOptimizer"} sub={"The highest rupee value for your points."} color={COLORS.gold} x={xR} opacity={right} align="right" />
    </AbsoluteFill>
  );
};
