import React from "react";
import { Composition } from "remotion";
import RemotionVideo from "../src/app/dashboard/_components/RemotionVideo";
import { FPS, WIDTH, HEIGHT, getDurationFrames } from "../src/lib/video-contract.mjs";

export default function RemotionRoot() {
  return <Composition id="ShortVideo" component={RemotionVideo} fps={FPS} width={WIDTH} height={HEIGHT}
    durationInFrames={30} defaultProps={{ script: [], captions: [], imageList: [], audioFileUrl: "", durationSeconds: 1 }}
    calculateMetadata={({ props }) => ({ durationInFrames: getDurationFrames(props) })} />;
}
