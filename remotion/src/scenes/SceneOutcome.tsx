import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate } from "remotion";
import { COLORS, FONT_DISPLAY, FONT_BODY, FONT_MONO } from "../theme";

// Scene 5 — Outcome. Money saved with a giant counter.
export const SceneOutcome: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const intro = spring({ frame, fps, config: { damping: 22, stiffness: 110 } });
  // Big counter — animate from 0 to 18,400 over frames 6→48
  const value = Math.round(interpolate(frame, [6, 48], [0, 18400], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  // Subtle settle motion on the number
  const settle = spring({ frame: frame - 6, fps, config: { damping: 14, stiffness: 90 } });
  const scale = interpolate(settle, [0, 1], [0.96, 1]);
  const outro = spring({ frame: frame - 30, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column", padding: "0 120px" }}>
      <div
        style={{
          fontFamily: FONT_BODY,
          letterSpacing: 6,
          fontSize: 22,
          fontWeight: 600,
          textTransform: "uppercase",
          color: COLORS.inkSoft,
          opacity: intro,
        }}
      >
        Average user · over a year
      </div>

      <div
        style={{
          marginTop: 26,
          fontFamily: FONT_DISPLAY,
          fontSize: 320,
          lineHeight: 1,
          color: COLORS.emerald,
          opacity: intro,
          transform: `scale(${scale})`,
          letterSpacing: -6,
        }}
      >
        ₹{value.toLocaleString("en-IN")}
      </div>

      <div
        style={{
          marginTop: 12,
          fontFamily: FONT_DISPLAY,
          fontSize: 64,
          opacity: outro,
        }}
      >
        in rewards <em style={{ color: COLORS.gold }}>they'd have missed.</em>
      </div>

      <div
        style={{
          marginTop: 36,
          fontFamily: FONT_MONO,
          fontSize: 18,
          color: COLORS.inkSoft,
          opacity: outro,
          letterSpacing: 2,
          textTransform: "uppercase",
        }}
      >
        Illustrative · based on ₹2L monthly spend across 4 cards
      </div>
    </AbsoluteFill>
  );
};
