import { Composition } from "remotion";
import { MainVideo } from "./MainVideo";

// 18s @ 30fps = 540 frames. TransitionSeries overlaps reduce a bit; we set
// duration to match the sum minus transition overlaps (see MainVideo).
export const RemotionRoot = () => (
  <Composition
    id="main"
    component={MainVideo}
    durationInFrames={540}
    fps={30}
    width={1920}
    height={1080}
  />
);
