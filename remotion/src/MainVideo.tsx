import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { wipe } from "@remotion/transitions/wipe";
import "./fonts";
import { COLORS } from "./theme";
import { SceneHook } from "./scenes/SceneHook";
import { SceneSplit } from "./scenes/SceneSplit";
import { SceneSpend } from "./scenes/SceneSpend";
import { SceneRedeem } from "./scenes/SceneRedeem";
import { SceneOutcome } from "./scenes/SceneOutcome";
import { SceneBrand } from "./scenes/SceneBrand";

// Persistent paper-grain background that lives across every scene.
const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  // Slow drifting warm gradient — sells the "editorial paper" feel.
  const a = interpolate(frame, [0, 540], [0, 30]);
  return (
    <AbsoluteFill style={{ background: COLORS.bg }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1200px 800px at ${20 + a}% ${30 + a / 2}%, ${COLORS.bgAlt} 0%, transparent 60%), radial-gradient(900px 700px at ${80 - a / 2}% ${70 + a / 3}%, #EFE6D2 0%, transparent 55%)`,
        }}
      />
      {/* fine grid overlay for editorial texture */}
      <AbsoluteFill
        style={{
          opacity: 0.06,
          backgroundImage: `linear-gradient(${COLORS.ink} 1px, transparent 1px), linear-gradient(90deg, ${COLORS.ink} 1px, transparent 1px)`,
          backgroundSize: `${width / 24}px ${height / 14}px`,
        }}
      />
    </AbsoluteFill>
  );
};

export const MainVideo: React.FC = () => {
  return (
    <AbsoluteFill style={{ fontFamily: "Inter, sans-serif", color: COLORS.ink }}>
      <Backdrop />
      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={75}>
          <SceneHook />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 12 })} />

        <TransitionSeries.Sequence durationInFrames={90}>
          <SceneSplit />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={linearTiming({ durationInFrames: 16 })} />

        <TransitionSeries.Sequence durationInFrames={200}>
          <SceneSpend />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-right" })} timing={linearTiming({ durationInFrames: 16 })} />

        <TransitionSeries.Sequence durationInFrames={180}>
          <SceneRedeem />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 14 })} />

        <TransitionSeries.Sequence durationInFrames={90}>
          <SceneOutcome />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 12 })} />

        <TransitionSeries.Sequence durationInFrames={75}>
          <SceneBrand />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
