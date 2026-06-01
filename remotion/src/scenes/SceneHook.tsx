import { AbsoluteFill, useCurrentFrame, spring, useVideoConfig, interpolate } from "remotion";
import { COLORS, FONT_DISPLAY, FONT_BODY } from "../theme";

// Scene 1 — Hook. Big editorial type with kicker.
export const SceneHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const kicker = spring({ frame: frame - 4, fps, config: { damping: 200 } });
  const lineGrow = spring({ frame: frame - 10, fps, config: { damping: 200 } });

  // Per-word reveal for headline
  const words = ["You", "own", "the", "cards.", "We", "find", "the", "rewards."];
  return (
    <AbsoluteFill style={{ padding: "120px 140px", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, opacity: kicker }}>
        <div
          style={{
            height: 2,
            width: 60 * lineGrow,
            background: COLORS.ink,
          }}
        />
        <span
          style={{
            fontFamily: FONT_BODY,
            letterSpacing: 6,
            fontSize: 22,
            fontWeight: 500,
            textTransform: "uppercase",
            color: COLORS.inkSoft,
          }}
        >
          SpendSmart · How it works
        </span>
      </div>

      <h1
        style={{
          marginTop: 36,
          fontFamily: FONT_DISPLAY,
          fontSize: 168,
          lineHeight: 1.02,
          letterSpacing: -2,
          maxWidth: 1500,
        }}
      >
        {words.map((w, i) => {
          const t = spring({ frame: frame - 14 - i * 4, fps, config: { damping: 18, stiffness: 160 } });
          const y = interpolate(t, [0, 1], [40, 0]);
          const accent = w === "rewards.";
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                marginRight: 22,
                opacity: t,
                transform: `translateY(${y}px)`,
                color: accent ? COLORS.emerald : COLORS.ink,
                fontStyle: accent ? "italic" : undefined,
              }}
            >
              {w}
            </span>
          );
        })}
      </h1>
    </AbsoluteFill>
  );
};
