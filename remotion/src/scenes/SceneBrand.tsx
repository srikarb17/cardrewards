import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate } from "remotion";
import { COLORS, FONT_DISPLAY, FONT_BODY } from "../theme";

// Scene 6 — Brand end card.
export const SceneBrand: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = spring({ frame, fps, config: { damping: 200 } });
  const tag = spring({ frame: frame - 18, fps, config: { damping: 200 } });
  const lineW = interpolate(spring({ frame: frame - 30, fps, config: { damping: 200 } }), [0, 1], [0, 320]);

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontSize: 240,
          color: COLORS.ink,
          opacity: t,
          letterSpacing: -4,
          transform: `translateY(${interpolate(t, [0, 1], [20, 0])}px)`,
        }}
      >
        SpendSmart
      </div>
      <div style={{ height: 2, width: lineW, background: COLORS.ink, marginTop: 12, opacity: 0.6 }} />
      <div
        style={{
          marginTop: 28,
          fontFamily: FONT_BODY,
          fontSize: 32,
          color: COLORS.inkSoft,
          opacity: tag,
          letterSpacing: 1,
        }}
      >
        The right card, every time.
      </div>
    </AbsoluteFill>
  );
};
