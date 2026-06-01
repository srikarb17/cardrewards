import { useCurrentFrame, interpolate, spring, useVideoConfig } from "remotion";
import { COLORS } from "../theme";

type Keyframe = { frame: number; x: number; y: number; click?: boolean };

/**
 * A faux on-screen cursor that linearly interpolates between keyframes
 * and shows a click pulse on frames marked `click: true`.
 */
export const Cursor: React.FC<{ keyframes: Keyframe[]; appearAt?: number }> = ({ keyframes, appearAt = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const appear = spring({ frame: frame - appearAt, fps, config: { damping: 18, stiffness: 180 } });

  // Find current position by interpolating across keyframes
  let x = keyframes[0].x;
  let y = keyframes[0].y;
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      x = interpolate(frame, [a.frame, b.frame], [a.x, b.x]);
      y = interpolate(frame, [a.frame, b.frame], [a.y, b.y]);
      break;
    }
    if (frame > b.frame) {
      x = b.x;
      y = b.y;
    }
  }

  // Click pulse
  const clickKf = keyframes.find((k) => k.click && Math.abs(frame - k.frame) < 18);
  const clickProgress = clickKf
    ? interpolate(frame - clickKf.frame, [0, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;
  const pulseScale = interpolate(clickProgress, [0, 1], [0.4, 2.4]);
  const pulseOpacity = interpolate(clickProgress, [0, 0.2, 1], [0, 0.6, 0]);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity: appear,
        transform: `translate(-6px, -4px) scale(${interpolate(clickProgress, [0, 0.15, 0.4], [1, 0.85, 1], { extrapolateRight: "clamp" })})`,
        pointerEvents: "none",
        zIndex: 50,
      }}
    >
      {/* click ripple */}
      {clickKf && (
        <div
          style={{
            position: "absolute",
            left: -6,
            top: -4,
            width: 56,
            height: 56,
            marginLeft: -28,
            marginTop: -28,
            borderRadius: "50%",
            border: `3px solid ${COLORS.ink}`,
            opacity: pulseOpacity,
            transform: `scale(${pulseScale})`,
          }}
        />
      )}
      {/* arrow */}
      <svg width="34" height="40" viewBox="0 0 34 40" fill="none">
        <path
          d="M2 2 L2 30 L10 23 L15 36 L20 34 L15 21 L26 21 Z"
          fill={COLORS.ink}
          stroke={COLORS.bg}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
